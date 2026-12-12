import type { McpServer } from "@modelcontextprotocol/server";
import * as z from "zod/v4";
import { bingGet, bingPost, jsonToolResult, okToolResult } from "../bing-client.js";

const siteUrl = z.string().min(1).describe("Fully-qualified site URL as it appears in Bing Webmaster Tools");
const readOnly = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true } as const;

export function registerCrawlTools(server: McpServer): void {
  server.registerTool(
    "bing_get_crawl_stats",
    {
      title: "Get Crawl Stats",
      description: "Get daily Bingbot crawl statistics for a site: pages crawled, crawl errors, and in/out links discovered.",
      inputSchema: z.strictObject({ site_url: siteUrl }),
      annotations: readOnly
    },
    async ({ site_url }, ctx) => jsonToolResult(await bingGet<unknown[]>("GetCrawlStats", { siteUrl: site_url }, ctx.mcpReq.signal))
  );

  server.registerTool(
    "bing_get_crawl_issues",
    {
      title: "Get Crawl Issues",
      description: "List crawl issues (errors, warnings) Bingbot encountered while crawling a site, such as 404s, server errors, or robots.txt blocks.",
      inputSchema: z.strictObject({ site_url: siteUrl }),
      annotations: readOnly
    },
    async ({ site_url }, ctx) => jsonToolResult(await bingGet<unknown[]>("GetCrawlIssues", { siteUrl: site_url }, ctx.mcpReq.signal))
  );

  server.registerTool(
    "bing_get_crawl_settings",
    {
      title: "Get Crawl Settings",
      description: "Get a site's current crawl control settings: the 24-hour crawl rate schedule and whether AJAX crawling is enabled.",
      inputSchema: z.strictObject({ site_url: siteUrl }),
      annotations: readOnly
    },
    async ({ site_url }, ctx) => jsonToolResult(await bingGet<unknown>("GetCrawlSettings", { siteUrl: site_url }, ctx.mcpReq.signal))
  );

  server.registerTool(
    "bing_save_crawl_settings",
    {
      title: "Save Crawl Settings",
      description: "Update a site's crawl control settings: how aggressively Bingbot should crawl in each hour of the day, and whether AJAX crawling is enabled. Overwrites the existing schedule.",
      inputSchema: z.strictObject({
        site_url: siteUrl,
        ajax_enabled: z.boolean().describe("Whether Bingbot should execute AJAX/JavaScript when crawling this site"),
        crawl_rate: z
          .array(z.number().int().min(0).max(10))
          .length(24)
          .describe("24 values (one per hour of the day, local site time), each 0-10, where higher means Bingbot may crawl more aggressively in that hour")
      }),
      annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: true }
    },
    async ({ site_url, ajax_enabled, crawl_rate }, ctx) => {
      await bingPost(
        "SaveCrawlSettings",
        {},
        { siteUrl: site_url, crawlSettings: { AjaxEnabled: ajax_enabled, CrawlRate: crawl_rate } },
        ctx.mcpReq.signal
      );
      return okToolResult(`Crawl settings for '${site_url}' were updated.`);
    }
  );
}
