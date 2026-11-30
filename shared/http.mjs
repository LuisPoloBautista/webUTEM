export class InvalidForm extends Error {}

export async function readBody(request, type, maximum) {
  if (request.headers["content-type"]?.split(";")[0] !== type ||
      Number(request.headers["content-length"]) > maximum) throw new InvalidForm();
  let size = 0;
  const chunks = [];
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > maximum) throw new InvalidForm();
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}

export async function readForm(request, maximum = 4096) {
  return new URLSearchParams(await readBody(request, "application/x-www-form-urlencoded", maximum));
}
