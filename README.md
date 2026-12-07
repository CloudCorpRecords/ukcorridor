# ukcorridor

UK market entry for SMEs: tariff lookup, corridor index, regulatory watch, entry snapshots. ukcorridor is a local forwarding client for the hosted MCP service at qafetzoqccqafbbspjcp.supabase.co: it answers `tools/list` on your own machine from the captured tool definitions and forwards every call to the service, returning the answers exactly as they come back.

## The tools

- **`entrida_overview`** — Returns Entrida's positioning, target audience, deliverables, pricing, and canonical URLs.
- **`uk_market_entry_snapshot`** — Free lightweight UK market entry readiness snapshot for an SME. Required: `company_name`, `sector`.
- **`uk_tariff_lookup`** — Looks up the current UK Global Tariff (third-country/MFN) duty, the Türkiye preferential rate under the UK–Türkiye trade agreement, required documents, import restrictions and trade remedies for an HS commodity code — live from the official UK Trade Tariff API (trade-tariff.service.gov.uk) at cal... Required: `hs_code`.
- **`turkey_uk_corridor_index`** — Returns Entrida's published Industry Index facts for the Türkiye→UK trade corridor: the ranked HS chapters (top UK-import categories from Türkiye), the verification-dated UK Global Tariff vs Türkiye-preferential rate for each chapter's representative heading with its official UK Trade Tariff sour...
- **`uk_regulatory_watch`** — Returns recent UK regulatory and tariff changes relevant to SMEs importing into the UK — each item dated, severity-rated and linked to its official source (VCA, FSA, OPSS, HMRC, TRA…).

## Install and run

As an MCP server via npm:

```bash
npx -y @reneturcios/ukcorridor mcp
```

MCP client configuration:

```json
{
  "mcpServers": {
    "ukcorridor": {
      "command": "npx",
      "args": ["-y", "@reneturcios/ukcorridor", "mcp"]
    }
  }
}
```

As a container:

```bash
docker run -i ghcr.io/cloudcorprecords/ukcorridor
docker run --rm ghcr.io/cloudcorprecords/ukcorridor entrida_overview '<json-args>'
```

## CLI

One binary serves both the command line and the MCP server. Each tool is a subcommand taking a single JSON string with that tool's arguments:

```bash
ukcorridor entrida_overview '{}'
ukcorridor uk_market_entry_snapshot '{"company_name":"test company name","sector":"test sector"}'
ukcorridor --version
```

Exit codes: `0` when the forwarded call succeeds, `1` when the upstream result is an error, and `2` for usage problems such as an unknown subcommand or a malformed JSON argument.

## Configuration

- `UKCORRIDOR_MCP_URL` — Overrides the upstream endpoint. The default is the pinned hosted endpoint, `https://qafetzoqccqafbbspjcp.supabase.co/functions/v1/mcp`. (The override variable is a reconstruction added by this rebuild.)

The upstream registry record declares no headers on its remote, so ukcorridor sends no authentication header of any kind — the calls are keyless.

Upstream failures — a JSON-RPC error from the service, a non-2xx response, an unreadable body, or a request that fails outright — are reported to the caller as an error result whose text starts with `ukcorridor error:`.

## How forwarding works

The first forwarded call opens a session: an `initialize` request (protocol version `2025-03-26`), followed by a `notifications/initialized` notification, then the `tools/call` itself. If the service answers the initialize request with an `Mcp-Session-Id` header, that value is carried on every later request, and the open session is reused for the rest of the process. Replies are accepted either as plain JSON or as server-sent events. Successful results pass through verbatim, including any `isError` flag and any extra fields the service includes. The full captured surface is 5 tools.

## Development

```bash
npm install
npm run build   # tsc -> dist/ (dist/cli.js is the bin)
npm test        # tsx --test test/*.test.ts — stubbed upstream, no network
npm run dev     # run the CLI from source
```

The test suite checks the served tool list against the captured fixture, exercises the session handshake and its reuse, asserts that no `Authorization` header is sent under any environment, and verifies that arguments go upstream untouched and results come back untouched.

## License

MIT — see `LICENSE`. Copyright (c) 2026 Rene Turcios.
