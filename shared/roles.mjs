export const roles = {
  superadmin: { label: "Superusuario", manages: ["admin", "gestor", "lector"] },
  admin: { label: "Administrador", manages: ["gestor", "lector"] },
  gestor: { label: "Gestión", manages: [] },
  lector: { label: "Consulta", manages: [] },
};

export function canManage(role, targetRole) {
  return Object.hasOwn(roles, role) && roles[role].manages.includes(targetRole);
}
