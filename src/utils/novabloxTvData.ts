/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GameWorld } from '../types/game';

export const NOVABLOX_TV_DROP_INTERVAL_MS = 5 * 60 * 60 * 1000; // Strictly 1 new video every 5 hours
const TV_STATE_STORAGE_KEY = 'novablox_tv_library_v1';
const TV_LIKES_STORAGE_KEY = 'novablox_tv_likes_v1';
const TV_COMMENTS_STORAGE_KEY = 'novablox_tv_comments_v1';

// Fixed anchor epoch so every 5-hour slot is deterministic across reloads.
const TV_EPOCH_ANCHOR_MS = Date.UTC(2026, 0, 1, 0, 0, 0);

export type TvVideoKind = 'live' | 'video';
export type TvSceneTheme = 'obby' | 'shooter' | 'tycoon' | 'volcano' | 'showcase';

export interface TvStreamerProfile {
  id: string;
  name: string;
  handle: string;
  skin: string;
  hair: string;
  shirt: string;
  accent: string;
  roomTop: string;
  roomBottom: string;
  hasHeadset?: boolean;
  hasGlasses?: boolean;
  hasCap?: boolean;
  voicePitch: number;
  voiceRate: number;
}

export interface TvReactionBeat {
  id: string;
  label: string;
  startSec: number;
  endSec: number;
  commentary: string;
  reactionText: string;
  mood: 'hype' | 'shock' | 'laugh' | 'focus' | 'win';
  eventTrigger: 'jump_save' | 'fail' | 'streak' | 'jackpot' | 'finale';
}

export interface TvVideoEntry {
  id: string;
  kind: TvVideoKind;
  title: string;
  subtitle: string;
  gameTitle: string;
  gameIdHint: string;
  sceneTheme: TvSceneTheme;
  streamerId: string;
  durationSec: number;
  viewerCount: number;
  baseLikes: number;
  releasedAt: number;
  slotIndex?: number;
  isNewDrop?: boolean;
  beats: TvReactionBeat[];
}

export interface TvChatMessage {
  id: string;
  author: string;
  tier: 'standard' | 'premium' | 'supreme';
  text: string;
  timestamp: number;
  isUser?: boolean;
}

export interface TvLibraryState {
  initializedAt: number;
  lastReleasedSlot: number;
  releasedDrops: TvVideoEntry[];
}

export const TV_STREAMERS: Record<string, TvStreamerProfile> = {
  kai: {
    id: 'kai',
    name: 'Kai Brooks',
    handle: '@KaiSpeedruns',
    skin: '#f1c27d',
    hair: '#1e293b',
    shirt: '#0284c7',
    accent: '#38bdf8',
    roomTop: '#0c192c',
    roomBottom: '#072a40',
    hasHeadset: true,
    voicePitch: 1.05,
    voiceRate: 1.08,
  },
  maya: {
    id: 'maya',
    name: 'Maya Lin',
    handle: '@ObbyQueenMaya',
    skin: '#f5d0b5',
    hair: '#0f172a',
    shirt: '#ec4899',
    accent: '#f472b6',
    roomTop: '#24102b',
    roomBottom: '#3b1544',
    hasHeadset: true,
    voicePitch: 1.18,
    voiceRate: 1.05,
  },
  devon: {
    id: 'devon',
    name: 'Devon Park',
    handle: '@DevonPlays3D',
    skin: '#c68642',
    hair: '#18181b',
    shirt: '#ea580c',
    accent: '#fb923c',
    roomTop: '#231308',
    roomBottom: '#431407',
    hasCap: true,
    voicePitch: 0.96,
    voiceRate: 1.06,
  },
  zoe: {
    id: 'zoe',
    name: 'Zoe Rivera',
    handle: '@ClutchZoe',
    skin: '#e0ac69',
    hair: '#451a03',
    shirt: '#10b981',
    accent: '#34d399',
    roomTop: '#05221a',
    roomBottom: '#064e3b',
    hasGlasses: true,
    voicePitch: 1.14,
    voiceRate: 1.04,
  },
  liam: {
    id: 'liam',
    name: 'Liam Patel',
    handle: '@BuilderLiam',
    skin: '#d29b72',
    hair: '#171717',
    shirt: '#7c3aed',
    accent: '#a78bfa',
    roomTop: '#1e1033',
    roomBottom: '#2e1065',
    hasHeadset: true,
    voicePitch: 0.92,
    voiceRate: 1.0,
  },
  noah: {
    id: 'noah',
    name: 'Noah Hayes',
    handle: '@NoahReacts',
    skin: '#f1c27d',
    hair: '#78350f',
    shirt: '#eab308',
    accent: '#facc15',
    roomTop: '#241c06',
    roomBottom: '#422006',
    hasGlasses: true,
    voicePitch: 0.98,
    voiceRate: 1.02,
  },
};

function makeBeats(
  items: Array<Omit<TvReactionBeat, 'startSec' | 'endSec'>>,
  voiceRate = 1.04
): { beats: TvReactionBeat[]; totalDuration: number } {
  let cursor = 0;
  const beats: TvReactionBeat[] = items.map((item) => {
    const words = item.commentary.split(/\s+/).filter(Boolean).length;
    const dur = Math.max(6.2, Math.round((words / (2.35 * voiceRate) + 1.1) * 10) / 10);
    const beat: TvReactionBeat = { ...item, startSec: cursor, endSec: cursor + dur };
    cursor += dur;
    return beat;
  });
  return { beats, totalDuration: Math.round(cursor * 10) / 10 };
}

function buildEntry(params: {
  id: string;
  kind: TvVideoKind;
  title: string;
  subtitle: string;
  gameTitle: string;
  gameIdHint: string;
  sceneTheme: TvSceneTheme;
  streamerId: string;
  viewerCount: number;
  baseLikes: number;
  releasedAt: number;
  slotIndex?: number;
  isNewDrop?: boolean;
  beats: Array<Omit<TvReactionBeat, 'startSec' | 'endSec'>>;
}): TvVideoEntry {
  const streamer = TV_STREAMERS[params.streamerId] || TV_STREAMERS.kai;
  const { beats, totalDuration } = makeBeats(params.beats, streamer.voiceRate);
  return {
    id: params.id,
    kind: params.kind,
    title: params.title,
    subtitle: params.subtitle,
    gameTitle: params.gameTitle,
    gameIdHint: params.gameIdHint,
    sceneTheme: params.sceneTheme,
    streamerId: params.streamerId,
    durationSec: totalDuration,
    viewerCount: params.viewerCount,
    baseLikes: params.baseLikes,
    releasedAt: params.releasedAt,
    slotIndex: params.slotIndex,
    isNewDrop: params.isNewDrop,
    beats,
  };
}

export const STARTER_LIVE_STREAMS: TvVideoEntry[] = [
  buildEntry({
    id: 'tv_live_obby_speedrun',
    kind: 'live',
    title: 'LIVE: No-Fall Mega Sky Obby World Record Attempt',
    subtitle: 'Chasing sub-2 minutes with live chat challenges!',
    gameTitle: 'Mega Sky Obby',
    gameIdHint: 'obby',
    sceneTheme: 'obby',
    streamerId: 'kai',
    viewerCount: 1842,
    baseLikes: 940,
    releasedAt: Date.now() - 45 * 60 * 1000,
    beats: [
      {
        id: 'b1',
        label: 'Opening',
        commentary: 'What is up NovaBlox TV! We are live in Mega Sky Obby trying a zero-fall speedrun right now.',
        reactionText: 'LOCK IN!',
        mood: 'hype',
        eventTrigger: 'jump_save',
      },
      {
        id: 'b2',
        label: 'Close Call',
        commentary: 'Whoa, wait a second! My foot clipped the corner of that neon block! How did I even land that?',
        reactionText: 'NO WAY!!',
        mood: 'shock',
        eventTrigger: 'jump_save',
      },
      {
        id: 'b3',
        label: 'Laser Gap',
        commentary: 'Chat is spamming jump right now. Taking the moving spinner jump... clean! That felt like pure butter!',
        reactionText: 'SO CLEAN!',
        mood: 'focus',
        eventTrigger: 'streak',
      },
      {
        id: 'b4',
        label: 'Final Tower',
        commentary: 'We are on the final sky checkpoint with zero resets! Tell me if that was not the cleanest obby run ever!',
        reactionText: 'GG WR!',
        mood: 'win',
        eventTrigger: 'finale',
      },
    ],
  }),
  buildEntry({
    id: 'tv_live_laser_arena',
    kind: 'live',
    title: 'LIVE: 1v5 Cyber Laser Tag Clutch Challenge',
    subtitle: 'Only using turbo sniper tower angles tonight!',
    gameTitle: 'Cyber Laser Tag Arena',
    gameIdHint: 'laser',
    sceneTheme: 'shooter',
    streamerId: 'zoe',
    viewerCount: 2319,
    baseLikes: 1280,
    releasedAt: Date.now() - 2 * 60 * 60 * 1000,
    beats: [
      {
        id: 'b1',
        label: 'Drop In',
        commentary: 'Welcome to the live arena stream! Five players are hunting me at the center bridge, let us go!',
        reactionText: 'GAME ON!',
        mood: 'focus',
        eventTrigger: 'streak',
      },
      {
        id: 'b2',
        label: 'Triple Tag',
        commentary: 'First tag left, spin around, boom second tag! Oh my goodness they have no clue where I jumped from!',
        reactionText: 'TRIPLE!!',
        mood: 'shock',
        eventTrigger: 'streak',
      },
      {
        id: 'b3',
        label: 'Jump Pad',
        commentary: 'Hit the neon jump pad to dodge that beam! Haha my heart is actually racing right now chat!',
        reactionText: 'CLUTCH!',
        mood: 'laugh',
        eventTrigger: 'jump_save',
      },
      {
        id: 'b4',
        label: 'Victory',
        commentary: 'Final elimination on the tower! Chat drop your crowns because that one v five actually worked!',
        reactionText: 'INSANE!',
        mood: 'win',
        eventTrigger: 'finale',
      },
    ],
  }),
  buildEntry({
    id: 'tv_live_tycoon_grind',
    kind: 'live',
    title: 'LIVE: Building the Biggest Diamond Tycoon Floor',
    subtitle: 'Live reaction as our mega factory hits overdrive!',
    gameTitle: 'Mega Tycoon Empire',
    gameIdHint: 'tycoon',
    sceneTheme: 'tycoon',
    streamerId: 'liam',
    viewerCount: 964,
    baseLikes: 512,
    releasedAt: Date.now() - 90 * 60 * 1000,
    beats: [
      {
        id: 'b1',
        label: 'Factory Tour',
        commentary: 'Hey everyone, Liam here live inside our mega diamond factory. Every dropper is finally running at full speed!',
        reactionText: 'RICH!',
        mood: 'hype',
        eventTrigger: 'jackpot',
      },
      {
        id: 'b2',
        label: 'Conveyor Jam',
        commentary: 'Wait hold on, look at that pile of diamonds stacking up at the collector! That sound is pure satisfaction.',
        reactionText: '$$$!',
        mood: 'laugh',
        eventTrigger: 'jackpot',
      },
      {
        id: 'b3',
        label: 'Sky Upgrade',
        commentary: 'Just unlocked the upper penthouse laser wall and golden vault. Wait till you see how fast this prints!',
        reactionText: 'UPGRADED!',
        mood: 'shock',
        eventTrigger: 'streak',
      },
      {
        id: 'b4',
        label: 'Wrap Up',
        commentary: 'We are officially sitting at the top of the tycoon leaderboard. Hang out in chat while we go for floor five!',
        reactionText: 'LEGEND!',
        mood: 'win',
        eventTrigger: 'finale',
      },
    ],
  }),
];

export const STARTER_VOD_VIDEOS: TvVideoEntry[] = [
  buildEntry({
    id: 'tv_vod_volcano_fail',
    kind: 'video',
    title: 'I Reacted to My Worst Volcano Escape Fail Ever',
    subtitle: 'One jump away from the summit... then disaster struck.',
    gameTitle: 'Volcano Escape Run',
    gameIdHint: 'volcano',
    sceneTheme: 'volcano',
    streamerId: 'devon',
    viewerCount: 8420,
    baseLikes: 615,
    releasedAt: Date.now() - 18 * 60 * 60 * 1000,
    beats: [
      {
        id: 'b1',
        label: 'Intro',
        commentary: 'Alright, I promised to watch my funniest Volcano Escape fail back with you guys. Brace yourselves.',
        reactionText: 'OH NO...',
        mood: 'laugh',
        eventTrigger: 'fail',
      },
      {
        id: 'b2',
        label: 'Confidence',
        commentary: 'Right here I literally said out loud that I could finish this blindfolded. Big mistake, Devon. Huge mistake.',
        reactionText: 'HUBRIS!',
        mood: 'focus',
        eventTrigger: 'jump_save',
      },
      {
        id: 'b3',
        label: 'The Slip',
        commentary: 'I jumped over the lava crack, bounced off the edge, and slid straight back into the crater! I cannot stop laughing!',
        reactionText: 'NOOOO!',
        mood: 'shock',
        eventTrigger: 'fail',
      },
      {
        id: 'b4',
        label: 'Outro',
        commentary: 'Drop a like if you have ever fumbled the very last jump in an obby. We are running it back tomorrow!',
        reactionText: 'NEXT TIME!',
        mood: 'laugh',
        eventTrigger: 'finale',
      },
    ],
  }),
  buildEntry({
    id: 'tv_vod_maya_first_try',
    kind: 'video',
    title: 'Beating 10 Rainbow Obby Stages Blindfolded?!',
    subtitle: 'Maya reacts to the craziest lucky hops of the month.',
    gameTitle: 'Rainbow Tower Obby',
    gameIdHint: 'rainbow',
    sceneTheme: 'obby',
    streamerId: 'maya',
    viewerCount: 11290,
    baseLikes: 890,
    releasedAt: Date.now() - 13 * 60 * 60 * 1000,
    beats: [
      {
        id: 'b1',
        label: 'Setup',
        commentary: 'Hey friends! Everyone dared me to speed through the Rainbow Obby with pure muscle memory. Watch this replay!',
        reactionText: 'READY!',
        mood: 'hype',
        eventTrigger: 'jump_save',
      },
      {
        id: 'b2',
        label: 'Miracle Hop',
        commentary: 'Look at that jump on stage four! I literally tapped spacebar a millisecond before falling off the cliff!',
        reactionText: 'LUCKY!!',
        mood: 'shock',
        eventTrigger: 'jump_save',
      },
      {
        id: 'b3',
        label: 'Summit Dash',
        commentary: 'Three checkpoints back to back with zero pauses. Honestly I might be the luckiest player in NovaBlox.',
        reactionText: 'CROWN ME!',
        mood: 'laugh',
        eventTrigger: 'streak',
      },
      {
        id: 'b4',
        label: 'Badge Unlock',
        commentary: 'And boom, summit badge unlocked! Click play game underneath this video if you want to try beating my time!',
        reactionText: 'GG!!',
        mood: 'win',
        eventTrigger: 'finale',
      },
    ],
  }),
  buildEntry({
    id: 'tv_vod_noah_top_games',
    kind: 'video',
    title: 'Reacting to the Wildest Daily Drop Games This Week',
    subtitle: 'Honest reactions, hidden badges, and instant favorites!',
    gameTitle: 'Solar Parkour',
    gameIdHint: 'solar',
    sceneTheme: 'showcase',
    streamerId: 'noah',
    viewerCount: 6530,
    baseLikes: 488,
    releasedAt: Date.now() - 8 * 60 * 60 * 1000,
    beats: [
      {
        id: 'b1',
        label: 'Review Start',
        commentary: 'Noah Reacts here! Let us rate the wildest NovaBlox Daily Drops I tested all week long.',
        reactionText: 'TOP PICKS!',
        mood: 'hype',
        eventTrigger: 'jackpot',
      },
      {
        id: 'b2',
        label: 'Hidden Badge',
        commentary: 'First surprise: almost every tower has a secret climb badge sitting way up high on the top ledge!',
        reactionText: 'SECRET!',
        mood: 'shock',
        eventTrigger: 'streak',
      },
      {
        id: 'b3',
        label: 'Best Vibe',
        commentary: 'The lighting and bounce pads on this solar course are easily ten out of ten. Zero chance I skip this one.',
        reactionText: '10/10!',
        mood: 'win',
        eventTrigger: 'jackpot',
      },
      {
        id: 'b4',
        label: 'Verdict',
        commentary: 'Every single drop this week delivered! Come back in five hours for the next NovaBlox TV upload!',
        reactionText: 'WATCH NEXT!',
        mood: 'win',
        eventTrigger: 'finale',
      },
    ],
  }),
];

interface DropTemplate {
  title: string;
  subtitle: string;
  gameTitle: string;
  gameIdHint: string;
  sceneTheme: TvSceneTheme;
  streamerId: string;
  hook: string;
  mid1: string;
  mid2: string;
  outro: string;
  reactionText: string;
}

const FIVE_HOUR_DROP_TEMPLATES: DropTemplate[] = [
  {
    title: 'Reacting to Secret Shortcuts in Mega Sky Obby',
    subtitle: 'Found two skips that save over 18 seconds!',
    gameTitle: 'Mega Sky Obby',
    gameIdHint: 'obby',
    sceneTheme: 'obby',
    streamerId: 'kai',
    hook: 'Brand new five-hour drop! I found a sneaky side jump in Mega Sky Obby nobody is talking about yet.',
    mid1: 'Instead of taking the slow spinner bridge, leap onto the rim and double-hop straight to checkpoint two!',
    mid2: 'My jaw literally dropped when that worked on the first try. That cuts almost twenty seconds off a run!',
    outro: 'Try this shortcut yourself and let me know in the comments if you beat my personal best!',
    reactionText: 'BIG SKIP!',
  },
  {
    title: 'Overtime Sniper Battle: Closest Ending Ever!',
    subtitle: 'Zero seconds on the clock and one beam decides it.',
    gameTitle: 'Cyber Laser Tag Arena',
    gameIdHint: 'laser',
    sceneTheme: 'shooter',
    streamerId: 'zoe',
    hook: 'You have got to see the ending of this Cyber Laser Tag match. It came down to literally one final shot!',
    mid1: 'Score was tied with three seconds left and both teams jumped straight onto the center ramp at once!',
    mid2: 'I flicked right, dodged by a hair, and landed the buzzer-beater tag! The lobby went absolutely crazy!',
    outro: 'That is why I love arena nights on NovaBlox TV. See you in the next five-hour video drop!',
    reactionText: 'CLUTCH!!',
  },
  {
    title: 'Going Broke to Billionaire in 10 Minutes?!',
    subtitle: 'Testing the fastest diamond dropper combo in Tycoon!',
    gameTitle: 'Mega Tycoon Empire',
    gameIdHint: 'tycoon',
    sceneTheme: 'tycoon',
    streamerId: 'liam',
    hook: 'Welcome to a fresh upload! Today I tested how fast a brand-new player can max out Mega Tycoon Empire.',
    mid1: 'Skip the cheap walls early and stack straight into double diamond droppers on floor one!',
    mid2: 'Look at that cash counter climbing non-stop. I literally cannot even spend it fast enough right now!',
    outro: 'Hit play game to test that strat and leave your highest balance down in the comments!',
    reactionText: 'JACKPOT!',
  },
  {
    title: 'Lava Rising Challenge: Can I Beat the Crater?',
    subtitle: 'No checkpoints allowed during the entire escape!',
    gameTitle: 'Volcano Escape Run',
    gameIdHint: 'volcano',
    sceneTheme: 'volcano',
    streamerId: 'devon',
    hook: 'Fresh drop alert! I tried escaping the Volcano Crater without touching a single checkpoint pad.',
    mid1: 'Halfway up the rocks started shaking and lava glow lit up my whole screen. Pure panic mode!',
    mid2: 'One tiny slip would send me all the way back to zero, but somehow that final ledge caught my toes!',
    outro: 'My palms are still sweating. Like this video if you want part two next drop!',
    reactionText: 'SO CLOSE!',
  },
  {
    title: 'Rating Community Studio Games for the First Time!',
    subtitle: 'Instant reactions to creative builds & wild traps.',
    gameTitle: 'NovaBlox Hub',
    gameIdHint: 'hub',
    sceneTheme: 'showcase',
    streamerId: 'noah',
    hook: 'It is Noah back with the newest five-hour NovaBlox TV episode! We are checking out wild player creations.',
    mid1: 'Wait, somebody hid a neon bounce tower right behind the starting plaza? Instant bonus points for creativity!',
    mid2: 'I spent ten minutes grinning at how clever these obstacle jumps are. Truly top tier building!',
    outro: 'Keep building awesome worlds in Studio and I might react to yours on the next drop!',
    reactionText: 'GENIUS!',
  },
  {
    title: 'Double Jump Only? Testing the Hardest Tower!',
    subtitle: 'Maya reacts to gravity-defying sky hops.',
    gameTitle: 'Rainbow Tower Obby',
    gameIdHint: 'rainbow',
    sceneTheme: 'obby',
    streamerId: 'maya',
    hook: 'Brand new video is live! Can we scale the entire Rainbow Tower without stopping for a single breath?',
    mid1: 'Timing the moving blocks at the top felt impossible until I caught the rhythm on attempt three!',
    mid2: 'Whoa! That aerial save across the neon arch actually made me jump right out of my gaming chair!',
    outro: 'Thanks for watching on NovaBlox TV! A brand new video drops in five hours sharp.',
    reactionText: 'FLYING!',
  },
  {
    title: 'Laser Tag Trick-Shots Compilation & Reactions',
    subtitle: 'Five wild jump-pad midair tags in a row.',
    gameTitle: 'Cyber Laser Tag Arena',
    gameIdHint: 'laser',
    sceneTheme: 'shooter',
    streamerId: 'kai',
    hook: 'Kai here with a brand new NovaBlox TV drop! We put together our five luckiest jump-pad trick shots.',
    mid1: 'Number three is unreal. Launched off the side pad, spun in midair, and tagged the leader cleanly!',
    mid2: 'Even the streamer lobby started laughing in chat because nobody expected that angle to connect!',
    outro: 'Drop your favorite shot number in the comments and catch the next drop in five hours!',
    reactionText: 'TRICKSHOT!',
  },
  {
    title: 'Hidden Climb Badges I Almost Completely Missed!',
    subtitle: 'Every high-altitude trophy worth hunting today.',
    gameTitle: 'Solar Parkour',
    gameIdHint: 'solar',
    sceneTheme: 'showcase',
    streamerId: 'zoe',
    hook: 'Fresh five-hour upload! Did you notice every game now hides a high-altitude climb badge up top?',
    mid1: 'Look up past the main finish platform — there is always one extra ledge waiting for brave climbers!',
    mid2: 'When that green badge banner popped on screen with confetti, it genuinely felt so rewarding!',
    outro: 'Go check your game Badges tab and tell us how many trophies you have stacked up!',
    reactionText: 'BADGE GET!',
  },
];

function createDropForSlot(slotIndex: number, releasedAt: number): TvVideoEntry {
  const tpl = FIVE_HOUR_DROP_TEMPLATES[Math.abs(slotIndex) % FIVE_HOUR_DROP_TEMPLATES.length];
  const episodeNum = Math.max(1, (slotIndex % 1000) + 1);
  return buildEntry({
    id: `tv_drop_slot_${slotIndex}`,
    kind: 'video',
    title: `${tpl.title} (Ep. #${episodeNum})`,
    subtitle: tpl.subtitle,
    gameTitle: tpl.gameTitle,
    gameIdHint: tpl.gameIdHint,
    sceneTheme: tpl.sceneTheme,
    streamerId: tpl.streamerId,
    viewerCount: 1200 + ((Math.abs(slotIndex) * 373) % 6800),
    baseLikes: 140 + ((Math.abs(slotIndex) * 89) % 520),
    releasedAt,
    slotIndex,
    isNewDrop: true,
    beats: [
      {
        id: 'b1',
        label: 'Hook',
        commentary: tpl.hook,
        reactionText: 'NEW DROP!',
        mood: 'hype',
        eventTrigger: 'jump_save',
      },
      {
        id: 'b2',
        label: 'Highlight',
        commentary: tpl.mid1,
        reactionText: tpl.reactionText,
        mood: 'focus',
        eventTrigger: 'streak',
      },
      {
        id: 'b3',
        label: 'Reaction',
        commentary: tpl.mid2,
        reactionText: 'OHHH!!',
        mood: 'shock',
        eventTrigger: 'jackpot',
      },
      {
        id: 'b4',
        label: 'Outro',
        commentary: tpl.outro,
        reactionText: 'GG!',
        mood: 'win',
        eventTrigger: 'finale',
      },
    ],
  });
}

export function getCurrentTvSlot(nowMs = Date.now()): number {
  return Math.floor((nowMs - TV_EPOCH_ANCHOR_MS) / NOVABLOX_TV_DROP_INTERVAL_MS);
}

export function getNextTvDropInfo(nowMs = Date.now()): {
  nextDropAt: number;
  remainingMs: number;
  slotIndex: number;
  formattedCountdown: string;
} {
  const slotIndex = getCurrentTvSlot(nowMs);
  const nextDropAt = TV_EPOCH_ANCHOR_MS + (slotIndex + 1) * NOVABLOX_TV_DROP_INTERVAL_MS;
  const remainingMs = Math.max(0, nextDropAt - nowMs);
  const totalSec = Math.floor(remainingMs / 1000);
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const formattedCountdown = `${hrs}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
  return { nextDropAt, remainingMs, slotIndex, formattedCountdown };
}

function loadTvState(): TvLibraryState | null {
  try {
    const raw = localStorage.getItem(TV_STATE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as TvLibraryState;
    if (!parsed || typeof parsed.lastReleasedSlot !== 'number' || !Array.isArray(parsed.releasedDrops)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function saveTvState(state: TvLibraryState): void {
  try {
    localStorage.setItem(TV_STATE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Loads the NovaBlox TV catalog and releases strictly 1 new video per elapsed 5-hour window.
 * Previously released videos stay frozen in localStorage forever.
 */
export function syncAndLoadTvLibrary(nowMs = Date.now()): {
  liveStreams: TvVideoEntry[];
  videos: TvVideoEntry[];
  newDropReleased: TvVideoEntry | null;
  nextDropAt: number;
  remainingMs: number;
  formattedCountdown: string;
} {
  const dropInfo = getNextTvDropInfo(nowMs);
  const currentSlot = dropInfo.slotIndex;
  let state = loadTvState();
  let newDropReleased: TvVideoEntry | null = null;

  if (!state) {
    // First visit: start with 1 current 5-hour featured drop + the starter VOD library.
    const initialDrop = createDropForSlot(currentSlot, TV_EPOCH_ANCHOR_MS + currentSlot * NOVABLOX_TV_DROP_INTERVAL_MS);
    state = {
      initializedAt: nowMs,
      lastReleasedSlot: currentSlot,
      releasedDrops: [initialDrop],
    };
    saveTvState(state);
  } else if (currentSlot > state.lastReleasedSlot) {
    // Catch up strictly 1 immutable video per newly crossed 5-hour slot (cap catchup to 12 to keep feed crisp).
    const startSlot = Math.max(state.lastReleasedSlot + 1, currentSlot - 11);
    const additions: TvVideoEntry[] = [];
    for (let s = startSlot; s <= currentSlot; s++) {
      const slotTime = TV_EPOCH_ANCHOR_MS + s * NOVABLOX_TV_DROP_INTERVAL_MS;
      additions.push(createDropForSlot(s, slotTime));
    }
    newDropReleased = additions[additions.length - 1] || null;
    // Mark older drops as no longer "NEW" so only the latest 5-hour release carries the badge.
    const olderFrozen = state.releasedDrops.map((d) => ({ ...d, isNewDrop: false }));
    state = {
      ...state,
      lastReleasedSlot: currentSlot,
      releasedDrops: [...additions.reverse(), ...olderFrozen].slice(0, 30),
    };
    saveTvState(state);
  }

  const mergedVideos = [...state.releasedDrops, ...STARTER_VOD_VIDEOS].sort(
    (a, b) => b.releasedAt - a.releasedAt
  );

  return {
    liveStreams: STARTER_LIVE_STREAMS,
    videos: mergedVideos,
    newDropReleased,
    nextDropAt: dropInfo.nextDropAt,
    remainingMs: dropInfo.remainingMs,
    formattedCountdown: dropInfo.formattedCountdown,
  };
}

export function findMatchingWorldForTv(entry: TvVideoEntry, worlds: GameWorld[]): GameWorld | null {
  const active = worlds.filter((w) => !w.isDeleted);
  if (active.length === 0) return null;
  const hint = entry.gameIdHint.toLowerCase();
  const titleHint = entry.gameTitle.toLowerCase();
  return (
    active.find((w) => w.title.toLowerCase() === titleHint) ||
    active.find((w) => w.id.toLowerCase().includes(hint) || w.title.toLowerCase().includes(hint)) ||
    active.find((w) => w.category.toLowerCase().includes(entry.sceneTheme === 'shooter' ? 'shooter' : entry.sceneTheme)) ||
    active[0]
  );
}

export function loadTvLikes(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(TV_LIKES_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
  } catch {
    return {};
  }
}

export function toggleTvLike(videoId: string): Record<string, boolean> {
  const current = loadTvLikes();
  const next = { ...current, [videoId]: !current[videoId] };
  try {
    localStorage.setItem(TV_LIKES_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}

export function loadTvComments(): Record<string, TvChatMessage[]> {
  try {
    const raw = localStorage.getItem(TV_COMMENTS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, TvChatMessage[]>) : {};
  } catch {
    return {};
  }
}

export function saveTvComment(videoId: string, msg: TvChatMessage): Record<string, TvChatMessage[]> {
  const current = loadTvComments();
  const prevList = current[videoId] || [];
  const next = { ...current, [videoId]: [...prevList, msg].slice(-40) };
  try {
    localStorage.setItem(TV_COMMENTS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}

export const SIMULATED_LIVE_CHAT_POOL: Array<{ author: string; tier: 'standard' | 'premium' | 'supreme'; text: string }> = [
  { author: 'SkyHopper99', tier: 'premium', text: 'NO WAY YOU LANDED THAT JUMP!!' },
  { author: 'NeonBlaster_X', tier: 'supreme', text: 'W stream as always 🔥' },
  { author: 'PixelMomo', tier: 'standard', text: 'that save was actually insane' },
  { author: 'TurboBuilder', tier: 'premium', text: 'Watch the edge on the next block!' },
  { author: 'CrownChaser', tier: 'supreme', text: 'Supreme squad watching live 👑' },
  { author: 'ObbyRunner42', tier: 'standard', text: 'How did you not fall there lol' },
  { author: 'BloxVibes', tier: 'premium', text: 'clip that right now!!' },
  { author: 'SolarKnight', tier: 'supreme', text: 'Go for the climb badge next!' },
  { author: 'JumperJay', tier: 'standard', text: '10/10 reaction facecam' },
  { author: 'DiamondDrop', tier: 'premium', text: 'I literally just fell on that exact jump' },
  { author: 'AstraGG', tier: 'supreme', text: 'GG EZ!!' },
  { author: 'MintyFresh', tier: 'standard', text: 'NovaBlox TV is so good' },
];
