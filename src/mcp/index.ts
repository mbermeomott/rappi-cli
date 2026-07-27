#!/usr/bin/env bun
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createRappiServer } from "./server";

const server = createRappiServer();
const transport = new StdioServerTransport();
await server.connect(transport);
console.error("[rappi-mcp] server running — 14 tools available");
