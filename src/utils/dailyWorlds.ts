/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GameWorld, WorldObject, GamePass } from '../types/game';
import { PRESET_WORLDS } from '../engine/worldPresets';
import { EXPANDED_50_WORLDS } from '../engine/expandedWorlds';
import { getTodayDateString } from './limitedUgc';

export { getTodayDateString };

interface DailyDropTheme {
  idKey: string;
  title: string;
  category: 'Casual' | 'Obby' | 'Arena' | 'Physics';
  difficulty: 'Casual' | 'Easy' | 'Medium' | 'Challenging';
  description: string;
  author: string;
  thumbnailBg: string;
  tags: string[];
  skyColor: string;
  horizonColor: string;
  groundColor: string;
  accessType?: 'free' | 'paid' | 'premium_only' | 'supreme_only';
  accessPrice?: number;
  passes: Omit<GamePass, 'gameId'>[];
  createObjects: (dayOffset: number) => WorldObject[];
}

const THEME_POOL: DailyDropTheme[] = [
  {
    idKey: 'cloud_kingdom',
    title: 'Cloud Kingdom: Sky High Bouncers',
    category: 'Casual',
    difficulty: 'Casual',
    description:
      'Fresh upload today! Bounce across pastel cloud decks, leap through giant neon trampolines, and snag Star Orbs in the Summit Cloud Palace!',
    author: 'CloudCrafter_2026',
    thumbnailBg: 'linear-gradient(135deg, #a855f7 0%, #38bdf8 50%, #f472b6 100%)',
    tags: ['DailyDrop', 'Casual', 'Cloud', 'Bouncy', 'Sky'],
    skyColor: '#38bdf8',
    horizonColor: '#e0e7ff',
    groundColor: '#818cf8',
    passes: [
      { id: 'pass_ck_wings', name: 'Cumulus Double Jump', description: 'Mid-air jump boost between drifting sky clouds!', price: 130, icon: '☁️', isPermanent: true, effect: 'double_jump' },
      { id: 'pass_ck_magnet', name: 'Sky Star Magnet', description: 'Pulls Star Orbs from 4x distance across the Cloud Palace!', price: 90, icon: '🧲', isPermanent: true, effect: 'orb_magnet' },
    ],
    createObjects: () => [
      { id: 'daily_spawn', type: 'block', name: 'Cloud Spawn Base', position: [0, 0, 0], size: [16, 1, 16], color: '#f8fafc', material: 'plastic', isSolid: true, metadata: { style: 'marble' } },
      { id: 'daily_arch_1', type: 'neon_arch', name: 'Sky Cloud Gate', position: [0, 3.8, -6], size: [8, 7, 1.2], color: '#f472b6', material: 'neon', isSolid: false },
      { id: 'daily_sofa_1', type: 'sofa', name: 'Cloud Terrace Sofa', position: [-5.5, 1.0, 0], size: [3.6, 1.2, 1.5], rotation: [0, Math.PI / 2, 0], color: '#a855f7', material: 'plastic', isSolid: true },
      { id: 'daily_tree_l', type: 'tree', position: [-6, 0.5, 4], size: [2, 4, 2], color: '#10b981', material: 'wood', isSolid: true },
      { id: 'daily_tree_r', type: 'tree', position: [6, 0.5, 4], size: [2, 4, 2], color: '#10b981', material: 'wood', isSolid: true },
      { id: 'daily_trampoline_1', type: 'trampoline', name: 'Mega Pink Cloud Bouncer', position: [0, 0.7, -12], size: [8, 0.4, 8], color: '#f472b6', material: 'neon', isSolid: true, metadata: { jumpBoost: 26 } },
      { id: 'daily_mid_cloud', type: 'block', name: 'Mid Rainbow Cloud', position: [0, 7, -26], size: [12, 1, 12], color: '#e0e7ff', material: 'plastic', isSolid: true, metadata: { style: 'marble' } },
      { id: 'daily_cp_1', type: 'checkpoint', position: [0, 7.6, -26], size: [3, 0.2, 3], color: '#10b981', material: 'neon', isSolid: true, metadata: { checkpointIndex: 1 } },
      { id: 'daily_trampoline_2', type: 'trampoline', name: 'Mega Cyan Cloud Bouncer', position: [0, 7.7, -34], size: [7, 0.4, 7], color: '#38bdf8', material: 'neon', isSolid: true, metadata: { jumpBoost: 28 } },
      { id: 'daily_cloud_summit', type: 'block', name: 'Summit Cloud Palace', position: [0, 18, -54], size: [18, 1.2, 18], color: '#fef08a', material: 'plastic', isSolid: true, metadata: { style: 'marble' } },
      { id: 'daily_fountain_summit', type: 'fountain', name: 'Cloud Palace Fountain', position: [0, 19.6, -58], size: [5, 2, 5], color: '#f8fafc', material: 'plastic', isSolid: true },
      { id: 'daily_orb_1', type: 'coin', position: [0, 21.5, -54], size: [2, 2, 2], color: '#facc15', material: 'neon', isSolid: false },
      { id: 'daily_orb_2', type: 'coin', position: [-4, 19.8, -54], size: [1.4, 1.4, 1.4], color: '#facc15', material: 'neon', isSolid: false },
      { id: 'daily_orb_3', type: 'coin', position: [4, 19.8, -54], size: [1.4, 1.4, 1.4], color: '#facc15', material: 'neon', isSolid: false },
    ],
  },
  {
    idKey: 'neon_speedway',
    title: 'Neon Speedway: Rainbow Highway',
    category: 'Obby',
    difficulty: 'Easy',
    description:
      'Fresh upload today! Blast down hyper-speed neon lanes, weave past glowing highway pylons, and soar into the Winner Stadium!',
    author: 'TurboBlox_Dev',
    thumbnailBg: 'linear-gradient(135deg, #06b6d4 0%, #3b82f6 50%, #6366f1 100%)',
    tags: ['DailyDrop', 'Speed', 'Fast', 'Electric', 'Obby'],
    skyColor: '#0f172a',
    horizonColor: '#1e1b4b',
    groundColor: '#030712',
    passes: [
      { id: 'pass_ns_turbo', name: 'Highway Hyper-Boots', description: 'Stacks an extra +30% run boost over speed lanes!', price: 115, icon: '⚡', isPermanent: true, effect: 'speed_boost' },
      { id: 'pass_ns_warp', name: 'Highway Finish Warp', description: '1-time warp to the next checkpoint.', price: 35, icon: '🚀', isPermanent: false, effect: 'skip_stage' },
    ],
    createObjects: () => [
      { id: 'speed_base', type: 'block', name: 'Highway Gate', position: [0, 0, 0], size: [12, 1, 12], color: '#1e293b', material: 'checker', isSolid: true },
      { id: 'super_speed_lane_1', type: 'speedpad', name: 'Cyan Hyper Lane', position: [0, 0.4, -18], size: [8, 0.3, 24], color: '#06b6d4', material: 'neon', isSolid: true, metadata: { speedBoost: 3.5 } },
      { id: 'super_speed_lane_2', type: 'speedpad', name: 'Magenta Turbo Lane', position: [0, 0.4, -46], size: [8, 0.3, 28], color: '#ec4899', material: 'neon', isSolid: true, metadata: { speedBoost: 4.2 } },
      { id: 'highway_spinner', type: 'spinner', name: 'Track Rotor', position: [0, 1.5, -34], size: [7, 0.5, 0.6], color: '#facc15', material: 'neon', isSolid: true, metadata: { spinSpeed: 1.6 } },
      { id: 'finish_launch', type: 'jumppad', name: 'Stadium Launch Pad', position: [0, 0.6, -64], size: [8, 0.4, 8], color: '#facc15', material: 'neon', isSolid: true, metadata: { jumpBoost: 34 } },
      { id: 'finish_trophy_pad', type: 'block', name: 'Highway Winner Stadium', position: [0, 18, -86], size: [18, 1.2, 18], color: '#10b981', material: 'plastic', isSolid: true },
      { id: 'high_orb_1', type: 'coin', position: [0, 20.5, -86], size: [2.2, 2.2, 2.2], color: '#facc15', material: 'neon', isSolid: false },
      { id: 'high_orb_2', type: 'coin', position: [-4, 19.5, -86], size: [1.4, 1.4, 1.4], color: '#facc15', material: 'neon', isSolid: false },
    ],
  },
  {
    idKey: 'galactic_gravity_lab',
    title: 'Galactic Gravity Lab: Zero-G Physics',
    category: 'Physics',
    difficulty: 'Casual',
    description:
      'Fresh upload today! Experience moon-like low gravity physics, bounce off reactor columns, and explore floating orbital crates!',
    author: 'AstroNova_99',
    thumbnailBg: 'linear-gradient(135deg, #1e1b4b 0%, #4c1d95 50%, #831843 100%)',
    tags: ['DailyDrop', 'Space', 'ZeroG', 'Physics', 'Moon'],
    skyColor: '#020617',
    horizonColor: '#1e1b4b',
    groundColor: '#0f172a',
    passes: [
      { id: 'pass_ggl_boots', name: 'Lunar Feather Boots', description: 'Soar across orbital catwalks with double jump!', price: 145, icon: '🪐', isPermanent: true, effect: 'gravity_boots' },
      { id: 'pass_ggl_confetti', name: 'Lab Confetti Reactor', description: 'Blast golden confetti inside the Gravity Lab!', price: 45, icon: '🎉', isPermanent: false, effect: 'nuke_server' },
    ],
    createObjects: () => [
      { id: 'space_ground', type: 'block', name: 'Lab Deck', position: [0, 0, 0], size: [40, 1, 40], color: '#334155', material: 'metal', isSolid: true },
      { id: 'moon_bouncer_1', type: 'jumppad', position: [-9, 0.6, -8], size: [6, 0.4, 6], color: '#a855f7', material: 'neon', isSolid: true, metadata: { jumpBoost: 26 } },
      { id: 'moon_bouncer_2', type: 'jumppad', position: [9, 0.6, -8], size: [6, 0.4, 6], color: '#06b6d4', material: 'neon', isSolid: true, metadata: { jumpBoost: 26 } },
      { id: 'space_crate_1', type: 'crate', position: [0, 1.8, -6], size: [2.5, 2.5, 2.5], color: '#38bdf8', material: 'metal', isSolid: true },
      { id: 'space_crate_2', type: 'crate', position: [3, 1.8, -6], size: [2.5, 2.5, 2.5], color: '#ec4899', material: 'metal', isSolid: true },
      { id: 'lab_upper_deck', type: 'block', name: 'Zero-G Observation Deck', position: [0, 11, -12], size: [14, 0.8, 10], color: '#7c3aed', material: 'neon', isSolid: true },
      { id: 'space_orb_ring', type: 'coin', position: [0, 13, -12], size: [2, 2, 2], color: '#facc15', material: 'neon', isSolid: false },
    ],
  },
  {
    idKey: 'emerald_treehouse',
    title: 'Emerald Forest: Cozy Treehouse Escape',
    category: 'Casual',
    difficulty: 'Easy',
    description:
      'Fresh upload today! Explore giant oak treehouses, cross suspended canopy bridges, bounce on mossy trampolines, and gather forest Star Orbs!',
    author: 'OakTree_Master',
    thumbnailBg: 'linear-gradient(135deg, #059669 0%, #10b981 50%, #34d399 100%)',
    tags: ['DailyDrop', 'Forest', 'Cozy', 'Treehouse', 'Casual'],
    skyColor: '#38bdf8',
    horizonColor: '#a7f3d0',
    groundColor: '#15803d',
    passes: [
      { id: 'pass_et_scout', name: 'Forest Ranger Sprint', description: 'Bound through enchanted trails +30% faster!', price: 105, icon: '🌲', isPermanent: true, effect: 'speed_boost' },
      { id: 'pass_et_crown', name: 'Emerald Guardian Crown', description: 'Wear the golden Guardian Crown in the Treehouse!', price: 165, icon: '👑', isPermanent: true, effect: 'vip_crown' },
    ],
    createObjects: () => [
      { id: 'forest_ground', type: 'block', name: 'Forest Clearing', position: [0, 0, 0], size: [38, 1, 38], color: '#166534', material: 'plastic', isSolid: true },
      { id: 'forest_fountain', type: 'fountain', name: 'Forest Spring Fountain', position: [0, 1.35, 8], size: [5, 1.9, 5], color: '#f8fafc', material: 'plastic', isSolid: true },
      { id: 'forest_sofa', type: 'sofa', name: 'Cozy Forest Sofa', position: [-10, 1.0, 4], size: [3.8, 1.2, 1.6], color: '#10b981', material: 'plastic', isSolid: true },
      { id: 'trunk_1', type: 'block', position: [-8, 3.5, -8], size: [3.5, 7, 3.5], color: '#78350f', material: 'wood', isSolid: true },
      { id: 'forest_ramp', type: 'ramp', name: 'Treehouse Timber Ramp', position: [-8, 3.8, 0], size: [3.4, 6.8, 10], color: '#b45309', material: 'wood', isSolid: true },
      { id: 'house_deck', type: 'block', name: 'Canopy Treehouse Deck', position: [-8, 7.2, -8], size: [11, 0.8, 11], color: '#b45309', material: 'wood', isSolid: true },
      { id: 'canopy_bridge', type: 'block', name: 'Rope Bridge', position: [2, 7.2, -8], size: [10, 0.4, 3.5], color: '#92400e', material: 'wood', isSolid: true },
      { id: 'house_deck_2', type: 'block', name: 'East Lookout Nest', position: [12, 7.2, -8], size: [10, 0.8, 10], color: '#b45309', material: 'wood', isSolid: true },
      { id: 'forest_trampoline', type: 'trampoline', position: [6, 0.7, 6], size: [6, 0.4, 6], color: '#22c55e', material: 'neon', isSolid: true, metadata: { jumpBoost: 24 } },
      { id: 'tree_1', type: 'tree', position: [-14, 0.5, 10], size: [2, 4, 2], color: '#16a34a', material: 'wood', isSolid: true },
      { id: 'tree_2', type: 'tree', position: [14, 0.5, 10], size: [2, 4, 2], color: '#16a34a', material: 'wood', isSolid: true },
      { id: 'canopy_orb_1', type: 'coin', position: [-8, 9.2, -8], size: [1.8, 1.8, 1.8], color: '#facc15', material: 'neon', isSolid: false },
      { id: 'canopy_orb_2', type: 'coin', position: [12, 9.2, -8], size: [1.8, 1.8, 1.8], color: '#facc15', material: 'neon', isSolid: false },
    ],
  },
  {
    idKey: 'laser_dome_blitz',
    title: 'Neon Dome Blitz: Hyper Arena',
    category: 'Arena',
    difficulty: 'Medium',
    description:
      'Fresh upload today! Fast-paced cyber combat dome with elevated jump platforms, cover barriers, and aggressive smart bots!',
    author: 'HyperDome_Dev',
    thumbnailBg: 'linear-gradient(135deg, #e11d48 0%, #9333ea 50%, #2563eb 100%)',
    tags: ['DailyDrop', 'Arena', 'Laser', 'PVP', 'Fast'],
    skyColor: '#090d16',
    horizonColor: '#311042',
    groundColor: '#020617',
    passes: [
      { id: 'pass_ndb_leap', name: 'Arena Blink Thrusters', description: 'Double jump above incoming laser blasts!', price: 155, icon: '🦾', isPermanent: true, effect: 'double_jump' },
      { id: 'pass_ndb_shield', name: 'Plasma Reflect Shield', description: 'Temporary hazard protection for close-range rushes.', price: 35, icon: '🛡️', isPermanent: false, effect: 'laser_beam' },
    ],
    createObjects: () => [
      { id: 'dome_floor', type: 'block', position: [0, 0, 0], size: [46, 1, 46], color: '#0f172a', material: 'checker', isSolid: true },
      { id: 'dome_deck', type: 'block', name: 'Center Sniper Pad', position: [0, 5, 0], size: [10, 0.8, 10], color: '#f43f5e', material: 'neon', isSolid: true },
      { id: 'dome_jump_1', type: 'jumppad', position: [0, 0.7, 10], size: [4, 0.4, 4], color: '#06b6d4', material: 'neon', isSolid: true, metadata: { jumpBoost: 20 } },
      { id: 'dome_jump_2', type: 'jumppad', position: [0, 0.7, -10], size: [4, 0.4, 4], color: '#06b6d4', material: 'neon', isSolid: true, metadata: { jumpBoost: 20 } },
      { id: 'dome_wall_1', type: 'block', position: [-12, 2, 0], size: [2, 3, 12], color: '#7c3aed', material: 'neon', isSolid: true },
      { id: 'dome_wall_2', type: 'block', position: [12, 2, 0], size: [2, 3, 12], color: '#7c3aed', material: 'neon', isSolid: true },
      { id: 'dome_orb', type: 'coin', position: [0, 7, 0], size: [1.8, 1.8, 1.8], color: '#facc15', material: 'neon', isSolid: false },
    ],
  },
  {
    idKey: 'frost_citadel_obby',
    title: 'Glacier Peak: Frost Crystal Obby',
    category: 'Obby',
    difficulty: 'Easy',
    description:
      'Fresh upload today! Glide across icy platforms, cross disappearing aurora tiles, and launch up to the Frozen Star Observatory!',
    author: 'FrostByte_Studios',
    thumbnailBg: 'linear-gradient(135deg, #38bdf8 0%, #0ea5e9 50%, #e0f2fe 100%)',
    tags: ['DailyDrop', 'Ice', 'Obby', 'Winter', 'Parkour'],
    skyColor: '#0284c7',
    horizonColor: '#e0f2fe',
    groundColor: '#bae6fd',
    passes: [
      { id: 'pass_fc_skates', name: 'Glacier Turbo Skates', description: '+30% ice run speed across frozen stages.', price: 110, icon: '⛸️', isPermanent: true, effect: 'speed_boost' },
      { id: 'pass_fc_wings', name: 'Frost Angel Wings', description: 'Mid-air double jump to recover from icy slips!', price: 145, icon: '❄️', isPermanent: true, effect: 'double_jump' },
    ],
    createObjects: () => [
      { id: 'ice_spawn', type: 'block', name: 'Frozen Basecamp', position: [0, 0, 0], size: [12, 1, 12], color: '#bae6fd', material: 'ice', isSolid: true },
      { id: 'ice_step_1', type: 'block', position: [0, 0.6, -9], size: [4.5, 0.8, 4.5], color: '#7dd3fc', material: 'ice', isSolid: true },
      { id: 'ice_step_2', type: 'block', position: [3, 1.2, -15], size: [4.5, 0.8, 4.5], color: '#38bdf8', material: 'ice', isSolid: true },
      { id: 'ice_tile_1', type: 'disappearing_block', position: [0, 1.6, -21], size: [4, 0.6, 4], color: '#a855f7', material: 'neon', isSolid: true },
      { id: 'ice_cp_1', type: 'checkpoint', position: [0, 2.0, -28], size: [4, 0.3, 4], color: '#10b981', material: 'neon', isSolid: true, metadata: { checkpointIndex: 1 } },
      { id: 'ice_jump', type: 'jumppad', position: [0, 2.2, -35], size: [5, 0.4, 5], color: '#38bdf8', material: 'neon', isSolid: true, metadata: { jumpBoost: 24 } },
      { id: 'ice_summit', type: 'block', name: 'Frozen Star Observatory', position: [0, 12, -52], size: [16, 1.2, 16], color: '#e0f2fe', material: 'glass', isSolid: true },
      { id: 'ice_orb_1', type: 'coin', position: [0, 14, -52], size: [2, 2, 2], color: '#facc15', material: 'neon', isSolid: false },
    ],
  },
];

function rollDailyAccessTier(seed: string): 'free' | 'premium_only' | 'supreme_only' {
  // Deterministic 32-bit FNV-1a style hash so each day's drops stay consistent across reloads
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const roll = (hash >>> 0) % 100;
  if (roll < 10) return 'supreme_only'; // 10% Supreme
  if (roll < 20) return 'premium_only'; // 10% Premium (20% total)
  return 'free';
}

/**
 * Computes 2 brand-new games uploaded for TODAY's calendar date,
 * each with its own unique GamePasses (zero identical passes, zero B$ passes).
 * Each daily drop has a 20% chance of being a Premium (10%) or Supreme (10%) exclusive.
 */
export function getDailyUploadedWorlds(): GameWorld[] {
  const now = new Date();
  const dayOfYear = Math.floor(
    (now.getTime() - new Date(now.getFullYear(), 0, 0).getTime()) / (1000 * 60 * 60 * 24)
  );

  const index1 = (dayOfYear * 2) % THEME_POOL.length;
  const index2 = (dayOfYear * 2 + 1) % THEME_POOL.length;

  const theme1 = THEME_POOL[index1];
  const theme2 = THEME_POOL[index2];
  const todayStr = now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const dateKey = getTodayDateString();

  const game1Id = `daily_${dateKey}_1`;
  const game2Id = `daily_${dateKey}_2`;

  const access1 = rollDailyAccessTier(`${game1Id}_tier`);
  const access2 = rollDailyAccessTier(`${game2Id}_tier`);

  const game1: GameWorld = {
    id: game1Id,
    title: theme1.title,
    category: theme1.category,
    difficulty: theme1.difficulty,
    description: `🌟 UPLOADED TODAY (${todayStr})!\n\n${theme1.description}`,
    author: `${theme1.author}_Today`,
    thumbnailBg: theme1.thumbnailBg,
    badge:
      access1 === 'supreme_only'
        ? '💎 SUPREME DROP'
        : access1 === 'premium_only'
          ? '👑 PREMIUM DROP'
          : '🔥 NEW TODAY #1',
    accessType: access1,
    likes: 850 + (dayOfYear % 200),
    rating: 99,
    playingCount: 420 + (dayOfYear % 150),
    tags: [
      'NewToday',
      ...(access1 === 'supreme_only' ? ['Supreme'] : access1 === 'premium_only' ? ['Premium'] : []),
      ...theme1.tags,
    ],
    gravity: 22,
    skyColor: theme1.skyColor,
    horizonColor: theme1.horizonColor,
    groundColor: theme1.groundColor,
    spawnPoint: [0, 1.2, 0],
    gamePasses: theme1.passes.map((p) => ({ ...p, gameId: game1Id })),
    objects: theme1.createObjects(dayOfYear),
  };

  const game2: GameWorld = {
    id: game2Id,
    title: theme2.title,
    category: theme2.category,
    difficulty: theme2.difficulty,
    description: `🌟 UPLOADED TODAY (${todayStr})!\n\n${theme2.description}`,
    author: `${theme2.author}_Today`,
    thumbnailBg: theme2.thumbnailBg,
    badge:
      access2 === 'supreme_only'
        ? '💎 SUPREME DROP'
        : access2 === 'premium_only'
          ? '👑 PREMIUM DROP'
          : '🔥 NEW TODAY #2',
    accessType: access2,
    likes: 640 + ((dayOfYear * 3) % 180),
    rating: 98,
    playingCount: 310 + ((dayOfYear * 2) % 120),
    tags: [
      'NewToday',
      ...(access2 === 'supreme_only' ? ['Supreme'] : access2 === 'premium_only' ? ['Premium'] : []),
      ...theme2.tags,
    ],
    gravity: 22,
    skyColor: theme2.skyColor,
    horizonColor: theme2.horizonColor,
    groundColor: theme2.groundColor,
    spawnPoint: [0, 1.2, 0],
    gamePasses: theme2.passes.map((p) => ({ ...p, gameId: game2Id })),
    objects: theme2.createObjects(dayOfYear + 1),
  };

  return [game1, game2];
}

/**
 * Returns all active games: Today's 2 daily uploads + baseline preset library
 */
export function getAllWorldsWithDaily(): GameWorld[] {
  const dailyGames = getDailyUploadedWorlds();
  return [...dailyGames, ...PRESET_WORLDS, ...EXPANDED_50_WORLDS];
}
