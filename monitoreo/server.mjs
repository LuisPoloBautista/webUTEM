import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { AccountError, openAccounts } from "../shared/accounts.mjs";
import { InvalidForm, readForm } from "../shared/http.mjs";
import { roles } from "../shared/roles.mjs";
import { createSessions } from "../shared/session.mjs";
import { readTelemetry, telemetryDirectory } from "../shared/telemetry.mjs";
import { clients } from "./clientes.mjs";
import { showDashboard, showError, showLogin, showUsers } from "./views.mjs";

export function monitorAccountDirectory(demo) {
  return process.env.IGNITE_ACCOUNTS_DIR || fileURLToPath(new URL(
    demo ? "../.portal-data/ignite/demo/" : "../.portal-data/ignite/production/", import.meta.url,
  ));
}

export async function openMonitorAccounts(directory, demo, initialPassword, demoPassword) {
  return openAccounts({
    directory, institution: "ignite", demo, initialPassword, demoPassword: demoPassword ?? "",
    initialUsername: "soporte_ignite", initialName: "Soporte Ignite", passwordVariable: "IGNITE_ADMIN_PASSWORD",
    demoPasswordVariable: "IGNITE_DEMO_PASSWORD",
  });
}

export async function makeMonitorServer({
  directory, demo, origin, initialPassword, demoPassword, telemetry = telemetryDirectory(demo),
}) {
  const configuredOrigin = origin ? new URL(origin) : null;
  if (!demo && (configuredOrigin?.protocol !== "https:" || configuredOrigin.origin !== origin)) {
    throw new Error("IGNITE_ORIGIN debe ser el origen HTTPS exacto del monitor.");
  }
  const accounts = await openMonitorAccounts(directory, demo, initialPassword, demoPassword);
  const session = createSessions({ accounts, demo, name: "ignite_monitor" });
  const files = new Map([
    ["/styles.css", { content: await readFile(new URL("styles.css", import.meta.url)), type: "text/css; charset=utf-8" }],
    ["/logo-ignite.png", { content: await readFile(new URL("../img/logo%20ignite.png", import.meta.url)), type: "image/png" }],
  ]);
  const registered = [...clients.values()];

  function send(response, status, body, type = "text/html; charset=utf-8") {
    response.writeHead(status, { "Content-Type": type });
    response.end(response.req.method === "HEAD" ? undefined : body);
  }

  function redirect(response, location) {
    response.writeHead(303, { Location: location }).end();
  }

  async function routes(request, response) {
    response.setHeader("Cache-Control", "no-store");
    response.setHeader("X-Content-Type-Options", "nosniff");
    response.setHeader("Referrer-Policy", "same-origin");
    response.setHeader("Content-Security-Policy",
      "default-src 'self'; script-src 'none'; style-src 'self' 'unsafe-inline'; img-src 'self'; frame-ancestors 'none'; form-action 'self'; base-uri 'none'");
    if (!demo) response.setHeader("Strict-Transport-Security", "max-age=31536000");
    const host = request.headers.host ?? "";
    const expectedOrigin = configuredOrigin?.origin ?? `http://${host}`;
    if (!host || (!configuredOrigin && !/^(?:localhost|127\.0\.0\.1)(?::\d+)?$/i.test(host)) ||
        (request.method === "POST" && request.headers.origin !== expectedOrigin)) {
      return send(response, 403, showError("Solicitud no autorizada"));
    }
    const url = new URL(request.url, "http://monitor.local");
    const path = url.pathname;
    const user = session.user(request);

    if (request.method === "POST") {
      if (path === "/login") {
        const form = await readForm(request);
        const access = await session.authenticate(request, form.get("identifier")?.trim().toLowerCase(), form.get("password"));
        if (access.limited) {
          response.setHeader("Retry-After", "60");
          return send(response, 429, showLogin("Espera un momento antes de volver a intentar."));
        }
        if (!access.user) return send(response, 401, showLogin("Usuario o contraseña incorrectos."));
        session.issue(request, response, access.user);
        return redirect(response, "/");
      }
      if (!user) return redirect(response, "/login");
      if (path === "/salir") {
        session.clear(request, response);
        return redirect(response, "/login");
      }
      if (path === "/usuarios" || path === "/usuarios/rol") {
        if (!roles[user.role].manages.length) return send(response, 403, showError("Acceso restringido", user));
        const form = await readForm(request);
        const changing = path.endsWith("/rol");
        try {
          if (changing) await accounts.changeRole(user.id, form.get("id"), form.get("role"));
          else await accounts.create(user.id, form);
        } catch (error) {
          if (!(error instanceof AccountError)) throw error;
          const current = accounts.get(user.id);
          if (!current || !roles[current.role].manages.length) return send(response, 403, showError("Acceso restringido", current));
          return send(response, 400, showUsers(current, accounts.list(), error.message));
        }
        return redirect(response, `/usuarios?estado=${changing ? "rol" : "creado"}`);
      }
      return send(response, 404, showError("Página no encontrada", user));
    }

    if (request.method !== "GET" && request.method !== "HEAD") {
      response.setHeader("Allow", "GET, HEAD, POST");
      return send(response, 405, showError("Método no permitido", user));
    }
    if (files.has(path)) {
      const file = files.get(path);
      return send(response, 200, file.content, file.type);
    }
    if (path === "/login") return user ? redirect(response, "/") : send(response, 200, showLogin());
    if (!user) return redirect(response, "/login");
    if (path === "/usuarios") {
      if (!roles[user.role].manages.length) return send(response, 403, showError("Acceso restringido", user));
      const state = url.searchParams.get("estado");
      return send(response, 200, showUsers(user, accounts.list(), state === "creado" ? "Usuario creado." : state === "rol" ? "Rol actualizado." : ""));
    }
    if (path === "/") {
      const client = clients.get(url.searchParams.get("cliente") ?? registered[0]?.id);
      if (!client) return send(response, 404, showError("Cliente no encontrado", user));
      const range = Number(url.searchParams.get("dias"));
      const days = [7, 30, 90].includes(range) ? range : 30;
      const stats = await readTelemetry(telemetry, client.id, days);
      return send(response, 200, showDashboard({ user, clients: registered, client, days, stats }));
    }
    return send(response, 404, showError("Página no encontrada", user));
  }

  const server = createServer({ requestTimeout: 15_000, headersTimeout: 10_000 }, (request, response) => {
    routes(request, response).catch((error) => {
      if (error instanceof InvalidForm) {
        request.resume();
        return send(response, 400, showError("Formulario inválido"));
      }
      console.error("No se pudo atender una solicitud del monitor.", error.code ?? error.name);
      if (response.headersSent) response.destroy();
      else send(response, 500, showError("No se pudo completar la solicitud"));
    });
  });
  server.once("close", () => session.close());
  return server;
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const demo = process.argv.includes("--demo");
  const port = Number(process.env.IGNITE_PORT || 4180);
  const host = demo ? "127.0.0.1" : process.env.IGNITE_HOST || "127.0.0.1";
  const server = await makeMonitorServer({
    directory: monitorAccountDirectory(demo), demo, origin: demo ? null : process.env.IGNITE_ORIGIN,
    initialPassword: process.env.IGNITE_ADMIN_PASSWORD, demoPassword: process.env.IGNITE_DEMO_PASSWORD,
  });
  server.on("error", (error) => {
    console.error(error.code === "EADDRINUSE" ? `El puerto ${port} ya está en uso. Configura IGNITE_PORT con un puerto libre.` : "No se pudo iniciar el monitor.", error.code ?? error.name);
    process.exitCode = 1;
  });
  server.listen(port, host, () => console.log(demo
    ? `Monitor Ignite · http://localhost:${server.address().port}`
    : `Monitor Ignite · detrás del proxy HTTPS en ${host}:${server.address().port}`));
}
