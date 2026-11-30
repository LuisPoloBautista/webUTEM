import { randomBytes, randomUUID, scrypt, timingSafeEqual } from "node:crypto";
import { mkdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";
import { canManage, roles } from "./roles.mjs";
import { writePrivateJson } from "./private-json.mjs";

const derive = promisify(scrypt);
const key = (password, salt) => derive(password, Buffer.from(salt, "hex"), 64,
  { N: 2 ** 17, r: 8, p: 1, maxmem: 256 * 1024 * 1024 });
const sampleSalt = randomBytes(16).toString("hex");

async function passwordFields(password) {
  const salt = randomBytes(16).toString("hex");
  return { salt, hash: (await key(password, salt)).toString("hex") };
}

export class AccountError extends Error {}

function safeAccount({ id, name, email, username, role }) {
  return { id, name, email, username, role };
}

export async function openAccounts({
  directory, institution, demo, initialPassword, demoPassword = "root",
  initialUsername = "admin", initialName = "Administración institucional",
  passwordVariable = "AYA_ADMIN_PASSWORD", demoPasswordVariable = "AYA_DEMO_PASSWORD",
}) {
  await mkdir(directory, { recursive: true, mode: 0o700 });
  const file = join(directory, `${institution}.users.json`);
  let accounts;
  let pending = Promise.resolve();
  async function save(updated) {
    await writePrivateJson(file, { institution, users: updated });
    accounts = updated;
  }

  try {
    const data = JSON.parse(await readFile(file, "utf8"));
    if (data.institution !== institution || !Array.isArray(data.users) ||
        !data.users.some(({ role }) => role === "superadmin") ||
        data.users.some(({ role, salt, hash }) => !Object.hasOwn(roles, role) ||
          !/^[a-f0-9]{32}$/.test(salt) || !/^[a-f0-9]{128}$/.test(hash))) {
      throw new Error("El JSON de cuentas es inválido para esta institución.");
    }
    accounts = data.users;
    if (!demo && accounts.some((account) => account.demo)) {
      throw new Error("El directorio de cuentas contiene el superusuario de la demo. Usa un directorio de producción separado.");
    }
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    const password = demo ? demoPassword : initialPassword;
    if (demo && !password) throw new Error(`Define ${demoPasswordVariable} para inicializar las cuentas de la demo.`);
    if (!demo && (!password || password.length < 16 || password.length > 128)) {
      throw new Error(`Define ${passwordVariable} con 16 a 128 caracteres para inicializar las cuentas de producción.`);
    }
    await save([{
      id: randomUUID(), username: initialUsername, name: initialName, email: "",
      role: "superadmin", demo, ...await passwordFields(password), createdAt: new Date().toISOString(),
    }]);
  }

  return {
    get: (id) => { const account = accounts.find((user) => user.id === id); return account ? safeAccount(account) : null; },
    list: () => accounts.map(safeAccount),
    async authenticate(identifier, password) {
      const match = accounts.find(({ username, email }) => username === identifier || email === identifier);
      const candidate = await key(password, match?.salt ?? sampleSalt);
      if (!match || !timingSafeEqual(candidate, Buffer.from(match.hash, "hex"))) return null;
      return safeAccount(match);
    },
    create(actorId, input) {
      const name = input.get("name")?.trim() ?? "";
      const email = input.get("email")?.trim().toLowerCase() ?? "";
      const password = input.get("password") ?? "";
      const role = input.get("role");
      if (!name || name.length > 100 || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new AccountError("Escribe un nombre y un correo institucional válidos.");
      }
      if (password.length < 12 || password.length > 128) throw new AccountError("La contraseña debe tener entre 12 y 128 caracteres.");
      const operation = pending.then(async () => {
        if (!canManage(accounts.find(({ id }) => id === actorId)?.role, role)) throw new AccountError("Tu cuenta no puede asignar ese rol.");
        if (accounts.some((account) => account.email === email)) throw new AccountError("Ya existe una cuenta con ese correo.");
        await save([...accounts, {
          id: randomUUID(), name, email, username: email, role,
          ...await passwordFields(password), createdAt: new Date().toISOString(),
        }]);
      });
      pending = operation.catch(() => {});
      return operation;
    },
    changeRole(actorId, userId, role) {
      const operation = pending.then(async () => {
        const actorRole = accounts.find(({ id }) => id === actorId)?.role;
        if (!canManage(actorRole, role)) throw new AccountError("Tu cuenta no puede asignar ese rol.");
        const account = accounts.find(({ id }) => id === userId);
        if (!account || !canManage(actorRole, account.role)) throw new AccountError("Tu cuenta no puede editar este usuario.");
        await save(accounts.map((item) => item.id === userId ? { ...item, role } : item));
      });
      pending = operation.catch(() => {});
      return operation;
    },
  };
}
