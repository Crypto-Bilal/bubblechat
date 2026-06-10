import type { ChatMessage, Platform } from "./types";

/**
 * Simulated chat engine. Powers the out-of-the-box demo display (all three
 * platforms) and the X lane fallback in live mode (the X API requires a paid
 * tier to read posts). Every simulated message carries `simulated: true`.
 */

const TWITCH_USERS = [
  "pogslayer98", "fazefan4life", "chartgoblin", "EmoteEnjoyer", "wagmi_will",
  "ttv_scalper", "KEKWilliam", "donniedarkpool", "subtember", "candleCrusher",
  "macro_mike", "VibeCheckVal", "LurkerLuke", "modCheck_", "first_time_chatter",
];

const KICK_USERS = [
  "greenCandleGang", "kickedUpFed", "chartCheckCarl", "dipBuyerDee", "user91",
  "BasedBuilder", "hypeman_hank", "longterm_joe", "antiFudArmy", "macro_marv",
  "oneMoreCandle", "WATCHLISTWADE", "ltcMaxi", "comebackCarl", "spotonly_sam",
];

const X_USERS = [
  "DegenCapital", "0xMags", "polywhale", "satsstacker21", "BubbleWatcher",
  "ctlurker", "OnchainOtis", "fadethecrowd", "MarketMaxi", "girliesofweb3",
  "macro_walk", "longgame_ted", "SolSurfer", "basedquant", "liquidity_larry",
];

const TWITCH_MSGS = [
  "ANSEM IS COOKING AGAIN", "W take", "BANKS W", "chat is this real",
  "KEKW", "PogChamp PogChamp", "no shot he just said that LULW",
  "clip it NOW", "this aggregator goes hard", "$BTC ripping rn",
  "modCheck where banks at", "first 🥚", "W stream", "actual alpha for once",
  "he's been right 5 weeks straight??", "chat sentiment just flipped 👀",
  "send it", "LET HIM COOK 🔥", "this is the only show i watch fr",
  "GET BETTER GET BETTER", "VIGOR TO 60", "POLL", "wagmi", "ratio + L + fade",
  "banks what's your biggest position right now?",
  "how do i enter the vibe code challenge?",
  "is the chat aggregator winner announced thursday?",
  "ansem what are you cooking this week?",
];

const KICK_MSGS = [
  "HYPE just different 👀", "green candle gang rise up", "BANKS!!!",
  "kick chat undefeated", "ansem alpha leaking again", "one more candle then bed",
  "$SOL printing", "this show is free alpha fr", "LFG 🟢", "all eyes on ansem",
  "thursday 1pm we lock in", "kick stream W", "charts looking juicy",
  "doubt me i dare you", "rug? never heard of her", "full bubble mode 📈",
  "chat we eating good this week", "notification squad checked in ✅",
  "ansem thoughts on $ZEC here?",
  "is $HYPE still a buy at these levels?",
  "wen next episode? thursday right?",
];

const X_MSGS = [
  "Banks and Ansem cooking again on Market Bubble 🔥",
  "market sentiment moving live while they talk, this show is different",
  "ansem just called the exact top again. unreal",
  "watching market bubble instead of my own positions, no regrets",
  "this is the only show where chat is actually alpha",
  "$BTC ripping while banks reads superchats lmaooo",
  "the live-markets angle is so underrated",
  "ansem's solana take aged perfectly btw",
  "who else caught the research from last episode? aged perfectly 📈",
  "banks saying he stares at twitch with no idea what twitter is saying… not anymore",
  "unified chat when? oh wait, this is it",
  "vibe code challenge entries looking insane already",
  "new episode thursday 1pm pt, be there",
  "$SOL chart looking like the market bubble logo rn",
  "chat moving too fast on three platforms, someone cooked with this app",
  "the $10k bounty was the best marketing spend of the year",
  "ansem explaining market structure to banks is peak content",
  "speculation, attention, culture — the whole thesis in one feed",
  "room sentiment flipped mid-sentence 👀",
  "what was ansem's exact entry on $HYPE? anyone catch it?",
  "did banks ever explain the $10k judging criteria?",
];

const TWITCH_COLORS = [
  "#FF7F50", "#9146FF", "#1E90FF", "#00FF7F", "#FF69B4", "#F4A460",
  "#5F9EA0", "#FF4500", "#2E8B57", "#DAA520",
];

const KICK_COLORS = ["#53fc18", "#75fd46", "#a8ff85", "#e8ff9c", "#31d4b6"];

const CHANNELS: Record<Platform, string[]> = {
  twitch: ["fazebanks", "blknoiz06"],
  kick: ["fazebanks", "blknoiz06"],
  x: [],
};

const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

let counter = 0;

export function makeDemoMessage(platform: Platform): ChatMessage {
  counter += 1;
  const user =
    platform === "twitch"
      ? pick(TWITCH_USERS)
      : platform === "kick"
        ? pick(KICK_USERS)
        : pick(X_USERS);
  const text =
    platform === "twitch"
      ? pick(TWITCH_MSGS)
      : platform === "kick"
        ? pick(KICK_MSGS)
        : pick(X_MSGS);
  const color =
    platform === "twitch"
      ? pick(TWITCH_COLORS)
      : platform === "kick"
        ? pick(KICK_COLORS)
        : "#E7E9EA";
  const channels = CHANNELS[platform];
  return {
    id: `demo-${platform}-${Date.now()}-${counter}`,
    platform,
    user,
    color,
    segments: [{ kind: "text", value: text }],
    text,
    ts: Date.now(),
    simulated: true,
    channel: channels.length ? pick(channels) : undefined,
  };
}

/** Per-platform cadence, bursty like real chat. */
export function nextDemoDelay(platform: Platform): number {
  if (platform === "twitch") return 700 + Math.random() * 2600;
  if (platform === "kick") return 1100 + Math.random() * 3600;
  return 1800 + Math.random() * 5200;
}
