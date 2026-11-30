import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const referenceDirectory = new URL("ejemplo/", root);
const filename = (await readdir(referenceDirectory)).find((name) => name.startsWith("Informe 2026") && name.endsWith(".html"));
if (!filename) throw new Error("No se encontró el informe de referencia de AyA.");
const source = await readFile(new URL(encodeURIComponent(filename), referenceDirectory), "utf8");
const contentDirectory = new URL("content/", import.meta.url);
const assetsDirectory = new URL("assets/", import.meta.url);
await mkdir(contentDirectory, { recursive: true });
await mkdir(assetsDirectory, { recursive: true });

const sections = ["portada", "cifras", "renovado", "panel", "uso", "koha", "kohastats", "eds", "odilo", "club", "camino", "ruta", "gracias"];
const posterFiles = ["club-liderazgo.jpg", "club-datos.jpg", "club-bibliometria.jpg"];
const screenshots = { renovado: "repositorio-aya.jpg", koha: "metricas-koha-aya.jpg" };

function clean(html) {
  return html.replace(/\r\n/g, "\n").replace(/\sstyle="[^"]*"/g, "");
}

for (const id of sections) {
  const original = source.match(new RegExp(`<section id="${id}"[^>]*>[\\s\\S]*?<\\/section>`))?.[0];
  if (!original) throw new Error(`Falta el apartado ${id}.`);
  let html = clean(original);
  if (screenshots[id]) {
    const shot = html.match(/data:image\/(jpeg|png);base64,([A-Za-z0-9+/=]+)/);
    if (!shot) throw new Error(`Falta la captura de ${id}.`);
    const name = screenshots[id].replace(/\.jpg$/, shot[1] === "png" ? ".png" : ".jpg");
    await writeFile(new URL(name, assetsDirectory), Buffer.from(shot[2], "base64"));
    html = html.replace(shot[0], `{{asset}}/${name}`);
  }
  if (id === "club") {
    let posterIndex = 0;
    html = html.replace(/data:image\/jpeg;base64,[A-Za-z0-9+/=]+/g, () => `{{shared}}/${posterFiles[posterIndex++]}`);
    if (posterIndex !== posterFiles.length) throw new Error("No coinciden los afiches del Club.");
  }
  if (id === "cifras") {
    html = html.replace(/<svg[^>]*id="pieSvg"[^>]*><\/svg>/, "")
      .replace(/<p class="hint">.*?<\/p>/, "");
  }
  if (id === "ruta") {
    html = html.replace(/<svg class="net"[\s\S]*?<\/svg>/, "{{route}}")
      .replace(/Toque cada nodo para ver qué haremos y con qué se conecta/, "Abre una iniciativa para ver qué se propone y con qué se conecta.");
  }
  if (id === "portada") {
    html = html.replace(/<br>/g, " ")
      .replace(/\n[ \t]*<ul class="cover-products"[^>]*>[\s\S]*?<\/ul>/, "")
      .replace(/\n[ \t]*<div class="actions">[\s\S]*?<\/div>/, "");
  }
  await writeFile(new URL(`${id}.html`, contentDirectory), html + "\n");
}

const sources = source.match(/<details class="method">[\s\S]*?<\/details>/)?.[0];
if (!sources) throw new Error("Falta la metodología del informe.");
await writeFile(new URL("fuentes.html", contentDirectory), clean(sources) + "\n");

const initiativesBlock = source.match(/const nodes=\[([\s\S]*?)\];/)?.[1] ?? "";
const initiatives = [...initiativesBlock.matchAll(/\{k:'([^']+)',.*?sem:'([^']+)',t:'([^']+)',d:'([^']+)',c:\[([^\]]*)\]\}/g)]
  .map(([, id, semester, title, description, related]) => ({
    id, semester, title, description, related: [...related.matchAll(/'([^']+)'/g)].map(([, key]) => key),
  }));
if (initiatives.length !== 9) throw new Error("No se encontraron todas las iniciativas de la Ruta 2027.");
await writeFile(new URL("ruta.json", contentDirectory), JSON.stringify(initiatives, null, 2) + "\n");
