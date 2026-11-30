import { randomBytes } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { createServer } from "node:http";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { canView } from "./access.mjs";
import { AccountError, openAccounts } from "../shared/accounts.mjs";
import { AgendaError, openAgenda, validMonth } from "./agenda.mjs";
import { hasPage, publicDirectory, renderError, renderLogin, renderPage } from "./build.mjs";
import { institution } from "./institution.mjs";
import { ayaTelemetry } from "./telemetry-config.mjs";
import { InvalidForm, readBody, readForm } from "../shared/http.mjs";
import { createTelemetryWriter, telemetryDirectory } from "../shared/telemetry.mjs";

const minute = 60_000;
const sessionLength = 8 * 60 * minute;
const mime = { css: "text/css", js: "text/javascript", png: "image/png", jpg: "image/jpeg" };
const openFiles = new Set(["/styles.css", "/assets/" + institution.logo, "/assets/logo ignite.png"]);
const assetNames = await readdir(new URL("assets/", publicDirectory));
const allowedFiles = new Set(["/styles.css", "/report-print.css", "/portal.js", "/activity.js", "/calendar.js", ...assetNames.map((name) => "/assets/" + name)]);
const privateStatsImage = "/assets/metricas-koha-aya.jpg";

export async function makePortalServer({ directory, demo, origin, initialPassword, telemetry = telemetryDirectory(demo) }) {
  const configuredOrigin = origin ? new URL(origin) : null;
  if (!demo && (configuredOrigin?.protocol !== "https:" || origin !== configuredOrigin.origin)) {
    throw new Error("AYA_ORIGIN debe ser el origen HTTPS del portal en producción.");
  }
  const accounts = await openAccounts({ directory, institution: institution.id, demo, initialPassword });
  const agenda = await openAgenda(directory, institution.id);
  const record = createTelemetryWriter(telemetry, institution.id);
  const cookieName = demo ? "aya_demo_session" : "__Host-aya_session";
  const sessions = new Map();
  const attempts = new Map();
  let activeAuthentications = 0;

  function send(response, status, body, type = "text/html; charset=utf-8") {
    response.writeHead(status, { "Content-Type": type });
    response.end(response.req.method === "HEAD" ? undefined : body);
  }

  function redirect(response, location) {
    response.writeHead(303, { Location: location });
    response.end();
  }

  function cookie(response, token, age) {
    response.setHeader("Set-Cookie", `${cookieName}=${token}; Path=/; Max-Age=${age}; HttpOnly; SameSite=Strict${demo ? "" : "; Secure"}`);
  }

  function sessionToken(request) {
    return request.headers.cookie?.match(new RegExp(`(?:^|;\\s*)${cookieName}=([a-f0-9]{64})(?:;|$)`))?.[1];
  }

  function sessionUser(token) {
    const session = sessions.get(token);
    if (!session || session.expires <= Date.now()) return null;
    return accounts.get(session.id);
  }

  function acceptOrigin(request, requireOrigin = false) {
    const host = request.headers.host;
    if (!host) return false;
    const expected = configuredOrigin?.origin ?? `http://${host}`;
    if (!configuredOrigin && !/^(?:localhost|127\.0\.0\.1)(?::\d+)?$/i.test(host)) return false;
    return !requireOrigin || request.headers.origin === expected;
  }

  function authLimit(request, identifier) {
    const keys = [`ip:${request.socket.remoteAddress}`, `user:${identifier}`];
    const now = Date.now();
    const limits = [40, 8];
    const values = keys.map((key) => {
      const entry = attempts.get(key);
      return entry?.until > now ? entry : { count: 0, until: now + 15 * minute };
    });
    if (values.some((entry, index) => entry.count >= limits[index])) return false;
    keys.forEach((key, index) => {
      values[index].count++;
      attempts.set(key, values[index]);
    });
    return true;
  }

  async function login(request, response, token) {
    const form = await readForm(request);
    const identifier = form.get("identifier")?.trim().toLowerCase() ?? "";
    const password = form.get("password") ?? "";
    if (!identifier || identifier.length > 254 || !password || password.length > 128) {
      return send(response, 401, renderLogin("Usuario o contraseña incorrectos."));
    }
    if (activeAuthentications >= 2 || !authLimit(request, identifier)) {
      response.setHeader("Retry-After", "60");
      return send(response, 429, renderLogin("Espera un momento antes de volver a intentar."));
    }
    activeAuthentications++;
    let user;
    try {
      user = await accounts.authenticate(identifier, password);
    } finally {
      activeAuthentications--;
    }
    if (!user) return send(response, 401, renderLogin("Usuario o contraseña incorrectos."));
    attempts.delete(`user:${identifier}`);
    sessions.delete(token);
    const nextToken = randomBytes(32).toString("hex");
    sessions.set(nextToken, { id: user.id, expires: Date.now() + sessionLength });
    cookie(response, nextToken, sessionLength / 1000);
    await record("access", "login", user.id);
    return redirect(response, "/");
  }

  async function routes(request, response) {
    response.setHeader("Cache-Control", "no-store");
    response.setHeader("X-Content-Type-Options", "nosniff");
    response.setHeader("Referrer-Policy", "same-origin");
    response.setHeader("Content-Security-Policy",
      "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self'; frame-src https://calendly.com; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
    if (!demo) response.setHeader("Strict-Transport-Security", "max-age=31536000");
    if (!acceptOrigin(request, request.method === "POST")) return send(response, 403, renderError("Solicitud no autorizada"));
    let path;
    try {
      path = decodeURIComponent(new URL(request.url, "http://portal.local").pathname);
    } catch {
      return send(response, 400, renderError("Solicitud inválida"));
    }
    const token = sessionToken(request);
    const user = sessionUser(token);

    if (path === "/api/actividad") {
      if (request.method !== "POST" || !user) {
        response.writeHead(user ? 405 : 401).end();
        return;
      }
      const fields = await readForm(request, 512);
      const page = fields.get("page");
      const target = fields.get("target");
      const route = target?.match(/^nav:([a-z0-9-]+)$/)?.[1];
      const knownTarget = route ? hasPage(route) && canView(user.role, route) : Object.hasOwn(ayaTelemetry.targets, target);
      if (!hasPage(page) || !canView(user.role, page) || !knownTarget) {
        response.writeHead(400).end();
        return;
      }
      const session = sessions.get(token);
      const bucket = Math.floor(Date.now() / minute);
      if (session.clickBucket !== bucket) {
        session.clickBucket = bucket;
        session.clickCount = 0;
      }
      if (session.clickCount++ < 180) await record("click", page, user.id, target);
      response.writeHead(204).end();
      return;
    }

    if (path === "/api/calendario" || path === "/api/calendario/importar") {
      const json = (status, data) => send(response, status, JSON.stringify(data), "application/json; charset=utf-8");
      if (!user) return json(401, { error: "Vuelve a iniciar sesión para consultar o guardar la agenda." });
      if (!canView(user.role, "calendario")) return json(403, { error: "Tu cuenta no tiene acceso al calendario." });
      try {
        if (request.method === "GET" && path === "/api/calendario") {
          const month = new URL(request.url, "http://portal.local").searchParams.get("mes");
          if (!validMonth(month)) return json(400, { error: "Selecciona un mes válido." });
          return json(200, { events: agenda.month(month) });
        }
        if (request.method === "POST") {
          if (path.endsWith("/importar")) {
            const body = await readBody(request, "application/json", 384_000);
            return json(200, await agenda.importLocal(JSON.parse(body)));
          }
          const fields = await readForm(request, 24_000);
          return json(200, { event: await agenda.save(Object.fromEntries(fields)) });
        }
        return json(405, { error: "Método no permitido." });
      } catch (error) {
        if (error instanceof AgendaError) return json(400, { error: error.message });
        if (error instanceof InvalidForm || error instanceof SyntaxError) {
          request.resume();
          return json(400, { error: "El registro de calendario no es válido." });
        }
        throw error;
      }
    }

    if (request.method === "POST") {
      if (path === "/login") return login(request, response, token);
      if (!user) return redirect(response, "/login");
      if (path === "/salir") {
        sessions.delete(token);
        cookie(response, "", 0);
        return redirect(response, "/login");
      }
      if (path === "/usuarios" || path === "/usuarios/rol") {
        if (!canView(user.role, "administracion")) return send(response, 403, renderError("Acceso restringido", user));
        const form = await readForm(request);
        const changed = path.endsWith("/rol");
        try {
          if (changed) await accounts.changeRole(user.id, form.get("id"), form.get("role"));
          else await accounts.create(user.id, form);
        } catch (error) {
          if (!(error instanceof AccountError)) throw error;
          const currentUser = accounts.get(user.id);
          if (!canView(currentUser?.role, "administracion")) return send(response, 403, renderError("Acceso restringido", currentUser));
          return send(response, 400, renderPage("administracion", { user: currentUser, accounts: accounts.list(), message: error.message }));
        }
        return redirect(response, `/administracion.html?estado=${changed ? "rol" : "creado"}`);
      }
      return send(response, 404, renderError("Página no encontrada", user));
    }

    if (request.method !== "GET" && request.method !== "HEAD") {
      response.setHeader("Allow", "GET, HEAD, POST");
      return send(response, 405, renderError("Método no permitido", user));
    }
    if (allowedFiles.has(path)) {
      if (!openFiles.has(path) && !user) return send(response, 401, "Acceso restringido", "text/plain; charset=utf-8");
      if (path === privateStatsImage && !canView(user?.role, "estadisticas")) return send(response, 403, "Acceso restringido", "text/plain; charset=utf-8");
      const type = mime[path.split(".").at(-1)];
      const file = path.slice(1).split("/").map(encodeURIComponent).join("/");
      return send(response, 200, await readFile(new URL(file, publicDirectory)), type);
    }
    if (path === "/login") return user ? redirect(response, "/") : send(response, 200, renderLogin());
    const page = path === "/" ? "index" : path.match(/^\/([a-z0-9-]+)\.html$/)?.[1];
    if (!hasPage(page)) return send(response, 404, renderError("Página no encontrada", user));
    if (!user) return redirect(response, "/login");
    if (!canView(user.role, page)) return send(response, 403, renderError("Acceso restringido", user));
    const context = { user };
    if (page === "administracion") {
      const state = new URL(request.url, "http://portal.local").searchParams.get("estado");
      context.accounts = accounts.list();
      context.message = state === "creado" ? "Usuario creado." : state === "rol" ? "Rol actualizado." : "";
    }
    const html = renderPage(page, context);
    if (request.method === "GET" && !request.headers["sec-purpose"]?.includes("prefetch")) await record("view", page, user.id);
    return send(response, 200, html);
  }

  const server = createServer({ requestTimeout: 15_000, headersTimeout: 10_000 }, (request, response) => {
    routes(request, response).catch((error) => {
      if (error instanceof InvalidForm) {
        request.resume();
        return send(response, 400, renderError("Formulario inválido"));
      }
      console.error("No se pudo procesar la solicitud del portal.", error.code ?? error.name);
      if (!response.headersSent) send(response, 500, renderError("No se pudo completar la solicitud"));
      else response.destroy();
    });
  });
  const cleanup = setInterval(() => {
    const now = Date.now();
    for (const [token, session] of sessions) if (session.expires <= now) sessions.delete(token);
    for (const [key, attempt] of attempts) if (attempt.until <= now) attempts.delete(key);
  }, minute);
  cleanup.unref();
  server.once("close", () => clearInterval(cleanup));
  return server;
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const demo = process.argv.includes("--demo");
  const host = demo ? "127.0.0.1" : (process.env.AYA_HOST || "127.0.0.1");
  const port = Number(process.env.AYA_PORT || 4174);
  const directory = process.env.AYA_DATA_DIR || fileURLToPath(new URL(demo ? "../.portal-data/demo/" : "../.portal-data/production/", import.meta.url));
  const server = await makePortalServer({ directory, demo, origin: demo ? null : process.env.AYA_ORIGIN, initialPassword: process.env.AYA_ADMIN_PASSWORD });
  server.on("error", (error) => {
    if (error.code === "EADDRINUSE") {
      console.error(`El puerto ${port} ya está en uso. Detén el otro servidor o configura AYA_PORT para iniciar el portal en un puerto libre.`);
    } else {
      console.error("No se pudo iniciar el servidor AyA.", error.code ?? error.name);
    }
    process.exitCode = 1;
  });
  server.listen(port, host, () => console.log(demo
    ? `Portal AyA · http://localhost:${server.address().port}`
    : `Portal AyA · detrás del proxy HTTPS en ${host}:${server.address().port}`));
}
