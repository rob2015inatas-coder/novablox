/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GameWorld } from '../types/game';

export const GAME_BADGES_STORAGE_KEY = 'novablox_game_badges_v1';
export const GAME_BADGES_UPDATED_EVENT = 'novablox-game-badges-updated';

export type GameBadgeGoalType =
  | 'welcome'
  | 'earn_coins'
  | 'reach_height'
  | 'score_pts'
  | 'checkpoints'
  | 'kills';

export interface GameBadge {
  id: string;
  worldId: string;
  worldTitle: string;
  name: string;
  description: string;
  icon: string;
  rarity: 'Common' | 'Rare' | 'Epic' | 'Legendary';
  goalType: GameBadgeGoalType;
  targetValue: number;
  unitLabel: string;
}

export interface WorldBadgeProgress {
  visits: number;
  coinsEarned: number;
  maxHeight: number;
  bestScore: number;
  bestCheckpoints: number;
  bestKills: number;
}

export interface GameBadgesStore {
  earnedIds: string[];
  earnedAt: Record<string, number>;
  earnedMeta: Record<string, GameBadge>;
  progressByWorld: Record<string, WorldBadgeProgress>;
}

const EMPTY_PROGRESS: WorldBadgeProgress = {
  visits: 0,
  coinsEarned: 0,
  maxHeight: 0,
  bestScore: 0,
  bestCheckpoints: 0,
  bestKills: 0,
};

function shortenWorldTitle(title: string): string {
  const cleaned = title.split(':')[0].trim();
  return cleaned.length > 22 ? `${cleaned.slice(0, 20).trim()}…` : cleaned;
}

function computeTargetClimbHeight(world: GameWorld): number {
  const spawnY = world.spawnPoint?.[1] ?? 1.2;
  let maxTopY = spawnY;

  for (const obj of world.objects || []) {
    if (!obj.isSolid) continue;
    // Skip tiny pillars/decorative needles so the summit is actually standable
    if (obj.size[0] < 1.5 || obj.size[2] < 1.5) continue;
    if (obj.type === 'neon_arch' || obj.type === 'tree') continue;
    const topY = obj.position[1] + obj.size[1] / 2;
    if (topY > maxTopY) {
      maxTopY = topY;
    }
  }

  // Require at least a noticeable climb above spawn (and leave headroom for avatar center)
  if (maxTopY >= spawnY + 4.5) {
    return Math.max(Math.round(spawnY + 4), Math.floor(maxTopY - 0.5));
  }
  return Math.round(spawnY + 4);
}

/**
 * Deterministically builds 4 game-specific badges for any world:
 * 1. Welcome Badge (join the game)
 * 2. B$ Goal Badge ("Get ??? B$!")
 * 3. Altitude / Climb Badge ("Get Up Here!")
 * 4. Genre Mastery Badge (Checkpoints / Eliminations / PTS)
 */
export function getBadgesForWorld(world: GameWorld): GameBadge[] {
  const shortTitle = shortenWorldTitle(world.title);
  const catLower = world.category.toLowerCase();
  const hasTycoon =
    catLower.includes('tycoon') ||
    (world.objects || []).some((o) => o.type === 'dropper' || o.type === 'collector');
  const isArena =
    catLower.includes('arena') ||
    catLower.includes('shoot') ||
    catLower.includes('battle') ||
    catLower.includes('pvp') ||
    catLower.includes('combat') ||
    catLower.includes('survival');
  const checkpointCount = (world.objects || []).filter((o) => o.type === 'checkpoint').length;
  const isObby = catLower.includes('obby') || catLower.includes('parkour') || checkpointCount >= 2;

  const coinTarget = hasTycoon ? 15 : 5;
  const climbTarget = computeTargetClimbHeight(world);

  const welcomeBadge: GameBadge = {
    id: `${world.id}__welcome`,
    worldId: world.id,
    worldTitle: world.title,
    name: `Welcome to ${shortTitle}!`,
    description: `Join ${shortTitle} for the very first time.`,
    icon: '👋',
    rarity: 'Common',
    goalType: 'welcome',
    targetValue: 1,
    unitLabel: 'visit',
  };

  const coinBadge: GameBadge = {
    id: `${world.id}__coins_${coinTarget}`,
    worldId: world.id,
    worldTitle: world.title,
    name: `Get ${coinTarget} B$!`,
    description: hasTycoon
      ? `Collect ${coinTarget} B$ from tycoon drops & goals inside ${shortTitle}.`
      : `Earn ${coinTarget} B$ while playing ${shortTitle} (or exchange PTS).`,
    icon: '💰',
    rarity: coinTarget >= 15 ? 'Epic' : 'Rare',
    goalType: 'earn_coins',
    targetValue: coinTarget,
    unitLabel: 'B$',
  };

  const climbBadge: GameBadge = {
    id: `${world.id}__height_${climbTarget}`,
    worldId: world.id,
    worldTitle: world.title,
    name: `Get Up Here! (${climbTarget}m)`,
    description: `Climb, jump, or bounce up to ${climbTarget}m high in ${shortTitle}.`,
    icon: '🧗',
    rarity: climbTarget >= 12 ? 'Legendary' : climbTarget >= 7 ? 'Epic' : 'Rare',
    goalType: 'reach_height',
    targetValue: climbTarget,
    unitLabel: 'm',
  };

  let masteryBadge: GameBadge;
  if (isObby && checkpointCount >= 2) {
    const cpTarget = Math.min(2, checkpointCount);
    masteryBadge = {
      id: `${world.id}__cp_${cpTarget}`,
      worldId: world.id,
      worldTitle: world.title,
      name: `Checkpoint Runner`,
      description: `Pass ${cpTarget} checkpoints inside ${shortTitle}.`,
      icon: '🚩',
      rarity: 'Rare',
      goalType: 'checkpoints',
      targetValue: cpTarget,
      unitLabel: 'CP',
    };
  } else if (isArena) {
    masteryBadge = {
      id: `${world.id}__kills_2`,
      worldId: world.id,
      worldTitle: world.title,
      name: `Arena Striker`,
      description: `Score 2 eliminations inside ${shortTitle}.`,
      icon: '⚡',
      rarity: 'Epic',
      goalType: 'kills',
      targetValue: 2,
      unitLabel: 'KO',
    };
  } else if (hasTycoon) {
    masteryBadge = {
      id: `${world.id}__pts_5`,
      worldId: world.id,
      worldTitle: world.title,
      name: `Tycoon Mogul`,
      description: `Earn 5 PTS while growing your empire in ${shortTitle}.`,
      icon: '🏆',
      rarity: 'Epic',
      goalType: 'score_pts',
      targetValue: 5,
      unitLabel: 'PTS',
    };
  } else {
    masteryBadge = {
      id: `${world.id}__pts_3`,
      worldId: world.id,
      worldTitle: world.title,
      name: `Star Collector`,
      description: `Collect 3 PTS inside ${shortTitle}.`,
      icon: '⭐',
      rarity: 'Rare',
      goalType: 'score_pts',
      targetValue: 3,
      unitLabel: 'PTS',
    };
  }

  return [welcomeBadge, coinBadge, climbBadge, masteryBadge];
}

export function getBadgeProgressValue(
  badge: GameBadge,
  progress: WorldBadgeProgress | undefined
): number {
  const p = progress || EMPTY_PROGRESS;
  switch (badge.goalType) {
    case 'welcome':
      return p.visits;
    case 'earn_coins':
      return Math.floor(p.coinsEarned);
    case 'reach_height':
      return Math.floor(p.maxHeight);
    case 'score_pts':
      return p.bestScore;
    case 'checkpoints':
      return p.bestCheckpoints;
    case 'kills':
      return p.bestKills;
  }
}

export function loadGameBadgesStore(): GameBadgesStore {
  try {
    const raw = localStorage.getItem(GAME_BADGES_STORAGE_KEY);
    if (!raw) {
      return { earnedIds: [], earnedAt: {}, earnedMeta: {}, progressByWorld: {} };
    }
    const parsed = JSON.parse(raw) as Partial<GameBadgesStore>;
    return {
      earnedIds: Array.isArray(parsed.earnedIds) ? parsed.earnedIds.filter((x): x is string => typeof x === 'string') : [],
      earnedAt: parsed.earnedAt && typeof parsed.earnedAt === 'object' ? parsed.earnedAt : {},
      earnedMeta: parsed.earnedMeta && typeof parsed.earnedMeta === 'object' ? parsed.earnedMeta : {},
      progressByWorld:
        parsed.progressByWorld && typeof parsed.progressByWorld === 'object' ? parsed.progressByWorld : {},
    };
  } catch {
    return { earnedIds: [], earnedAt: {}, earnedMeta: {}, progressByWorld: {} };
  }
}

export function saveGameBadgesStore(store: GameBadgesStore): void {
  try {
    localStorage.setItem(GAME_BADGES_STORAGE_KEY, JSON.stringify(store));
    window.dispatchEvent(new CustomEvent(GAME_BADGES_UPDATED_EVENT));
  } catch {
    // Ignore storage quota errors
  }
}

export function getWorldProgress(store: GameBadgesStore, worldId: string): WorldBadgeProgress {
  return store.progressByWorld[worldId] || { ...EMPTY_PROGRESS };
}

export function evaluateAndPersistGameBadges(
  world: GameWorld,
  updates: Partial<WorldBadgeProgress>
): { store: GameBadgesStore; newlyEarned: GameBadge[] } {
  const store = loadGameBadgesStore();
  const prev = getWorldProgress(store, world.id);
  const nextProgress: WorldBadgeProgress = {
    visits: Math.max(prev.visits, updates.visits ?? prev.visits),
    coinsEarned: Math.max(prev.coinsEarned, updates.coinsEarned ?? prev.coinsEarned),
    maxHeight: Math.max(prev.maxHeight, updates.maxHeight ?? prev.maxHeight),
    bestScore: Math.max(prev.bestScore, updates.bestScore ?? prev.bestScore),
    bestCheckpoints: Math.max(prev.bestCheckpoints, updates.bestCheckpoints ?? prev.bestCheckpoints),
    bestKills: Math.max(prev.bestKills, updates.bestKills ?? prev.bestKills),
  };

  const progressChanged =
    nextProgress.visits !== prev.visits ||
    nextProgress.coinsEarned !== prev.coinsEarned ||
    Math.floor(nextProgress.maxHeight) !== Math.floor(prev.maxHeight) ||
    nextProgress.bestScore !== prev.bestScore ||
    nextProgress.bestCheckpoints !== prev.bestCheckpoints ||
    nextProgress.bestKills !== prev.bestKills;

  store.progressByWorld[world.id] = nextProgress;

  const badges = getBadgesForWorld(world);
  const earnedSet = new Set(store.earnedIds);
  const newlyEarned: GameBadge[] = [];
  const now = Date.now();

  for (const badge of badges) {
    if (earnedSet.has(badge.id)) continue;
    const value = getBadgeProgressValue(badge, nextProgress);
    if (value >= badge.targetValue) {
      earnedSet.add(badge.id);
      store.earnedIds = Array.from(earnedSet);
      store.earnedAt[badge.id] = now;
      store.earnedMeta[badge.id] = badge;
      newlyEarned.push(badge);
    }
  }

  if (progressChanged || newlyEarned.length > 0) {
    saveGameBadgesStore(store);
  }

  return { store, newlyEarned };
}
