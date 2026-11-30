import { copyFile, mkdir } from "node:fs/promises";

const files = [
  "index.html",
  "styles.css",
  "script.js",
  "portal-data.js",
  "img/Utem.jpg",
  "img/logo ignite.png",
  "img/koha.png",
  "img/repositorio.png",
  "img/sibutem.png",
  "img/myloft.png",
  "img/club-liderazgo.jpg",
  "img/club-datos.jpg",
  "img/club-bibliometria.jpg",
];

await mkdir(new URL("./dist/img/", import.meta.url), { recursive: true });
for (const file of files) {
  await copyFile(new URL(file, import.meta.url), new URL(`dist/${file}`, import.meta.url));
}
console.log("Portal generado en dist/");
