import type { McpServer } from "@modelcontextprotocol/server";
import * as z from "zod/v4";
import { bingGet, bingPost, jsonToolResult, okToolResult } from "../bing-client.js";

const siteUrl = z.string().min(1).describe("Fully-qualified site URL as it appears in Bing Webmaster Tools");

export function registerSiteMoveTools(server: McpServer): void {
  server.registerTool(
    "bing_get_site_moves",
    {
      title: "Get Site Moves",
      description: "List site-move (migration) submissions previously made for a site, e.g. domain or protocol changes, and their status.",
      inputSchema: z.strictObject({ site_url: siteUrl }),
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true }
    },
    async ({ site_url }, ctx) => {
      const moves = await bingGet<unknown[]>("GetSiteMoves", { siteUrl: site_url }, ctx.mcpReq.signal);
      return jsonToolResult(moves);
    }
  );

  // Bing's docs confirm the SubmitSiteMove(siteUrl, SiteMoveSettings) signature but do not publish
  // SiteMoveSettings' field names or a JSON sample. Field names below follow the Bing Webmaster
  // Tools "Site Move" UI terminology; confirm against your account's dashboard if a call is rejected.
  server.registerTool(
    "bing_submit_site_move",
    {
      title: "Submit Site Move",
      description:
        "Tell Bing that a site has moved to a new URL (domain, subdomain, or protocol change) so Bing can transfer ranking signals. Both the source and target sites must already be verified in Bing Webmaster Tools.",
      inputSchema: z.strictObject({
        site_url: siteUrl,
        target_url: z.string().min(1).describe("The new site URL that the old site has moved to"),
        move_type: z
          .enum(["DomainMove", "PathMove", "DomainAndPathMove"])
          .default("DomainMove")
          .describe("Category of the move; Bing's dashboard refers to this as the site move type"),
        move_page: z.boolean().default(true).describe("Whether individual pages (not just the whole domain) are moving to equivalent URLs")
      }),
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true }
    },
    async ({ site_url, target_url, move_type, move_page }, ctx) => {
      await bingPost(
        "SubmitSiteMove",
        {},
        { siteUrl: site_url, settings: { TargetUrl: target_url, MoveType: move_type, MovePage: move_page } },
        ctx.mcpReq.signal
      );
      return okToolResult(`Site move from '${site_url}' to '${target_url}' was submitted.`);
    }
  );
}
