import { copyFile, mkdir, readFile, readdir } from "node:fs/promises";
import { institution, navigation, products, resources } from "./institution.mjs";
import { hydrateCharts } from "./charts.mjs";
import { renderRoadmap } from "./roadmap.mjs";
import { canManage, canView, roles } from "./access.mjs";

const source = new URL("./", import.meta.url);
export const publicDirectory = new URL("../dist-aya/public/", source);
const imagePath = "assets";
const productRoutes = products.map(({ id, name }) => [id, name]);
const submenus = {
  productos: [["productos", "Todos los productos"], ...productRoutes],
  estadisticas: [
    ["estadisticas", "Paneles de métricas"],
    ["", "Estadísticas DSpace", "estadisticas.html#panel"],
    ["", "Estadísticas Koha", "estadisticas.html#kohastats"],
    ["", "Estadísticas EDS", "estadisticas.html#eds"],
    ["", "Estadísticas Odilo", "estadisticas.html#odilo"],
  ],
  informes: [["informes", "Todos los informes"], ["informe-2026", institution.report.title]],
  recursos: resources,
};
const reportIds = [...institution.report.chapters, "fuentes"];
const fragments = Object.fromEntries(await Promise.all(reportIds.map(async (id) =>
  [id, await readFile(new URL(`content/${id}.html`, source), "utf8")])));
const initiatives = JSON.parse(await readFile(new URL("content/ruta.json", source), "utf8"));

const e = (value) => String(value).replace(/[&<>"']/g, (char) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const asset = (file) => `${imagePath}/${encodeURIComponent(file)}`;
const pageUrl = (id) => `${id}.html`;
const button = (url, label, options = {}) =>
  `<a class="button${options.primary ? " primary" : ""}" href="${e(url)}"${options.external ? ' target="_blank" rel="noopener noreferrer"' : ""}${options.activity ? ` data-activity="${e(options.activity)}"` : ""}>${e(label)} <span class="button-arrow" aria-hidden="true">→</span></a>`;
const heading = (title, detail = "") => `<div class="page-head"><h1>${e(title)}</h1>${detail ? `<p>${e(detail)}</p>` : ""}</div>`;
const section = (title, body) => `<section class="block"><h2>${e(title)}</h2>${body}</section>`;
const band = (title, body) => `<section class="interface-section"><h2>${e(title)}</h2>${body}</section>`;
const note = (text) => `<p class="pending">${e(text)}</p>`;
const calendarContent = `<div id="calendar"><p class="pending">Abre el calendario con JavaScript activado.</p></div>
  <div class="booking">
    <h2>Agendar con Ignite</h2>
    <p>Selecciona con quién quieres reunirte para ver sus horarios disponibles.</p>
    ${institution.bookingHosts.map(({ name, url, activity }) => `<details class="booking-host" name="booking-host" data-booking-url="${e(url)}" data-booking-name="${e(name)}" data-activity="${e(activity)}">
      <summary>Agendar con ${e(name)}</summary>
      <div class="booking-frame"></div>
      ${button(url, "Abrir en Calendly", { external: true })}
    </details>`).join("")}
  </div>`;

function animatedName(name) {
  let position = 0;
  const words = name.split(" ").map((word) => `<span class="name-word">${Array.from(word, (letter) =>
    `<span class="name-letter" style="--letter:${position++}">${e(letter)}</span>`).join("")}</span>`);
  return `<h1 class="institution-name" aria-label="${e(name)}"><span aria-hidden="true">${words.join(" ")}</span></h1>`;
}

function navLink([id, label, href = pageUrl(id)], current) {
  return `<a href="${e(href)}"${id === current ? ' aria-current="page"' : ""}>${e(label)}</a>`;
}

function mainNavigation(current, role) {
  return [...navigation, ["recursos", "Recursos"]].filter(([id]) => canView(role, id)).map(([id, label]) => {
    if (!submenus[id]) return navLink([id, label], current);
    const children = submenus[id].filter(([route]) => !route || canView(role, route));
    if (!children.length) return "";
    const active = children.some(([route]) => route === current);
    return `<details class="nav-group" name="aya-navigation"${active ? ' data-active' : ""}>
      <summary>${e(label)}</summary>
      <div class="submenu">${children.map((child) => navLink(child, current)).join("")}</div>
    </details>`;
  }).join("");
}

function layout(id, title, body, user = null) {
  return `<!doctype html>
<html lang="${e(institution.region)}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex, nofollow">
  <meta name="theme-color" content="#605be5">
  <title>${e(title)} · ${e(institution.shortName)} · Ignite</title>
  <link rel="icon" href="${asset(institution.logo)}">
  <link rel="stylesheet" href="styles.css">
  ${id === "informe-2026" ? '<link rel="stylesheet" href="report-print.css" media="print">' : ""}
  ${user ? '<script src="portal.js" type="module"></script>' : ""}
</head>
<body data-institution="${e(institution.id)}">
  <a class="skip" href="#contenido">Saltar al contenido</a>
  <header class="site-header">
    <div class="frame masthead">
      <a class="brand" href="index.html" aria-label="Ignite · Mi institución"><img src="${asset("logo ignite.png")}" alt="Ignite"></a>
      <div class="header-actions">
        <a class="client-mark" href="index.html"><span>${e(institution.team)}</span><img src="${asset(institution.logo)}" alt="${e(institution.shortName)}"></a>
        ${user ? `<form method="post" action="/salir" class="signout">
          <small>${e(user.name)} · ${e(roles[user.role].label)}</small><button class="button" type="submit">Salir</button>
        </form><button class="button menu-toggle" type="button" aria-expanded="false" aria-controls="main-navigation">Menú</button>` : ""}
      </div>
    </div>
    ${user ? `<nav id="main-navigation" class="frame primary-nav" aria-label="Menú principal">${mainNavigation(id, user.role)}</nav>` : ""}
  </header>
  <main id="contenido" class="frame" data-page="${e(id)}" tabindex="-1">${body}</main>
  <footer class="frame site-footer"><span>Ignite Online</span><span>${e(institution.name)}</span></footer>
</body>
</html>`;
}

function initiativeList() {
  const titles = Object.fromEntries(initiatives.map(({ id, title }) => [id, title]));
  return `<div class="initiatives">${initiatives.map((item) => `<details data-route-entry="${e(item.id)}"><summary><strong>${e(item.title)}</strong><small>${e(item.semester)}</small></summary>
    <p>${e(item.description)}</p><p class="related"><strong>Conecta con</strong> ${item.related.map((id) => e(titles[id])).join(" · ")}</p></details>`).join("")}</div>`;
}

function chapters(ids, { annual = false } = {}) {
  const repository = products.find(({ id }) => id === "repositorio");
  const repositoryDashboard = repository?.links.find(({ dashboard }) => dashboard);
  const koha = products.find(({ id }) => id === "koha");
  const kohaActions = {
    koha: { tool: koha?.links.find(({ label }) => label === "OPAC"), label: "Visitar OPAC" },
    kohastats: { tool: koha?.links.find(({ dashboard }) => dashboard), label: "Abrir panel de métricas" },
  };
  return ids.map((id) => {
    let html = fragments[id].replaceAll("{{asset}}", imagePath).replaceAll("{{shared}}", imagePath);
    if (id === "ruta") {
      html = html.replace("{{route}}", () => annual ? renderRoadmap(initiatives, initiativeList(), e) : initiativeList());
      if (annual) {
        html = html.replace("Abre una iniciativa para ver qué se propone y con qué se conecta.",
          "Selecciona un nodo para ver qué se propone y con qué se conecta.");
        html = html.replace(/(<aside class="netinfo"[\s\S]*?<h3 id="nTitle">)([\s\S]*?)<\/h3>\s*<p id="nText">([\s\S]*?)<\/p>([\s\S]*?<\/aside>)/,
          (original, _start, title, summary) => `${original}<aside class="print-only route-print-summary"><h3>${title}</h3><p>${summary}</p></aside>`);
      }
    }
    if (id === "renovado" && repository?.links[0]) {
      html = html.replace('href="https://dspaceaya.igniteonline.la/home"', `href="${e(repository.links[0].url)}" data-activity="${e(repository.links[0].activity)}"`);
    }
    if (id === "panel" && repositoryDashboard) {
      html = html.replace('href="https://dspaceaya.igniteonline.la/estadisticas/"', `href="${e(repositoryDashboard.url)}" data-activity="${e(repositoryDashboard.activity)}"`);
    }
    const action = kohaActions[id];
    if (action?.tool) {
      html = html.replace("</h2>", () => `</h2>${button(action.tool.url, action.label, { primary: true, external: true, activity: action.tool.activity })}`);
    }
    if (id === "portada" && annual) {
      html = html.replace('<section id="portada" class="cover">', `<section id="portada" class="cover">
        <div class="print-only print-brand-row">
          <img src="${asset("logo ignite.png")}" alt="Ignite">
          <img src="${asset(institution.logo)}" alt="${e(institution.shortName)}">
        </div>`).replace("</section>", `<img class="cover-mark" src="${asset(institution.logo)}" alt="${e(institution.shortName)}"></section>`);
    }
    return hydrateCharts(html);
  }).join("\n");
}

function productCards(items) {
  return `<ul class="feature-cards">${items.map((product) => `<li class="feature-card">
    ${product.logo ? `<img class="product-logo" src="${asset(product.logo)}" alt="">` : `<span class="product-icon" aria-hidden="true">${e(product.initials)}</span>`}
    <div><h3>${e(product.name)}</h3><p>${e(product.description)}</p></div>
    ${button(pageUrl(product.id), "Ver producto")}
  </li>`).join("")}</ul>`;
}

function toolLinks(links, showCards = false) {
  const listClass = showCards ? "feature-cards" : "interface-list tool-list";
  return links.length ? `<ul class="${listClass}">${links.map(({ label, description, url, activity }) => `<li${showCards ? ' class="feature-card"' : ""}>
    <div><h3>${e(label)}</h3><p>${e(description)}</p></div>${button(url, `Abrir ${label}`, { external: true, activity })}
  </li>`).join("")}</ul>` : note("El enlace de acceso está pendiente de confirmación.");
}

const dashLinks = products.flatMap(({ links }) => links.filter(({ dashboard }) => dashboard));
const visibleTools = (links, role) => links.filter(({ dashboard, staff }) => (!dashboard && !staff) || canView(role, "estadisticas"));
const report = institution.report;
const pages = [
  ["index", "Mi institución", ({ user }) => `<section class="institution-hero"><div>
    <p class="eyebrow">Mi institución</p>${animatedName(institution.name)}<p>${e(institution.team)} · CEDI</p>
    <div class="actions">${button(pageUrl("productos"), "Ver mis productos", { primary: true })}${canView(user.role, "informe-2026") ? button(pageUrl("informe-2026"), "Ver informe 2026") : ""}</div>
    </div><img src="${asset(institution.logo)}" alt="${e(institution.shortName)}"></section>
    ${band("Mis productos", productCards(products))}
    ${canView(user.role, "estadisticas") ? band("Paneles de estadísticas", toolLinks(dashLinks, true)) : ""}
    ${canView(user.role, "calendario") ? band("Mi calendario", calendarContent) : ""}`],
  ["calendario", "Mi calendario", heading("Mi calendario", "Selecciona una fecha para consultar reuniones, notas y próximos pasos.") +
    `<section class="interface-section">${calendarContent}</section>`],
  ["productos", "Mis productos", heading("Mis productos", "Plataformas y herramientas de trabajo del AyA.") + productCards(products)],
  ...products.map((product) => [product.id, product.name, ({ user }) => {
    const stats = canView(user.role, "estadisticas");
    const content = stats ? [...product.overview, ...product.stats] : [];
    return heading(product.name, product.description) +
      band("Accesos del producto", toolLinks(visibleTools(product.links, user.role), true)) +
      `<div class="report-content">${chapters(content)}</div>`;
  }]),
  ["estadisticas", "Mis estadísticas", heading("Mis estadísticas", "Accede a los paneles del AyA y revisa el corte del informe 2026.") +
    band("Paneles de métricas", toolLinks(dashLinks, true)) + band("Corte 2026 por producto", `<div class="actions">${[
      ["panel", "DSpace"], ["kohastats", "Koha"], ["eds", "EDS"], ["odilo", "Odilo"],
    ].map(([id, label]) => button(`informe-2026.html#${id}`, label)).join("")}</div>`) +
    `<div class="report-content">${chapters(["cifras", "panel", "uso", "kohastats", "eds", "odilo", "fuentes"])}</div>`],
  ["informes", "Mis informes", heading("Mis informes", "Informes institucionales del AyA.") + section(report.title,
    `<p>${e(report.period)}</p>${button(pageUrl("informe-2026"), "Abrir informe", { primary: true })}`)],
  ["informe-2026", report.title, `<div class="actions">${button(pageUrl("informes"), "Mis informes")}<button class="button" type="button" data-print>Imprimir / guardar PDF</button></div>
    <article class="report-content">${chapters(report.chapters, { annual: true })}</article>`],
  ["plan", "Mi plan de trabajo", heading("Mi plan de trabajo", "Hoja de ruta 2026–2028 del AyA y propuestas para 2027.") +
    `<div class="report-content">${chapters(["camino", "ruta"])}</div>`],
  ["club", "Club de Miembros", heading("Club de Miembros") + `<div class="report-content">${chapters(["club"])}</div>` +
    section("Próximos eventos", note("Fechas por anunciar."))],
  ["manuales", "Manuales", ({ user }) => heading("Manuales por producto") + section("Materiales",
    '<p>El informe AyA menciona un manual de procedimientos y una guía general de Odilo.</p>' + (canView(user.role, "informes") ? button("informe-2026.html#odilo", "Ver la referencia de Odilo") : "") + note("Archivos pendientes de incorporación."))],
  ["accesos", "Enlaces y accesos", ({ user }) => heading("Enlaces y accesos") + products.filter(({ links }) => links.length)
    .map(({ name, links }) => band(name, toolLinks(visibleTools(links, user.role)))).join("")],
  ["novedades", "Novedades y opinión", heading("Novedades y opinión") + section("Actualizaciones de 2026",
    '<div class="actions">' + button("informe-2026.html#renovado", "Renovación de DSpace") + button("informe-2026.html#koha", "Actualización de Koha") + button("informe-2026.html#odilo", "Experiencias de Odilo") + '</div>') +
    section("Retroalimentación", note("Canal institucional pendiente de confirmación."))],
  ["administracion", "Administración", adminPage],
];

function adminPage({ user, accounts, message }) {
  const options = (selected) => roles[user.role].manages.map((role) =>
    `<option value="${role}"${role === selected ? " selected" : ""}>${e(roles[role].label)}</option>`).join("");
  return heading("Administración", "Usuarios y permisos de esta institución.") +
    (message ? `<p class="pending" role="status">${e(message)}</p>` : "") +
    band("Crear usuario", `<form method="post" action="/usuarios" class="account-form">
      <label>Nombre completo <input name="name" autocomplete="off" maxlength="100" required></label>
      <label>Correo institucional <input name="email" type="email" autocomplete="off" maxlength="254" required></label>
      <label>Contraseña inicial <input name="password" type="password" autocomplete="new-password" minlength="12" maxlength="128" required></label>
      <label>Rol <select name="role">${options("lector")}</select></label>
      <div class="actions"><button class="button primary" type="submit">Crear usuario</button></div>
    </form>`) +
    band("Personas autorizadas", `<ul class="interface-list tool-list">${accounts.map((account) => `<li>
      <div><h3>${e(account.name)}</h3><p>${e(account.email || account.username)} · ${e(roles[account.role].label)}</p></div>
      ${canManage(user.role, account.role) ? `<form class="role-form" method="post" action="/usuarios/rol">
        <input type="hidden" name="id" value="${e(account.id)}">
        <label>Rol <select name="role" aria-label="Rol de ${e(account.name)}">${options(account.role)}</select></label>
        <button class="button" type="submit">Actualizar rol</button>
      </form>` : ""}
    </li>`).join("")}</ul>`);
}

const pageMap = new Map(pages.map(([id, title, body]) => [id, { title, body }]));
export const hasPage = (id) => pageMap.has(id);
export function renderPage(id, context) {
  const { title, body } = pageMap.get(id);
  return layout(id, title, typeof body === "function" ? body(context) : body, context.user);
}
export function renderLogin(message = "") {
  return layout("login", "Iniciar sesión", `<section class="login-panel">
    <p class="eyebrow">${e(institution.shortName)} · Portal institucional</p><h1>Iniciar sesión</h1>
    <form method="post" action="/login" class="login-form">
      <label>Correo o usuario <input name="identifier" autocomplete="username" maxlength="254" required></label>
      <label>Contraseña <input name="password" type="password" autocomplete="current-password" maxlength="128" required></label>
      <button class="button primary" type="submit">Entrar al portal</button>
    </form>
    ${message ? `<p class="pending" role="alert">${e(message)}</p>` : ""}
  </section>`);
}
export function renderError(title, user) {
  return layout("error", title, heading(title) + button("/", "Volver a Mi institución"), user);
}

await mkdir(new URL("assets/", publicDirectory), { recursive: true });
for (const file of ["styles.css", "report-print.css", "portal.js", "calendar.js"]) await copyFile(new URL(file, source), new URL(file, publicDirectory));
await copyFile(new URL("../shared/activity.js", source), new URL("activity.js", publicDirectory));
const sharedAssets = [institution.logo, "logo ignite.png", "club-liderazgo.jpg", "club-datos.jpg", "club-bibliometria.jpg",
  ...products.map(({ logo }) => logo).filter(Boolean)];
for (const file of sharedAssets) {
  await copyFile(new URL(`../img/${encodeURIComponent(file)}`, source), new URL(asset(file), publicDirectory));
}
for (const file of await readdir(new URL("assets/", source))) {
  await copyFile(new URL(`assets/${encodeURIComponent(file)}`, source), new URL(asset(file), publicDirectory));
}
console.log(`Recursos del portal ${institution.shortName} preparados en dist-aya/public/.`);
