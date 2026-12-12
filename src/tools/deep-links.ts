import type { McpServer } from "@modelcontextprotocol/server";
import * as z from "zod/v4";
import { bingGet, bingPost, jsonToolResult, okToolResult } from "../bing-client.js";

const siteUrl = z.string().min(1).describe("Fully-qualified site URL as it appears in Bing Webmaster Tools");
const readOnly = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true } as const;

// Deep link sitelinks are marked Obsolete in Bing's own .NET API reference (GetDeepLink,
// GetDeepLinkAlgoUrls, UpdateDeepLink); they are kept here for completeness since the REST
// operations still exist, but Bing may reject or ignore calls to them.

export function registerDeepLinkTools(server: McpServer): void {
  server.registerTool(
    "bing_get_deep_link_algo_urls",
    {
      title: "Get Deep Link Algo URLs",
      description: "[Deprecated by Bing] List the algorithmically-chosen URLs on a site that have deep links (sitelinks) associated with them.",
      inputSchema: z.strictObject({ site_url: siteUrl }),
      annotations: readOnly
    },
    async ({ site_url }, ctx) =>
      jsonToolResult(await bingGet<unknown[]>("GetDeepLinkAlgoUrls", { siteUrl: site_url }, ctx.mcpReq.signal))
  );

  server.registerTool(
    "bing_get_deep_link",
    {
      title: "Get Deep Link",
      description: "[Deprecated by Bing] Get the deep links (sitelinks) Bing shows underneath a specific algorithmic URL.",
      inputSchema: z.strictObject({
        site_url: siteUrl,
        algo_url: z.string().min(1).describe("The algorithmic URL to get deep links for, from bing_get_deep_link_algo_urls")
      }),
      annotations: readOnly
    },
    async ({ site_url, algo_url }, ctx) =>
      jsonToolResult(await bingGet<unknown[]>("GetDeepLink", { siteUrl: site_url, Url: algo_url }, ctx.mcpReq.signal))
  );

  server.registerTool(
    "bing_get_deep_link_blocks",
    {
      title: "Get Deep Link Blocks",
      description: "List deep links (sitelinks) currently blocked from appearing for a site.",
      inputSchema: z.strictObject({ site_url: siteUrl }),
      annotations: readOnly
    },
    async ({ site_url }, ctx) =>
      jsonToolResult(await bingGet<unknown[]>("GetDeepLinkBlocks", { siteUrl: site_url }, ctx.mcpReq.signal))
  );

  server.registerTool(
    "bing_add_deep_link_block",
    {
      title: "Add Deep Link Block",
      description: "Block a specific deep link (sitelink) from appearing under an algorithmic URL in Bing search results.",
      inputSchema: z.strictObject({
        site_url: siteUrl,
        algo_url: z.string().min(1).describe("The algorithmic URL the deep link appears under"),
        deep_link_url: z.string().min(1).describe("The deep link (sitelink) URL to block"),
        deep_link_text: z.string().default("").describe("The deep link's display text, if required by the account's existing data")
      }),
      annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: true }
    },
    async ({ site_url, algo_url, deep_link_url, deep_link_text }, ctx) => {
      await bingPost(
        "AddDeepLinkBlock",
        {},
        { siteUrl: site_url, algoUrl: algo_url, deepLinkUrl: deep_link_url, deepLinkText: deep_link_text },
        ctx.mcpReq.signal
      );
      return okToolResult(`Blocked deep link '${deep_link_url}' under '${algo_url}' for '${site_url}'.`);
    }
  );

  server.registerTool(
    "bing_remove_deep_link_block",
    {
      title: "Remove Deep Link Block",
      description: "Remove a previously blocked deep link (sitelink) so it may appear again.",
      inputSchema: z.strictObject({
        site_url: siteUrl,
        algo_url: z.string().min(1).describe("The algorithmic URL the deep link appears under"),
        deep_link_url: z.string().min(1).describe("The deep link (sitelink) URL to unblock"),
        deep_link_text: z.string().default("").describe("The deep link's display text, if required by the account's existing data")
      }),
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: true }
    },
    async ({ site_url, algo_url, deep_link_url, deep_link_text }, ctx) => {
      await bingPost(
        "RemoveDeepLinkBlock",
        {},
        { siteUrl: site_url, algoUrl: algo_url, deepLinkUrl: deep_link_url, deepLinkText: deep_link_text },
        ctx.mcpReq.signal
      );
      return okToolResult(`Removed deep link block for '${deep_link_url}' under '${algo_url}' for '${site_url}'.`);
    }
  );

  server.registerTool(
    "bing_update_deep_link",
    {
      title: "Update Deep Link Weight",
      description: "[Deprecated by Bing] Update the relative weight/ranking of a deep link (sitelink) under an algorithmic URL.",
      inputSchema: z.strictObject({
        site_url: siteUrl,
        algo_url: z.string().min(1).describe("The algorithmic URL the deep link appears under"),
        deep_link_url: z.string().min(1).describe("The deep link (sitelink) URL to update"),
        weight: z.enum(["Low", "Medium", "High"]).default("Medium").describe("The deep link's relative weight")
      }),
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: true }
    },
    async ({ site_url, algo_url, deep_link_url, weight }, ctx) => {
      await bingPost(
        "UpdateDeepLink",
        {},
        { siteUrl: site_url, algoUrl: algo_url, deepLinkUrl: deep_link_url, weight },
        ctx.mcpReq.signal
      );
      return okToolResult(`Updated deep link weight for '${deep_link_url}' under '${algo_url}' to '${weight}'.`);
    }
  );
}
