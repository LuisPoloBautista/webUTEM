import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { writePrivateJson } from "../shared/private-json.mjs";

const types = new Set(["cita", "reunion"]);
const statuses = new Set(["scheduled", "followup", "done"]);
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export const validMonth = (value) => /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
export class AgendaError extends Error {}

function fields(input) {
  const { date, time = "", type, status, title, notes = "", next = "" } = input ?? {};
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      Number.isNaN(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date) {
    throw new AgendaError("Selecciona una fecha válida.");
  }
  if (typeof title !== "string" || !title.trim() || title.length > 120 ||
      typeof notes !== "string" || notes.length > 1000 || typeof next !== "string" || next.length > 500 ||
      typeof time !== "string" || (time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) ||
      !types.has(type) || !statuses.has(status)) {
    throw new AgendaError("Revisa el tipo, título, hora, estado y longitud de las notas.");
  }
  return { date, time, type, status, title: title.trim(), notes: notes.trim(), next: next.trim() };
}

export async function openAgenda(directory, institution) {
  const file = join(directory, `${institution}.agenda.json`);
  let events = [];
  try {
    const saved = JSON.parse(await readFile(file, "utf8"));
    if (saved.institution !== institution || !Array.isArray(saved.events)) {
      throw new Error("La agenda guardada no corresponde a esta institución.");
    }
    for (const item of saved.events) {
      fields(item);
      if (!uuid.test(item.id)) throw new Error("La agenda contiene un identificador inválido.");
    }
    events = saved.events;
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  let pending = Promise.resolve();
  function transaction(update) {
    const operation = pending.then(async () => {
      const { items, result } = update(events);
      if (items !== events) {
        await writePrivateJson(file, { institution, events: items });
        events = items;
      }
      return result;
    });
    pending = operation.catch(() => {});
    return operation;
  }

  return {
    month: (month) => events.filter(({ date }) => date.startsWith(`${month}-`)),
    save(input) {
      const details = fields(input);
      const id = input.id || randomUUID();
      if (!uuid.test(id)) throw new AgendaError("No se reconoce este evento.");
      return transaction((current) => {
        const index = current.findIndex((item) => item.id === id);
        if (input.id && index === -1) throw new AgendaError("El evento ya no está disponible.");
        const result = { id, ...details };
        return { items: index === -1 ? [...current, result] : current.map((item) => item.id === id ? result : item), result };
      });
    },
    importLocal(input) {
      if (!Array.isArray(input) || !input.length || input.length > 50) throw new AgendaError("Selecciona hasta 50 eventos para importar.");
      const records = input.map((item) => {
        if (!uuid.test(item?.id)) throw new AgendaError("Hay un identificador inválido en la agenda local.");
        return { id: item.id, ...fields({ ...item, type: item.type ?? "reunion" }) };
      });
      return transaction((current) => {
        const known = new Set(current.map(({ id }) => id));
        const additions = records.filter(({ id }) => {
          if (known.has(id)) return false;
          known.add(id);
          return true;
        });
        return { items: additions.length ? [...current, ...additions] : current, result: { imported: additions.length } };
      });
    },
  };
}
