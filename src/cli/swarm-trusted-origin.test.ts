import { describe, expect, it } from "vitest";
import { BOTZ_SWARM_URL_ENV, isTrustedBotzSwarmOrigin, trustedBotzSwarmOrigins } from "./swarm-trusted-origin.js";

describe("isTrustedBotzSwarmOrigin", () => {
  it("allows HTTPS central and discovery-advertised origins", () => {
    expect(isTrustedBotzSwarmOrigin("https://swarm.botz.ai", {})).toBe(true);
    expect(isTrustedBotzSwarmOrigin("https://swarm.botz.ai/mcp", {})).toBe(true);
    expect(
      isTrustedBotzSwarmOrigin("https://custom-swarm.example.com", {
        [BOTZ_SWARM_URL_ENV]: "https://other-discovered.botz.ai",
      }),
    ).toBe(false);
    expect(
      isTrustedBotzSwarmOrigin("https://tenant-swarm.example.com", {
        [BOTZ_SWARM_URL_ENV]: "https://tenant-swarm.example.com",
      }),
    ).toBe(true);
    expect(
      isTrustedBotzSwarmOrigin("https://staging-swarm.botz.ai", {
        [BOTZ_SWARM_URL_ENV]: "https://staging-swarm.botz.ai",
      }),
    ).toBe(true);
  });

  it("allows other *.botz.ai HTTPS hosts", () => {
    expect(isTrustedBotzSwarmOrigin("https://eu.swarm.botz.ai", {})).toBe(true);
  });

  it("rejects plain HTTP and arbitrary custom hosts", () => {
    expect(isTrustedBotzSwarmOrigin("http://swarm.botz.ai", {})).toBe(false);
    expect(isTrustedBotzSwarmOrigin("http://127.0.0.1:9999", {})).toBe(false);
    expect(isTrustedBotzSwarmOrigin("https://swarm.evil.example.com", {})).toBe(false);
    expect(isTrustedBotzSwarmOrigin("https://custom-swarm.example.com", {})).toBe(false);
  });

  it("collects built-in and env origins", () => {
    expect([...trustedBotzSwarmOrigins({ [BOTZ_SWARM_URL_ENV]: "https://alt.botz.ai" })]).toEqual([
      "https://swarm.botz.ai",
      "https://alt.botz.ai",
    ]);
  });
});