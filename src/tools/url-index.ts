import type { McpServer } from "@modelcontextprotocol/server";
import * as z from "zod/v4";
import { bingGet, jsonToolResult } from "../bing-client.js";

const siteUrl = z.string().min(1).describe("Fully-qualified site URL as it appears in Bing Webmaster Tools");
const readOnly = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true } as const;

export function registerUrlIndexTools(server: McpServer): void {
  server.registerTool(
    "bing_get_url_info",
    {
      title: "Get URL Info",
      description: "Get Bing's index details for a single page: whether it is indexed, when it was last crawled, and its indexing status.",
      inputSchema: z.strictObject({
        site_url: siteUrl,
        url: z.string().min(1).describe("The exact page URL to look up")
      }),
      annotations: readOnly
    },
    async ({ site_url, url }, ctx) => jsonToolResult(await bingGet<unknown>("GetUrlInfo", { siteUrl: site_url, url }, ctx.mcpReq.signal))
  );

  server.registerTool(
    "bing_get_url_traffic_info",
    {
      title: "Get URL Traffic Info",
      description: "Get Bing index traffic details (impressions, clicks) for a single page.",
      inputSchema: z.strictObject({
        site_url: siteUrl,
        url: z.string().min(1).describe("The exact page URL to look up")
      }),
      annotations: readOnly
    },
    async ({ site_url, url }, ctx) => jsonToolResult(await bingGet<unknown>("GetUrlTrafficInfo", { siteUrl: site_url, url }, ctx.mcpReq.signal))
  );

  server.registerTool(
    "bing_get_children_url_info",
    {
      title: "Get Children URL Info",
      description: "Get index details for every page Bing has indexed under a given directory path, e.g. everything under 'https://example.com/blog/'.",
      inputSchema: z.strictObject({
        site_url: siteUrl,
        directory_url: z.string().min(1).describe("The directory path to list indexed children for, e.g. 'https://example.com/blog/'"),
        page: z.number().int().min(0).default(0).describe("Zero-based page number of results to return"),
        filter: z
          .enum(["None", "Flagged", "Indexed", "NotIndexed"])
          .default("None")
          .describe("Restrict results to pages matching this indexing status")
      }),
      annotations: readOnly
    },
    async ({ site_url, directory_url, page, filter }, ctx) =>
      jsonToolResult(
        await bingGet<unknown[]>(
          "GetChildrenUrlInfo",
          { siteUrl: site_url, Url: directory_url, page, filterProperties: filter },
          ctx.mcpReq.signal
        )
      )
  );

  server.registerTool(
    "bing_get_children_url_traffic_info",
    {
      title: "Get Children URL Traffic Info",
      description: "Get index traffic details (impressions, clicks) for every page Bing has indexed under a given directory path.",
      inputSchema: z.strictObject({
        site_url: siteUrl,
        directory_url: z.string().min(1).describe("The directory path to list indexed children for"),
        page: z.number().int().min(0).default(0).describe("Zero-based page number of results to return")
      }),
      annotations: readOnly
    },
    async ({ site_url, directory_url, page }, ctx) =>
      jsonToolResult(
        await bingGet<unknown[]>("GetChildrenUrlTrafficInfo", { siteUrl: site_url, Url: directory_url, page }, ctx.mcpReq.signal)
      )
  );
}
