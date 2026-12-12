import type { McpServer } from "@modelcontextprotocol/server";
import * as z from "zod/v4";
import { bingGet, jsonToolResult } from "../bing-client.js";

const siteUrl = z.string().min(1).describe("Fully-qualified site URL as it appears in Bing Webmaster Tools");
const readOnly = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true } as const;

export function registerTrafficTools(server: McpServer): void {
  server.registerTool(
    "bing_get_rank_and_traffic_stats",
    {
      title: "Get Rank and Traffic Stats",
      description: "Get daily search impressions and clicks for a site over its full available history. This is the overall traffic trend shown on the Bing Webmaster Tools dashboard.",
      inputSchema: z.strictObject({ site_url: siteUrl }),
      annotations: readOnly
    },
    async ({ site_url }, ctx) => jsonToolResult(await bingGet<unknown[]>("GetRankAndTrafficStats", { siteUrl: site_url }, ctx.mcpReq.signal))
  );

  server.registerTool(
    "bing_get_query_stats",
    {
      title: "Get Query Stats",
      description: "Get detailed traffic statistics (impressions, clicks, average click position) for the top search queries driving traffic to a site.",
      inputSchema: z.strictObject({ site_url: siteUrl }),
      annotations: readOnly
    },
    async ({ site_url }, ctx) => jsonToolResult(await bingGet<unknown[]>("GetQueryStats", { siteUrl: site_url }, ctx.mcpReq.signal))
  );

  server.registerTool(
    "bing_get_query_traffic_stats",
    {
      title: "Get Query Traffic Stats",
      description: "Get the daily traffic history (impressions and clicks over time) for one specific search query on a site.",
      inputSchema: z.strictObject({
        site_url: siteUrl,
        query: z.string().min(1).describe("The exact search query to get historical traffic for")
      }),
      annotations: readOnly
    },
    async ({ site_url, query }, ctx) =>
      jsonToolResult(await bingGet<unknown[]>("GetQueryTrafficStats", { siteUrl: site_url, query }, ctx.mcpReq.signal))
  );

  server.registerTool(
    "bing_get_query_page_stats",
    {
      title: "Get Query Page Stats",
      description: "Get the pages that received traffic for one specific search query on a site, with per-page impressions and clicks.",
      inputSchema: z.strictObject({
        site_url: siteUrl,
        query: z.string().min(1).describe("The exact search query to break down by page")
      }),
      annotations: readOnly
    },
    async ({ site_url, query }, ctx) =>
      jsonToolResult(await bingGet<unknown[]>("GetQueryPageStats", { siteUrl: site_url, query }, ctx.mcpReq.signal))
  );

  server.registerTool(
    "bing_get_query_page_detail_stats",
    {
      title: "Get Query Page Detail Stats",
      description: "Get the detailed daily traffic history for one specific query/page pair on a site.",
      inputSchema: z.strictObject({
        site_url: siteUrl,
        query: z.string().min(1).describe("The exact search query"),
        page: z.string().min(1).describe("The exact page URL that matched the query")
      }),
      annotations: readOnly
    },
    async ({ site_url, query, page }, ctx) =>
      jsonToolResult(await bingGet<unknown[]>("GetQueryPageDetailStats", { siteUrl: site_url, query, page }, ctx.mcpReq.signal))
  );

  server.registerTool(
    "bing_get_page_stats",
    {
      title: "Get Page Stats",
      description: "Get detailed traffic statistics (impressions, clicks) for the top pages of a site.",
      inputSchema: z.strictObject({ site_url: siteUrl }),
      annotations: readOnly
    },
    async ({ site_url }, ctx) => jsonToolResult(await bingGet<unknown[]>("GetPageStats", { siteUrl: site_url }, ctx.mcpReq.signal))
  );

  server.registerTool(
    "bing_get_page_query_stats",
    {
      title: "Get Page Query Stats",
      description: "Get the search queries that drove traffic to one specific page of a site, with per-query impressions and clicks.",
      inputSchema: z.strictObject({
        site_url: siteUrl,
        page: z.string().min(1).describe("The exact page URL to break down by query")
      }),
      annotations: readOnly
    },
    async ({ site_url, page }, ctx) =>
      jsonToolResult(await bingGet<unknown[]>("GetPageQueryStats", { siteUrl: site_url, page }, ctx.mcpReq.signal))
  );
}
