#!/usr/bin/env node
/**
 * MCP server for the Bing Webmaster Tools API.
 * Serves stdio only (this is a local developer tool, not a multi-client remote service).
 */
import { McpServer } from "@modelcontextprotocol/server";
import { serveStdio } from "@modelcontextprotocol/server/stdio";

import { registerSiteTools } from "./tools/sites.js";
import { registerSiteMoveTools } from "./tools/site-moves.js";
import { registerSubmissionTools } from "./tools/submission.js";
import { registerTrafficTools } from "./tools/traffic.js";
import { registerCrawlTools } from "./tools/crawl.js";
import { registerUrlIndexTools } from "./tools/url-index.js";
import { registerLinkTools } from "./tools/links.js";
import { registerKeywordTools } from "./tools/keywords.js";
import { registerContentBlockingTools } from "./tools/content-blocking.js";
import { registerRegionalTools } from "./tools/regional.js";
import { registerUrlNormalizationTools } from "./tools/url-normalization.js";
import { registerFeedTools } from "./tools/feeds.js";
import { registerDeepLinkTools } from "./tools/deep-links.js";

function createServer(): McpServer {
  const server = new McpServer({ name: "bing-webmaster-mcp-server", version: "1.0.0" });

  registerSiteTools(server);
  registerSiteMoveTools(server);
  registerSubmissionTools(server);
  registerTrafficTools(server);
  registerCrawlTools(server);
  registerUrlIndexTools(server);
  registerLinkTools(server);
  registerKeywordTools(server);
  registerContentBlockingTools(server);
  registerRegionalTools(server);
  registerUrlNormalizationTools(server);
  registerFeedTools(server);
  registerDeepLinkTools(server);

  return server;
}

serveStdio(createServer);
console.error("bing-webmaster-mcp-server running on stdio");
