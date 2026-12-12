const API_BASE_URL = "https://ssl.bing.com/webmaster/api.svc/json";
const CHARACTER_LIMIT = 25_000;

export { CHARACTER_LIMIT };

const API_KEY = process.env.BING_WEBMASTER_API_KEY;

if (!API_KEY) {
  console.error(
    "BING_WEBMASTER_API_KEY environment variable is required. " +
      "Generate one in Bing Webmaster Tools under Settings > API Access, " +
      "then set BING_WEBMASTER_API_KEY in your MCP client configuration."
  );
  process.exit(1);
}

function httpErrorMessage(status: number, bingErrorCode?: number, bingMessage?: string): string {
  if (bingErrorCode !== undefined && bingMessage) {
    switch (bingMessage) {
      case "InvalidApiKey":
        return "Bing rejected the API key (InvalidApiKey). Check that BING_WEBMASTER_API_KEY is correct and still active in Bing Webmaster Tools > Settings > API Access.";
      case "SiteNotFound":
      case "InvalidSite":
        return `Bing could not find or verify that site (${bingMessage}). Call bing_get_user_sites to list sites you have access to, or verify the site with bing_verify_site.`;
      case "QuotaExceeded":
        return "Bing's submission quota for this operation has been reached. Check bing_get_url_submission_quota or bing_get_content_submission_quota before retrying.";
      default:
        return `The Bing Webmaster API returned error ${bingErrorCode}: ${bingMessage}.`;
    }
  }
  switch (status) {
    case 400:
      return "The Bing Webmaster API rejected the request (HTTP 400). Check that all required parameters are present and correctly formatted.";
    case 401:
    case 403:
      return "The Bing Webmaster API rejected the API key. Check that BING_WEBMASTER_API_KEY is valid and has not been revoked.";
    case 404:
      return "Not found. Check the site URL or resource identifier.";
    case 429:
      return "Rate limit exceeded on the Bing Webmaster API. Wait before making more requests.";
    default:
      return `The Bing Webmaster API returned HTTP ${status}.`;
  }
}

export class BingApiError extends Error {
  constructor(readonly status: number, readonly bingErrorCode?: number) {
    super(httpErrorMessage(status, bingErrorCode));
  }
}

type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };

interface BingErrorBody {
  ErrorCode?: number;
  Message?: string;
}

async function parseJsonSafe(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

/**
 * Single typed entry point for every Bing Webmaster API call. GET operations pass
 * query params; POST operations (anything that mutates state) pass a JSON body.
 * Every tool in src/tools/*.ts goes through this function rather than calling
 * fetch directly, so auth, error mapping, and timeouts live in one place.
 */
export async function bingApiRequest<T>(
  operation: string,
  method: "GET" | "POST",
  params: Record<string, string | number | boolean | undefined>,
  body: JsonValue | undefined,
  signal: AbortSignal
): Promise<T> {
  const url = new URL(`${API_BASE_URL}/${operation}`);
  url.searchParams.set("apikey", API_KEY as string);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined) url.searchParams.set(key, String(value));
  }

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers: {
        Accept: "application/json",
        ...(method === "POST" ? { "Content-Type": "application/json; charset=utf-8" } : {})
      },
      body: method === "POST" ? JSON.stringify(body ?? {}) : undefined,
      // Aborts when the client cancels the call, or after 30 seconds
      signal: AbortSignal.any([signal, AbortSignal.timeout(30_000)])
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "TimeoutError") {
      throw new Error(
        `The Bing Webmaster API did not respond within 30 seconds while calling ${operation}. Try again, or narrow the request.`
      );
    }
    throw error;
  }

  const parsed = await parseJsonSafe(response);

  if (!response.ok) {
    const errorBody = parsed as BingErrorBody | undefined;
    throw new BingApiError(response.status, errorBody?.ErrorCode);
  }

  // Bing wraps every successful payload in { "d": <result> }
  if (parsed && typeof parsed === "object" && "d" in (parsed as Record<string, unknown>)) {
    return (parsed as { d: T }).d;
  }
  return parsed as T;
}

export async function bingGet<T>(
  operation: string,
  params: Record<string, string | number | boolean | undefined>,
  signal: AbortSignal
): Promise<T> {
  return bingApiRequest<T>(operation, "GET", params, undefined, signal);
}

export async function bingPost<T>(
  operation: string,
  params: Record<string, string | number | boolean | undefined>,
  body: JsonValue,
  signal: AbortSignal
): Promise<T> {
  return bingApiRequest<T>(operation, "POST", params, body, signal);
}

/**
 * Builds a tool result from arbitrary JSON data: structuredContent plus the
 * same data serialized as text, truncated to CHARACTER_LIMIT. Bing's GET
 * operations return arrays or objects of unpredictable shape, so results
 * are wrapped as { result: data } rather than validated against a fixed
 * outputSchema.
 */
export function jsonToolResult(data: unknown): {
  content: { type: "text"; text: string }[];
  structuredContent: { result: unknown };
} {
  let payload = data;
  let text = JSON.stringify({ result: payload }, null, 2);

  if (Array.isArray(payload) && text.length > CHARACTER_LIMIT) {
    let items = payload;
    while (items.length > 1 && text.length > CHARACTER_LIMIT) {
      items = items.slice(0, Math.ceil(items.length / 2));
      text = JSON.stringify({ result: items, truncated: true, original_count: payload.length }, null, 2);
    }
    payload = items;
  } else if (text.length > CHARACTER_LIMIT) {
    text = text.slice(0, CHARACTER_LIMIT) + "\n... (truncated)";
  }

  return {
    content: [{ type: "text", text }],
    structuredContent: { result: payload as JsonValue }
  };
}

export function okToolResult(message: string) {
  return { content: [{ type: "text" as const, text: message }] };
}
