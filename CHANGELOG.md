# Changelog

## 0.1.0 (2026-12-06)

- First release: a forwarding client for the hosted com.entrida/mcp MCP server (v0.3.0). All captured tools are answered locally for tools/list, and every tools/call is forwarded upstream over a streamable-HTTP JSON-RPC session (initialize, notifications/initialized, tools/call, honouring the Mcp-Session-Id header when the upstream issues one).
- Tools: `entrida_overview`, `uk_market_entry_snapshot`, `uk_tariff_lookup`, `turkey_uk_corridor_index`, `uk_regulatory_watch` — the full captured surface, 5 of 5 tools.
- Upstream results pass through verbatim, including the isError flag; upstream failures surface as `ukcorridor error:` text results.
- One bin serves the CLI (one subcommand per tool, plus `--version`) and the stdio MCP server (`mcp` subcommand). The registry record declares no headers on the remote, so no auth header is ever sent.
