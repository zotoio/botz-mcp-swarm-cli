import { describe, expect, it } from "vitest";
import {
  BOTZ_AUTH_TOKEN_ENV,
  resolveSwarmApiToken,
  SWARM_API_TOKEN_ENV_FALLBACKS,
} from "./swarm-api-auth.js";

describe("resolveSwarmApiToken", () => {
  it("prefers --token, then BOTZ_AUTH_TOKEN, then botz CLI, then legacy env keys in order", () => {
    expect(resolveSwarmApiToken("flag-token", { SWARM_TOKEN: "swarm" })).toBe("flag-token");
    expect(
      resolveSwarmApiToken(undefined, { [BOTZ_AUTH_TOKEN_ENV]: "botz-oauth", SWARM_TOKEN: "swarm" }),
    ).toBe("botz-oauth");
    expect(
      resolveSwarmApiToken(undefined, { SWARM_TOKEN: "swarm", SWARM_WORKER_TOKEN: "worker" }, {
        readBotzAuthToken: () => "from-cli",
      }),
    ).toBe("from-cli");
    expect(resolveSwarmApiToken(undefined, { SWARM_TOKEN: "swarm", SWARM_WORKER_TOKEN: "worker" })).toBe("swarm");
    expect(resolveSwarmApiToken(undefined, { SWARM_WORKER_TOKEN: "worker", BOTZ_API_KEY: "api" })).toBe("worker");
    expect(resolveSwarmApiToken(undefined, { BOTZ_API_KEY: "api" })).toBe("api");
  });

  it("skips empty flag and env values", () => {
    expect(resolveSwarmApiToken("  ", { SWARM_TOKEN: "swarm" })).toBe("swarm");
    expect(resolveSwarmApiToken(undefined, { [BOTZ_AUTH_TOKEN_ENV]: "  ", SWARM_TOKEN: "swarm" })).toBe("swarm");
  });

  it("can disable botz CLI lookup", () => {
    expect(
      resolveSwarmApiToken(undefined, { SWARM_TOKEN: "swarm" }, {
        allowBotzCli: false,
        readBotzAuthToken: () => "ignored",
      }),
    ).toBe("swarm");
  });

  it("throws without naming any configured secret", () => {
    expect(() => resolveSwarmApiToken(undefined, {})).toThrow(/Swarm API token missing/);
    expect(() => resolveSwarmApiToken(undefined, {})).toThrow(new RegExp(SWARM_API_TOKEN_ENV_FALLBACKS.join(" / ")));
    expect(() => resolveSwarmApiToken(undefined, {})).not.toThrow(/bzt_/);
  });
});