# Bing Webmaster MCP Server

[![npm version](https://img.shields.io/npm/v/bing-webmaster-mcp-server.svg)](https://www.npmjs.com/package/bing-webmaster-mcp-server)
[![npm downloads](https://img.shields.io/npm/dm/bing-webmaster-mcp-server.svg)](https://www.npmjs.com/package/bing-webmaster-mcp-server)
[![license](https://img.shields.io/npm/l/bing-webmaster-mcp-server.svg)](LICENSE)

An MCP (Model Context Protocol) server that exposes the full [Bing Webmaster Tools API](https://learn.microsoft.com/en-us/bingwebmaster/) as 62 tools, over stdio, for use with Claude Code, Claude Desktop, or any other MCP-compatible client.

It covers every public operation in Bing's `IWebmasterApi` interface: site management, URL/content submission, traffic and keyword stats, crawl control, backlinks, content blocking, geo-targeting, URL normalization, sitemaps/feeds, and (deprecated but still callable) deep-link management.

## What it does

Every tool calls `https://ssl.bing.com/webmaster/api.svc/json/<Operation>` with your API key, through a single typed HTTP client (`src/bing-client.ts`). Read-only tools (`GET`) are annotated `readOnlyHint: true`; anything that creates, deletes, or mutates account state (adding/removing sites, submitting URLs, blocking pages, changing crawl settings, etc.) is annotated `destructiveHint`/`idempotentHint` appropriately so MCP clients can decide when to ask for confirmation.

## Tools by category

### Sites (`src/tools/sites.ts`)
- `bing_get_user_sites` — list every site in the account
- `bing_add_site` — add a new, unverified site
- `bing_verify_site` — verify ownership of an added site
- `bing_remove_site` — permanently remove a site
- `bing_get_site_roles` — list delegated users for a site
- `bing_add_site_roles` — delegate site access to another user
- `bing_remove_site_role` — revoke a delegated user's access

### Site moves (`src/tools/site-moves.ts`)
- `bing_get_site_moves` — list site-move submissions and their status
- `bing_submit_site_move` — tell Bing a site has moved (domain/subdomain/path change)

### Submission (`src/tools/submission.ts`)
- `bing_submit_url` — submit one URL for crawling
- `bing_submit_url_batch` — submit many URLs for crawling in one call
- `bing_submit_content` — push a full HTTP response + structured data directly to Bing
- `bing_get_url_submission_quota` — check remaining URL submission quota
- `bing_get_content_submission_quota` — check remaining content submission quota
- `bing_fetch_url` — request an on-demand Bingbot fetch of a URL
- `bing_get_fetched_urls` — list URLs fetched on demand
- `bing_get_fetched_url_details` — get full details of one on-demand fetch

### Traffic & stats (`src/tools/traffic.ts`)
- `bing_get_rank_and_traffic_stats` — overall daily impressions/clicks for a site
- `bing_get_query_stats` — top queries driving traffic
- `bing_get_query_traffic_stats` — daily history for one query
- `bing_get_query_page_stats` — pages that received traffic for one query
- `bing_get_query_page_detail_stats` — daily history for one query/page pair
- `bing_get_page_stats` — top pages by traffic
- `bing_get_page_query_stats` — queries that drove traffic to one page

### Crawl (`src/tools/crawl.ts`)
- `bing_get_crawl_stats` — daily Bingbot crawl statistics
- `bing_get_crawl_issues` — crawl errors/warnings for a site
- `bing_get_crawl_settings` — current crawl-rate schedule and AJAX setting
- `bing_save_crawl_settings` — update the crawl-rate schedule / AJAX setting

### URL & index info (`src/tools/url-index.ts`)
- `bing_get_url_info` — index status for a single page
- `bing_get_url_traffic_info` — traffic details for a single page
- `bing_get_children_url_info` — index status for every page under a directory
- `bing_get_children_url_traffic_info` — traffic details for every page under a directory

### Links / backlinks (`src/tools/links.ts`)
- `bing_get_link_counts` — pages with inbound links, and how many each has
- `bing_get_url_links` — the specific inbound links to one page
- `bing_get_connected_pages` — pages manually registered as linking to the site
- `bing_add_connected_page` — register an external page as linking to the site

### Keywords (`src/tools/keywords.ts`)
- `bing_get_keyword` — Bing search impressions for one keyword over a date range
- `bing_get_keyword_stats` — historical monthly search volume for one keyword
- `bing_get_related_keywords` — keywords related to a seed keyword

### Content blocking (`src/tools/content-blocking.ts`)
- `bing_get_blocked_urls` — pages/directories blocked from the index
- `bing_add_blocked_url` — block a page or directory
- `bing_remove_blocked_url` — unblock a page or directory
- `bing_get_active_page_preview_blocks` — pages with a blocked search-result preview
- `bing_add_page_preview_block` — block the preview for a page
- `bing_remove_page_preview_block` — remove a preview block

### Regional settings (`src/tools/regional.ts`)
- `bing_get_country_region_settings` — geo-targeting settings for a site
- `bing_add_country_region_settings` — add a geo-targeting setting
- `bing_remove_country_region_settings` — remove a geo-targeting setting

### URL normalization (`src/tools/url-normalization.ts`)
- `bing_get_query_parameters` — URL normalization parameters configured for a site
- `bing_add_query_parameter` — add a parameter Bing should ignore for deduplication
- `bing_remove_query_parameter` — remove a normalization parameter
- `bing_enable_disable_query_parameter` — toggle a normalization parameter on/off

### Feeds / sitemaps (`src/tools/feeds.ts`)
- `bing_get_feeds` — list submitted sitemaps/feeds
- `bing_get_feed_details` — details of one feed, including child URLs for sitemap indices
- `bing_submit_feed` — submit a new sitemap/feed
- `bing_remove_feed` — remove a submitted feed

### Deep links / sitelinks (`src/tools/deep-links.ts`) — marked obsolete by Bing, kept for completeness
- `bing_get_deep_link_algo_urls` — URLs with sitelinks
- `bing_get_deep_link` — sitelinks under one algorithmic URL
- `bing_get_deep_link_blocks` — blocked sitelinks
- `bing_add_deep_link_block` — block a sitelink
- `bing_remove_deep_link_block` — unblock a sitelink
- `bing_update_deep_link` — update a sitelink's relative weight

## Setup

Install from npm:

```bash
npm install -g bing-webmaster-mcp-server
```

Or build from source:

```bash
git clone https://github.com/mlshashikiran/bing-webmaster-mcp.git
cd bing-webmaster-mcp
npm install
npm run build
```

Get a Bing Webmaster API key: sign in to [Bing Webmaster Tools](https://www.bing.com/webmasters), open **Settings > API Access**, and generate a key there. Then set it as an environment variable:

```bash
export BING_WEBMASTER_API_KEY="your-key-here"
```

The server refuses to start without `BING_WEBMASTER_API_KEY` set.

### Verify it locally

```bash
npm run smoke   # starts the built server over stdio and checks tool registration
# or, for interactive exploration:
npx @modelcontextprotocol/inspector node dist/index.js
```

### Add to Claude Code

```bash
claude mcp add bing-webmaster --env BING_WEBMASTER_API_KEY=your-key-here -- node /absolute/path/to/bing-webmaster-mcp/dist/index.js
```

Or add directly to `.mcp.json`:

```json
{
  "mcpServers": {
    "bing-webmaster": {
      "command": "node",
      "args": ["/absolute/path/to/bing-webmaster-mcp/dist/index.js"],
      "env": {
        "BING_WEBMASTER_API_KEY": "your-key-here"
      }
    }
  }
}
```

### Add to Claude Desktop

Add the same shape to `claude_desktop_config.json` (macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`):

```json
{
  "mcpServers": {
    "bing-webmaster": {
      "command": "node",
      "args": ["/absolute/path/to/bing-webmaster-mcp/dist/index.js"],
      "env": {
        "BING_WEBMASTER_API_KEY": "your-key-here"
      }
    }
  }
}
```

Restart Claude Desktop (or run `/mcp` in Claude Code) after adding the config.

### Add to Cursor

Add to `.cursor/mcp.json` (project) or `~/.cursor/mcp.json` (global):

```json
{
  "mcpServers": {
    "bing-webmaster": {
      "command": "node",
      "args": ["/absolute/path/to/bing-webmaster-mcp/dist/index.js"],
      "env": {
        "BING_WEBMASTER_API_KEY": "your-key-here"
      }
    }
  }
}
```

### Add to Windsurf

Same block in `~/.codeium/windsurf/mcp_config.json`, then reload from Windsurf's MCP settings panel.

### Add to Cline (VS Code extension)

Same block in `cline_mcp_settings.json`, opened from Cline's MCP Servers panel ("Configure MCP Servers").

### Add to Continue.dev

In `config.yaml`, under `mcpServers`:

```yaml
mcpServers:
  - name: bing-webmaster
    command: node
    args:
      - /absolute/path/to/bing-webmaster-mcp/dist/index.js
    env:
      BING_WEBMASTER_API_KEY: your-key-here
```

### Add to Zed

In `settings.json`, under `context_servers`:

```json
{
  "context_servers": {
    "bing-webmaster": {
      "command": {
        "path": "node",
        "args": ["/absolute/path/to/bing-webmaster-mcp/dist/index.js"],
        "env": { "BING_WEBMASTER_API_KEY": "your-key-here" }
      }
    }
  }
}
```

Any other MCP-compatible client (Claude.ai web/desktop remote connectors aside) takes the same `command`/`args`/`env` shape: point it at `node` and the absolute path to `dist/index.js`, with `BING_WEBMASTER_API_KEY` set.

## Usage examples

Once the server is connected, ask your MCP client in plain language and it picks the tool. These are the underlying calls it makes.

**List your sites:**

```json
{ "name": "bing_get_user_sites", "arguments": {} }
```

**Submit a URL for crawling:**

```json
{
  "name": "bing_submit_url",
  "arguments": {
    "site_url": "https://example.com/",
    "url": "https://example.com/new-blog-post"
  }
}
```

**Submit a sitemap:**

```json
{
  "name": "bing_submit_feed",
  "arguments": {
    "site_url": "https://example.com/",
    "feed_url": "https://example.com/sitemap.xml"
  }
}
```

**Top queries driving traffic to a site:**

```json
{
  "name": "bing_get_query_stats",
  "arguments": { "site_url": "https://example.com/" }
}
```

**Crawl errors for a site:**

```json
{
  "name": "bing_get_crawl_issues",
  "arguments": { "site_url": "https://example.com/" }
}
```

**Check index status for one page:**

```json
{
  "name": "bing_get_url_info",
  "arguments": {
    "site_url": "https://example.com/",
    "url": "https://example.com/pricing"
  }
}
```

Exact argument names/types for every tool are in its Zod input schema (`src/tools/*.ts`); an MCP client's tool inspector or `npx @modelcontextprotocol/inspector node dist/index.js` lists them all.

## Notes on API documentation gaps

Bing's public `IWebmasterApi` reference confirms every method signature and most request shapes, but a few operations' nested object types are not fully documented (no published field names or JSON samples):

- **`CountryRegionSettings`** (used by `bing_add_country_region_settings` / `bing_remove_country_region_settings`) — field names (`Country`, `TwoLetterLanguageCode`, `ChangeType`) are inferred from Bing Webmaster Tools' own "Geo Targeting" UI terminology, not from a published schema.
- **`SiteMoveSettings`** (used by `bing_submit_site_move`) — field names (`TargetUrl`, `MoveType`, `MovePage`) are inferred the same way, from the dashboard's "Site Move" terminology.
- **`BlockedUrl.RequestType`** (used by `bing_add_blocked_url` / `bing_remove_blocked_url`) — only value `1` ("full removal") appears in Bing's own sample; other values exist but aren't documented, so the tool accepts any integer and defaults to `1`.
- **`BlockReason`** enum (used by `bing_add_page_preview_block`) — Bing's reference shows the parameter type but never lists the enum's numeric values, so the tool accepts a raw integer and defaults to `0`.

If a call using these tools is rejected, check the exact value Bing Webmaster Tools' own dashboard sends for the equivalent UI action (via browser dev tools) and pass that instead.

Two other obsolete-but-still-present quirks: `GetDeepLink`, `GetDeepLinkAlgoUrls`, and `UpdateDeepLink` are marked `Obsolete` in Bing's .NET reference, yet the REST operations still exist, so they are implemented but labeled deprecated in their tool descriptions. `SubmitContent`'s `httpMessage` parameter must be a base64-encoded full HTTP response (status line, headers, blank CRLF line, then body) — not just the page body — exactly as documented by Bing.

## Star History

[![Star History Chart](https://api.star-history.com/svg?repos=mlshashikiran/bing-webmaster-mcp&type=Date)](https://www.star-history.com/#mlshashikiran/bing-webmaster-mcp&Date)
