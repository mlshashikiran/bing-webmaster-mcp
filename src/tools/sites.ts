import type { McpServer } from "@modelcontextprotocol/server";
import * as z from "zod/v4";
import { bingGet, bingPost, jsonToolResult, okToolResult } from "../bing-client.js";

const siteUrl = z.string().min(1).describe("Fully-qualified site URL as it appears in Bing Webmaster Tools, e.g. 'https://example.com/'");

export function registerSiteTools(server: McpServer): void {
  server.registerTool(
    "bing_get_user_sites",
    {
      title: "Get User Sites",
      description:
        "List every site in the caller's Bing Webmaster Tools account, verified or pending. Use this first to discover valid site URLs for every other bing_* tool.",
      inputSchema: z.strictObject({}),
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true }
    },
    async (_args, ctx) => {
      const sites = await bingGet<unknown[]>("GetUserSites", {}, ctx.mcpReq.signal);
      return jsonToolResult(sites);
    }
  );

  server.registerTool(
    "bing_add_site",
    {
      title: "Add Site",
      description:
        "Add a new, unverified site to the caller's Bing Webmaster Tools account. The site must be verified afterwards with bing_verify_site before most other operations will work on it.",
      inputSchema: z.strictObject({ site_url: siteUrl }),
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: true }
    },
    async ({ site_url }, ctx) => {
      await bingPost("AddSite", {}, { siteUrl: site_url }, ctx.mcpReq.signal);
      return okToolResult(`Site '${site_url}' was added to the account. Verify ownership with bing_verify_site before using other site-scoped tools.`);
    }
  );

  server.registerTool(
    "bing_verify_site",
    {
      title: "Verify Site",
      description:
        "Ask Bing to verify ownership of a site previously added with bing_add_site, using whichever verification method (meta tag, XML file, DNS, etc.) was configured in Bing Webmaster Tools. Returns whether verification succeeded.",
      inputSchema: z.strictObject({ site_url: siteUrl }),
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: true }
    },
    async ({ site_url }, ctx) => {
      const verified = await bingPost<boolean>("VerifySite", {}, { siteUrl: site_url }, ctx.mcpReq.signal);
      return jsonToolResult({ site_url, verified });
    }
  );

  server.registerTool(
    "bing_remove_site",
    {
      title: "Remove Site",
      description: "Permanently remove a site from the caller's Bing Webmaster Tools account. This cannot be undone from this API.",
      inputSchema: z.strictObject({ site_url: siteUrl }),
      annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: true }
    },
    async ({ site_url }, ctx) => {
      await bingPost("RemoveSite", {}, { siteUrl: site_url }, ctx.mcpReq.signal);
      return okToolResult(`Site '${site_url}' was removed from the account.`);
    }
  );

  server.registerTool(
    "bing_get_site_roles",
    {
      title: "Get Site Roles",
      description: "List the users who have been delegated access (administrator or read-only) to a site, or to the whole account.",
      inputSchema: z.strictObject({
        site_url: siteUrl,
        all_delegated_users: z.boolean().default(false).describe("When true, list all users delegated anywhere on the account instead of just this site")
      }),
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true }
    },
    async ({ site_url, all_delegated_users }, ctx) => {
      const roles = await bingGet<unknown[]>(
        "GetSiteRoles",
        { siteUrl: site_url, allDelegatedUsers: all_delegated_users },
        ctx.mcpReq.signal
      );
      return jsonToolResult(roles);
    }
  );

  server.registerTool(
    "bing_add_site_roles",
    {
      title: "Add Site Roles",
      description:
        "Delegate access to a site (or a sub-path of it) to another user's email address, as administrator or read-only. The invited user must accept using the given authentication code in Bing Webmaster Tools.",
      inputSchema: z.strictObject({
        site_url: siteUrl,
        delegated_url: z.string().min(1).describe("The URL or sub-path being delegated, e.g. 'https://example.com/blog/'"),
        user_email: z.string().describe("Email address of the user to delegate access to"),
        authentication_code: z.string().describe("Authentication code the delegated user will use to accept access"),
        is_administrator: z.boolean().default(false).describe("Grant administrator rights instead of a lesser role"),
        is_read_only: z.boolean().default(true).describe("Grant read-only access instead of write access")
      }),
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: true }
    },
    async ({ site_url, delegated_url, user_email, authentication_code, is_administrator, is_read_only }, ctx) => {
      await bingPost(
        "AddSiteRoles",
        {},
        {
          siteUrl: site_url,
          delegatedUrl: delegated_url,
          userEmail: user_email,
          authenticationCode: authentication_code,
          isAdministrator: is_administrator,
          isReadOnly: is_read_only
        },
        ctx.mcpReq.signal
      );
      return okToolResult(`Delegated access to '${delegated_url}' was sent to ${user_email}.`);
    }
  );

  server.registerTool(
    "bing_remove_site_role",
    {
      title: "Remove Site Role",
      description: "Revoke a previously delegated user's access to a site.",
      inputSchema: z.strictObject({
        site_url: siteUrl,
        delegated_url: z.string().min(1).describe("The delegated URL or sub-path to revoke access to"),
        user_email: z.string().describe("Email address of the delegated user to revoke")
      }),
      annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: true }
    },
    async ({ site_url, delegated_url, user_email }, ctx) => {
      await bingPost(
        "RemoveSiteRole",
        {},
        { siteUrl: site_url, siteRoles: { DelegatedUrl: delegated_url, UserEmail: user_email } },
        ctx.mcpReq.signal
      );
      return okToolResult(`Access for ${user_email} to '${delegated_url}' was revoked.`);
    }
  );
}
