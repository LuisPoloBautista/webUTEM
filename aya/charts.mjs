const months = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov"];

const horizontalSeries = {
  kohaTipo: {
    title: "Porcentaje de ejemplares por tipo de material", unit: " %",
    values: [["Producción Intelectual AyA", 60.9], ["Libros", 26.4], ["Tesis", 5.5], ["CD-ROM y DVD", 3.8], ["Recursos digitales", 2.4]],
  },
  srcRows: {
    title: "Visitas aproximadas por fuente", unit: "",
    values: [["Acceso directo", 6600], ["Navegación dentro del repositorio", 5700], ["Google", 5150], ["Otros sitios", 420], ["Google Scholar", 400]],
  },
  edsRows: {
    title: "Porcentaje de registros consultados por fuente", unit: " %",
    values: [["Repositorio Institucional AyA", 61], ["OAIster · ciencia abierta mundial", 22], ["Complementary Index", 11], ["Academic Search Index", 6]],
  },
  odiloRows: {
    title: "Personas registradas por experiencia", unit: "",
    values: [["Aprendizaje continuo (learnability)", 20], ["Gestión por objetivos · método SMART", 15], ["Mentes Saludables · abierta hasta el 31 de diciembre", 13]],
  },
};

const monthlySeries = {
  dsChart: {
    title: "Visitas y descargas mensuales aproximadas",
    labels: ["Descargas", "Visitas"],
    series: [[2800, 5100, 6000, 5350, 0, 50, 7150, 12200, 1350, 850, 1350], [3150, 5700, 6700, 6200, 0, 200, 9300, 13800, 3800, 3950, 3050]],
  },
  edsChart: {
    title: "Búsquedas mensuales de 2026",
    labels: ["Búsquedas"],
    series: [[0, 1, 1, 2, 6, 6, 0, 1, 6, 6]],
  },
};

const number = new Intl.NumberFormat("es-CR");

function chartValues(title, headings, rows) {
  return `<table><caption>${title}</caption><thead><tr>${headings.map((value) => `<th scope="col">${value}</th>`).join("")}</tr></thead>
    <tbody>${rows.map(([first, ...values]) => `<tr><th scope="row">${first}</th>${values.map((value) => `<td>${value}</td>`).join("")}</tr>`).join("")}</tbody></table>
  `;
}

function valueTable(title, headings, rows) {
  return `<details class="chart-table"><summary>Ver valores</summary><div class="table-scroll">
    ${chartValues(title, headings, rows)}
  </div></details>`;
}

function bars({ title, unit, values }) {
  const maximum = Math.max(...values.map(([, value]) => value), 1);
  return `<div class="horizontal-bars" aria-hidden="true">${values.map(([label, value]) =>
    `<div><span>${label}</span><strong>${number.format(value)}${unit}</strong><i style="--bar:${value / maximum * 100}%"></i></div>`).join("")}</div>
    ${valueTable(title, ["Categoría", "Valor"], values.map(([label, value]) => [label, number.format(value) + unit]))}`;
}

function monthly(id, { title, labels, series }) {
  const maximum = Math.max(...series.flat(), 1);
  const displayMonths = months.slice(0, series[0].length);
  const rows = displayMonths.map((month, index) => [month, ...series.map((values) => number.format(values[index]))]);
  return `<div class="month-chart" aria-label="${title}">${displayMonths.map((month, index) => `<div class="month">
    <div class="month-bars">${series.map((values, column) => {
      const label = `${month} 2026 · ${labels[column]}: ${number.format(values[index])}`;
      return `<button type="button" style="--bar:${values[index] / maximum * 100}%" data-chart-value="${label}" data-chart-output="${id === "dsChart" ? "dsValue" : "edsValue"}" title="${label}" aria-label="${label}"></button>`;
    }).join("")}</div><small>${month}</small></div>`).join("")}</div>${valueTable(title, ["Mes", ...labels], rows)}
    <div class="print-only month-values">${chartValues(title, ["Mes", ...labels], rows)}</div>`;
}

function serviceSummary(html) {
  const abbreviations = ["DS", "PE", "KO", "ED", "OD", "CM"];
  const summary = html.match(/<div class="pie-wrap">[\s\S]*?<figcaption class="pie-core">([\s\S]*?)<\/figcaption>[\s\S]*?<ol class="slices"[^>]*>([\s\S]*?)<\/ol>\s*<\/div>/);
  if (!summary) return html;
  const services = [...summary[2].matchAll(/<li[^>]*>\s*<i><\/i><div><b>(.*?)<\/b><span>(.*?)<\/span><\/div><p><strong>(.*?)<\/strong>(.*?)<\/p><\/li>/gs)];
  if (services.length !== abbreviations.length) throw new Error("El resumen de AyA debe incluir sus seis servicios.");
  return html.replace(summary[0], () => `<div class="service-summary" data-service-summary aria-label="Servicios del AyA en 2026">
    <figure class="service-figure">
      <div class="service-donut" role="group" aria-label="Seis servicios de igual peso visual">
        ${abbreviations.map((label, index) => `<button class="service-sector service-${index}" type="button" data-service="${index}"
          aria-pressed="false" aria-labelledby="service-title-${index}"><span aria-hidden="true">${label}</span></button>`).join("")}
        <div class="service-purpose">${summary[1]}</div>
      </div>
      <figcaption class="service-hint">Selecciona un segmento o un servicio para resaltarlo.</figcaption>
    </figure>
    <ol class="service-list">${services.map(([, title, detail, value, context], index) => `<li>
      <button class="service-row service-${index}" type="button" data-service="${index}" aria-pressed="false">
        <span class="service-description"><strong id="service-title-${index}">${title}</strong><span>${detail}</span></span>
        <span class="service-value"><strong>${value}</strong><span>${context}</span></span>
      </button>
    </li>`).join("")}</ol>
  </div>`);
}

export function hydrateCharts(html) {
  for (const [id, series] of Object.entries(horizontalSeries)) {
    html = html.replace(new RegExp(`<div[^>]* id="${id}"[^>]*></div>`), () => bars(series));
  }
  for (const [id, series] of Object.entries(monthlySeries)) {
    html = html.replace(new RegExp(`<div[^>]* id="${id}"[^>]*></div>`), () => monthly(id, series));
  }
  return serviceSummary(html);
}
