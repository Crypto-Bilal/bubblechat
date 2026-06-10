# 💬 Bubble Chat

**Twitch ✦ X ✦ Kick — every voice on the floor, one real-time feed.**

A unified chat aggregator built for the [Market Bubble](https://www.marketbubble.com/) **$10,000 Vibe Code Challenge**. Banks stares at Twitch with no idea what Twitter is saying — this fixes that. One feed, three platforms, source labels on every message.

![Bubble Chat](docs/screenshot.png)

## ✨ What it does

- **One live feed** — messages from Twitch chat, Kick chat, and X stream into a single chronological feed in real time, each tagged with its source platform.
- **Two modes, one toggle**:
  - **Demo display** (default) — opens straight into a fully working showcase: simulated chat flowing from all three platforms at realistic cadence, every message honestly labeled `sim`. The app always looks alive, no matter who's streaming.
  - **Live chats** — flips to real connections (details below). Channel pickers unlock, and the feed clears so demo lines never mix with real ones.
- **Real connections, no API keys** — in Live mode, Twitch and Kick are genuinely live out of the box:
  - **Twitch** connects straight from your browser to Twitch's anonymous IRC WebSocket (`irc-ws.chat.twitch.tv`) with emote rendering and username colors.
  - **Kick** connects to Kick's public Pusher WebSocket with emote rendering, after a tiny server-side proxy resolves the channel's chatroom id (Kick blocks cross-origin browser calls).
  - **X** runs in a clearly-labeled simulated demo mode by default (the X API can't read tweets without a paid tier). Drop a bearer token in `.env` and the lane flips to live polling of real posts automatically.
- **The whole crew at once** — every lane accepts a comma-separated channel list, multiplexed over a single connection per platform. The default watches everything the hosts stream on simultaneously: Twitch `fazebanks + blknoiz06`, Kick `fazebanks + blknoiz06`, and `MarketBubble` on X. When a lane watches several channels, each message is tagged `in #channel`. A one-click **Live demo** preset points at guaranteed-busy channels for instant action. (The show also posts on TikTok and Spotify, but those have no live chat — every chat-capable platform is covered.)
- **On-brand design** — built from Market Bubble's actual identity: the black broadcast frame, the embossed silver-paper business card (their X banner and avatar), EB Garamond serif + DM Sans (their site fonts), greys straight from marketbubble.com's design tokens (#0a0a0a/#121212/#858585), red handwritten script accents (“live every Thursday”), and market-watch green/red for data.
- **Trading-floor stats** — per-source msgs/min, total volume, connection status with live indicators, and honest "quiet — flows when they're live" hints when a connected channel is offline.
- **🤖 "What did I miss?" — AI recap** — one click summarizes the last 10 minutes of all three chats combined: room vibe, hot topics, and the best questions to answer on air, rendered as a producer's note on the business card. Ships with a smart keyless extractive summary; add an `ANTHROPIC_API_KEY` to `.env` and it upgrades to a genuine Claude-written recap (`claude-opus-4-8`). Built for the show's literal tagline: *Leverage AI*.
- **⌖ Question Radar** — a side panel that auto-catches questions flying by in any of the three chats and queues them with asker + platform, so the hosts never miss one. It's a talk show — this is the feature a producer would beg for. Pure client-side detection, no API needed.
- **📊 The Bubble Index** — a live sentiment meter engraved into the business card. It scores every incoming message against crypto-twitter vocabulary (bullish: "cooking", "send it", "wagmi", 📈… bearish: "rug", "ngmi", "rekt", 📉…) over a rolling 2-minute window and glides a needle from **POP** to **FULL BUBBLE**. Watch chat mood move in real time, like a tape for vibes.
- **A feed that feels alive** — gradient identity avatars with docked platform chips (Discord-style), platform-tinted message edges, highlighted $cashtags / @mentions / links, big emote-only messages, hover-reveal timestamps, springy entrance animations. All pure CSS + memoized rows, so it stays fast at full chat speed.
- **Smart autoscroll** — pins to live; scroll up to read history and a "back to live" pill tracks what you missed.
- **Per-source filters** — toggle any platform in or out of the feed without disconnecting.

## 🚀 Quickstart

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). It boots into the **Demo display** — simulated chat across all three platforms, zero configuration. Hit **Live chats** to connect to the real Twitch/Kick channels.

### Going live on X (optional)

```bash
cp .env.example .env
# add your token (Basic tier or above):
# X_BEARER_TOKEN=AAAA...
npm run dev
```

The X lane automatically switches from demo mode to polling the real recent-search API for your query.

## 🏗 How it works

```
Browser ──────────────────────────────────────────────┐
  ├─ wss://irc-ws.chat.twitch.tv     (Twitch, direct) │  unified
  ├─ wss://ws-us2.pusher.com         (Kick, direct)   ├─ feed +
  └─ /api/x  ──► api.x.com           (X, via server)  │  source
Server                                                │  labels
  └─ /api/kick ──► kick.com/api/v2   (chatroom lookup)┘
```

- `src/hooks/useTwitchChat.ts` — anonymous IRC over WebSocket, IRCv3 tag parsing (display names, colors, emote ranges), auto-reconnect with backoff.
- `src/hooks/useKickChat.ts` — Pusher protocol subscription to `chatrooms.{id}.v2`, `[emote:id:name]` parsing, auto-reconnect.
- `src/hooks/useXFeed.ts` — live polling when a token exists, labeled simulation when it doesn't.
- `src/app/api/kick/route.ts` — slug → chatroom id resolution with a Cloudflare-resilient fallback chain and permanent in-memory caching.
- `src/app/api/x/route.ts` — X recent-search proxy; keeps the token server-side.

Built with Next.js 16, React, TypeScript, and Tailwind CSS.

## 🎬 The challenge

> **BUILD:** Unified chat aggregator — Twitch + X + Kick in one real-time feed with source labels.
> **WIN:** $10,000 · **DEADLINE:** June 11th

Hosted by [@MarketBubble](https://x.com/marketbubble) — Banks ([@Banks](https://x.com/Banks)) and Ansem ([@blknoiz06](https://x.com/blknoiz06)), live Thursdays 1PM PT on [twitch.tv/fazebanks](https://twitch.tv/fazebanks).

## 📄 License

MIT
