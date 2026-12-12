import type { McpServer } from "@modelcontextprotocol/server";
import * as z from "zod/v4";
import { bingGet, jsonToolResult } from "../bing-client.js";

const readOnly = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true } as const;

const country = z
  .string()
  .default("")
  .describe("Two-letter country code to scope keyword data to, e.g. 'us'. Empty string for worldwide data.");
const language = z
  .string()
  .default("en")
  .describe("Two-letter language code to scope keyword data to, e.g. 'en'.");
const startDate = z.string().describe("Start date in YYYY-MM-DD format");
const endDate = z.string().describe("End date in YYYY-MM-DD format");

export function registerKeywordTools(server: McpServer): void {
  server.registerTool(
    "bing_get_keyword",
    {
      title: "Get Keyword",
      description: "Get Bing search impression counts for one keyword over a date range, independent of any particular site. Useful for keyword research.",
      inputSchema: z.strictObject({
        query: z.string().min(1).describe("The keyword/phrase to look up"),
        country,
        language,
        start_date: startDate,
        end_date: endDate
      }),
      annotations: readOnly
    },
    async ({ query, country, language, start_date, end_date }, ctx) =>
      jsonToolResult(
        await bingGet<unknown[]>(
          "GetKeyword",
          { q: query, country, language, startDate: start_date, endDate: end_date },
          ctx.mcpReq.signal
        )
      )
  );

  server.registerTool(
    "bing_get_keyword_stats",
    {
      title: "Get Keyword Stats",
      description: "Get historical monthly search volume statistics for one keyword from Bing.",
      inputSchema: z.strictObject({
        query: z.string().min(1).describe("The keyword/phrase to look up"),
        country,
        language
      }),
      annotations: readOnly
    },
    async ({ query, country, language }, ctx) =>
      jsonToolResult(await bingGet<unknown[]>("GetKeywordStats", { q: query, country, language }, ctx.mcpReq.signal))
  );

  server.registerTool(
    "bing_get_related_keywords",
    {
      title: "Get Related Keywords",
      description: "Get keywords related to a given keyword, with Bing search impression counts for each over a date range. Useful for keyword expansion and content ideas.",
      inputSchema: z.strictObject({
        query: z.string().min(1).describe("The seed keyword/phrase to find related keywords for"),
        country,
        language,
        start_date: startDate,
        end_date: endDate
      }),
      annotations: readOnly
    },
    async ({ query, country, language, start_date, end_date }, ctx) =>
      jsonToolResult(
        await bingGet<unknown[]>(
          "GetRelatedKeywords",
          { q: query, country, language, startDate: start_date, endDate: end_date },
          ctx.mcpReq.signal
        )
      )
  );
}
