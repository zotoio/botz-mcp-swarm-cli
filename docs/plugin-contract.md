# botz MCP Swarm extension contract

- Host command: `botz`; provided by the separate public [botz-cli](https://github.com/zotoio/botz-cli) repo.
- Extension source: public `zotoio/botz-mcp-swarm-cli`.
- Extension npm package: `@zotoio/botz-mcp-swarm-cli`.
- Invocation: `botz swarm [args]` or `botz mcp-swarm [args]` (same executable).
- Core npm package: `@zotoio/botz-cli` (TypeScript/Node, no Python runtime).
- Preferred installation: `botz plugins install swarm` (catalog name `mcp-swarm`); inspect with `botz plugins list`.
- Executable also discovered on PATH: `botz-mcp-swarm` (not `botz-mcp-swarm-cli`).

The host resolves a managed installation first, then a PATH executable, sets `BOTZ_PLUGIN=mcp-swarm`, and forwards only
`[args]`, preserving argument boundaries, working directory, environment, signals,
and exit status. The extension displays `botz mcp-swarm` in its help when launched
with that environment marker. The host owns plugin discovery; the extension does
not parse a second `mcp-swarm` argument or install a replacement `botz` executable.

## Authentication

When the user has run `botz login`, the host supplies `BOTZ_AUTH_TOKEN`, `BOTZ_AUTH_ORIGIN`, `BOTZ_ORG`, and `BOTZ_PROJECT` (see botz-cli `docs/authentication.md`). For Swarm server API calls (`run --remote`, `login-status`, `reconnect`, `worker`), token precedence is: `--token`, `SWARM_TOKEN`, then (trusted **HTTPS** botz Swarm origins only) `BOTZ_AUTH_TOKEN` / `botz auth token`, then `SWARM_WORKER_TOKEN` and `BOTZ_API_KEY`. Trusted origins are `https://swarm.botz.ai`, other `*.botz.ai` hosts, and optional `BOTZ_SWARM_URL` from discovery. Botz login credentials are never sent to custom `--server` targets or over plain HTTP. Tokens are never logged.

Direct execution via `botz-mcp-swarm [args]` remains useful for troubleshooting.
`swarm` is a compatibility alias. No service is started by either entry point.
The shared host implements this executable protocol without requiring a package dependency on the extension.
