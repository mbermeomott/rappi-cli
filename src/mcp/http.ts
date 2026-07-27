#!/usr/bin/env bun
import { Hono } from "hono";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { createRappiServer } from "./server";

const API_KEY = process.env.MCP_API_KEY;
if (!API_KEY) {
  throw new Error("MCP_API_KEY env var is required to run the remote MCP server");
}

const app = new Hono();

app.get("/", (c) => c.text("rappi-mcp: ok"));

app.get("/debug/env/:key", (c) => {
  if (c.req.param("key") !== API_KEY) return c.json({ error: "Unauthorized" }, 401);
  const token = process.env.RAPPI_TOKEN ?? "";
  return c.json({
    tokenLen: token.length,
    tokenPrefix: token.slice(0, 10),
    tokenSuffix: token.slice(-6),
    deviceId: process.env.RAPPI_DEVICE_ID ?? null,
    lat: process.env.RAPPI_LAT ?? null,
    lng: process.env.RAPPI_LNG ?? null,
  });
});

// Two ways to authenticate: an `Authorization: Bearer <key>` header (for
// curl/CLI clients), or the key embedded in the URL path as /mcp/<key> —
// needed because claude.ai's custom connector UI only takes a single URL
// field (plus OAuth client id/secret, which this simple server doesn't use).
async function requireAuth(c: any, next: () => Promise<void>) {
  const auth = c.req.header("authorization");
  const keyFromPath = c.req.param("key");
  const ok = auth === `Bearer ${API_KEY}` || keyFromPath === API_KEY;
  if (!ok) return c.json({ error: "Unauthorized" }, 401);
  await next();
}

async function mcpHandler(c: any) {
  // Stateless mode: a fresh server + transport per request, no shared session state.
  const server = createRappiServer();
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
  });
  await server.connect(transport);
  return transport.handleRequest(c.req.raw);
}

app.use("/mcp", requireAuth);
app.use("/mcp/:key", requireAuth);
app.all("/mcp", mcpHandler);
app.all("/mcp/:key", mcpHandler);

const port = Number(process.env.PORT) || 3200;
console.error(`[rappi-mcp-http] listening on :${port}`);

export default {
  port,
  fetch: app.fetch,
};
