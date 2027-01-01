import { spawnSync } from "node:child_process";

/** Set by the botz CLI when running extensions after `botz login`. */
export const BOTZ_AUTH_TOKEN_ENV = "BOTZ_AUTH_TOKEN";

/** Legacy Swarm credentials (after unified botz auth). Order is precedence among fallbacks. */
export const SWARM_API_TOKEN_ENV_FALLBACKS = ["SWARM_TOKEN", "SWARM_WORKER_TOKEN", "BOTZ_API_KEY"] as const;

export type ResolveSwarmApiTokenOptions = {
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

/**
 * Bearer token for swarm.botz.ai API calls (remote MCP tools, login-status, worker dial-out).
 * Precedence: `--token`, `BOTZ_AUTH_TOKEN`, `botz auth token` (when botz is on PATH),
 * then `SWARM_TOKEN`, `SWARM_WORKER_TOKEN`, `BOTZ_API_KEY`.
 */
export function resolveSwarmApiToken(
  flag?: string,
  env: NodeJS.ProcessEnv = process.env,
  options: ResolveSwarmApiTokenOptions = {},
): string {
  if (flag?.trim()) return flag.trim();
  const fromEnv = env[BOTZ_AUTH_TOKEN_ENV]?.trim();
  if (fromEnv) return fromEnv;
  if (options.allowBotzCli !== false) {
    const read = options.readBotzAuthToken ?? readBotzAuthTokenFromCli;
    const fromCli = read(env)?.trim();
    if (fromCli) return fromCli;
  }
  for (const key of SWARM_API_TOKEN_ENV_FALLBACKS) {
    const val = env[key]?.trim();
    if (val) return val;
  }
  throw new Error(
    `Swarm API token missing: pass --token, sign in with botz login (${BOTZ_AUTH_TOKEN_ENV}), or set ${SWARM_API_TOKEN_ENV_FALLBACKS.join(" / ")}`,
  );
}

/** Short text for Commander `--token` option descriptions (no secret values). */
export function swarmApiTokenOptionHint(): string {
  return `${BOTZ_AUTH_TOKEN_ENV} / ${SWARM_API_TOKEN_ENV_FALLBACKS.join(" / ")}`;
}