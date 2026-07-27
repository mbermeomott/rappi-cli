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

app.use("/mcp", async (c, next) => {
  const auth = c.req.header("authorization");
  if (auth !== `Bearer ${API_KEY}`) {
    return c.json({ error: "Unauthorized" }, 401);
  }
  await next();
});

app.all("/mcp", async (c) => {
  // Stateless mode: a fresh server + transport per request, no shared session state.
  const server = createRappiServer();
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
  });
  await server.connect(transport);
  return transport.handleRequest(c.req.raw);
});

const port = Number(process.env.PORT) || 3200;
console.error(`[rappi-mcp-http] listening on :${port}`);

export default {
  port,
  fetch: app.fetch,
};
