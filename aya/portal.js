import { mountCalendar } from "./calendar.js";
import { trackActivity } from "./activity.js";

trackActivity(document.querySelector("main")?.dataset.page);

const calendar = document.querySelector("#calendar");
if (calendar) mountCalendar(calendar, document.body.dataset.institution, document.documentElement.lang);

const highlights = document.querySelectorAll([
  "#koha .kdone article", "#koha .shot", "#kohastats .panelbox", "#kohastats .reads article",
  "#renovado .acro li", "#renovado .shot", "#panel .datos li", "#uso .panelbox", "#uso .reads article",
  "#eds .cards .card", "#eds .panelbox", "#odilo .cards .card", "#odilo .panelbox",
].join(", "));
if (highlights.length && "IntersectionObserver" in window) {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("is-floating");
      observer.unobserve(entry.target);
    }
  }, { threshold: .2 });
  highlights.forEach((item) => observer.observe(item));
}

for (const host of document.querySelectorAll("[data-booking-url]")) {
  host.addEventListener("toggle", () => {
    const holder = host.querySelector(".booking-frame");
    if (!host.open || holder.childElementCount) return;
    const iframe = document.createElement("iframe");
    iframe.src = host.dataset.bookingUrl;
    iframe.title = `Calendly · ${host.dataset.bookingName}`;
    iframe.referrerPolicy = "no-referrer";
    holder.append(iframe);
  });
}

const routeMap = document.querySelector(".route-map");
if (routeMap) {
  const host = routeMap.closest("#ruta");
  const get = (id) => host.querySelector(`#${id}`);
  const panel = { semester: get("nSem"), title: get("nTitle"), text: get("nText"), links: get("nLinks") };
  const original = { semester: panel.semester.textContent, title: panel.title.textContent, text: panel.text.textContent };
  const entries = new Map(Array.from(host.querySelectorAll("[data-route-entry]"), (entry) => [entry.dataset.routeEntry, entry]));
  const nodes = Array.from(routeMap.querySelectorAll("[data-route-node]"));
  const edges = Array.from(routeMap.querySelectorAll(".route-edge"));
  routeMap.addEventListener("click", (event) => {
    const button = event.target.closest("[data-route-node]");
    if (!button) return;
    const id = button.dataset.routeNode;
    const entry = entries.get(id);
    panel.semester.textContent = entry?.querySelector("summary small").textContent ?? original.semester;
    panel.title.textContent = entry?.querySelector("summary strong").textContent ?? original.title;
    panel.text.textContent = entry?.querySelector("p").textContent ?? original.text;
    panel.links.replaceChildren(...(entry ? [entry.querySelector(".related").cloneNode(true)] : []));
    for (const node of nodes) {
      node.setAttribute("aria-pressed", String(node === button));
    }
    for (const edge of edges) {
      edge.classList.toggle("is-highlighted", id !== "centro" && (edge.dataset.from === id || edge.dataset.to === id));
    }
  });
}

const header = document.querySelector(".site-header");
const navigation = document.querySelector("#main-navigation");
const menuToggle = header.querySelector(".menu-toggle");
header.dataset.menuReady = "";
const openGroups = () => navigation.querySelectorAll(".nav-group[open]");

function closeMenu() {
  menuToggle.setAttribute("aria-expanded", "false");
  openGroups().forEach((group) => { group.open = false; });
}

menuToggle.addEventListener("click", () => {
  if (menuToggle.getAttribute("aria-expanded") === "true") closeMenu();
  else menuToggle.setAttribute("aria-expanded", "true");
});

document.addEventListener("click", (event) => {
  const item = event.target.closest("[data-service]");
  if (item) {
    const summary = item.closest("[data-service-summary]");
    const selected = item.getAttribute("aria-pressed") === "true" ? null : item.dataset.service;
    summary.classList.toggle("has-selection", selected !== null);
    for (const control of summary.querySelectorAll("[data-service]")) {
      control.setAttribute("aria-pressed", String(control.dataset.service === selected));
    }
  }
  const bar = event.target.closest("[data-chart-value]");
  if (bar) {
    document.getElementById(bar.dataset.chartOutput).textContent = bar.dataset.chartValue;
  }
  const poster = event.target.closest(".club-card button")?.querySelector("img");
  if (poster) {
    const dialog = document.querySelector(".club-poster");
    const enlarged = dialog.querySelector("img");
    enlarged.src = poster.src;
    enlarged.alt = poster.alt;
    dialog.showModal();
  }
  if (event.target.closest("[data-print]")) window.print();

  if (!header.contains(event.target) || event.target.closest("#main-navigation a")) closeMenu();
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || !header.contains(event.target) || document.querySelector("dialog[open]")) return;
  const open = openGroups()[0];
  if (open) {
    open.open = false;
    open.querySelector("summary").focus();
  } else if (menuToggle.getAttribute("aria-expanded") === "true") {
    closeMenu();
    menuToggle.focus();
  }
});
