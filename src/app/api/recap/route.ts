import { NextRequest } from "next/server";
import Anthropic from "@anthropic-ai/sdk";

/**
 * AI "What did I miss?" recap. Requires ANTHROPIC_API_KEY; without it the
 * client falls back to a local extractive summary.
 */

const MODEL = process.env.ANTHROPIC_MODEL || "claude-opus-4-8";

const SYSTEM = `You are the producer's assistant for Market Bubble, a live markets-and-culture show hosted by Banks and Ansem. You watch the show's unified chat — Twitch, Kick, and X in one feed — and write tight recaps the hosts can glance at mid-show.

Be specific and punchy. No preamble, no sign-off. Format:
- One line: overall vibe of the room.
- 3-5 short bullets: the topics chat is actually talking about, with specifics (tickers, names, jokes).
- If there are questions worth answering on air, list the best 1-3 verbatim with the asker's name.
Keep the whole thing under 150 words.`;

export async function POST(req: NextRequest) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return Response.json(
      { error: "no ANTHROPIC_API_KEY configured" },
      { status: 501 }
    );
  }

  let transcript: string;
  try {
    const body = await req.json();
    transcript = String(body.transcript ?? "").slice(-12_000);
    if (!transcript.trim()) {
      return Response.json({ error: "empty transcript" }, { status: 400 });
    }
  } catch {
    return Response.json({ error: "invalid body" }, { status: 400 });
  }

  try {
    const client = new Anthropic();
    const response = await client.messages.create({
      model: MODEL,
      max_tokens: 1024,
      system: SYSTEM,
      messages: [
        {
          role: "user",
          content: `Here is the last ~10 minutes of unified chat (PLATFORM | user: message):\n\n${transcript}\n\nWrite the recap.`,
        },
      ],
    });
    const text = response.content
      .filter((b) => b.type === "text")
      .map((b) => b.text)
      .join("\n");
    return Response.json({ summary: text, model: MODEL });
  } catch (err) {
    if (err instanceof Anthropic.APIError) {
      return Response.json(
        { error: `Claude API error ${err.status}` },
        { status: 502 }
      );
    }
    return Response.json({ error: "recap failed" }, { status: 502 });
  }
}
