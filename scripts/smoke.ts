/**
 * Self-check: starts the built server over stdio and confirms it advertises
 * the full set of bing_* tools. Does not call the live Bing API (no network
 * calls here; calling a tool requires a real BING_WEBMASTER_API_KEY).
 * Run with: npm run build && npm run smoke
 */
import { strict as assert } from "node:assert";
import { Client } from "@modelcontextprotocol/client";
import { getDefaultEnvironment, StdioClientTransport } from "@modelcontextprotocol/client/stdio";

const client = new Client({ name: "smoke-test", version: "1.0.0" });
await client.connect(
  new StdioClientTransport({
    command: "node",
    args: ["dist/index.js"],
    env: { ...getDefaultEnvironment(), BING_WEBMASTER_API_KEY: process.env.BING_WEBMASTER_API_KEY ?? "dummy-smoke-test-key" }
  })
);

const { tools } = await client.listTools();
console.error(`Discovered ${tools.length} tools`);
assert.ok(tools.length >= 40, `expected at least 40 tools, got ${tools.length}`);

const names = tools.map(tool => tool.name);
assert.ok(names.every(name => name.startsWith("bing_")), "every tool name must start with bing_");
assert.ok(new Set(names).size === names.length, "tool names must be unique");

for (const expected of ["bing_get_user_sites", "bing_submit_url", "bing_get_query_stats", "bing_save_crawl_settings"]) {
  assert.ok(names.includes(expected), `missing expected tool ${expected}`);
}

for (const tool of tools) {
  assert.ok(tool.annotations, `${tool.name} is missing annotations`);
  assert.ok(typeof tool.annotations?.readOnlyHint === "boolean", `${tool.name} is missing readOnlyHint`);
}

// bing_get_user_sites takes no arguments; a strict empty-object schema should reject extras
const invalid = await client.callTool({ name: "bing_get_user_sites", arguments: { unexpected: true } });
assert.equal(invalid.isError, true, "unexpected extra argument should be rejected");

await client.close();
console.error(`Smoke test passed: ${tools.length} tools registered`);
