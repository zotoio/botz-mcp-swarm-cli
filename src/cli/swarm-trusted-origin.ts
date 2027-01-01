import { DEFAULT_SWARM_SERVER_URL, serverOrigin } from "./worker-transport.js";

/** Swarm API base URL advertised by auth.botz.ai discovery (set by the botz host when present). */
export const BOTZ_SWARM_URL_ENV = "BOTZ_SWARM_URL";

const BOTZ_SWARM_ORIGIN_ENV = "BOTZ_SWARM_ORIGIN";

function tryServerOrigin(raw: string | undefined): string | undefined {
  const trimmed = raw?.trim();
  if (!trimmed) return undefined;
  try {
    return serverOrigin(trimmed).origin;
  } catch {
    return undefined;
  }
}

/** HTTPS origins where automatic `BOTZ_AUTH_TOKEN` / `botz auth token` may be sent. */
export function trustedBotzSwarmOrigins(env: NodeJS.ProcessEnv = process.env): Set<string> {
  const origins = new Set<string>();
  const central = tryServerOrigin(DEFAULT_SWARM_SERVER_URL);
  if (central) origins.add(central);
  for (const key of [BOTZ_SWARM_URL_ENV, BOTZ_SWARM_ORIGIN_ENV] as const) {
    const origin = tryServerOrigin(env[key]);
    if (origin) origins.add(origin);
  }
  return origins;
}

/**
 * True when the Swarm server may receive the user's central botz login credential.
 * Requires HTTPS and a host on the allow-list (`swarm.botz.ai`, discovery env, or `*.botz.ai`).
 */
export function isTrustedBotzSwarmOrigin(serverUrl: string, env: NodeJS.ProcessEnv = process.env): boolean {
  let origin: string;
  try {
    origin = serverOrigin(serverUrl).origin;
  } catch {
    return false;
  }
  const url = new URL(origin);
  if (url.protocol !== "https:") return false;
  if (trustedBotzSwarmOrigins(env).has(origin)) return true;
  const host = url.hostname.toLowerCase();
  return host === "botz.ai" || host.endsWith(".botz.ai");
}