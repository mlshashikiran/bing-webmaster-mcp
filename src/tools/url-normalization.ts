import type { McpServer } from "@modelcontextprotocol/server";
import * as z from "zod/v4";
import { bingGet, bingPost, jsonToolResult, okToolResult } from "../bing-client.js";

const siteUrl = z.string().min(1).describe("Fully-qualified site URL as it appears in Bing Webmaster Tools");
const readOnly = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true } as const;
const queryParameter = z
  .string()
  .regex(/^[A-Za-z0-9:_-]+$/, "May contain only unreserved letters, digits, and the colon symbol")
  .describe("The URL query-string parameter name to normalize, e.g. 'sessionid'");

export function registerUrlNormalizationTools(server: McpServer): void {
  server.registerTool(
    "bing_get_query_parameters",
    {
      title: "Get Query Parameters",
      description: "List the URL normalization (query-string) parameters configured for a site, which Bing ignores when deduplicating URLs.",
      inputSchema: z.strictObject({ site_url: siteUrl }),
      annotations: readOnly
    },
    async ({ site_url }, ctx) => jsonToolResult(await bingGet<unknown[]>("GetQueryParameters", { siteUrl: site_url }, ctx.mcpReq.signal))
  );

  server.registerTool(
    "bing_add_query_parameter",
    {
      title: "Add Query Parameter",
      description: "Tell Bing to ignore a given URL query-string parameter when deduplicating URLs for a site. A site can have only a limited number of these parameters.",
      inputSchema: z.strictObject({ site_url: siteUrl, query_parameter: queryParameter }),
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: true }
    },
    async ({ site_url, query_parameter }, ctx) => {
      await bingPost("AddQueryParameter", {}, { siteUrl: site_url, queryParameter: query_parameter }, ctx.mcpReq.signal);
      return okToolResult(`Added URL normalization parameter '${query_parameter}' for '${site_url}'.`);
    }
  );

  server.registerTool(
    "bing_remove_query_parameter",
    {
      title: "Remove Query Parameter",
      description: "Remove a previously configured URL normalization (query-string) parameter from a site.",
      inputSchema: z.strictObject({ site_url: siteUrl, query_parameter: queryParameter }),
      annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: true }
    },
    async ({ site_url, query_parameter }, ctx) => {
      await bingPost("RemoveQueryParameter", {}, { siteUrl: site_url, queryParameter: query_parameter }, ctx.mcpReq.signal);
      return okToolResult(`Removed URL normalization parameter '${query_parameter}' from '${site_url}'.`);
    }
  );

  server.registerTool(
    "bing_enable_disable_query_parameter",
    {
      title: "Enable or Disable Query Parameter",
      description: "Turn an existing URL normalization parameter for a site on or off without deleting it.",
      inputSchema: z.strictObject({
        site_url: siteUrl,
        query_parameter: queryParameter,
        is_enabled: z.boolean().describe("True to enable normalization for this parameter, false to disable it")
      }),
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: true }
    },
    async ({ site_url, query_parameter, is_enabled }, ctx) => {
      await bingPost(
        "EnableDisableQueryParameter",
        {},
        { siteUrl: site_url, queryParameter: query_parameter, isEnabled: is_enabled },
        ctx.mcpReq.signal
      );
      return okToolResult(`${is_enabled ? "Enabled" : "Disabled"} URL normalization parameter '${query_parameter}' for '${site_url}'.`);
    }
  );
}
