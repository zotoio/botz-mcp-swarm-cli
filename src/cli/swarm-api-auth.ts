import { spawnSync } from "node:child_process";
import { isTrustedBotzSwarmOrigin } from "./swarm-trusted-origin.js";

/** Set by the botz CLI when running extensions after `botz login`. */
export const BOTZ_AUTH_TOKEN_ENV = "BOTZ_AUTH_TOKEN";

export const SWARM_TOKEN_ENV = "SWARM_TOKEN";

/** Legacy Swarm credentials after explicit `SWARM_TOKEN` and optional botz login. */
export const SWARM_API_TOKEN_ENV_FALLBACKS = ["SWARM_WORKER_TOKEN", "BOTZ_API_KEY"] as const;

/** @deprecated Use {@link SWARM_TOKEN_ENV} and {@link SWARM_API_TOKEN_ENV_FALLBACKS}. */
export const SWARM_API_TOKEN_ENV_FALLBACKS_WITH_SWARM_TOKEN = [
  SWARM_TOKEN_ENV,
  ...SWARM_API_TOKEN_ENV_FALLBACKS,
] as const;

export type ResolveSwarmApiTokenOptions = {
  /** Resolved Swarm server base URL (`--server` / `SWARM_SERVER_URL` / default). Required for botz login credentials. */
  serverUrl: string;
  /** When false, skip invoking `botz auth token` (default true). */
  allowBotzCli?: boolean;
  /** Test hook: replaces `botz auth token` subprocess. */
  readBotzAuthToken?: (env: NodeJS.ProcessEnv) => string | undefined;
};

function readBotzAuthTokenFromCli(env: NodeJS.ProcessEnv): string | undefined {
  const result = spawnSync("botz", ["auth", "token"], {
    encoding: "utf8",
    env,
    timeout: 15_000,
    stdio: ["ignore", "pipe", "pipe"],
  });
  if (result.status !== 0) return undefined;
  const token = result.stdout?.trim();
  return token || undefined;
}

function readAutomaticBotzCredential(
  env: NodeJS.ProcessEnv,
  options: ResolveSwarmApiTokenOptions,
): string | undefined {
  if (!isTrustedBotzSwarmOrigin(options.serverUrl, env)) return undefined;
  const fromEnv = env[BOTZ_AUTH_TOKEN_ENV]?.trim();
  if (fromEnv) return fromEnv;
  if (options.allowBotzCli === false) return undefined;
  const read = options.readBotzAuthToken ?? readBotzAuthTokenFromCli;
  return read(env)?.trim() || undefined;
}

/**
 * Bearer token for Swarm server API calls.
 * Precedence: `--token`, `SWARM_TOKEN`, then (trusted HTTPS botz origins only) `BOTZ_AUTH_TOKEN` /
 * `botz auth token`, then `SWARM_WORKER_TOKEN`, `BOTZ_API_KEY`.
 */
export function resolveSwarmApiToken(
  flag: string | undefined,
  options: ResolveSwarmApiTokenOptions,
  env: NodeJS.ProcessEnv = process.env,
): string {
  if (flag?.trim()) return flag.trim();
  const swarmToken = env[SWARM_TOKEN_ENV]?.trim();
  if (swarmToken) return swarmToken;
  const botz = readAutomaticBotzCredential(env, options);
  if (botz) return botz;
  for (const key of SWARM_API_TOKEN_ENV_FALLBACKS) {
    const val = env[key]?.trim();
    if (val) return val;
  }
  throw new Error(
    `Swarm API token missing: pass --token, set ${SWARM_TOKEN_ENV} for this server, sign in with botz login (${BOTZ_AUTH_TOKEN_ENV}) for central HTTPS Swarm only, or set ${SWARM_API_TOKEN_ENV_FALLBACKS.join(" / ")}`,
  );
}

/** Short text for Commander `--token` option descriptions (no secret values). */
export function swarmApiTokenOptionHint(): string {
  return `${SWARM_TOKEN_ENV} / ${BOTZ_AUTH_TOKEN_ENV} (central HTTPS only) / ${SWARM_API_TOKEN_ENV_FALLBACKS.join(" / ")}`;
}