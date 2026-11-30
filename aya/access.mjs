import { roles } from "../shared/roles.mjs";
export { roles, canManage } from "../shared/roles.mjs";

const accountPages = new Set(["administracion"]);
const operationalPages = new Set(["calendario", "estadisticas", "informes", "informe-2026", "plan", "novedades"]);

export function canView(role, page) {
  if (!Object.hasOwn(roles, role)) return false;
  if (accountPages.has(page)) return roles[role].manages.length > 0;
  if (operationalPages.has(page)) return role !== "lector";
  return true;
}

