import type { McpServer } from "@modelcontextprotocol/server";
import * as z from "zod/v4";
import { bingGet, bingPost, jsonToolResult, okToolResult } from "../bing-client.js";

const siteUrl = z.string().min(1).describe("Fully-qualified site URL as it appears in Bing Webmaster Tools");
const readOnly = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true } as const;

export function registerContentBlockingTools(server: McpServer): void {
  server.registerTool(
    "bing_get_blocked_urls",
    {
      title: "Get Blocked URLs",
      description: "List pages or directories currently blocked from Bing's index for a site.",
      inputSchema: z.strictObject({ site_url: siteUrl }),
      annotations: readOnly
    },
    async ({ site_url }, ctx) => jsonToolResult(await bingGet<unknown[]>("GetBlockedUrls", { siteUrl: site_url }, ctx.mcpReq.signal))
  );

  server.registerTool(
    "bing_add_blocked_url",
    {
      title: "Add Blocked URL",
      description: "Block a page or an entire directory from Bing's index. Bing's own API documentation only confirms EntityType 0 = single page and 1 = directory, and RequestType 1 = full removal (cache + index); other RequestType values are undocumented, so prefer the defaults unless you have verified another value in the Bing Webmaster Tools UI.",
      inputSchema: z.strictObject({
        site_url: siteUrl,
        url: z.string().min(1).describe("The page or directory URL to block"),
        entity_type: z
          .union([z.literal(0).describe("Page"), z.literal(1).describe("Directory")])
          .default(0)
          .describe("Whether 'url' identifies a single page (0) or an entire directory (1)"),
        request_type: z
          .number()
          .int()
          .default(1)
          .describe("Removal type; 1 = full removal (cache and index) per Bing's documented sample")
      }),
      annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: true }
    },
    async ({ site_url, url, entity_type, request_type }, ctx) => {
      await bingPost(
        "AddBlockedUrl",
        {},
        {
          siteUrl: site_url,
          blockedUrl: {
            __type: "BlockedUrl:#Microsoft.Bing.Webmaster.Api",
            Date: "/Date(0-0000)/",
            EntityType: entity_type,
            RequestType: request_type,
            Url: url
          }
        },
        ctx.mcpReq.signal
      );
      return okToolResult(`Blocked '${url}' from Bing's index for '${site_url}'.`);
    }
  );

  server.registerTool(
    "bing_remove_blocked_url",
    {
      title: "Remove Blocked URL",
      description: "Unblock a previously blocked page or directory, restoring it to eligibility for Bing's index.",
      inputSchema: z.strictObject({
        site_url: siteUrl,
        url: z.string().min(1).describe("The previously blocked page or directory URL to unblock"),
        entity_type: z
          .union([z.literal(0).describe("Page"), z.literal(1).describe("Directory")])
          .default(0)
          .describe("Whether 'url' identifies a single page (0) or an entire directory (1)"),
        request_type: z.number().int().default(1).describe("The removal type originally used when blocking this URL")
      }),
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: true }
    },
    async ({ site_url, url, entity_type, request_type }, ctx) => {
      await bingPost(
        "RemoveBlockedUrl",
        {},
        {
          siteUrl: site_url,
          blockedUrl: {
            __type: "BlockedUrl:#Microsoft.Bing.Webmaster.Api",
            Date: "/Date(0-0000)/",
            EntityType: entity_type,
            RequestType: request_type,
            Url: url
          }
        },
        ctx.mcpReq.signal
      );
      return okToolResult(`Unblocked '${url}' for '${site_url}'.`);
    }
  );

  server.registerTool(
    "bing_get_active_page_preview_blocks",
    {
      title: "Get Active Page Preview Blocks",
      description: "List pages for which Bing is currently blocked from showing a page preview (thumbnail/snapshot) in search results.",
      inputSchema: z.strictObject({ site_url: siteUrl }),
      annotations: readOnly
    },
    async ({ site_url }, ctx) =>
      jsonToolResult(await bingGet<unknown[]>("GetActivePagePreviewBlocks", { siteUrl: site_url }, ctx.mcpReq.signal))
  );

  server.registerTool(
    "bing_add_page_preview_block",
    {
      title: "Add Page Preview Block",
      description: "Block Bing from showing a page preview (thumbnail/snapshot) for one page in search results. Bing's documentation does not publish the exact numeric values of the BlockReason enum; pass the value shown in Bing Webmaster Tools' page preview block UI, or 0 if unsure.",
      inputSchema: z.strictObject({
        site_url: siteUrl,
        url: z.string().min(1).describe("The page URL to block the preview for"),
        reason: z.number().int().default(0).describe("Numeric BlockReason code from Bing Webmaster Tools")
      }),
      annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: true }
    },
    async ({ site_url, url, reason }, ctx) => {
      await bingPost("AddPagePreviewBlock", {}, { siteUrl: site_url, url, reason }, ctx.mcpReq.signal);
      return okToolResult(`Blocked the page preview for '${url}' on '${site_url}'.`);
    }
  );

  server.registerTool(
    "bing_remove_page_preview_block",
    {
      title: "Remove Page Preview Block",
      description: "Remove a previously added page preview block for one page.",
      inputSchema: z.strictObject({
        site_url: siteUrl,
        url: z.string().min(1).describe("The page URL to remove the preview block from")
      }),
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: true }
    },
    async ({ site_url, url }, ctx) => {
      await bingPost("RemovePagePreviewBlock", {}, { siteUrl: site_url, url }, ctx.mcpReq.signal);
      return okToolResult(`Removed the page preview block for '${url}' on '${site_url}'.`);
    }
  );
}
