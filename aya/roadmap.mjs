const center = [50, 47];
const spots = {
  meta:  { point: [50, 12], label: "Salud de metadatos", icon: "✓", phase: "s1" },
  koha:  { point: [76, 19], label: "DSpace ↔ Koha", icon: "⇄", phase: "s1" },
  eds:   { point: [88, 38], label: "EDS más visible", icon: "⌕", phase: "s1" },
  panel: { point: [82, 63], label: "Panel unificado", icon: "▦", phase: "s2" },
  std:   { point: [64, 82], label: "Estándares", icon: "≡", phase: "s2" },
  cris:  { point: [34, 82], label: "Hacia CRIS", icon: "✦", phase: "s2" },
  sitio: { point: [17, 63], label: "Su espacio Ignite", icon: "▥", phase: "sa" },
  club:  { point: [12, 38], label: "Club de Miembros", icon: "♥", phase: "sa" },
  carga: { point: [24, 19], label: "Acompañamiento en la carga", icon: "↑", phase: "sa" },
};

function connection(from, to, a, b, dotted = false) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const angle = Math.atan2(dy, dx) * 180 / Math.PI;
  const length = Math.hypot(dx, dy);
  return `<span class="route-edge${dotted ? " route-edge-related" : ""}" data-from="${from}" data-to="${to}"
    style="--x:${a[0]}%;--y:${a[1]}%;--length:${length}%;--angle:${angle}deg"></span>`;
}

export function renderRoadmap(initiatives, list, escape) {
  const seen = new Set();
  const titles = new Map(initiatives.map(({ id, title }) => [id, title]));
  const relations = [];
  for (const initiative of initiatives) {
    for (const related of initiative.related) {
      const key = [initiative.id, related].sort().join(":");
      if (seen.has(key)) continue;
      seen.add(key);
      relations.push(connection(initiative.id, related, spots[initiative.id].point, spots[related].point, true));
    }
  }
  return `<div class="route-map" role="group" aria-label="Mapa de iniciativas AyA 2027">
    <div class="route-edges" aria-hidden="true">${relations.join("")}
      ${initiatives.map(({ id }) => connection("centro", id, center, spots[id].point)).join("")}
    </div>
    <button class="route-core" type="button" data-route-node="centro" aria-controls="nTitle nText nLinks" aria-pressed="true"
      style="--x:${center[0]}%;--y:${center[1]}%">Conocimiento AyA conectado</button>
    ${initiatives.map(({ id, title }) => {
      const { point, label, icon, phase } = spots[id];
      return `<button class="route-node ${phase}${point[1] < center[1] ? " label-above" : ""}" type="button" data-route-node="${id}"
        aria-label="${escape(title)}" aria-controls="nTitle nText nLinks" aria-pressed="false" style="--x:${point[0]}%;--y:${point[1]}%">
        <span class="node-icon" aria-hidden="true">${icon}</span><span class="node-label" aria-hidden="true">${label}</span>
      </button>`;
    }).join("")}
  </div>
  <details class="route-list"><summary>Ver todas las iniciativas en lista</summary>${list}</details>
  <div class="print-only route-print-list"><h3>Iniciativas y conexiones</h3><ol>${initiatives.map((initiative) => `<li>
    <p class="route-print-phase">${escape(initiative.semester)}</p><h4>${escape(initiative.title)}</h4>
    <p>${escape(initiative.description)}</p>
    <p class="related"><strong>Conecta con:</strong> ${initiative.related.map((id) => escape(titles.get(id))).join(" · ")}</p>
  </li>`).join("")}</ol></div>`;
}
