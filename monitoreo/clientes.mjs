import { ayaTelemetry } from "../aya/telemetry-config.mjs";

export const clients = new Map([ayaTelemetry].map((client) => [client.id, client]));
