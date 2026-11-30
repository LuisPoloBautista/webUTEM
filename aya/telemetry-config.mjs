import { institution, navigation, products, resources } from "./institution.mjs";

export const ayaTelemetry = {
  id: institution.id,
  name: institution.name,
  shortName: institution.shortName,
  pages: Object.fromEntries([
    ...navigation, ...resources, ...products.map(({ id, name }) => [id, name]),
    ["login", "Inicio de sesión"], ["informe-2026", institution.report.title], ["plan", "Plan de trabajo"],
  ]),
  targets: {
    ...Object.fromEntries(products.flatMap(({ links }) => links.filter(({ activity }) => activity)
      .map(({ activity, label }) => [activity, label]))),
    ...Object.fromEntries(institution.bookingHosts.map(({ activity, name }) => [activity, `Calendly · ${name}`])),
    "calendar:save": "Guardar cita o reunión", "calendar:edit": "Editar evento", "calendar:day": "Seleccionar fecha",
    "calendar:month": "Cambiar mes", "calendar:import": "Importar agenda",
    "report:print": "Imprimir o guardar informe", "report:poster": "Ampliar un afiche",
    "report:roadmap": "Explorar iniciativa de Ruta 2027", "report:service": "Resaltar servicio del informe",
    "chart:dsValue": "Consultar gráfica de DSpace", "chart:edsValue": "Consultar gráfica de EDS",
    "section:panel": "Estadísticas DSpace", "section:kohastats": "Estadísticas Koha",
    "section:eds": "Estadísticas EDS", "section:odilo": "Estadísticas Odilo",
    "section:renovado": "Renovación del repositorio", "section:koha": "Actualización de Koha",
  },
};
