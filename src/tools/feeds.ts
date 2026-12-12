import type { McpServer } from "@modelcontextprotocol/server";
import * as z from "zod/v4";
import { bingGet, bingPost, jsonToolResult, okToolResult } from "../bing-client.js";

const siteUrl = z.string().min(1).describe("Fully-qualified site URL as it appears in Bing Webmaster Tools");
const readOnly = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true } as const;

export function registerFeedTools(server: McpServer): void {
  server.registerTool(
    "bing_get_feeds",
    {
      title: "Get Feeds",
      description: "List every top-level sitemap/feed submitted for a site.",
      inputSchema: z.strictObject({ site_url: siteUrl }),
      annotations: readOnly
    },
    async ({ site_url }, ctx) => jsonToolResult(await bingGet<unknown[]>("GetFeeds", { siteUrl: site_url }, ctx.mcpReq.signal))
  );

  server.registerTool(
    "bing_get_feed_details",
    {
      title: "Get Feed Details",
      description: "Get the details of one submitted feed, including the child URLs/sub-feeds it contains if it is a sitemap index.",
      inputSchema: z.strictObject({
        site_url: siteUrl,
        feed_url: z.string().min(1).describe("The exact feed/sitemap URL to get details for")
      }),
      annotations: readOnly
    },
    async ({ site_url, feed_url }, ctx) =>
      jsonToolResult(await bingGet<unknown>("GetFeedDetails", { siteUrl: site_url, Url: feed_url }, ctx.mcpReq.signal))
  );

  server.registerTool(
    "bing_submit_feed",
    {
      title: "Submit Feed",
      description: "Submit a new sitemap or sitemap index (RSS/Atom feed also accepted) for a site, telling Bing where to find it.",
      inputSchema: z.strictObject({
        site_url: siteUrl,
        feed_url: z.string().min(1).describe("The full URL of the sitemap/feed file to submit, e.g. 'https://example.com/sitemap.xml'")
      }),
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true }
    },
    async ({ site_url, feed_url }, ctx) => {
      await bingPost("SubmitFeed", {}, { siteUrl: site_url, feedUrl: feed_url }, ctx.mcpReq.signal);
      return okToolResult(`Submitted feed '${feed_url}' for '${site_url}'.`);
    }
  );

  server.registerTool(
    "bing_remove_feed",
    {
      title: "Remove Feed",
      description: "Remove a previously submitted sitemap/feed from a site.",
      inputSchema: z.strictObject({
        site_url: siteUrl,
        feed_url: z.string().min(1).describe("The exact feed/sitemap URL to remove")
      }),
      annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: true }
    },
    async ({ site_url, feed_url }, ctx) => {
      await bingPost("RemoveFeed", {}, { siteUrl: site_url, feedUrl: feed_url }, ctx.mcpReq.signal);
      return okToolResult(`Removed feed '${feed_url}' from '${site_url}'.`);
    }
  );
}
