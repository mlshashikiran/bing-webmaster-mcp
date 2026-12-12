import type { McpServer } from "@modelcontextprotocol/server";
import * as z from "zod/v4";
import { bingGet, bingPost, jsonToolResult, okToolResult } from "../bing-client.js";

const siteUrl = z.string().min(1).describe("Fully-qualified site URL as it appears in Bing Webmaster Tools");
const readOnly = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true } as const;

// Bing's public docs for the CountryRegionSettings object list the type but do not publish its
// field names or a JSON sample. Field names below (Country, TwoLetterLanguageCode, ChangeType) follow
// Bing Webmaster Tools' own "Geo Targeting" UI terminology; confirm against your account's dashboard
// if a call is rejected for an unexpected field.
const countryRegionSettings = z.object({
  country: z.string().describe("Two-letter country/region code to target, e.g. 'US'. Empty string clears country targeting."),
  two_letter_language_code: z.string().optional().describe("Optional two-letter language code associated with this setting"),
  change_type: z.enum(["Domain", "Subdomain", "Directory"]).default("Domain").describe("Scope the geo-targeting setting applies to")
});

export function registerRegionalTools(server: McpServer): void {
  server.registerTool(
    "bing_get_country_region_settings",
    {
      title: "Get Country Region Settings",
      description: "Get the geo-targeting (country/region) settings currently configured for a site.",
      inputSchema: z.strictObject({ site_url: siteUrl }),
      annotations: readOnly
    },
    async ({ site_url }, ctx) =>
      jsonToolResult(await bingGet<unknown[]>("GetCountryRegionSettings", { siteUrl: site_url }, ctx.mcpReq.signal))
  );

  server.registerTool(
    "bing_add_country_region_settings",
    {
      title: "Add Country Region Settings",
      description: "Add a geo-targeting (country/region) setting for a site, directory, or subdomain.",
      inputSchema: z.strictObject({ site_url: siteUrl, settings: countryRegionSettings }),
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: true }
    },
    async ({ site_url, settings }, ctx) => {
      await bingPost(
        "AddCountryRegionSettings",
        {},
        {
          siteUrl: site_url,
          settings: {
            Country: settings.country,
            TwoLetterLanguageCode: settings.two_letter_language_code ?? "",
            ChangeType: settings.change_type
          }
        },
        ctx.mcpReq.signal
      );
      return okToolResult(`Added country/region setting for '${site_url}'.`);
    }
  );

  server.registerTool(
    "bing_remove_country_region_settings",
    {
      title: "Remove Country Region Settings",
      description: "Remove a previously configured geo-targeting (country/region) setting from a site.",
      inputSchema: z.strictObject({ site_url: siteUrl, settings: countryRegionSettings }),
      annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: true }
    },
    async ({ site_url, settings }, ctx) => {
      await bingPost(
        "RemoveCountryRegionSettings",
        {},
        {
          siteUrl: site_url,
          settings: {
            Country: settings.country,
            TwoLetterLanguageCode: settings.two_letter_language_code ?? "",
            ChangeType: settings.change_type
          }
        },
        ctx.mcpReq.signal
      );
      return okToolResult(`Removed country/region setting from '${site_url}'.`);
    }
  );
}
