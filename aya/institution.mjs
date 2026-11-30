export const institution = {
  id: "aya",
  shortName: "AyA",
  name: "Instituto Costarricense de Acueductos y Alcantarillados",
  team: "Centro de Documentación e Información",
  logo: "logo AyA.png",
  region: "es-CR",
  bookingHosts: [
    { name: "Luis Polo", url: "https://calendly.com/luis-polo-igniteonline", activity: "calendly:luis" },
    { name: "Laura Martínez", url: "https://calendly.com/laura-martinez-igniteonline", activity: "calendly:laura" },
  ],
  report: {
    title: "Informe anual AyA 2026",
    period: "1 de enero al 24 de noviembre de 2026",
    chapters: ["portada", "cifras", "renovado", "panel", "uso", "koha", "kohastats", "eds", "odilo", "club", "camino", "ruta", "gracias"],
  },
};

export const products = [
  {
    id: "koha", name: "Catálogo Koha", logo: "koha.png", description: "Catálogo, operación bibliotecaria y métricas.",
    overview: ["koha"], stats: ["kohastats"],
    links: [
      { label: "OPAC", description: "Consulta el catálogo bibliográfico.", url: "https://kohaaya.igniteonline.la/", activity: "koha:opac" },
      { label: "Staff", description: "Acceso para el equipo bibliotecario.", url: "https://admin-aya.igniteonline.la/", staff: true, activity: "koha:staff" },
      { label: "Panel de métricas Koha", description: "Consulta indicadores y analíticas del catálogo.", url: "https://kohaaya.igniteonline.la/metricas/", dashboard: true, activity: "koha:metricas" },
    ],
  },
  {
    id: "repositorio", name: "Repositorio DSpace", logo: "repositorio.png", description: "Producción técnica y colecciones digitales del AyA.",
    overview: ["renovado"], stats: ["panel", "uso"],
    links: [
      { label: "Repositorio institucional", description: "Explora el acervo digital.", url: "https://dspaceaya.igniteonline.la/", activity: "dspace:repositorio" },
      { label: "Panel de métricas DSpace", description: "Revisa el uso del repositorio.", url: "https://dspaceaya.igniteonline.la/estadisticas/", dashboard: true, activity: "dspace:metricas" },
    ],
  },
  {
    id: "eds", name: "Descubrimiento EDS", logo: "EDS.png", description: "Búsqueda en fuentes del AyA y de ciencia abierta.",
    overview: ["eds"], stats: [], links: [],
  },
  {
    id: "odilo", name: "Biblioteca Digital Odilo", logo: "ODILO.jpg", description: "Lectura y experiencias de aprendizaje.",
    overview: ["odilo"], stats: [], links: [],
  },
];

export const navigation = [
  ["index", "Mi institución"], ["calendario", "Mi calendario"], ["productos", "Mis productos"],
  ["estadisticas", "Mis estadísticas"], ["informes", "Mis informes"],
];

export const resources = [
  ["club", "Club de Miembros"], ["manuales", "Manuales"], ["accesos", "Enlaces y accesos"],
  ["novedades", "Novedades y opinión"], ["administracion", "Administración"],
];
