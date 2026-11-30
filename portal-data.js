export const institution = {
  id: "utem",
  name: "Biblioteca UTEM",
  fullName: "Universidad Tecnológica Metropolitana",
  emailSupport: null,
  serviceDesk: null,
  club: null,
  intelligenceCenter: null,
  implementation: null,
  sessions: [],
  quarterlyHistory: [],
  updates: [],
};

export const publicProducts = [
  { id: "koha", name: "Koha", logo: "img/koha.png", url: "https://catalogobiblioteca.utem.cl" },
  { id: "dspace-1", name: "Repositorio", logo: "img/repositorio.png", url: "https://repositorio.utem.cl/" },
  { id: "dspace-2", name: "SIBUTEM", logo: "img/sibutem.png", url: "https://sibutemdig.utem.cl/" },
  { id: "myloft", name: "MyLOFT", logo: "img/myloft.png", url: "https://app.myloft.xyz/user/login?institute=cmb9du6jb0iwedqmfira0pzgk" },
];

export const clubWebinars = [
  {
    title: "Liderazgo auténtico",
    theme: "Fortalezas",
    speaker: "12 feb · Juan Carlos Flores",
    takeaway: "Durante un cambio de servicio, distribuye las tareas según las fortalezas del equipo y adapta cómo comunicas el cambio.",
    poster: "img/club-liderazgo.jpg",
    alt: "Afiche: Cómo conocer mejor a tu equipo y potenciar su talento",
  },
  {
    title: "Datos y experiencia humana",
    theme: "Contexto",
    speaker: "9 jun · Manuel Cebral-Loureda",
    takeaway: "Al registrar opiniones o señales de los usuarios, conserva cómo y cuándo se recogieron para interpretarlas bien.",
    poster: "img/club-datos.jpg",
    alt: "Afiche: Neurohumanidades y protocolos de datos",
  },
  {
    title: "Bibliometría e IA",
    theme: "Transparencia",
    speaker: "1 oct · Orlando Gregorio Chaviano",
    takeaway: "En un informe bibliométrico, documenta cómo se usó la IA y quién revisó sus resultados.",
    poster: "img/club-bibliometria.jpg",
    alt: "Afiche: Bibliometría y evaluación científica en la era de la ciencia abierta y la IA",
  },
];

export const products = [
  {
    id: "koha", name: "Koha", icon: "K", description: "Catálogo bibliográfico",
    dashboard: "https://catalogobiblioteca.utem.cl/metricas/login", manuals: [],
    overview: {
      title: "El catálogo, la puerta a las colecciones de UTEM",
      summary: "Busca materiales por título, autor o tema y consulta las fichas del catálogo de Biblioteca UTEM.",
      action: "Visitar catálogo",
      metricsTitle: "Qué observar en el catálogo",
      metrics: [
        ["Acervo", "Revisa qué tipos de materiales componen la colección y cuáles concentran la demanda."],
        ["Circulación", "Compara préstamos, devoluciones y renovaciones para identificar periodos de mayor actividad."],
        ["Búsquedas", "Identifica los temas más consultados y las búsquedas sin resultados para orientar la catalogación y las adquisiciones."],
      ],
    },
  },
  {
    id: "dspace-1", name: "DSpace 1", icon: "D", description: "Repositorio institucional",
    dashboard: "https://sibutemdig.utem.cl/monitor-estadisticas/", manuals: [],
    note: "El enlace fue provisto para DSpace. Laura debe confirmar a cuál instancia corresponde.",
    overview: {
      title: "Explora la producción académica de UTEM",
      summary: "Consulta el repositorio institucional para encontrar documentos y recorrer las colecciones digitales de la Universidad.",
      action: "Visitar repositorio",
      metricsTitle: "Qué observar en el repositorio",
      metrics: [
        ["Demanda", "Identifica los documentos y colecciones que generan mayor interés."],
        ["Audiencia", "Revisa cómo cambia el volumen de visitas a lo largo del tiempo y, si está disponible, su procedencia."],
        ["Descargas y crecimiento", "Compara las descargas por colección y sigue la incorporación de nuevos documentos."],
      ],
    },
  },
  {
    id: "dspace-2", name: "Sibutem", icon: "S", description: "Segunda instancia de repositorio", manuals: [],
    overview: {
      title: "Consulta las colecciones digitales de Sibutem",
      summary: "Busca documentos en Sibutem Digital y explora las colecciones de esta instancia.",
      action: "Visitar Sibutem Digital",
      metricsTitle: "Qué observar en Sibutem Digital",
      metrics: [
        ["Consulta", "Identifica qué temas y colecciones despiertan más interés."],
        ["Uso de documentos", "Compara las visitas y descargas cuando estén disponibles los indicadores de esta instancia."],
        ["Difusión", "Usa esos patrones para decidir qué colecciones destacar en las comunicaciones de la Biblioteca."],
      ],
    },
  },
  { id: "servidores", name: "Servidores", icon: "S", description: "Infraestructura y operación", manuals: [] },
  {
    id: "myloft", name: "MyLOFT", icon: "M", description: "Recursos electrónicos",
    dashboard: "https://dashboard-myloft.igniteonline.la/login", manuals: [],
    overview: {
      title: "Recursos electrónicos para estudiar e investigar",
      summary: "MyLOFT reúne accesos a recursos electrónicos de la Biblioteca. Usa tu cuenta institucional autorizada para acceder a los recursos disponibles para UTEM.",
      action: "Abrir MyLOFT",
      metricsTitle: "Qué observar en el uso de MyLOFT",
      metrics: [
        ["Adopción", "Consulta los indicadores disponibles para ver cómo cambia el uso del servicio durante el semestre."],
        ["Recursos más consultados", "Identifica qué recursos concentran el interés y cuáles podrían beneficiarse de mayor difusión."],
        ["Acompañamiento", "Usa los patrones de consulta para planificar guías y sesiones de orientación."],
      ],
    },
  },
  { id: "soporte", name: "Soporte", icon: "?", description: "Mesa de servicio y atención", manuals: [] },
];

export const plan = [
  { title: "Confirmar el inventario UTEM", detail: "Productos, instancias, responsables, enlaces y materiales.", owner: "Luis y Laura" },
  { title: "Validar los accesos", detail: "Probar los dashboards con una cuenta autorizada.", owner: "Luis" },
  { title: "Revisar el piloto y el informe", detail: "Validar ambos juntos antes de replicar el diseño.", owner: "Luis y Laura" },
];

export const checklist = [
  ["Identidad y diseño", "Revisar la portada, el personaje y la navegación móvil con Laura."],
  ["Acceso por correo", "Confirmar usuarios, roles y proveedor de identidad."],
  ["Plan y seguimiento trimestral", "Confirmar plan y cargar el historial de UTEM."],
  ["Calendario y reuniones", "Recibir fechas, acuerdos y contactos autorizados."],
  ["Manuales por producto", "Recibir materiales publicables de cada servicio."],
  ["Club de Miembros", "Confirmar agenda y enlace del Club."],
  ["Enlaces y accesos autorizados", "Confirmar instancias y referencias al gestor autorizado."],
  ["Mesa de servicio y correo", "Recibir URL del widget y correo oficial de Soporte."],
  ["Estadísticas por producto", "Confirmar dashboard por instancia y probar con cuenta autorizada."],
  ["Informes y descargas", "Validar la descarga y recibir datos aprobados."],
  ["Novedades y retroalimentación", "Validar cápsulas y canal de recepción."],
  ["Administración y analítica", "Confirmar roles, analítica y enlaces al Centro de Inteligencia."],
  ["Validación y enlace de evidencia", "Registrar en Notion la URL interna, capturas y pruebas."],
];
