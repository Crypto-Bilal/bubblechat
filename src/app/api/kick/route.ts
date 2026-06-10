import { NextRequest } from "next/server";

/**
 * Resolves a Kick channel slug to its chatroom id.
 *
 * Runs server-side because Kick's API does not allow cross-origin browser
 * requests. Kick sits behind Cloudflare, which intermittently blocks
 * non-browser TLS fingerprints, so we try a direct fetch first and fall back
 * to a reader proxy. Chatroom ids are permanent, so successful lookups are
 * cached in memory.
 */

const cache = new Map<string, { chatroomId: number; isLive: boolean }>();

const BROWSER_UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

interface KickChannel {
  chatroom?: { id?: number };
  livestream?: unknown;
}

async function direct(slug: string): Promise<KickChannel | null> {
  try {
    const res = await fetch(`https://kick.com/api/v2/channels/${slug}`, {
      headers: { "User-Agent": BROWSER_UA, Accept: "application/json" },
      cache: "no-store",
    });
    if (res.status === 404) throw Object.assign(new Error("not found"), { notFound: true });
    if (!res.ok) return null;
    return await res.json();
  } catch (e) {
    if ((e as { notFound?: boolean }).notFound) throw e;
    return null;
  }
}

async function viaJina(slug: string): Promise<KickChannel | null> {
  try {
    const res = await fetch(
      `https://r.jina.ai/https://kick.com/api/v2/channels/${slug}`,
      { headers: { "X-Return-Format": "text" }, cache: "no-store" }
    );
    if (!res.ok) return null;
    const text = await res.text();
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  const slug = req.nextUrl.searchParams.get("slug")?.trim().toLowerCase();
  if (!slug || !/^[a-z0-9_-]{1,40}$/.test(slug)) {
    return Response.json({ error: "invalid slug" }, { status: 400 });
  }

  const cached = cache.get(slug);
  if (cached) return Response.json({ slug, ...cached });

  let data: KickChannel | null = null;
  try {
    data = (await direct(slug)) ?? (await viaJina(slug));
  } catch {
    return Response.json({ error: "channel not found" }, { status: 404 });
  }

  if (!data) {
    return Response.json(
      { error: "kick lookup blocked — try again shortly" },
      { status: 502 }
    );
  }
  if (!data.chatroom?.id) {
    // jina returns an HTML-ish body for 404 pages, which fails JSON.parse,
    // so reaching here with parsed JSON but no chatroom means a bad channel
    return Response.json({ error: "channel not found" }, { status: 404 });
  }

  const result = {
    chatroomId: data.chatroom.id,
    isLive: Boolean(data.livestream),
  };
  cache.set(slug, result);
  return Response.json({ slug, ...result });
}
