import { roles, canManage } from "../shared/roles.mjs";

const e = (value) => String(value ?? "").replace(/[&<>"']/g, (char) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const number = new Intl.NumberFormat("es-MX");
const shortDate = new Intl.DateTimeFormat("es-MX", { month: "short", day: "numeric", timeZone: "UTC" });
const time = new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Mexico_City" });
const types = { access: "Inicio de sesión", view: "Página vista", click: "Clic" };

function layout(title, content, user = null, active = "") {
  const nav = user ? `<nav aria-label="Monitoreo Ignite">
    <a href="/" ${active === "home" ? 'aria-current="page"' : ""}>Actividad</a>
    ${roles[user.role].manages.length ? `<a href="/usuarios" ${active === "users" ? 'aria-current="page"' : ""}>Usuarios</a>` : ""}
    <form method="post" action="/salir"><button class="button" type="submit">Salir</button></form>
  </nav>` : "";
  return `<!doctype html><html lang="es">
  <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex, nofollow"><title>${e(title)} · Ignite</title><link rel="stylesheet" href="/styles.css">
  </head>
  <body><header class="top"><div class="frame">
    <a href="/" class="brand"><img src="/logo-ignite.png" alt="Ignite"><span>Monitor de clientes</span></a>
    ${nav}
  </div></header><main class="frame">${content}</main>
  <footer class="frame footer"><span>Ignite Online · Uso interno</span>${user ? `<span>${e(user.name)} · ${e(roles[user.role].label)}</span>` : ""}</footer></body></html>`;
}

export function showLogin(message = "") {
  return layout("Iniciar sesión", `<section class="login"><p class="eyebrow">Equipo Ignite</p>
    <h1>Monitor de clientes</h1><p>Ingresa con tu cuenta interna para consultar la actividad de los portales.</p>
    ${message ? `<p class="notice" role="alert">${e(message)}</p>` : ""}
    <form method="post" action="/login" class="fields">
      <label>Usuario o correo <input name="identifier" autocomplete="username" maxlength="254" required></label>
      <label>Contraseña <input name="password" type="password" autocomplete="current-password" maxlength="128" required></label>
      <button class="button primary" type="submit">Iniciar sesión</button>
    </form>
  </section>`);
}

export function showError(text, user) {
  return layout(text, `<div class="page-heading"><h1>${e(text)}</h1></div><a class="button" href="/">Volver al inicio</a>`, user);
}

function table(title, headers, rows, message) {
  return `<section class="block"><h2>${title}</h2>${rows.length ? `<div class="table-scroll"><table>
    <thead><tr>${headers.map((header) => `<th scope="col">${header}</th>`).join("")}</tr></thead>
    <tbody>${rows.map(([first, ...rest]) => `<tr><th scope="row">${e(first)}</th>${rest.map((value) => `<td>${e(value)}</td>`).join("")}</tr>`).join("")}</tbody>
    </table></div>` : `<p class="muted">${message}</p>`}</section>`;
}

function trend(daily) {
  const visible = daily.length > 31 ? Array.from({ length: Math.ceil(daily.length / 3) }, (_, index) => {
    const values = daily.slice(index * 3, index * 3 + 3);
    return { date: values.at(-1).date, click: values.reduce((sum, item) => sum + item.click, 0),
      view: values.reduce((sum, item) => sum + item.view, 0), access: values.reduce((sum, item) => sum + item.access, 0) };
  }) : daily;
  const maximum = Math.max(1, ...visible.flatMap(({ access, view, click }) => [access, view, click]));
  return `<section class="block"><h2>Actividad en el tiempo</h2>
    <p class="muted">${daily.length > 31 ? "Totales en grupos de hasta 3 días (UTC)." : "Totales por día (UTC)."}</p>
    <div class="legend"><span class="access">Inicios de sesión</span><span class="view">Páginas vistas</span><span class="click">Clics</span></div>
    <div class="trend-scroll" aria-hidden="true"><div class="trend" style="--columns:${visible.length}">
      ${visible.map((day, index) => {
        const label = shortDate.format(new Date(`${day.date}T00:00:00Z`));
        return `<div class="trend-column" title="${e(label)}: ${day.access} accesos, ${day.view} vistas, ${day.click} clics"><div class="bars">
          ${["access", "view", "click"].map((type) => `<i class="${type}" style="--height:${day[type] / maximum * 100}%"></i>`).join("")}</div>
          <small>${visible.length <= 8 || index % 5 === 0 ? e(label) : "&nbsp;"}</small></div>`;
      }).join("")}</div></div>
    <details><summary>Ver totales por día</summary><div class="table-scroll"><table>
      <thead><tr><th scope="col">Fecha UTC</th><th scope="col">Accesos</th><th scope="col">Vistas</th><th scope="col">Clics</th></tr></thead>
      <tbody>${daily.map(({ date, access, view, click }) => `<tr><th scope="row">${date}</th><td>${access}</td><td>${view}</td><td>${click}</td></tr>`).join("")}</tbody>
    </table></div></details>
  </section>`;
}

export function showDashboard({ user, clients, client, days, stats }) {
  const nameFor = (id) => Object.hasOwn(client.pages, id) ? client.pages[id] : id;
  const targetFor = (id) => !id ? "—" : id.startsWith("nav:") ? `Ir a ${nameFor(id.slice(4))}` :
    Object.hasOwn(client.targets, id) ? client.targets[id] : id;
  const { totals } = stats;
  return layout("Actividad", `<section class="hero"><p class="eyebrow">Equipo Ignite</p><h1>Actividad de clientes</h1>
    <p>Consulta cómo se usa cada portal y qué secciones o accesos reciben más interacción.</p></section>
    <form method="get" action="/" class="filters">
      <label>Cliente <select name="cliente">${clients.map((item) => `<option value="${e(item.id)}"${item.id === client.id ? " selected" : ""}>${e(item.shortName)}</option>`).join("")}</select></label>
      <label>Periodo <select name="dias">${[7, 30, 90].map((value) => `<option value="${value}"${value === days ? " selected" : ""}>Últimos ${value} días</option>`).join("")}</select></label>
      <button class="button primary" type="submit">Consultar actividad</button>
    </form>
    <div class="page-heading"><h2>${e(client.name)}</h2></div>
    <div class="metrics">
      ${[["Inicios de sesión", totals.access, "Autenticaciones exitosas"], ["Páginas vistas", totals.view, "Páginas autorizadas cargadas"],
        ["Clics", totals.click, "Enlaces y controles medidos"], ["Usuarios únicos", totals.users, "Cuentas con actividad en el periodo"]]
        .map(([label, value, detail]) => `<div class="metric"><span>${label}</span><strong>${number.format(value)}</strong><small>${detail}</small></div>`).join("")}
    </div>
    ${totals.access + totals.view + totals.click ? trend(stats.daily) : '<p class="notice">Todavía no hay actividad para este cliente en el periodo seleccionado.</p>'}
    <div class="columns">
      ${table("Páginas y secciones", ["Sección", "Vistas", "Clics"],
        stats.pages.filter(({ view, click }) => view || click).map(({ page, view, click }) => [nameFor(page), view, click]), "Las vistas y los clics por sección aparecerán aquí.")}
      ${table("Clics por destino", ["Destino", "Desde", "Clics"],
        stats.targets.map(({ page, target, count }) => [targetFor(target), nameFor(page), count]), "Todavía no se han registrado clics en los controles medidos.")}
    </div>
    ${table("Actividad reciente", ["Fecha y hora de México", "Evento", "Sección", "Destino"],
      stats.recent.map(({ timestamp, type, page, target }) => [time.format(new Date(timestamp)), types[type], nameFor(page), targetFor(target)]),
      "Aún no hay eventos que mostrar.")}
  `, user, "home");
}

export function showUsers(user, accounts, message = "") {
  const options = (selected) => roles[user.role].manages.map((role) =>
    `<option value="${role}"${role === selected ? " selected" : ""}>${e(roles[role].label)}</option>`).join("");
  return layout("Usuarios", `<div class="page-heading"><p class="eyebrow">Equipo Ignite</p><h1>Usuarios del monitor</h1>
    <p>Estas cuentas dan acceso al panel interno de Ignite.</p></div>
    ${message ? `<p class="notice" role="status">${e(message)}</p>` : ""}
    <section class="block"><h2>Crear usuario</h2>
      <form class="filters user-form" method="post" action="/usuarios">
        <label>Nombre <input name="name" maxlength="100" required></label>
        <label>Correo <input name="email" type="email" maxlength="254" required></label>
        <label>Contraseña inicial <input name="password" type="password" minlength="12" maxlength="128" autocomplete="new-password" required></label>
        <label>Rol <select name="role">${options("lector")}</select></label>
        <button class="button primary" type="submit">Crear usuario</button>
      </form></section>
    <section class="block"><h2>Personas autorizadas</h2>
      <ul class="users">${accounts.map((account) => `<li><div><strong>${e(account.name)}</strong><p>${e(account.email || account.username)} · ${e(roles[account.role].label)}</p></div>
        ${canManage(user.role, account.role) ? `<form class="filters" method="post" action="/usuarios/rol">
          <input type="hidden" name="id" value="${e(account.id)}"><label>Rol <select name="role" aria-label="Rol de ${e(account.name)}">${options(account.role)}</select></label>
          <button class="button" type="submit">Actualizar rol</button></form>` : ""}</li>`).join("")}</ul>
    </section>`, user, "users");
}
