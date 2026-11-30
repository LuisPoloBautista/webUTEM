import { appendFile, mkdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const types = new Set(["access", "view", "click"]);
const dayLength = 86_400_000;
const isoDay = (date) => date.toISOString().slice(0, 10);

export function telemetryDirectory(demo) {
  return process.env.IGNITE_TELEMETRY_DIR || fileURLToPath(new URL(
    demo ? "../.portal-data/telemetry/demo/" : "../.portal-data/telemetry/production/", import.meta.url,
  ));
}

function clientPath(directory, client) {
  if (!/^[a-z][a-z0-9-]{0,47}$/.test(client)) throw new Error("Identificador de cliente no válido.");
  return join(directory, client);
}

export function createTelemetryWriter(directory, client) {
  const folder = clientPath(directory, client);
  let ready;
  let lastWarning = 0;
  return async (type, page, actor, target = "") => {
    if (!types.has(type)) return;
    const timestamp = new Date();
    try {
      ready ??= mkdir(folder, { recursive: true, mode: 0o700 });
      await ready;
      const event = { timestamp: timestamp.toISOString(), type, page, actor, ...(target ? { target } : {}) };
      await appendFile(join(folder, `${isoDay(timestamp)}.ndjson`), `\n${JSON.stringify(event)}\n`, { mode: 0o600 });
    } catch (error) {
      ready = undefined;
      if (Date.now() - lastWarning > 60_000) {
        lastWarning = Date.now();
        console.warn("El registro de actividad no está disponible.", error.code ?? error.name);
      }
    }
  };
}

export async function readTelemetry(directory, client, days, now = new Date()) {
  const folder = clientPath(directory, client);
  const dates = Array.from({ length: days }, (_, index) =>
    isoDay(new Date(now.valueOf() - (days - 1 - index) * dayLength)));
  const files = await Promise.all(dates.map(async (date) => {
    try {
      return await readFile(join(folder, `${date}.ndjson`), "utf8");
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
      return "";
    }
  }));
  const daily = dates.map((date) => ({ date, access: 0, view: 0, click: 0 }));
  const totals = { access: 0, view: 0, click: 0, users: 0 };
  const users = new Set();
  const byPage = new Map();
  const byTarget = new Map();
  const recent = [];
  files.forEach((file, index) => {
    for (const line of file.split("\n")) {
      if (!line) continue;
      let event;
      try {
        event = JSON.parse(line);
      } catch {
        continue;
      }
      if (!types.has(event?.type) || typeof event.page !== "string" || typeof event.actor !== "string" ||
          typeof event.timestamp !== "string" || !event.timestamp.startsWith(dates[index]) ||
          !Number.isFinite(Date.parse(event.timestamp))) continue;
      totals[event.type]++;
      daily[index][event.type]++;
      users.add(event.actor);
      const page = byPage.get(event.page) ?? { page: event.page, access: 0, view: 0, click: 0 };
      page[event.type]++;
      byPage.set(event.page, page);
      if (event.type === "click" && typeof event.target === "string") {
        const key = `${event.page}|${event.target}`;
        const target = byTarget.get(key) ?? { page: event.page, target: event.target, count: 0 };
        target.count++;
        byTarget.set(key, target);
      }
      recent.push({ timestamp: event.timestamp, page: event.page, type: event.type, target: event.target });
      if (recent.length > 40) {
        recent.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
        recent.length = 20;
      }
    }
  });
  totals.users = users.size;
  return {
    totals, daily,
    pages: [...byPage.values()].sort((a, b) => b.view + b.click + b.access - (a.view + a.click + a.access)),
    targets: [...byTarget.values()].sort((a, b) => b.count - a.count),
    recent: recent.sort((a, b) => b.timestamp.localeCompare(a.timestamp)).slice(0, 20),
  };
}
