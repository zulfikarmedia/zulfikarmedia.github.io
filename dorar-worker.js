/**
 * Dorar.net Hadith API proxy for ZULFIKAR MEDIA.
 *
 * Deploy as a Cloudflare Worker. Add DORAR_API_TOKEN as a Worker secret:
 *   npx wrangler secret put DORAR_API_TOKEN
 *
 * Never put the token in browser code, GitHub Pages, or this source file.
 * The API is used only after Dorar.net grants access to the Hadith Encyclopedia.
 */
const API_BASE = "https://dorar.net/api/v1/hadith";
const ALLOWED_ORIGINS = new Set([
  "https://zulfikarmedia.github.io",
]);

function corsHeaders(origin) {
  const allowed = ALLOWED_ORIGINS.has(origin) ? origin : "https://zulfikarmedia.github.io";
  return {
    "Access-Control-Allow-Origin": allowed,
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin",
    "X-Content-Type-Options": "nosniff",
  };
}

function json(data, status, origin, extra = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...corsHeaders(origin),
      "Content-Type": "application/json; charset=utf-8",
      ...extra,
    },
  });
}

function safeError(status) {
  if (status === 401) return "Dorar.net API access token is missing or invalid.";
  if (status === 403) return "Dorar.net has not enabled the Hadith Encyclopedia for this token.";
  if (status === 422) return "The search request is invalid.";
  if (status === 429) return "Dorar.net request limit reached. Please wait and retry.";
  if (status === 503) return "Dorar.net Hadith search is temporarily unavailable.";
  return "Dorar.net could not complete the request.";
}

export default {
  async fetch(request, env, ctx) {
    const origin = request.headers.get("Origin") || "";
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }
    if (request.method !== "GET") {
      return json({ error: "Method not allowed." }, 405, origin, { Allow: "GET, OPTIONS" });
    }

    const incoming = new URL(request.url);
    if (incoming.pathname === "/" || incoming.pathname === "/health") {
      return new Response("ZULFIKAR MEDIA Dorar API proxy OK", {
        headers: { ...corsHeaders(origin), "Content-Type": "text/plain; charset=utf-8" },
      });
    }

    if (!ALLOWED_ORIGINS.has(origin)) {
      return json({ error: "Origin not allowed." }, 403, origin);
    }
    if (!env.DORAR_API_TOKEN) {
      return json({ error: "Dorar.net API access has not been configured yet." }, 503, origin);
    }

    let target;
    if (incoming.pathname === "/hadith/search") {
      const q = (incoming.searchParams.get("q") || "").trim();
      if (q.length < 2 || q.length > 200) {
        return json({ error: "Search text must contain 2 to 200 characters." }, 400, origin);
      }
      const params = new URLSearchParams({ q });
      const limit = Number(incoming.searchParams.get("limit") || 5);
      if (!Number.isInteger(limit) || limit < 1 || limit > 10) {
        return json({ error: "limit must be between 1 and 10." }, 400, origin);
      }
      params.set("limit", String(limit));
      for (const key of ["degree", "in", "match", "distinct"]) {
        const value = incoming.searchParams.get(key);
        if (value) params.set(key, value);
      }
      target = API_BASE + "/search?" + params.toString();
    } else if (/^\/hadith\/[A-Za-z0-9_-]+$/.test(incoming.pathname)) {
      target = API_BASE + "/" + encodeURIComponent(incoming.pathname.split("/").pop());
      const include = incoming.searchParams.get("include");
      if (include) target += "?include=" + encodeURIComponent(include);
    } else {
      return json({ error: "Unknown endpoint." }, 404, origin);
    }

    // Cache successful responses briefly to reduce requests and stay within
    // Dorar.net's published rate limit and caching terms.
    const cacheKey = new Request(new URL(target), { method: "GET" });
    const cache = caches.default;
    const cached = await cache.match(cacheKey);
    if (cached) {
      const headers = new Headers(cached.headers);
      Object.entries(corsHeaders(origin)).forEach(([k, v]) => headers.set(k, v));
      return new Response(cached.body, { status: cached.status, headers });
    }

    let upstream;
    try {
      upstream = await fetch(target, {
        headers: {
          Authorization: "Bearer " + env.DORAR_API_TOKEN,
          Accept: "application/json",
        },
      });
    } catch {
      return json({ error: "Could not connect to Dorar.net." }, 502, origin);
    }

    if (!upstream.ok) {
      return json({ error: safeError(upstream.status), upstreamStatus: upstream.status },
        upstream.status === 429 ? 429 : upstream.status === 401 || upstream.status === 403 ? upstream.status : 502,
        origin);
    }

    const body = await upstream.text();
    let parsed;
    try {
      parsed = JSON.parse(body);
    } catch {
      return json({ error: "Dorar.net returned an unreadable response." }, 502, origin);
    }

    const response = json(parsed, 200, origin, {
      "Cache-Control": "public, max-age=3600",
    });
    ctx.waitUntil(cache.put(cacheKey, response.clone()));
    return response;
  },
};
