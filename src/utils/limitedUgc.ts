/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { LimitedUgcItem } from '../types/game';

export const LIMITED_UGC_STORAGE_KEY = 'novablox_owned_limited_meta';

/**
 * Returns local calendar date as YYYY-MM-DD
 */
export function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Milliseconds remaining until local midnight (when Daily Bonus, Daily Quests, Daily Drops & Limited UGC rotate)
 */
export function getMsUntilMidnight(): number {
  const now = new Date();
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
  return Math.max(0, tomorrow.getTime() - now.getTime());
}

/**
 * Format ms into "XXh XXm XXs"
 */
export function formatCountdownMs(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${h}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
}

/**
 * Full rotating pool of Limited UGC drops (displayed in bulks of 3 per calendar day).
 * When the calendar date changes, unowned Limited UGC from prior days are removed from shop
 * and replaced by 3 fresh Limited UGC items. Owned Limited UGC stay forever in Inventory!
 */
export const LIMITED_UGC_POOL: Omit<LimitedUgcItem, 'dayKey'>[] = [
  {
    id: 'lim_neon_fedora',
    name: 'Cyber Neon Fedora [LTD]',
    category: 'hat',
    price: 280,
    rarity: 'Limited',
    stockTotal: 250,
    description: 'Electric cyan-trimmed midnight fedora. Only available in today’s 3-item Limited UGC drop!',
    accentGradient: 'linear-gradient(135deg, #06b6d4 0%, #3b82f6 100%)',
  },
  {
    id: 'lim_angel_wings',
    name: 'Radiant Seraph Wings [LTD]',
    category: 'backItem',
    price: 420,
    rarity: 'Collector',
    stockTotal: 150,
    description: 'Glowing golden-white feather wings carved from starlight.',
    accentGradient: 'linear-gradient(135deg, #facc15 0%, #f59e0b 100%)',
  },
  {
    id: 'lim_crystal_visor',
    name: 'Diamond Crystal Visor [LTD]',
    category: 'face',
    price: 220,
    rarity: 'Limited',
    stockTotal: 300,
    description: 'Precision holographic eyewear worn by elite obby runners.',
    accentGradient: 'linear-gradient(135deg, #38bdf8 0%, #818cf8 100%)',
  },
  {
    id: 'lim_plasma_horns',
    name: 'Crimson Plasma Horns [LTD]',
    category: 'hat',
    price: 340,
    rarity: 'Collector',
    stockTotal: 180,
    description: 'Crackling crimson energy horns forged in the Volcano Arena.',
    accentGradient: 'linear-gradient(135deg, #ef4444 0%, #f97316 100%)',
  },
  {
    id: 'lim_prism_cape',
    name: 'Aurora Prism Cloak [LTD]',
    category: 'backItem',
    price: 360,
    rarity: 'Limited',
    stockTotal: 200,
    description: 'Flowing northern-lights cape shimmering across emerald and violet.',
    accentGradient: 'linear-gradient(135deg, #10b981 0%, #a855f7 100%)',
  },
  {
    id: 'lim_phoenix_aura',
    name: 'Solar Phoenix Aura [LTD]',
    category: 'aura',
    price: 450,
    rarity: 'Mythic',
    stockTotal: 100,
    description: 'Swirling golden-ember vortex around your avatar.',
    accentGradient: 'linear-gradient(135deg, #f97316 0%, #eab308 100%)',
  },
  {
    id: 'lim_void_crown',
    name: 'Obsidian Void Crown [LTD]',
    category: 'hat',
    price: 500,
    rarity: 'Mythic',
    stockTotal: 99,
    description: 'Royal dark-matter crown with hovering amethyst shards.',
    accentGradient: 'linear-gradient(135deg, #7e22ce 0%, #1e1b4b 100%)',
  },
  {
    id: 'lim_cyber_katana',
    name: 'Dual Overdrive Katanas [LTD]',
    category: 'backItem',
    price: 390,
    rarity: 'Collector',
    stockTotal: 175,
    description: 'Twin neon plasma blades mounted across your back.',
    accentGradient: 'linear-gradient(135deg, #ec4899 0%, #6366f1 100%)',
  },
  {
    id: 'lim_star_eyes',
    name: 'Astral Starlight Eyes [LTD]',
    category: 'face',
    price: 240,
    rarity: 'Limited',
    stockTotal: 280,
    description: 'Piercing cosmic eyes that sparkle like nebulae.',
    accentGradient: 'linear-gradient(135deg, #8b5cf6 0%, #ec4899 100%)',
  },
  {
    id: 'lim_cyber_samurai',
    name: 'Mecha Samurai Kabuto [LTD]',
    category: 'hat',
    price: 460,
    rarity: 'Mythic',
    stockTotal: 120,
    description: 'Armored futuristic crest with neon gold crescent.',
    accentGradient: 'linear-gradient(135deg, #0f172a 0%, #f59e0b 100%)',
  },
  {
    id: 'lim_star_halo',
    name: 'Twin Orbiting Star Halo [LTD]',
    category: 'hat',
    price: 320,
    rarity: 'Limited',
    stockTotal: 220,
    description: 'Floating celestial halo flanked by twin golden stars.',
    accentGradient: 'linear-gradient(135deg, #fbbf24 0%, #38bdf8 100%)',
  },
  {
    id: 'lim_galactic_orbit',
    name: 'Galactic Planet Orbit [LTD]',
    category: 'aura',
    price: 480,
    rarity: 'Mythic',
    stockTotal: 110,
    description: 'Miniature glowing moons orbiting your character in 3D.',
    accentGradient: 'linear-gradient(135deg, #3b82f6 0%, #a855f7 100%)',
  },
  {
    id: 'lim_emerald_hood',
    name: 'Emerald Rogue Hood [LTD]',
    category: 'hat',
    price: 310,
    rarity: 'Limited',
    stockTotal: 240,
    description: 'Sleek forest-emerald tactical hood with glowing trim.',
    accentGradient: 'linear-gradient(135deg, #059669 0%, #10b981 100%)',
  },
];

/**
 * Returns strictly 3 Limited UGC items for today's calendar date.
 */
export function getTodaysLimitedUgc(dateStr = getTodayDateString()): LimitedUgcItem[] {
  const [y, m, d] = dateStr.split('-').map(Number);
  const daySeed = y * 372 + m * 31 + d;
  const startIdx = (daySeed * 3) % LIMITED_UGC_POOL.length;

  const picked: LimitedUgcItem[] = [];
  for (let i = 0; i < 3; i++) {
    const item = LIMITED_UGC_POOL[(startIdx + i) % LIMITED_UGC_POOL.length];
    picked.push({
      ...item,
      dayKey: dateStr,
    });
  }
  return picked;
}

export function getOwnedLimitedMeta(): Record<string, LimitedUgcItem> {
  try {
    const raw = localStorage.getItem(LIMITED_UGC_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveOwnedLimitedMeta(item: LimitedUgcItem) {
  try {
    const existing = getOwnedLimitedMeta();
    existing[item.id] = item;
    localStorage.setItem(LIMITED_UGC_STORAGE_KEY, JSON.stringify(existing));
  } catch {
    // ignore storage quota errors
  }
}
