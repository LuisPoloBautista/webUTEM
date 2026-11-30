import { institution, publicProducts, products, plan, checklist, clubWebinars } from "./portal-data.js";

const $ = (selector) => document.querySelector(selector);
const main = $("#contenido");
const sessionKey = `ignite-demo:${institution.id}`;
const reportTitle = "Informe de servicios digitales";
const monthLabel = new Intl.DateTimeFormat("es-CL", { month: "long", year: "numeric", timeZone: "UTC" });
const dayLabel = new Intl.DateTimeFormat("es-CL", { dateStyle: "full", timeZone: "UTC" });
const now = new Date();
const calendarMonth = new Date(Date.UTC(now.getFullYear(), now.getMonth(), 1));
const meetingKey = `ignite-calendar:${institution.id}`;
const meetingStatuses = { scheduled: "Programada", followup: "En seguimiento", done: "Completada" };
let selectedDay = now.getDate();
const dashboardsTitle = "Dashboards de estadísticas";
const helpWidgetId = 203000001115;
const groups = [
  ["Espacio UTEM", [["inicio", "Inicio", "⌂"], ["plan", "Plan y seguimiento", "◷"], ["calendario", "Calendario y reuniones", "▦"], ["manuales", "Manuales", "▤"], ["club", "Club de Miembros", "☆"]]],
  ["Productos", products.filter(({ id }) => id !== "servidores" && id !== "soporte")
    .map(({ id, name, icon }) => [id, name, icon])],
  ["Recursos", [["dashboards", dashboardsTitle, "▥"], ["accesos", "Enlaces y accesos", "↗"], ["informes", "Informes", "▤"], ["novedades", "Novedades y opinión", "✦"], ["administracion", "Administración", "⚙"]]],
];
if (institution.implementation) groups[0][1].push(["implementacion", "Implementación", "◇"]);

const link = (url, label, context) => `<a class="button" href="${url}" target="_blank" rel="noopener noreferrer"${context ? ` aria-label="${label}: ${context}"` : ""}>${label} <span aria-hidden="true">↗</span></a>`;
const empty = (message) => `<p class="empty">${message}</p>`;
const card = (title, body) => `<article class="card"><h2>${title}</h2>${body}</article>`;
const heading = (title, detail) => `<div class="section-head"><p class="eyebrow">Biblioteca UTEM</p><h1>${title}</h1><p>${detail}</p></div>`;
const internal = (route, label, primary = false) => `<a class="button ${primary ? "primary" : ""}" href="#${route}">${label} <span aria-hidden="true">→</span></a>`;
const list = (items, fallback, render) => items.length ? `<ul class="item-list">${items.map((item) => `<li>${render(item)}</li>`).join("")}</ul>` : empty(fallback);

function cover(label, title, detail, actions, showInstitutionLogo = false) {
  const visual = showInstitutionLogo
    ? '<div class="cover-logo"><img src="img/Utem.jpg" alt="Logotipo de la Universidad Tecnológica Metropolitana" width="212" height="259"></div>'
    : '<div class="cover-art" aria-hidden="true"><div class="orbit orbit-one"></div><div class="orbit orbit-two"></div><div class="orbit orbit-three"></div><span class="art-star">✦</span><i></i></div>';
  return `<section class="cover${showInstitutionLogo ? " cover--institution" : ""}"><div class="cover-copy">
    <p class="eyebrow">${label}</p><h1>${title}</h1><p>${detail}</p><div class="actions">${actions}</div>
    </div>${visual}</section>`;
}

function dashboardCards(headingTag) {
  return `<div class="home-products">
    ${products.filter(({ dashboard }) => dashboard).map(({ id, name, dashboard }) => {
      const title = `Métricas de ${id === "dspace-1" ? "DSpace" : name}`;
      return `<article class="card home-product home-dashboard">
        <div class="dashboard-icon" aria-hidden="true"><span></span><span></span><span></span></div>
        <${headingTag}>${title}</${headingTag}>
        ${link(dashboard, "Abrir dashboard", title)}
      </article>`;
    }).join("")}
  </div>`;
}

function home() {
  return `${cover("Biblioteca UTEM · Ignite", "Portal de servicios digitales", institution.fullName, internal("informes", "Ver informes", true) + internal("plan", "Ver plan de trabajo"), true)}
    <section class="home-section" aria-labelledby="home-products">
      <h2 id="home-products">Productos</h2>
      <div class="home-products">
        ${publicProducts.map(({ name, logo, url }) => `<article class="card home-product">
          <div class="home-product-logo"><img src="${logo}" alt=""></div>
          <h3>${name}</h3>
          ${url ? link(url, `Abrir ${name}`) : "<small>Enlace pendiente</small>"}
        </article>`).join("")}
      </div>
    </section>
    <section class="home-section" aria-labelledby="home-dashboards">
      <h2 id="home-dashboards">${dashboardsTitle}</h2>
      ${dashboardCards("h3")}
    </section>
    <section class="home-section" aria-labelledby="home-reports">
      <h2 id="home-reports">Informes</h2>
      ${internal("informes", "Ver informes trimestrales")}
    </section>
    ${calendarPanel("Calendario y reuniones")}`;
}

function productPage(product) {
  const overview = product.overview;
  const publicProduct = publicProducts.find(({ id }) => id === product.id);
  return `${overview ? `<section class="card product-intro">
      <div>
        <p class="eyebrow">${product.description} · Biblioteca UTEM</p>
        <h1>${product.name}</h1>
        <h2>${overview.title}</h2>
        <p>${overview.summary}</p>
        ${publicProduct?.url ? link(publicProduct.url, overview.action) : ""}
      </div>
      ${publicProduct ? `<img src="${publicProduct.logo}" alt="">` : ""}
    </section>
    <section class="home-section" aria-labelledby="product-metrics">
      <h2 id="product-metrics">${overview.metricsTitle}</h2>
      <div class="home-products">${overview.metrics.map(([title, detail]) =>
        `<article class="card product-metric"><h3>${title}</h3><p>${detail}</p></article>`).join("")}</div>
    </section>` : heading(product.name, product.description)}
    <div class="two-col">
      ${card("Dashboard de estadísticas", product.dashboard
        ? `<p>Abre el panel del producto con tu cuenta autorizada.</p>${product.note ? `<p class="empty">${product.note}</p>` : ""}${link(product.dashboard, "Abrir dashboard")}`
        : empty("Dashboard pendiente de confirmación."))}
      ${card("Manuales y guías", list(product.manuals, "Materiales pendientes de validación.", (manual) => link(manual.url, manual.title)))}
    </div>
    ${product.id === "soporte" ? card("Contactar a Soporte", supportContent()) : ""}`;
}

function supportContent() {
  return `<p>Usa el botón de ayuda de Freshworks para contactar a la mesa de servicio.</p>
    ${institution.serviceDesk ? link(institution.serviceDesk, "Abrir mesa de servicio") : ""}
    ${institution.emailSupport ? `<a class="text-link" href="mailto:${institution.emailSupport}">Escribir a Soporte</a>` : "<p>Correo oficial de Soporte pendiente de confirmación.</p>"}`;
}

function escapeText(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character]);
}

function localMeetings() {
  try {
    const entries = JSON.parse(localStorage.getItem(meetingKey));
    return Array.isArray(entries) ? entries : [];
  } catch {
    return [];
  }
}

function calendar(editing = null) {
  const year = calendarMonth.getUTCFullYear();
  const month = calendarMonth.getUTCMonth();
  const offset = (calendarMonth.getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const monthStart = `${year}-${String(month + 1).padStart(2, "0")}-`;
  const selectedDate = monthStart + String(selectedDay).padStart(2, "0");
  const sessions = [...institution.sessions, ...localMeetings()].filter((item) => item.date.startsWith(monthStart));
  const meetings = sessions.filter((item) => item.date === selectedDate)
    .sort((first, second) => (first.time ?? "").localeCompare(second.time ?? ""));
  const statusDots = Object.entries(meetingStatuses).map(([key, label]) =>
    `<span><i class="meeting-dot ${key}" aria-hidden="true"></i>${label}</span>`).join("");
  return `<div class="calendar-toolbar">
      <button class="button" data-month="-1" type="button" aria-label="Mes anterior">←</button>
      <strong aria-live="polite">${monthLabel.format(calendarMonth)}</strong>
      <button class="button" data-month="1" type="button" aria-label="Mes siguiente">→</button>
    </div>
    <div class="calendar-grid" role="group" aria-label="Seleccionar fecha de reunión">
      ${["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((day) => `<b>${day}</b>`).join("")}
      ${"<span></span>".repeat(offset)}
      ${Array.from({ length: days }, (_, index) => {
        const day = index + 1;
        const date = monthStart + String(day).padStart(2, "0");
        const entries = sessions.filter((item) => item.date === date);
        const states = [...new Set(entries.map((item) => Object.hasOwn(meetingStatuses, item.status) ? item.status : "scheduled"))];
        const label = dayLabel.format(new Date(`${date}T00:00:00Z`));
        return `<button type="button" data-day="${day}" aria-pressed="${day === selectedDay}"
          aria-label="${label}${entries.length ? `, reuniones: ${entries.length}` : ""}">
          ${day}<span class="calendar-markers" aria-hidden="true">${states.map((state) => `<i class="meeting-dot ${state}"></i>`).join("")}</span>
        </button>`;
      }).join("")}
    </div>
    <div class="calendar-legend">${statusDots}</div>
    <div class="calendar-details">
      <h3 id="meeting-date" tabindex="-1">${dayLabel.format(new Date(`${selectedDate}T00:00:00Z`))}</h3>
      ${list(meetings, "No hay reuniones en esta fecha.", (item) => {
        const status = Object.hasOwn(meetingStatuses, item.status) ? item.status : "scheduled";
        return `<strong>${item.time ? `${escapeText(item.time)} · ` : ""}${escapeText(item.title)}</strong>
          <span class="meeting-status"><i class="meeting-dot ${status}" aria-hidden="true"></i>${meetingStatuses[status]}</span>
          ${item.notes ? `<p class="meeting-text">${escapeText(item.notes)}</p>` : ""}
          ${item.followUp ? `<p class="meeting-text"><strong>Seguimiento:</strong> ${escapeText(item.followUp)}</p>` : ""}
          ${item.id ? `<button class="button meeting-edit" type="button" data-meeting-edit="${escapeText(item.id)}">Editar reunión</button>` : ""}`;
      })}
    </div>
    <form id="meeting-form" data-date="${selectedDate}" data-id="${escapeText(editing?.id)}">
      <h3>${editing ? "Editar reunión" : "Agregar reunión"}</h3>
      <label>Título <input name="title" maxlength="120" required value="${escapeText(editing?.title)}"></label>
      <div class="meeting-fields">
        <label>Hora <input name="time" type="time" value="${escapeText(editing?.time)}"></label>
        <label>Estado <select name="status">${Object.entries(meetingStatuses).map(([key, label]) =>
          `<option value="${key}" ${editing?.status === key ? "selected" : ""}>${label}</option>`).join("")}</select></label>
      </div>
      <label>Notas y acuerdos <textarea name="notes" rows="3" maxlength="1000">${escapeText(editing?.notes)}</textarea></label>
      <label>Próximo paso o seguimiento <textarea name="followUp" rows="2" maxlength="500">${escapeText(editing?.followUp)}</textarea></label>
      <div class="actions">
        <button class="button primary" type="submit">Guardar reunión</button>
        ${editing ? '<button class="button" type="button" data-meeting-cancel>Cancelar edición</button>' : ""}
      </div>
    </form>`;
}

function calendarPanel(title) {
  return card(title, `<div id="calendar-month">${calendar()}</div>
    <p id="meeting-message" role="status"></p><small>Demostración. Las reuniones se guardan en este navegador.</small>`);
}

function clubPage() {
  return `<div class="club-intro card">
    <p class="eyebrow">Club de Miembros Ignite 2026</p>
    <h1>Eventos del Club de Miembros</h1>
    ${institution.club ? link(institution.club, "Abrir el Club") : ""}
  </div>
  <section class="home-section" aria-labelledby="club-webinars">
    <h2 id="club-webinars">Webinars del Club</h2>
    <div class="club-grid">${clubWebinars.map((webinar, index) => `<article class="card club-webinar">
      <button class="club-poster-button" type="button" data-club-poster="${index}" aria-label="Ampliar afiche de ${webinar.title}">
        <img src="${webinar.poster}" alt="${webinar.alt}" loading="lazy">
      </button>
      <h3>${webinar.title}</h3>
      <span class="club-theme">${webinar.theme}</span>
      <p class="club-meta">${webinar.speaker}</p>
      <p>${webinar.takeaway}</p>
    </article>`).join("")}</div>
  </section>
  <section class="card" aria-labelledby="club-upcoming">
    <h2 id="club-upcoming">Próximos eventos</h2>
    <p>Fechas por anunciar.</p>
  </section>
  <dialog id="club-poster" aria-label="Afiche de convocatoria">
    <form method="dialog"><button type="submit" class="button" autofocus>Cerrar</button></form>
    <img alt="">
  </dialog>`;
}

function reportPage() {
  const reportProducts = ["Koha", "DSpace", "MyLOFT"];
  const quarters = ["Enero a marzo", "Abril a junio", "Julio a septiembre", "Octubre a diciembre"];
  return `<div class="report-header">
    ${heading(reportTitle, "Listado de informes trimestrales por producto.")}
    <button class="button primary" type="button" disabled>Generar un informe</button>
  </div>
  ${[2026, 2025].map((year) => `<section class="home-section" aria-labelledby="reports-${year}">
    <h2 id="reports-${year}">${year}</h2>
    <div class="home-products">
      ${quarters.map((period, index) => `<article class="card report-quarter">
        <p class="eyebrow">Trimestre ${index + 1}</p>
        <h3>${period}</h3>
        ${list(reportProducts, "", (product) => `Informe de ${product}`)}
      </article>`).join("")}
    </div>
  </section>`).join("")}`;
}

const pages = {
  inicio: home,
  dashboards: () => `${heading(dashboardsTitle, "Consulta los paneles de Koha, DSpace y MyLOFT.")}${dashboardCards("h2")}`,
  plan: () => `${heading("Plan y seguimiento", "Preparación de la entrega interna y registro trimestral de UTEM.")}
    ${card("Plan de trabajo piloto", list(plan, "", (item) => `<strong>${item.title}</strong><p>${item.detail}</p><small>Responsable · ${item.owner}</small>`))}
    ${card("Historial trimestral", list(institution.quarterlyHistory, "Historial oficial UTEM pendiente.", (item) => `<strong>${item.period}</strong><p>${item.summary}</p>`))}`,
  calendario: () => `${heading("Calendario y reuniones", "Selecciona una fecha para consultar o agregar reuniones.")}
    ${calendarPanel("Sesiones de UTEM")}`,
  manuales: () => `${heading("Manuales por producto", "Consulta los materiales de cada servicio de UTEM.")}
    <div class="product-grid">${products.filter(({ id }) => id !== "servidores").map((product) => {
      const title = product.id === "soporte" ? "Base de conocimiento de Soporte" : product.name;
      return card(title, `<p>${product.description}</p>${product.manuals.length ? list(product.manuals, "", (item) => link(item.url, item.title)) : '<small>Materiales pendientes</small>'}${internal(product.id, "Ver producto")}`);
    }).join("")}</div>`,
  club: clubPage,
  accesos: () => '<div class="section-head"><h1>Enlaces y accesos</h1></div>',
  informes: reportPage,
  novedades: () => `${heading("Novedades y retroalimentación", "Mejoras, cápsulas y opinión de los usuarios.")}
    <div class="two-col">
      ${card("Mejoras de producto", list(institution.updates, "Novedades UTEM pendientes de validación.", (item) => `<strong>${item.title}</strong><p>${item.summary}</p>`))}
      ${card("¿Sabías que…?", "<p>Puedes abrir cada dashboard desde el menú lateral y consultar el listado de informes trimestrales.</p>")}
    </div>
    ${card("Pregunta mensual y retroalimentación trimestral", `<form id="feedback-form">
      <label>¿Qué recurso te resultó más útil este mes?<select name="resource" required><option value="">Selecciona un recurso</option><option>Dashboard de producto</option><option>Informes</option><option>Plan de trabajo</option><option>Otro</option></select></label>
      <label>Comentario para la revisión trimestral <textarea name="comment" maxlength="500" rows="3" placeholder="Escribe un comentario de prueba"></textarea></label>
      <button class="button primary">Guardar en esta sesión</button><p role="status" id="feedback-status">Prueba local. Evita incluir información personal.</p>
    </form>`)}`,
  administracion: () => `${heading("Administración", "Vista interna de permisos, actividad y evidencias del piloto.")}
    <div class="summary">
      ${card("Personas autorizadas", "<p>Admin · rol simulado de UTEM</p>")}
      ${card("Vistas de esta sesión", `<strong class="figure">${read("views", 0)}</strong>`)}
      ${card("Descargas de informes", "<p>Disponibles cuando se publiquen los archivos.</p>")}
    </div>
    ${card("Crear usuario administrador", `<p>La creación de cuentas aún no está habilitada.</p>
      <form class="admin-user-form">
        <fieldset disabled>
          <legend>Datos del nuevo usuario</legend>
          <div class="admin-user-fields">
            <label>Nombre completo <input type="text" autocomplete="name"></label>
            <label>Correo institucional <input type="email" autocomplete="email"></label>
            <label>Rol <input type="text" value="Administrador"></label>
          </div>
          <button class="button primary" type="button">Crear usuario</button>
        </fieldset>
      </form>`)}
    ${card("Centro de Inteligencia Ignite", `${institution.intelligenceCenter ? link(institution.intelligenceCenter, "Abrir Centro de Inteligencia") : empty("Vínculo institucional pendiente de confirmación.")}
      ${list(products, "", (product) => `<strong>${product.name}</strong> · ${product.intelligenceCenter ? link(product.intelligenceCenter, "Ver seguimiento") : "Vínculo interno pendiente"}`)}`)}
    ${card("Validación para la entrega interna", `<p>Control de prueba en esta sesión. Tras verificar cada bloque, Luis registra la evidencia en Notion.</p>
      <p id="check-progress" aria-live="polite"></p><progress id="check-bar" max="${checklist.length}" value="0"></progress>
      <ul class="item-list checklist">${checklist.map(([title, detail], index) => `<li><label><input type="checkbox" data-check="${index}" ${read("checks", []).includes(index) ? "checked" : ""}><span><strong>Portal · ${title}</strong><small>${detail}</small></span></label></li>`).join("")}</ul>`)}`,
};

if (institution.implementation) {
  const project = institution.implementation;
  const accepted = project.milestones.filter((milestone) => milestone.accepted).length;
  pages.implementacion = () => `${heading(project.archived ? "Histórico de implementación" : project.direct ? "Activación del servicio" : "Implementación", project.scope)}
    ${card("Calendario de reuniones", link(project.calendar, "Abrir calendario"))}
    ${card("Avance por hitos", `<p>${accepted} de ${project.milestones.length} hitos aceptados</p>` + list(project.milestones, "Hitos pendientes.", (item) => `<strong>${item.title} · ${item.status}</strong><p>${item.weeklySummary}</p><p>Siguiente paso · ${item.next}</p><small>Indicador · ${item.indicator}</small>`))}
    ${card("Gantt y evidencias", link(project.gantt, "Consultar Gantt") + list(project.evidence, "Evidencias pendientes.", (item) => link(item.url, item.title)))}`;
}

function read(key, fallback) {
  const stored = sessionStorage.getItem(`${sessionKey}:${key}`);
  return stored == null ? fallback : JSON.parse(stored);
}

function write(key, value) {
  sessionStorage.setItem(`${sessionKey}:${key}`, JSON.stringify(value));
}

function render() {
  if (!read("signedIn", false)) return;
  const [hashRoute] = location.hash.slice(1).split("/");
  const requested = hashRoute === "informe-piloto" ? "informes" : hashRoute;
  const product = products.find(({ id }) => id === requested);
  const route = product || Object.hasOwn(pages, requested) ? requested : "inicio";
  const selected = route;
  const label = groups.flatMap(([, items]) => items).find(([id]) => id === selected)?.[1] ?? product?.name;
  $("#current-label").textContent = label;
  document.title = `${route === "informes" ? reportTitle : label} · UTEM`;
  $("#navigation").innerHTML = groups.map(([group, items]) => `<div class="nav-group"><p>${group}</p>${items.map(([id, name, icon]) =>
    `<a href="#${id}" ${id === selected ? 'aria-current="page"' : ""}><span aria-hidden="true">${icon}</span>${name}</a>`).join("")}</div>`).join("");
  const changed = main.dataset.route !== route;
  if (changed) {
    write("views", read("views", 0) + 1);
    main.innerHTML = product ? productPage(product) : pages[route]();
    main.dataset.route = route;
    if (route === "administracion") updateProgress();
    if (route === "novedades") {
      const feedback = read("feedback", null);
      if (feedback) {
        $("#feedback-form").elements.resource.value = feedback.resource;
        $("#feedback-form").elements.comment.value = feedback.comment;
      }
    }
  }
  if (changed) {
    window.scrollTo(0, 0);
    main.focus({ preventScroll: true });
  }
  toggleMenu(false);
}

function showHelpWidget() {
  if (document.getElementById("freshworks-help-widget")) {
    window.FreshworksWidget("show");
    return;
  }
  window.fwSettings = { widget_id: helpWidgetId };
  if (typeof window.FreshworksWidget !== "function") {
    const queue = [];
    const widget = function () { queue.push(arguments); };
    widget.q = queue;
    window.FreshworksWidget = widget;
  }
  const script = document.createElement("script");
  script.id = "freshworks-help-widget";
  script.src = `https://euc-widget.freshworks.com/widgets/${helpWidgetId}.js`;
  script.async = true;
  script.addEventListener("error", () => script.remove(), { once: true });
  document.head.appendChild(script);
}

function setSession(signedIn) {
  write("signedIn", signedIn);
  $("#login").hidden = signedIn;
  $("#portal").hidden = !signedIn;
  if (signedIn) {
    render();
    showHelpWidget();
  } else if (document.getElementById("freshworks-help-widget")) {
    window.FreshworksWidget("close");
    window.FreshworksWidget("hide");
  }
}

function toggleMenu(open) {
  $("#menu-button").setAttribute("aria-expanded", open);
  $("#sidebar").classList.toggle("open", open);
}

function updateProgress() {
  const count = read("checks", []).length;
  $("#check-progress").textContent = `${count} de ${checklist.length} bloques · ${Math.round(count / checklist.length * 100)}%`;
  $("#check-bar").value = count;
}

$("#login-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const valid = form.elements.user.value.trim().toLowerCase() === "admin" && form.elements.password.value === "root";
  $("#login-error").textContent = valid ? "" : "El usuario o la contraseña de demo no coinciden.";
  if (valid) {
    form.reset();
    setSession(true);
  }
});

$("#logout").addEventListener("click", () => {
  for (const key of ["signedIn", "views", "downloads", "checks", "feedback"]) {
    sessionStorage.removeItem(`${sessionKey}:${key}`);
  }
  main.replaceChildren();
  delete main.dataset.route;
  history.replaceState(null, "", location.pathname + location.search);
  setSession(false);
  document.title = "UTEM · Portal de clientes Ignite";
  $("#login-form").elements.user.focus();
});

$("#menu-button").addEventListener("click", () => toggleMenu(!$("#sidebar").classList.contains("open")));
$(".skip").addEventListener("click", (event) => {
  event.preventDefault();
  main.focus();
});

main.addEventListener("change", (event) => {
  if (!event.target.matches("[data-check]")) return;
  write("checks", [...main.querySelectorAll("[data-check]:checked")].map((item) => Number(item.dataset.check)));
  updateProgress();
});

main.addEventListener("submit", (event) => {
  if (event.target.id === "meeting-form") {
    event.preventDefault();
    const form = event.target;
    const fields = Object.fromEntries(new FormData(form));
    const title = fields.title.trim();
    if (!title) {
      $("#meeting-message").textContent = "Escribe un título para la reunión.";
      form.elements.title.focus();
      return;
    }
    const entries = localMeetings();
    const existing = entries.findIndex((item) => item.id === form.dataset.id);
    const meeting = {
      id: existing === -1 ? crypto.randomUUID() : entries[existing].id,
      date: form.dataset.date,
      title,
      time: fields.time,
      status: Object.hasOwn(meetingStatuses, fields.status) ? fields.status : "scheduled",
      notes: fields.notes.trim(),
      followUp: fields.followUp.trim(),
    };
    if (existing === -1) entries.push(meeting);
    else entries[existing] = meeting;
    try {
      localStorage.setItem(meetingKey, JSON.stringify(entries));
    } catch {
      $("#meeting-message").textContent = "El navegador no pudo guardar la reunión. El formulario conserva los cambios.";
      return;
    }
    $("#calendar-month").innerHTML = calendar();
    $("#meeting-message").textContent = existing === -1 ? "Reunión agregada." : "Reunión actualizada.";
    $("#meeting-date").focus();
    return;
  }
  if (event.target.id !== "feedback-form") return;
  event.preventDefault();
  write("feedback", Object.fromEntries(new FormData(event.target)));
  $("#feedback-status").textContent = "Respuesta guardada en esta sesión de demostración.";
});

main.addEventListener("click", (event) => {
  const posterControl = event.target.closest("[data-club-poster]");
  if (posterControl) {
    const webinar = clubWebinars[Number(posterControl.dataset.clubPoster)];
    const dialog = $("#club-poster");
    const poster = dialog.querySelector("img");
    poster.src = webinar.poster;
    poster.alt = webinar.alt;
    dialog.showModal();
    return;
  }
  const monthControl = event.target.closest("[data-month]");
  if (monthControl) {
    const step = Number(monthControl.dataset.month);
    calendarMonth.setUTCMonth(calendarMonth.getUTCMonth() + step);
    const days = new Date(Date.UTC(calendarMonth.getUTCFullYear(), calendarMonth.getUTCMonth() + 1, 0)).getUTCDate();
    selectedDay = Math.min(selectedDay, days);
    $("#calendar-month").innerHTML = calendar();
    $("#meeting-message").textContent = "";
    $(`[data-month="${step}"]`).focus();
    return;
  }
  const dayControl = event.target.closest("[data-day]");
  if (dayControl) {
    selectedDay = Number(dayControl.dataset.day);
    $("#calendar-month").innerHTML = calendar();
    $("#meeting-message").textContent = "";
    $(`[data-day="${selectedDay}"]`).focus();
    return;
  }
  const editControl = event.target.closest("[data-meeting-edit]");
  if (editControl) {
    const meeting = localMeetings().find((item) => item.id === editControl.dataset.meetingEdit);
    if (meeting) {
      $("#calendar-month").innerHTML = calendar(meeting);
      $("#meeting-message").textContent = "";
      $('#meeting-form input[name="title"]').focus();
    }
    return;
  }
  if (event.target.closest("[data-meeting-cancel]")) {
    $("#calendar-month").innerHTML = calendar();
    $("#meeting-date").focus();
  }
});

window.addEventListener("hashchange", render);
setSession(read("signedIn", false));
