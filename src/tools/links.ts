import type { McpServer } from "@modelcontextprotocol/server";
import * as z from "zod/v4";
import { bingGet, bingPost, jsonToolResult, okToolResult } from "../bing-client.js";

const siteUrl = z.string().min(1).describe("Fully-qualified site URL as it appears in Bing Webmaster Tools");
const readOnly = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true } as const;

export function registerLinkTools(server: McpServer): void {
  server.registerTool(
    "bing_get_link_counts",
    {
      title: "Get Link Counts",
      description: "List the pages of a site that have inbound (backlink) links, with the count of links to each page.",
      inputSchema: z.strictObject({
        site_url: siteUrl,
        page: z.number().int().min(0).default(0).describe("Zero-based page number of results to return")
      }),
      annotations: readOnly
    },
    async ({ site_url, page }, ctx) =>
      jsonToolResult(await bingGet<unknown[]>("GetLinkCounts", { siteUrl: site_url, page }, ctx.mcpReq.signal))
  );

  server.registerTool(
    "bing_get_url_links",
    {
      title: "Get URL Links",
      description: "List the specific inbound links (referring URLs) pointing to one page of a site.",
      inputSchema: z.strictObject({
        site_url: siteUrl,
        url: z.string().min(1).describe("The exact page URL to get inbound links for"),
        page: z.number().int().min(0).default(0).describe("Zero-based page number of results to return")
      }),
      annotations: readOnly
    },
    async ({ site_url, url, page }, ctx) =>
      jsonToolResult(await bingGet<unknown[]>("GetUrlLinks", { siteUrl: site_url, Url: url, page }, ctx.mcpReq.signal))
  );

  server.registerTool(
    "bing_get_connected_pages",
    {
      title: "Get Connected Pages",
      description: "List pages the caller has registered as 'connected' to a site (pages elsewhere that link to it, declared manually rather than discovered by crawling).",
      inputSchema: z.strictObject({ site_url: siteUrl }),
      annotations: readOnly
    },
    async ({ site_url }, ctx) => jsonToolResult(await bingGet<unknown[]>("GetConnectedPages", { siteUrl: site_url }, ctx.mcpReq.signal))
  );

  server.registerTool(
    "bing_add_connected_page",
    {
      title: "Add Connected Page",
      description: "Register an external page as linking to (connected to) a site.",
      inputSchema: z.strictObject({
        site_url: siteUrl,
        connected_page_url: z.string().min(1).describe("The external page URL that links to this site")
      }),
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: true }
    },
    async ({ site_url, connected_page_url }, ctx) => {
      await bingPost("AddConnectedPage", {}, { siteUrl: site_url, connectedPage: connected_page_url }, ctx.mcpReq.signal);
      return okToolResult(`Registered '${connected_page_url}' as a connected page for '${site_url}'.`);
    }
  );
}
