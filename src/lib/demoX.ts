import type { ChatMessage } from "./types";

/**
 * Simulated X feed — used when no X API bearer token is configured.
 * The real X API requires a paid tier for search/streaming, so out of the box
 * the X lane runs in a clearly-labeled demo mode with crypto-twitter flavored
 * posts themed around the Market Bubble show.
 */

const HANDLES = [
  "DegenCapital", "0xMags", "polywhale", "satsstacker21", "BubbleWatcher",
  "ctlurker", "OnchainOtis", "fadethecrowd", "MarketMaxi", "girliesofweb3",
  "perp_walk", "thetagang_ted", "SolSurfer", "basedquant", "liquidity_larry",
  "candle_witch", "ape_thesis", "drawdown_dan", "premarketpete", "vibecoder404",
];

const POSTS = [
  "Banks and Ansem cooking again on Market Bubble 🔥",
  "polymarket odds moving live while they talk, this show is different",
  "ansem just called the exact top again. unreal",
  "watching market bubble instead of my own positions, no regrets",
  "this is the only show where chat is actually alpha",
  "$BTC ripping while banks reads superchats lmaooo",
  "the prediction market angle is so underrated, glad someone finally did this",
  "ansem's solana take aged perfectly btw",
  "who else got the polymarket picks from last episode? printed 📈",
  "banks saying he stares at twitch with no idea what twitter is saying… not anymore",
  "unified chat when? oh wait, this is it",
  "fading every guest pick until proven otherwise",
  "vibe code challenge entries looking insane already",
  "new episode thursday 1pm pt, be there",
  "this aggregator goes hard ngl",
  "$SOL chart looking like the market bubble logo rn",
  "chat moving too fast on three platforms, someone cooked with this app",
  "the $10k bounty was the best marketing spend of the year",
  "ansem explaining perps to banks is peak content",
  "speculation, attention, culture — the whole thesis in one feed",
  "odds just flipped on polymarket mid-sentence 👀",
  "every CT group chat is talking about this episode rn",
];

let counter = 0;

export function makeDemoPost(): ChatMessage {
  const user = HANDLES[Math.floor(Math.random() * HANDLES.length)];
  const text = POSTS[Math.floor(Math.random() * POSTS.length)];
  counter += 1;
  return {
    id: `xdemo-${Date.now()}-${counter}`,
    platform: "x",
    user,
    color: "#E7E9EA",
    segments: [{ kind: "text", value: text }],
    text,
    ts: Date.now(),
    simulated: true,
  };
}

/** Random delay between demo posts, in ms — bursty like a real feed. */
export function nextDemoDelay(): number {
  return 1200 + Math.random() * 4800;
}
