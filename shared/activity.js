export function trackActivity(page) {
  if (!page) return;
  document.addEventListener("click", (event) => {
    const control = event.target instanceof Element ? event.target.closest("a[href], button, summary") : null;
    if (!control) return;
    let target = control.dataset.activity ?? control.closest("[data-booking-url]")?.dataset.activity;
    if (!target && control instanceof HTMLAnchorElement) {
      const url = new URL(control.href, location.href);
      if (url.origin !== location.origin) return;
      const slug = url.pathname === "/" ? "index" : url.pathname.match(/^\/([a-z0-9-]+)\.html$/)?.[1];
      const section = url.hash.slice(1);
      if (section && /^[a-z0-9-]{1,35}$/.test(section) && section !== "contenido") target = `section:${section}`;
      else if (slug && !section) target = `nav:${slug}`;
    }
    if (!target) {
      if (control.hasAttribute("data-print")) target = "report:print";
      else if (control.closest(".club-card")) target = "report:poster";
      else if (control.hasAttribute("data-route-node")) target = "report:roadmap";
      else if (control.hasAttribute("data-service")) target = "report:service";
      else if (control.dataset.chartOutput) target = `chart:${control.dataset.chartOutput}`;
      else if (control.hasAttribute("data-edit")) target = "calendar:edit";
      else if (control.hasAttribute("data-day")) target = "calendar:day";
      else if (control.hasAttribute("data-month")) target = "calendar:month";
      else if (control.hasAttribute("data-import")) target = "calendar:import";
      else if (control.matches('[type="submit"]') && control.closest(".calendar-form")) target = "calendar:save";
    }
    if (!target) return;
    const body = new URLSearchParams({ page, target });
    if (!navigator.sendBeacon?.("/api/actividad", body)) {
      fetch("/api/actividad", { method: "POST", body, keepalive: true }).catch(() => {});
    }
  }, { capture: true });
}
