import { randomBytes } from "node:crypto";

const minute = 60_000;
const duration = 8 * 60 * minute;

export function createSessions({ accounts, demo, name }) {
  const cookieName = demo ? `${name}_demo` : `__Host-${name}`;
  const store = new Map();
  const attempts = new Map();
  let active = 0;
  const tokenFor = (req) => req.headers.cookie?.match(new RegExp(`(?:^|;\\s*)${cookieName}=([a-f0-9]{64})(?:;|$)`))?.[1];
  function setCookie(response, token, age) {
    response.setHeader("Set-Cookie", `${cookieName}=${token}; Path=/; Max-Age=${age}; HttpOnly; SameSite=Strict${demo ? "" : "; Secure"}`);
  }
  const timer = setInterval(() => {
    const now = Date.now();
    for (const [key, session] of store) if (session.expires <= now) store.delete(key);
    for (const [key, attempt] of attempts) if (attempt.until <= now) attempts.delete(key);
  }, minute);
  timer.unref();

  return {
    user(request) {
      const session = store.get(tokenFor(request));
      return session?.expires > Date.now() ? accounts.get(session.id) : null;
    },
    async authenticate(request, identifier, password) {
      if (!identifier || identifier.length > 254 || !password || password.length > 128) return { user: null };
      const now = Date.now();
      const keys = [`ip:${request.socket.remoteAddress}`, `user:${identifier}`];
      const slots = keys.map((key) => {
        const saved = attempts.get(key);
        return saved?.until > now ? saved : { count: 0, until: now + 15 * minute };
      });
      if (active >= 2 || slots[0].count >= 40 || slots[1].count >= 8) return { limited: true };
      slots.forEach((slot, index) => { slot.count++; attempts.set(keys[index], slot); });
      active++;
      try {
        const user = await accounts.authenticate(identifier, password);
        if (user) attempts.delete(keys[1]);
        return { user };
      } finally {
        active--;
      }
    },
    issue(request, response, user) {
      store.delete(tokenFor(request));
      const token = randomBytes(32).toString("hex");
      store.set(token, { id: user.id, expires: Date.now() + duration });
      setCookie(response, token, duration / 1000);
    },
    clear(request, response) {
      store.delete(tokenFor(request));
      setCookie(response, "", 0);
    },
    close() { clearInterval(timer); },
  };
}
