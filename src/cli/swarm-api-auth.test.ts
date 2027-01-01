import { describe, expect, it } from "vitest";
import {
  BOTZ_AUTH_TOKEN_ENV,
  resolveSwarmApiToken,
  SWARM_API_TOKEN_ENV_FALLBACKS,
  SWARM_TOKEN_ENV,
} from "./swarm-api-auth.js";

const CENTRAL = "https://swarm.botz.ai";
const CUSTOM = "https://swarm.staging.example.com";

describe("resolveSwarmApiToken", () => {
  it("prefers --token, then SWARM_TOKEN, then botz login on trusted central HTTPS only", () => {
    expect(resolveSwarmApiToken("flag-token", { serverUrl: CUSTOM }, { SWARM_TOKEN: "swarm" })).toBe("flag-token");
    expect(
      resolveSwarmApiToken(
        undefined,
        { serverUrl: CUSTOM },
        { [SWARM_TOKEN_ENV]: "deployment-token", [BOTZ_AUTH_TOKEN_ENV]: "botz-oauth" },
      ),
    ).toBe("deployment-token");
    expect(
      resolveSwarmApiToken(
        undefined,
        { serverUrl: CENTRAL },
        { [BOTZ_AUTH_TOKEN_ENV]: "botz-oauth", [SWARM_TOKEN_ENV]: "swarm" },
      ),
    ).toBe("swarm");
    expect(resolveSwarmApiToken(undefined, { serverUrl: CENTRAL }, { [BOTZ_AUTH_TOKEN_ENV]: "botz-oauth" })).toBe(
      "botz-oauth",
    );
  });

  it("does not send botz credentials to custom or HTTP servers", () => {
    expect(
      resolveSwarmApiToken(
        undefined,
        { serverUrl: CUSTOM },
        { [BOTZ_AUTH_TOKEN_ENV]: "botz-oauth", SWARM_WORKER_TOKEN: "worker" },
      ),
    ).toBe("worker");
    expect(
      resolveSwarmApiToken(
        undefined,
        { serverUrl: "http://swarm.botz.ai" },
        { [BOTZ_AUTH_TOKEN_ENV]: "botz-oauth", SWARM_WORKER_TOKEN: "worker" },
      ),
    ).toBe("worker");
    expect(() =>
      resolveSwarmApiToken(
        undefined,
        { serverUrl: CUSTOM, readBotzAuthToken: () => "from-cli" },
        { [BOTZ_AUTH_TOKEN_ENV]: "botz-oauth" },
      ),
    ).toThrow(/Swarm API token missing/);
  });

  it("uses botz CLI lookup only on trusted origins", () => {
    expect(
      resolveSwarmApiToken(
        undefined,
        { serverUrl: CENTRAL, readBotzAuthToken: () => "from-cli" },
        { SWARM_TOKEN: "swarm" },
      ),
    ).toBe("swarm");
    expect(
      resolveSwarmApiToken(
        undefined,
        { serverUrl: CENTRAL, readBotzAuthToken: () => "from-cli" },
        { SWARM_WORKER_TOKEN: "worker" },
      ),
    ).toBe("from-cli");
  });

  it("skips empty values and legacy fallbacks", () => {
    expect(resolveSwarmApiToken("  ", { serverUrl: CENTRAL }, { SWARM_TOKEN: "swarm" })).toBe("swarm");
    expect(
      resolveSwarmApiToken(undefined, { serverUrl: CUSTOM }, { SWARM_WORKER_TOKEN: "worker", BOTZ_API_KEY: "api" }),
    ).toBe("worker");
    expect(resolveSwarmApiToken(undefined, { serverUrl: CUSTOM }, { BOTZ_API_KEY: "api" })).toBe("api");
  });

  it("throws without naming any configured secret", () => {
    expect(() => resolveSwarmApiToken(undefined, { serverUrl: CENTRAL }, {})).toThrow(/Swarm API token missing/);
    expect(() => resolveSwarmApiToken(undefined, { serverUrl: CENTRAL }, {})).toThrow(
      new RegExp(SWARM_API_TOKEN_ENV_FALLBACKS.join(" / ")),
    );
    expect(() => resolveSwarmApiToken(undefined, { serverUrl: CENTRAL }, {})).not.toThrow(/bzt_/);
  });
});