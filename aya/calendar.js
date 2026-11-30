const statuses = { scheduled: "Programada", followup: "En seguimiento", done: "Completada" };
const types = { cita: "Cita", reunion: "Reunión" };
const escape = (value) => String(value ?? "").replace(/[&<>"']/g, (char) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const twoDigits = (value) => String(value).padStart(2, "0");
const api = "/api/calendario";

async function request(path, options) {
  const response = await fetch(path, { ...options, headers: { Accept: "application/json", ...options?.headers } });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error ?? "No se pudo conectar con la agenda.");
  return data;
}

function readLegacy(institution) {
  try {
    const entries = JSON.parse(localStorage.getItem(`ignite-calendar:${institution}`));
    return Array.isArray(entries) ? entries : [];
  } catch {
    return [];
  }
}

export function mountCalendar(container, institution, locale) {
  const dateOptions = { timeZone: "UTC" };
  const monthName = new Intl.DateTimeFormat(locale, { ...dateOptions, month: "long", year: "numeric" });
  const fullDate = new Intl.DateTimeFormat(locale, { ...dateOptions, dateStyle: "full" });
  const now = new Date();
  const month = new Date(Date.UTC(now.getFullYear(), now.getMonth(), 1));
  const today = `${now.getFullYear()}-${twoDigits(now.getMonth() + 1)}-${twoDigits(now.getDate())}`;
  let day = now.getDate();
  let editing = null;
  let events = [];
  let legacy = readLegacy(institution);
  let loading = false;
  let saving = false;
  let loadVersion = 0;

  const displayDate = (date) => fullDate.format(new Date(`${date}T00:00:00Z`));
  const monthKey = () => `${month.getUTCFullYear()}-${twoDigits(month.getUTCMonth() + 1)}`;
  const monthLength = () => new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 0)).getUTCDate();
  const dateKey = (number) => `${monthKey()}-${twoDigits(number)}`;
  const dot = (status) => `<i class="dot ${Object.hasOwn(statuses, status) ? status : "scheduled"}" aria-hidden="true"></i>`;
  const options = (choices, selected) => Object.entries(choices).map(([id, label]) =>
    `<option value="${id}"${selected === id ? " selected" : ""}>${label}</option>`).join("");
  const statusLine = () => container.querySelector("#meeting-message");

  function monthView() {
    return `<div class="calendar-toolbar">
      <button class="button" type="button" data-month="-1" aria-label="Mes anterior"><span class="button-arrow" aria-hidden="true">←</span></button>
      <strong aria-live="polite">${monthName.format(month)}</strong>
      <button class="button" type="button" data-month="1" aria-label="Mes siguiente"><span class="button-arrow" aria-hidden="true">→</span></button>
    </div>
    <div class="calendar-grid" role="group" aria-label="Seleccionar fecha">
      ${["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((label) => `<b>${label}</b>`).join("")}
      ${"<span></span>".repeat((month.getUTCDay() + 6) % 7)}
      ${Array.from({ length: monthLength() }, (_, index) => {
        const date = dateKey(index + 1);
        const entries = events.filter((entry) => entry.date === date);
        const markers = [...new Set(entries.map((entry) => entry.status))].map(dot).join("");
        return `<button type="button" data-day="${index + 1}" aria-pressed="${index + 1 === day}"${date === today ? ' aria-current="date"' : ""}
          aria-label="${displayDate(date)}${entries.length ? ` · Eventos: ${entries.length}` : ""}">
          <strong>${index + 1}</strong><span class="calendar-markers">${markers}</span>${entries.length ? `<small>${entries.length}</small>` : ""}
        </button>`;
      }).join("")}
    </div>
    <div class="calendar-legend">${Object.entries(statuses).map(([status, label]) => `<span>${dot(status)} ${label}</span>`).join("")}</div>`;
  }

  function dayView() {
    const key = dateKey(day);
    const entries = events.filter(({ date }) => date === key).sort((a, b) => a.time.localeCompare(b.time));
    return `<h2 id="day-title" tabindex="-1">${displayDate(key)}</h2>
    <div class="day-entries" aria-busy="${loading}">
      ${entries.length ? entries.map((entry) => `<article>
        <h3>${entry.time ? escape(entry.time) + " · " : ""}${escape(entry.title)}</h3>
        <small>${types[entry.type]} · ${dot(entry.status)} ${statuses[entry.status]}</small>
        ${entry.notes ? `<p>${escape(entry.notes)}</p>` : ""}
        ${entry.next ? `<p><strong>Próximo paso</strong> ${escape(entry.next)}</p>` : ""}
        <button class="button" type="button" data-edit="${escape(entry.id)}">Editar ${types[entry.type].toLowerCase()}</button></article>`).join("") :
        `<p class="pending">${loading ? "Cargando agenda…" : "Sin citas ni reuniones para esta fecha."}</p>`}
    </div>
    <h3 class="agenda-form-title">${editing ? "Editar evento" : "Agregar cita o reunión"}</h3>
    <form class="calendar-form">
      <label>Tipo <select name="type">${options(types, editing?.type ?? "reunion")}</select></label>
      <label>Hora <input name="time" type="time" value="${escape(editing?.time)}"></label>
      <label class="wide">Título <input name="title" maxlength="120" required value="${escape(editing?.title)}"></label>
      <label class="wide">Estado <select name="status">${options(statuses, editing?.status)}</select></label>
      <label class="wide">Notas y acuerdos <textarea name="notes" rows="3" maxlength="1000">${escape(editing?.notes)}</textarea></label>
      <label class="wide">Próximo paso <textarea name="next" rows="2" maxlength="500">${escape(editing?.next)}</textarea></label>
      <div class="actions wide"><button class="button primary" type="submit"${loading ? " disabled" : ""}>Guardar en la agenda</button>
        ${editing ? '<button class="button" type="button" data-cancel>Cancelar edición</button>' : ""}</div>
    </form>`;
  }

  function render(message = "", focus = "") {
    container.innerHTML = `<div class="calendar-workspace"><div class="calendar-month">${monthView()}</div>
      <div class="calendar-day">${dayView()}</div></div>
      <p id="meeting-message" role="status">${escape(message)}</p>
      ${legacy.length ? `<div class="calendar-import"><p>Hay registros de la versión anterior en este navegador. Puedes agregarlos a la agenda compartida.</p>
        <button class="button" type="button" data-import${loading ? " disabled" : ""}>Importar agenda local</button></div>` : ""}`;
    if (focus) container.querySelector(focus)?.focus();
  }

  async function load(focus = "", message = "") {
    const version = ++loadVersion;
    loading = true;
    render(message, focus);
    try {
      const data = await request(`${api}?mes=${monthKey()}`);
      if (version !== loadVersion) return;
      events = data.events;
    } catch (error) {
      if (version !== loadVersion) return;
      message = error.message;
    }
    loading = false;
    const keepFocus = focus && document.activeElement === container.querySelector(focus);
    render(message, keepFocus ? focus : "");
  }

  container.addEventListener("click", async (event) => {
    const button = event.target.closest("button");
    if (!button || saving) return;
    const { month: step, day: selected, edit } = button.dataset;
    if (step) {
      month.setUTCMonth(month.getUTCMonth() + Number(step));
      day = Math.min(day, monthLength());
      editing = null;
      events = [];
      await load(`[data-month="${step}"]`);
    } else if (selected) {
      day = Number(selected);
      editing = null;
      render("", `[data-day="${day}"]`);
    } else if (edit || button.hasAttribute("data-cancel")) {
      editing = events.find(({ id }) => id === edit) ?? null;
      render("", 'input[name="title"]');
    } else if (button.hasAttribute("data-import") && !loading) {
      saving = true;
      button.disabled = true;
      let count = 0;
      try {
        for (let index = 0; index < legacy.length; index += 50) {
          const result = await request(`${api}/importar`, {
            method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(legacy.slice(index, index + 50)),
          });
          count += result.imported;
        }
        legacy = [];
        editing = null;
        await load("", count ? `Eventos importados: ${count}.` : "Los eventos locales ya estaban en la agenda.");
      } catch (error) {
        statusLine().textContent = error.message;
        button.disabled = false;
      } finally {
        saving = false;
      }
    }
  });

  container.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (saving || loading) return;
    const form = event.target;
    const fields = new FormData(form);
    if (!fields.get("title").trim()) {
      statusLine().textContent = "Escribe un título para el evento.";
      form.elements.title.focus();
      return;
    }
    const submit = form.querySelector('button[type="submit"]');
    const details = new URLSearchParams(fields);
    details.set("date", dateKey(day));
    if (editing) details.set("id", editing.id);
    saving = true;
    submit.disabled = true;
    try {
      const { event: saved } = await request(api, { method: "POST", body: details });
      events = [...events.filter(({ id }) => id !== saved.id), saved];
      editing = null;
      render("Evento guardado en la agenda.", "#day-title");
    } catch (error) {
      statusLine().textContent = error.message;
      submit.disabled = false;
    } finally {
      saving = false;
    }
  });

  load();
}
