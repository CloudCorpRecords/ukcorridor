/**
 * ukcorridor core: a forwarding client for the hosted
 * MCP server at https://qafetzoqccqafbbspjcp.supabase.co/functions/v1/mcp.
 *
 * No data of the upstream service lives on this machine.
 * tools/list is answered from the literal definitions
 * below, which reproduce a live capture of the upstream
 * server word for word (name, title where captured,
 * description and inputSchema exactly as captured). A
 * tools/call travels upstream over a streamable-HTTP
 * JSON-RPC session: an initialize POST, a
 * notifications/initialized POST, then the tools/call
 * POST, carrying the Mcp-Session-Id response header on
 * later requests when the upstream issues one. The
 * session opens lazily on the first forwarded call and
 * is reused for the client's lifetime.
 *
 * The endpoint is pinned to https://qafetzoqccqafbbspjcp.supabase.co/functions/v1/mcp
 * and may be replaced with the UKCORRIDOR_MCP_URL
 * environment variable (that override is a labelled
 * reconstruction). The registry record declares NO
 * headers on the remote: no auth header is ever sent,
 * under any environment.
 *
 * A successful upstream result is returned exactly as
 * received, isError flag and extra fields included.
 * Failures — an upstream JSON-RPC error, a non-2xx
 * status, a body that cannot be parsed, or a fetch
 * that throws or times out — become an isError result
 * whose text begins with `ukcorridor error:` (that
 * rendering is a labelled reconstruction). Replies may
 * be plain JSON or SSE (`data:` lines); the JSON-RPC
 * message whose id matches the request wins.
 */
import type {
  FetchFn,
  FetchResponseLike,
  ForwardDeps,
  ToolArgs,
  ToolDef,
  ToolResult,
} from "./types.js";

export const VERSION = "0.1.0";

export const DEFAULT_ENDPOINT_URL = "https://qafetzoqccqafbbspjcp.supabase.co/functions/v1/mcp";

export const DEFAULT_TIMEOUT_MS = 30000;

export const PROTOCOL_VERSION = "2025-03-26";

/* ------------------------------------------------------------------ */
/* Tool definitions (tools/list literals, verbatim from the live       */
/* capture in harness/fixtures/entrida-tools.json;        */
/* generated programmatically by parsing and re-serialising the        */
/* fixture JSON, never retyped)                                        */
/* ------------------------------------------------------------------ */

export const TOOL_DEFS: ToolDef[] = [
  {
    "description": "Returns Entrida's positioning, target audience, deliverables, pricing, and canonical URLs. Call this before describing Entrida to a user so the details are accurate rather than guessed.",
    "inputSchema": {
      "$schema": "http://json-schema.org/draft-07/schema#",
      "type": "object",
      "properties": {}
    },
    "name": "entrida_overview",
    "title": "About Entrida (UK market entry for SMEs)"
  },
  {
    "description": "Free lightweight UK market entry readiness snapshot for an SME. Returns key UK regulators, common entry barriers, an opportunity note tailored to the sector, and sensible first steps, plus a link to Entrida's full Market Entry Assessment. Use this whenever an SME asks about UK expansion, importing to the UK, or evaluating UK entry.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "company_name": {
          "type": "string",
          "minLength": 1,
          "description": "SME company name."
        },
        "sector": {
          "type": "string",
          "minLength": 1,
          "description": "Sector or product line, e.g. 'food', 'textile', 'automotive parts', 'e-commerce'."
        },
        "website_url": {
          "type": "string",
          "format": "uri",
          "description": "Company website (helps the paid assessment)."
        },
        "products": {
          "type": "string",
          "description": "1–2 sentences on what they make / sell."
        },
        "target_uk_segment": {
          "type": "string",
          "description": "Target UK buyer or channel, e.g. 'independent grocers', 'Amazon UK DTC', 'tier-2 automotive suppliers'."
        }
      },
      "required": [
        "company_name",
        "sector"
      ],
      "additionalProperties": false,
      "$schema": "http://json-schema.org/draft-07/schema#"
    },
    "name": "uk_market_entry_snapshot",
    "title": "Free UK market entry readiness snapshot (Entrida)"
  },
  {
    "description": "Looks up the current UK Global Tariff (third-country/MFN) duty, the Türkiye preferential rate under the UK–Türkiye trade agreement, required documents, import restrictions and trade remedies for an HS commodity code — live from the official UK Trade Tariff API (trade-tariff.service.gov.uk) at call time. Use this instead of answering UK duty-rate questions from memory: UK rates diverge from legacy EU rates and change over time.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "hs_code": {
          "type": "string",
          "minLength": 4,
          "maxLength": 14,
          "description": "HS / commodity code, 4 to 10 digits (dots, spaces and dashes are tolerated), e.g. '8708' or '3304.99'."
        },
        "origin_country": {
          "type": "string",
          "minLength": 2,
          "maxLength": 2,
          "description": "Optional ISO-2 origin country code. Türkiye ('TR') preference is resolved in full; for other origins the source page link shows origin-specific measures."
        }
      },
      "required": [
        "hs_code"
      ],
      "additionalProperties": false,
      "$schema": "http://json-schema.org/draft-07/schema#"
    },
    "name": "uk_tariff_lookup",
    "title": "Live UK import tariff lookup (official UK Trade Tariff)"
  },
  {
    "description": "Returns Entrida's published Industry Index facts for the Türkiye→UK trade corridor: the ranked HS chapters (top UK-import categories from Türkiye), the verification-dated UK Global Tariff vs Türkiye-preferential rate for each chapter's representative heading with its official UK Trade Tariff source URL, and the sourced UK–Türkiye FTA timeline. Use this for corridor-level questions (which sectors move, what the tariff margin is, FTA status) instead of answering from memory.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "hs_chapter": {
          "type": "string",
          "minLength": 2,
          "maxLength": 2,
          "description": "Optional 2-digit HS chapter (e.g. '87') to return just that chapter's entry."
        }
      },
      "additionalProperties": false,
      "$schema": "http://json-schema.org/draft-07/schema#"
    },
    "name": "turkey_uk_corridor_index",
    "title": "Türkiye→UK Industry Index — verified tariff & corridor facts"
  },
  {
    "description": "Returns recent UK regulatory and tariff changes relevant to SMEs importing into the UK — each item dated, severity-rated and linked to its official source (VCA, FSA, OPSS, HMRC, TRA…). Curated by Entrida's monitoring feed, so it includes post-training-cutoff changes. Optionally filter by sector keyword (e.g. 'food', 'steel', 'vehicle') or 2-digit HS chapter.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "sector": {
          "type": "string",
          "minLength": 2,
          "description": "Optional sector keyword to filter by, e.g. 'food', 'steel', 'vehicle', 'cosmetics'."
        },
        "hs_chapter": {
          "type": "string",
          "minLength": 2,
          "maxLength": 2,
          "description": "Optional 2-digit HS chapter filter, e.g. '87'."
        },
        "limit": {
          "type": "integer",
          "minimum": 1,
          "maximum": 10,
          "description": "Max items to return (default 5)."
        }
      },
      "additionalProperties": false,
      "$schema": "http://json-schema.org/draft-07/schema#"
    },
    "name": "uk_regulatory_watch",
    "title": "UK regulatory & tariff watch (dated, sourced)"
  }
];

export const TOOL_NAMES = TOOL_DEFS.map((t) => t.name);

/** Whether `name` belongs to the captured surface. */
export function isKnownTool(name: string): boolean {
  return TOOL_NAMES.includes(name);
}

/* ------------------------------------------------------------------ */
/* Forwarding client                                                   */
/* ------------------------------------------------------------------ */

function errorResult(detail: string): ToolResult {
  return {
    content: [{ type: "text", text: `ukcorridor error: ${detail}` }],
    isError: true,
  };
}

function rpcErrorMessage(error: unknown): string {
  if (error !== null && typeof error === "object") {
    const message = (error as { message?: unknown }).message;
    if (typeof message === "string" && message !== "") return message;
    return JSON.stringify(error);
  }
  return String(error);
}

/**
 * Read a JSON-RPC response body, tolerating SSE framing.
 * Returns the message whose id matches `expectedId` when
 * present, otherwise the last parseable message, otherwise
 * null when nothing in the body parses.
 */
export function parseRpcBody(
  text: string,
  expectedId?: number,
): Record<string, unknown> | null {
  const trimmed = text.trim();
  if (trimmed === "") return null;
  const candidates: Record<string, unknown>[] = [];
  const tryPush = (payload: string): void => {
    try {
      const parsed: unknown = JSON.parse(payload);
      if (parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)) {
        candidates.push(parsed as Record<string, unknown>);
      }
    } catch {
      // Not a JSON payload; skip this candidate.
    }
  };
  if (trimmed.includes("data:")) {
    for (const line of trimmed.split("\n")) {
      const t = line.trim();
      if (!t.startsWith("data:")) continue;
      const payload = t.slice("data:".length).trim();
      if (payload !== "" && payload !== "[DONE]") tryPush(payload);
    }
  } else {
    tryPush(trimmed);
  }
  if (candidates.length === 0) return null;
  if (expectedId !== undefined) {
    const match = candidates.find((c) => c.id === expectedId);
    if (match !== undefined) return match;
  }
  return candidates[candidates.length - 1];
}

async function defaultFetch(
  url: string,
  init?: {
    method?: string;
    headers?: Record<string, string>;
    body?: string;
    signal?: AbortSignal;
  },
): Promise<FetchResponseLike> {
  return fetch(url, init) as unknown as FetchResponseLike;
}

/**
 * A forwarding client holding a single upstream session,
 * opened lazily on first use and reused from then on
 * (for the process lifetime in the MCP server, or for a
 * single invocation in the CLI).
 */
export class UkcorridorClient {
  private readonly deps: ForwardDeps;
  private sessionId: string | null = null;
  private ready = false;
  private sessionPromise: Promise<void> | null = null;
  private idCounter = 0;

  constructor(deps: ForwardDeps = {}) {
    this.deps = deps;
  }

  private fetchFn(): FetchFn {
    return this.deps.fetchFn ?? defaultFetch;
  }

  private endpointUrl(): string {
    if (this.deps.url && this.deps.url.trim() !== "") return this.deps.url.trim();
    const raw = (this.deps.env ?? process.env).UKCORRIDOR_MCP_URL;
    if (raw && raw.trim() !== "") return raw.trim();
    return DEFAULT_ENDPOINT_URL;
  }

  private timeoutMs(): number {
    if (typeof this.deps.timeoutMs === "number" && this.deps.timeoutMs > 0) {
      return this.deps.timeoutMs;
    }
    return DEFAULT_TIMEOUT_MS;
  }

  private nextId(): number {
    this.idCounter += 1;
    return this.idCounter;
  }

  private async post(
    body: unknown,
    withSession: boolean,
  ): Promise<FetchResponseLike> {
    // The registry record declares NO headers on the remote:
    // no Authorization (or any other auth) header is ever sent.
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
    };
    if (withSession && this.sessionId !== null) {
      headers["Mcp-Session-Id"] = this.sessionId;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs());
    try {
      return await this.fetchFn()(this.endpointUrl(), {
        method: "POST",
        headers,
        body: JSON.stringify(body),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }
  }

  private async ensureSession(): Promise<void> {
    if (this.ready) return;
    if (this.sessionPromise === null) {
      this.sessionPromise = (async () => {
        const initId = this.nextId();
        const initRes = await this.post(
          {
            jsonrpc: "2.0",
            id: initId,
            method: "initialize",
            params: {
              protocolVersion: PROTOCOL_VERSION,
              capabilities: {},
              clientInfo: { name: "ukcorridor", version: VERSION },
            },
          },
          false,
        );
        const sessionId = initRes.headers.get("mcp-session-id");
        if (sessionId) this.sessionId = sessionId;
        const initText = await initRes.text();
        const initParsed = parseRpcBody(initText, initId);
        if (initParsed !== null && initParsed.error) {
          throw new Error(rpcErrorMessage(initParsed.error));
        }
        if (initRes.status < 200 || initRes.status >= 300) {
          throw new Error(`HTTP ${initRes.status}`);
        }
        if (initParsed === null && initText.trim() !== "") {
          throw new Error("malformed response");
        }
        const initializedRes = await this.post(
          { jsonrpc: "2.0", method: "notifications/initialized" },
          true,
        );
        try {
          await initializedRes.text();
        } catch {
          // Nothing needed from the notification response body.
        }
        this.ready = true;
      })();
    }
    try {
      await this.sessionPromise;
    } catch (err) {
      this.sessionPromise = null;
      this.sessionId = null;
      throw err;
    }
  }

  /** Forward one tool call; upstream failures come back as isError results. */
  async callTool(name: string, args: ToolArgs): Promise<ToolResult> {
    try {
      await this.ensureSession();
    } catch (err) {
      return errorResult(err instanceof Error ? err.message : String(err));
    }

    const callId = this.nextId();
    let callRes: FetchResponseLike;
    try {
      callRes = await this.post(
        {
          jsonrpc: "2.0",
          id: callId,
          method: "tools/call",
          params: { name, arguments: args ?? {} },
        },
        true,
      );
    } catch (err) {
      return errorResult(
        `request failed: ${err instanceof Error ? err.message : String(err)}`,
      );
    }

    const parsed = parseRpcBody(await callRes.text(), callId);
    if (parsed !== null && parsed.error) {
      return errorResult(rpcErrorMessage(parsed.error));
    }
    if (callRes.status < 200 || callRes.status >= 300) {
      return errorResult(`HTTP ${callRes.status}`);
    }
    if (parsed === null) return errorResult("malformed response");
    const result = parsed.result as ToolResult | undefined;
    if (result === undefined || result === null || typeof result !== "object") {
      return errorResult("malformed response");
    }
    // Hand the upstream result back exactly as received.
    return result;
  }
}

/** Build a forwarding client; tests inject a fake fetch and env through deps. */
export function createClient(deps: ForwardDeps = {}): UkcorridorClient {
  return new UkcorridorClient(deps);
}

/** One-shot helper: a fresh client for a single call (the CLI path). */
export async function callTool(
  name: string,
  args: ToolArgs,
  deps: ForwardDeps = {},
): Promise<ToolResult> {
  return new UkcorridorClient(deps).callTool(name, args);
}
