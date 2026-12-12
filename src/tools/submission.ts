import type { McpServer } from "@modelcontextprotocol/server";
import * as z from "zod/v4";
import { bingGet, bingPost, jsonToolResult, okToolResult } from "../bing-client.js";

const siteUrl = z.string().min(1).describe("Fully-qualified site URL as it appears in Bing Webmaster Tools");

export function registerSubmissionTools(server: McpServer): void {
  server.registerTool(
    "bing_submit_url",
    {
      title: "Submit URL",
      description:
        "Submit a single URL to Bing for crawling and indexing (Bing's URL Submission API / IndexNow-style submission). Use bing_submit_url_batch for more than one URL at a time. Subject to a daily quota; check with bing_get_url_submission_quota.",
      inputSchema: z.strictObject({
        site_url: siteUrl,
        url: z.string().min(1).describe("The exact URL to submit for crawling, e.g. 'https://example.com/new-page.html'")
      }),
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true }
    },
    async ({ site_url, url }, ctx) => {
      await bingPost("SubmitUrl", {}, { siteUrl: site_url, url }, ctx.mcpReq.signal);
      return okToolResult(`Submitted '${url}' to Bing for crawling.`);
    }
  );

  server.registerTool(
    "bing_submit_url_batch",
    {
      title: "Submit URL Batch",
      description:
        "Submit up to several thousand URLs for a site to Bing for crawling in one call. Use this instead of repeated bing_submit_url calls when submitting many URLs. Subject to a daily quota; check with bing_get_url_submission_quota.",
      inputSchema: z.strictObject({
        site_url: siteUrl,
        urls: z.array(z.string().min(1)).min(1).max(10_000).describe("The list of exact URLs to submit for crawling")
      }),
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true }
    },
    async ({ site_url, urls }, ctx) => {
      await bingPost("SubmitUrlBatch", {}, { siteUrl: site_url, urlList: urls }, ctx.mcpReq.signal);
      return okToolResult(`Submitted ${urls.length} URL(s) for '${site_url}' to Bing for crawling.`);
    }
  );

  server.registerTool(
    "bing_submit_content",
    {
      title: "Submit Content",
      description:
        "Push the full HTTP response (status line, headers, and body, base64-encoded) and optional JSON-LD structured data for a URL directly to Bing, bypassing a live crawl. Useful for content behind auth or not yet publicly reachable. Up to 10MB uncompressed payload per request; check quota with bing_get_content_submission_quota.",
      inputSchema: z.strictObject({
        site_url: siteUrl,
        url: z.string().min(1).describe("The URL this content belongs to, e.g. 'https://example.com/page1.html'"),
        http_message_base64: z
          .string()
          .min(1)
          .describe(
            "Base64-encoded HTTP response: status line (e.g. 'HTTP/1.1 200 OK'), headers, a blank CRLF-terminated line, then the body. Every line must end CRLF."
          ),
        structured_data_base64: z
          .string()
          .default("")
          .describe("Base64-encoded JSON-LD structured data for non-HTML content (images, PDFs). Empty string if none."),
        dynamic_serving: z
          .union([
            z.literal(0).describe("none"),
            z.literal(1).describe("PC/laptop"),
            z.literal(2).describe("mobile"),
            z.literal(3).describe("AMP"),
            z.literal(4).describe("tablet"),
            z.literal(5).describe("non-visual browser")
          ])
          .default(0)
          .describe("Set above 0 only if the site serves different content to different device types for this URL")
      }),
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true }
    },
    async ({ site_url, url, http_message_base64, structured_data_base64, dynamic_serving }, ctx) => {
      await bingPost(
        "SubmitContent",
        {},
        {
          siteUrl: site_url,
          url,
          httpMessage: http_message_base64,
          structuredData: structured_data_base64,
          dynamicServing: dynamic_serving
        },
        ctx.mcpReq.signal
      );
      return okToolResult(`Submitted content for '${url}' directly to Bing.`);
    }
  );

  server.registerTool(
    "bing_get_url_submission_quota",
    {
      title: "Get URL Submission Quota",
      description: "Check the remaining daily and monthly quota for bing_submit_url / bing_submit_url_batch for a site.",
      inputSchema: z.strictObject({ site_url: siteUrl }),
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true }
    },
    async ({ site_url }, ctx) => {
      const quota = await bingGet<unknown>("GetUrlSubmissionQuota", { siteUrl: site_url }, ctx.mcpReq.signal);
      return jsonToolResult(quota);
    }
  );

  server.registerTool(
    "bing_get_content_submission_quota",
    {
      title: "Get Content Submission Quota",
      description: "Check the remaining quota for bing_submit_content for a site.",
      inputSchema: z.strictObject({ site_url: siteUrl }),
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true }
    },
    async ({ site_url }, ctx) => {
      const quota = await bingGet<unknown>("GetContentSubmissionQuota", { siteUrl: site_url }, ctx.mcpReq.signal);
      return jsonToolResult(quota);
    }
  );

  server.registerTool(
    "bing_fetch_url",
    {
      title: "Fetch URL",
      description: "Ask Bingbot to fetch a single URL on demand, similar to 'Fetch as Bingbot' in the dashboard. Use bing_get_fetched_urls / bing_get_fetched_url_details to see the result afterwards.",
      inputSchema: z.strictObject({
        site_url: siteUrl,
        url: z.string().min(1).describe("The URL to have Bingbot fetch")
      }),
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true }
    },
    async ({ site_url, url }, ctx) => {
      await bingPost("FetchUrl", {}, { siteUrl: site_url, url }, ctx.mcpReq.signal);
      return okToolResult(`Requested a Bingbot fetch of '${url}'. Check bing_get_fetched_urls or bing_get_fetched_url_details shortly for the result.`);
    }
  );

  server.registerTool(
    "bing_get_fetched_urls",
    {
      title: "Get Fetched URLs",
      description: "List URLs previously requested via bing_fetch_url for a site, with their fetch status.",
      inputSchema: z.strictObject({ site_url: siteUrl }),
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true }
    },
    async ({ site_url }, ctx) => {
      const fetched = await bingGet<unknown[]>("GetFetchedUrls", { siteUrl: site_url }, ctx.mcpReq.signal);
      return jsonToolResult(fetched);
    }
  );

  server.registerTool(
    "bing_get_fetched_url_details",
    {
      title: "Get Fetched URL Details",
      description: "Get the full details (headers, status, timing) of a single on-demand Bingbot fetch previously requested with bing_fetch_url.",
      inputSchema: z.strictObject({
        site_url: siteUrl,
        url: z.string().min(1).describe("The previously-fetched URL to get details for")
      }),
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true }
    },
    async ({ site_url, url }, ctx) => {
      const details = await bingGet<unknown>("GetFetchedUrlDetails", { siteUrl: site_url, url }, ctx.mcpReq.signal);
      return jsonToolResult(details);
    }
  );
}
