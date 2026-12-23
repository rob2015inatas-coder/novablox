/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { MarketListing } from '../types/game';
import { LIMITED_UGC_POOL } from './limitedUgc';

export const COMMUNITY_MARKET_STORAGE_KEY = 'novablox_community_market_v1';
export const MARKET_DROP_INTERVAL_MS = 6 * 60 * 1000; // New auctions & sale listings every 6 minutes

interface MarketCatalogCandidate {
  itemId: string;
  itemName: string;
  itemType: 'hat' | 'back' | 'face' | 'aura';
  originalPrice: number;
}

const COMMUNITY_SELLERS = [
  'xX_SpeedRunner_Xx',
  'Cyber_Nova99',
  'PixelPhantom',
  'KawaiiBlox_88',
  'AstralValkyrie',
  'NeonSamurai',
  'VelvetVibes',
  'ShadowNinja_7',
  'StarlightBuilder',
  'AquaTycoonVIP',
  'PrismCollector',
  'SkylineDev_24',
];

const BASE_MARKET_CATALOG: MarketCatalogCandidate[] = [
  { itemId: 'ninja_headband', itemName: 'Red Shinobi Headband', itemType: 'hat', originalPrice: 50 },
  { itemId: 'cat_ears', itemName: 'Neko Cat Ears', itemType: 'hat', originalPrice: 80 },
  { itemId: 'neon_tophat', itemName: 'Dapper Neon Tophat', itemType: 'hat', originalPrice: 120 },
  { itemId: 'astro_helmet', itemName: 'Deep Space Helmet', itemType: 'hat', originalPrice: 150 },
  { itemId: 'golden_crown', itemName: 'Emperor Royal Crown', itemType: 'hat', originalPrice: 200 },
  { itemId: 'valkyrie_helm', itemName: 'Golden Valkyrie Helm', itemType: 'hat', originalPrice: 350 },
  { itemId: 'dominus_hood', itemName: 'Void Dominus Hood', itemType: 'hat', originalPrice: 450 },
  { itemId: 'star_cape', itemName: 'Royal Starlight Cape', itemType: 'back', originalPrice: 90 },
  { itemId: 'neon_guitar', itemName: 'Heavy Metal Neon Axe', itemType: 'back', originalPrice: 140 },
  { itemId: 'katana_scabbard', itemName: 'Dual Shadow Katana', itemType: 'back', originalPrice: 160 },
  { itemId: 'rocket_jetpack', itemName: 'Twin Turbofan Jetpack', itemType: 'back', originalPrice: 220 },
  { itemId: 'cyber_wings', itemName: 'Holographic Cyber Wings', itemType: 'back', originalPrice: 300 },
  { itemId: 'cool_shades', itemName: 'Neon 80s Shades', itemType: 'face', originalPrice: 60 },
  { itemId: 'anime_eyes', itemName: 'Sparkle Anime Eyes', itemType: 'face', originalPrice: 75 },
  { itemId: 'blush_joy', itemName: 'Joyful Anime Blush', itemType: 'face', originalPrice: 90 },
  { itemId: 'giga_smile', itemName: 'Chiseled Chad Grin', itemType: 'face', originalPrice: 100 },
  { itemId: 'gamer_visor', itemName: 'Cyber HUD Visor', itemType: 'face', originalPrice: 110 },
  { itemId: 'vampire_fangs', itemName: 'Vampire Fangs & Crimson', itemType: 'face', originalPrice: 120 },
  { itemId: 'hacker_skull', itemName: 'Digital Matrix Skull', itemType: 'face', originalPrice: 130 },
  { itemId: 'cyborg_eye', itemName: 'Cyborg Laser Optic', itemType: 'face', originalPrice: 140 },
  { itemId: 'sparkles', itemName: 'Golden Fairy Sparkles', itemType: 'aura', originalPrice: 120 },
  { itemId: 'neon_matrix', itemName: 'Cyber Matrix Stream', itemType: 'aura', originalPrice: 180 },
  { itemId: 'rainbow_trail', itemName: 'Rainbow Stardust', itemType: 'aura', originalPrice: 190 },
  { itemId: 'fire', itemName: 'Inferno Fire Embers', itemType: 'aura', originalPrice: 200 },
  { itemId: 'cosmic_void', itemName: 'Cosmic Dark Matter', itemType: 'aura', originalPrice: 250 },
];

const FULL_MARKET_CATALOG: MarketCatalogCandidate[] = [
  ...BASE_MARKET_CATALOG,
  ...LIMITED_UGC_POOL.map((ugc) => ({
    itemId: ugc.id,
    itemName: `${ugc.name} [Limited]`,
    itemType: (ugc.category === 'backItem' ? 'back' : ugc.category) as 'hat' | 'back' | 'face' | 'aura',
    originalPrice: ugc.price,
  })),
];

function saveMarketStateSafe(listings: MarketListing[], lastDropAt: number) {
  try {
    localStorage.setItem(COMMUNITY_MARKET_STORAGE_KEY, JSON.stringify({ listings, lastDropAt }));
  } catch {
    // Ignore storage quota or restricted context errors
  }
}

function createCommunityListing(
  type: 'sale' | 'auction',
  excludeItemIds: Set<string>,
  sellerExcludeName?: string,
  now = Date.now(),
  indexSuffix = 0
): MarketListing {
  const available = FULL_MARKET_CATALOG.filter((item) => !excludeItemIds.has(item.itemId));
  const pool = available.length > 0 ? available : FULL_MARKET_CATALOG;
  const chosen = pool[Math.floor(Math.random() * pool.length)];
  excludeItemIds.add(chosen.itemId);

  const sellers = sellerExcludeName
    ? COMMUNITY_SELLERS.filter((s) => s !== sellerExcludeName)
    : COMMUNITY_SELLERS;
  const sellerName = sellers[Math.floor(Math.random() * sellers.length)];

  if (type === 'sale') {
    const salePrice = Math.max(10, Math.round(chosen.originalPrice * 0.8));
    return {
      id: `mkt_sale_${now}_${indexSuffix}_${Math.random().toString(36).slice(2, 6)}`,
      type: 'sale',
      itemId: chosen.itemId,
      itemName: chosen.itemName,
      itemType: chosen.itemType,
      sellerName,
      originalPrice: chosen.originalPrice,
      price: salePrice,
      currentBid: 0,
      bidsCount: 0,
      createdAt: now,
      expiresAt: now + 10 * 60 * 1000, // 10 min sale duration
      status: 'active',
    };
  }

  // Auction: 55% to 75% of original price starting bid, lasts 5 mins
  const startFactor = 0.55 + Math.random() * 0.2;
  const startBid = Math.max(10, Math.round((chosen.originalPrice * startFactor) / 5) * 5);
  const initialBids = Math.floor(Math.random() * 3); // 0 to 2 community bids already placed
  const currentPrice = startBid + initialBids * 10;

  return {
    id: `mkt_auc_${now}_${indexSuffix}_${Math.random().toString(36).slice(2, 6)}`,
    type: 'auction',
    itemId: chosen.itemId,
    itemName: chosen.itemName,
    itemType: chosen.itemType,
    sellerName,
    originalPrice: chosen.originalPrice,
    price: currentPrice,
    currentBid: currentPrice,
    bidsCount: initialBids,
    createdAt: now,
    expiresAt: now + 5 * 60 * 1000, // 5 min auction duration
    status: 'active',
  };
}

function createInitialListings(playerName: string, now = Date.now()): MarketListing[] {
  const used = new Set<string>();
  return [
    createCommunityListing('sale', used, playerName, now, 1),
    createCommunityListing('auction', used, playerName, now, 2),
    createCommunityListing('sale', used, playerName, now - 60_000, 3),
    createCommunityListing('auction', used, playerName, now - 60_000, 4),
  ];
}

export interface MarketSyncResult {
  listings: MarketListing[];
  lastDropAt: number;
  droppedNewListings: boolean;
  wonAuctions: MarketListing[];
}

/**
 * Synchronizes community marketplace listings against the 6-minute drop clock.
 * - Every 6 minutes (360,000 ms), generates fresh community sale + auction listings.
 * - Cleans up expired community listings and collects any expired auctions won by the player.
 */
export function syncCommunityMarket(
  playerName: string,
  currentListings?: MarketListing[],
  currentLastDropAt?: number,
  now = Date.now()
): MarketSyncResult {
  let listings = currentListings;
  let lastDropAt = typeof currentLastDropAt === 'number' && Number.isFinite(currentLastDropAt) ? currentLastDropAt : 0;
  let hasStored = Boolean(currentListings && currentLastDropAt);

  if (!hasStored) {
    try {
      const raw = localStorage.getItem(COMMUNITY_MARKET_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (
          Array.isArray(parsed?.listings) &&
          typeof parsed?.lastDropAt === 'number' &&
          Number.isFinite(parsed.lastDropAt)
        ) {
          listings = parsed.listings;
          lastDropAt = parsed.lastDropAt;
          hasStored = true;
        }
      }
    } catch {
      // Fallback below
    }
  }

  if (!hasStored || !listings || lastDropAt <= 0 || lastDropAt > now + 5000) {
    const initial = createInitialListings(playerName, now);
    saveMarketStateSafe(initial, now);
    return {
      listings: initial,
      lastDropAt: now,
      droppedNewListings: false,
      wonAuctions: [],
    };
  }

  // Extract any expired auctions won by the player so App can award items
  const wonAuctions: MarketListing[] = [];
  const remainingListings: MarketListing[] = [];

  for (const item of listings) {
    const isExpired = item.expiresAt <= now;
    if (isExpired && item.type === 'auction' && item.highestBidder === playerName && item.status === 'active') {
      wonAuctions.push(item);
      continue;
    }
    // Keep active items (and preserve player's own unsold/active listing cleanly while active)
    if (!isExpired && item.status === 'active') {
      remainingListings.push(item);
    }
  }

  let droppedNewListings = false;
  let updatedListings = remainingListings;
  let nextLastDropAt = lastDropAt;

  const elapsed = Math.max(0, now - lastDropAt);
  if (elapsed >= MARKET_DROP_INTERVAL_MS || updatedListings.length === 0) {
    const totalCycles = Math.max(1, Math.floor(elapsed / MARKET_DROP_INTERVAL_MS));
    const cyclesToDrop = elapsed >= MARKET_DROP_INTERVAL_MS ? Math.min(3, totalCycles) : 1;

    const usedIds = new Set(updatedListings.map((l) => l.itemId));
    const freshDrops: MarketListing[] = [];

    for (let c = 0; c < cyclesToDrop; c++) {
      // Each 6-minute drop puts up BOTH a new auction and a new sale listing!
      freshDrops.push(createCommunityListing('auction', usedIds, playerName, now, c * 2 + 1));
      freshDrops.push(createCommunityListing('sale', usedIds, playerName, now, c * 2 + 2));
    }

    updatedListings = [...freshDrops, ...updatedListings].slice(0, 12);
    const remainder = elapsed % MARKET_DROP_INTERVAL_MS;
    nextLastDropAt = elapsed >= MARKET_DROP_INTERVAL_MS ? now - remainder : now;
    droppedNewListings = true;
  }

  if (droppedNewListings || wonAuctions.length > 0 || updatedListings.length !== listings.length) {
    saveMarketStateSafe(updatedListings, nextLastDropAt);
  }

  return {
    listings: updatedListings,
    lastDropAt: nextLastDropAt,
    droppedNewListings,
    wonAuctions,
  };
}

export function persistCommunityMarketListings(listings: MarketListing[], lastDropAt: number) {
  saveMarketStateSafe(listings, lastDropAt);
}
