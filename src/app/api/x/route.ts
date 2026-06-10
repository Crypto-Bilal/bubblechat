import { NextRequest } from "next/server";

/**
 * X (Twitter) recent-search proxy. Requires X_BEARER_TOKEN in the environment
 * (Basic tier or above — the free tier cannot read tweets). Without a token
 * the client falls back to the labeled demo feed.
 */
export async function GET(req: NextRequest) {
  const token = process.env.X_BEARER_TOKEN;

  // Capability probe — lets the client decide between live and demo mode
  // without spending API quota.
  if (req.nextUrl.searchParams.has("check")) {
    return Response.json({ hasToken: Boolean(token) });
  }

  if (!token) {
    return Response.json(
      { error: "no X_BEARER_TOKEN configured — demo mode" },
      { status: 501 }
    );
  }

  const q = req.nextUrl.searchParams.get("q")?.trim() || "MarketBubble";
  const sinceId = req.nextUrl.searchParams.get("since_id") || undefined;

  const params = new URLSearchParams({
    query: `${q} -is:retweet`,
    "tweet.fields": "created_at,author_id",
    expansions: "author_id",
    "user.fields": "username",
    max_results: "25",
  });
  if (sinceId) params.set("since_id", sinceId);

  try {
    const res = await fetch(
      `https://api.x.com/2/tweets/search/recent?${params}`,
      { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" }
    );
    if (!res.ok) {
      return Response.json(
        { error: `X API returned ${res.status}` },
        { status: 502 }
      );
    }
    const data = await res.json();
    const users = new Map<string, string>(
      (data.includes?.users ?? []).map((u: { id: string; username: string }) => [
        u.id,
        u.username,
      ])
    );
    const tweets = (data.data ?? [])
      .map((t: { id: string; text: string; author_id: string }) => ({
        id: t.id,
        text: t.text,
        username: users.get(t.author_id) ?? "unknown",
      }))
      .reverse(); // oldest first so the feed appends chronologically

    return Response.json({ tweets });
  } catch {
    return Response.json({ error: "X lookup failed" }, { status: 502 });
  }
}
