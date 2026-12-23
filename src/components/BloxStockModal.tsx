/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState, useMemo } from 'react';
import {
  X,
  TrendingUp,
  Sparkles,
  Coins,
  ArrowUpRight,
  ArrowDownRight,
  Crown,
  Clock,
  RotateCcw,
  Search,
  Gift,
  Briefcase,
} from 'lucide-react';
import { MembershipTier, GameStock, GameCategory } from '../types/game';
import { soundEngine } from '../audio/soundEngine';
import { formatCountdownMs, getMsUntilMidnight, getTodayDateString } from '../utils/limitedUgc';
import confetti from 'canvas-confetti';

interface BloxStockModalProps {
  isOpen: boolean;
  onClose: () => void;
  bloxCoins: number;
  onUpdateCoins: (newCoins: number) => void;
  currentTier: MembershipTier;
  onOpenPremium: () => void;
  isDarkMode: boolean;
}

const STOCK_STORAGE_KEY = 'novablox_bloxstock_market_v1';
const PORTFOLIO_STORAGE_KEY = 'novablox_stock_portfolio';
const COST_BASIS_STORAGE_KEY = 'novablox_stock_cost_basis_v1';
const DIVIDEND_DATE_STORAGE_KEY = 'novablox_stock_last_dividend_date_v1';
const STOCK_TICK_MS = 60_000;

const INITIAL_STOCKS: GameStock[] = [
  {
    id: 'stk_obby',
    worldId: 'rainbow_obby',
    sector: 'Obby',
    title: 'Rainbow Obby Inc.',
    symbol: '$OBBY',
    currentPrice: 72,
    change24h: 0,
    history: [70, 71, 72, 71, 72, 72],
    dividendYield: 4.5,
    volatility: 'Medium',
    insiderSignal: 'Hold',
    analysisNote: 'Huge player influx after recent 50-stage update. Platform completion rate +45%.',
  },
  {
    id: 'stk_arena',
    worldId: 'pixel_arcade_arena',
    sector: 'Arena',
    title: 'Cyber Arena Ltd.',
    symbol: '$ARENA',
    currentPrice: 148,
    change24h: 0,
    history: [145, 147, 146, 149, 147, 148],
    dividendYield: 7.2,
    volatility: 'High',
    insiderSignal: 'Hold',
    analysisNote: 'Laser blaster tournament leagues driving steady gamepass transactions.',
  },
  {
    id: 'stk_tycoon',
    worldId: 'forge_factory',
    sector: 'Tycoon',
    title: 'Mega Tycoon Empire',
    symbol: '$TYCOON',
    currentPrice: 94,
    change24h: 0,
    history: [93, 94, 95, 94, 93, 94],
    dividendYield: 8.0,
    volatility: 'Low',
    insiderSignal: 'Hold',
    analysisNote: 'Consistent crystal forge conveyor production. Ideal defensive dividend yield holding.',
  },
  {
    id: 'stk_warzone',
    worldId: 'laser_arena',
    sector: 'Arena',
    title: 'Laser Warzone Corp.',
    symbol: '$WARZONE',
    currentPrice: 115,
    change24h: 0,
    history: [113, 114, 115, 114, 116, 115],
    dividendYield: 5.8,
    volatility: 'Medium',
    insiderSignal: 'Hold',
    analysisNote: 'Balanced multiplayer server load with strong competitive retention.',
  },
  {
    id: 'stk_parkour',
    worldId: 'solar_hover_parkour',
    sector: 'Physics',
    title: 'Speed Legends Labs',
    symbol: '$PARKOUR',
    currentPrice: 54,
    change24h: 0,
    history: [53, 54, 53, 55, 54, 54],
    dividendYield: 3.5,
    volatility: 'Low',
    insiderSignal: 'Hold',
    analysisNote: 'Hover ramp parkour courses attracting steady speedrunner traffic.',
  },
  // 20 NEW INVESTABLE GAME SECTORS
  {
    id: 'stk_race',
    worldId: 'exp_01_turbo_gp',
    sector: 'Racing',
    title: 'Turbo Skyline Motors',
    symbol: '$RACE',
    currentPrice: 112,
    change24h: 0,
    history: [108, 110, 111, 113, 111, 112],
    dividendYield: 5.4,
    volatility: 'High',
    insiderSignal: 'Hold',
    analysisNote: 'Nighttime boost-pad circuits generating record time-trial replays.',
  },
  {
    id: 'stk_rpg',
    worldId: 'exp_03_dragon_citadel',
    sector: 'RPG',
    title: 'Dragonspire Guilds',
    symbol: '$RPG',
    currentPrice: 164,
    change24h: 0,
    history: [160, 162, 165, 163, 164, 164],
    dividendYield: 6.2,
    volatility: 'Medium',
    insiderSignal: 'Accumulate',
    analysisNote: 'Raiding parties flocking to Citadel boss chambers and loot vaults.',
  },
  {
    id: 'stk_horror',
    worldId: 'exp_05_abyss_manor',
    sector: 'Horror',
    title: 'Midnight Abyss Studios',
    symbol: '$HORROR',
    currentPrice: 88,
    change24h: 0,
    history: [84, 86, 89, 87, 88, 88],
    dividendYield: 4.0,
    volatility: 'High',
    insiderSignal: 'Hold',
    analysisNote: 'Viral streamer escapes boosting late-night concurrent player peaks.',
  },
  {
    id: 'stk_sim',
    worldId: 'exp_07_quantum_forge_sim',
    sector: 'Simulator',
    title: 'Quantum Sim Works',
    symbol: '$SIM',
    currentPrice: 68,
    change24h: 0,
    history: [67, 68, 69, 67, 68, 68],
    dividendYield: 9.2,
    volatility: 'Low',
    insiderSignal: 'Hold',
    analysisNote: 'Highest steady dividend yield across automated conveyor refinery worlds.',
  },
  {
    id: 'stk_rp',
    worldId: 'exp_09_starlight_bay_rp',
    sector: 'Roleplay',
    title: 'Starlight Bay Estates',
    symbol: '$RP',
    currentPrice: 82,
    change24h: 0,
    history: [80, 81, 82, 81, 83, 82],
    dividendYield: 6.8,
    volatility: 'Low',
    insiderSignal: 'Hold',
    analysisNote: 'Long average session duration in coastal town & cafe hangouts.',
  },
  {
    id: 'stk_stealth',
    worldId: 'exp_11_shadow_vault',
    sector: 'Stealth',
    title: 'Shadow Vault Heists',
    symbol: '$STEALTH',
    currentPrice: 132,
    change24h: 0,
    history: [129, 130, 133, 131, 132, 132],
    dividendYield: 4.8,
    volatility: 'Medium',
    insiderSignal: 'Hold',
    analysisNote: 'Precision laser-grid infiltrations driving high replayability.',
  },
  {
    id: 'stk_td',
    worldId: 'exp_13_bastion_protocol',
    sector: 'Tower Defense',
    title: 'Bastion Defense Grid',
    symbol: '$TD',
    currentPrice: 105,
    change24h: 0,
    history: [103, 104, 106, 105, 104, 105],
    dividendYield: 7.4,
    volatility: 'Low',
    insiderSignal: 'Hold',
    analysisNote: 'Co-op wave defense squads keeping server occupancy above 92%.',
  },
  {
    id: 'stk_myst',
    worldId: 'exp_15_clockwork_library',
    sector: 'Mystery',
    title: 'Clockwork Investigations',
    symbol: '$MYST',
    currentPrice: 76,
    change24h: 0,
    history: [75, 74, 76, 77, 76, 76],
    dividendYield: 5.1,
    volatility: 'Medium',
    insiderSignal: 'Hold',
    analysisNote: 'Daily cipher hunts bring steady puzzle sleuth engagement.',
  },
  {
    id: 'stk_sport',
    worldId: 'exp_17_hyperball_stadium',
    sector: 'Sports',
    title: 'Hyperball Pro League',
    symbol: '$SPORT',
    currentPrice: 118,
    change24h: 0,
    history: [116, 117, 119, 118, 117, 118],
    dividendYield: 6.0,
    volatility: 'Medium',
    insiderSignal: 'Hold',
    analysisNote: 'Weekend championship brackets fueling stadium ticket inflows.',
  },
  {
    id: 'stk_scifi',
    worldId: 'exp_19_nexus_dreadnought',
    sector: 'Sci-Fi',
    title: 'Nexus Dreadnought',
    symbol: '$SCIFI',
    currentPrice: 155,
    change24h: 0,
    history: [152, 154, 156, 153, 155, 155],
    dividendYield: 5.5,
    volatility: 'High',
    insiderSignal: 'Hold',
    analysisNote: 'Low-gravity plasma battles leading Sci-Fi server charts.',
  },
  {
    id: 'stk_fant',
    worldId: 'exp_21_elfwood_sanctum',
    sector: 'Fantasy',
    title: 'Elfwood Arcane Co.',
    symbol: '$FANT',
    currentPrice: 92,
    change24h: 0,
    history: [90, 91, 92, 93, 91, 92],
    dividendYield: 6.4,
    volatility: 'Medium',
    insiderSignal: 'Hold',
    analysisNote: 'Emerald citadel expansion brought +35% new guild adventurers.',
  },
  {
    id: 'stk_adv',
    worldId: 'exp_23_sunken_atlantis',
    sector: 'Adventure',
    title: 'Atlantis Expeditions',
    symbol: '$ADV',
    currentPrice: 98,
    change24h: 0,
    history: [96, 97, 99, 98, 97, 98],
    dividendYield: 5.9,
    volatility: 'Low',
    insiderSignal: 'Hold',
    analysisNote: 'Scenic underwater reef climbs popular with casual explorers.',
  },
  {
    id: 'stk_rhythm',
    worldId: 'exp_25_synthwave_stage',
    sector: 'Rhythm',
    title: 'Synthwave Beats Live',
    symbol: '$RHYTHM',
    currentPrice: 84,
    change24h: 0,
    history: [82, 83, 85, 84, 83, 84],
    dividendYield: 7.0,
    volatility: 'Medium',
    insiderSignal: 'Hold',
    analysisNote: 'Synchronized dance floor concerts paying steady B$ & groove PTS.',
  },
  {
    id: 'stk_puzl',
    worldId: 'exp_27_prism_chronicles',
    sector: 'Puzzle',
    title: 'Prism Logic Collective',
    symbol: '$PUZL',
    currentPrice: 62,
    change24h: 0,
    history: [61, 62, 62, 63, 61, 62],
    dividendYield: 4.9,
    volatility: 'Low',
    insiderSignal: 'Hold',
    analysisNote: 'Low-volatility brainteaser tower with consistent daily clears.',
  },
  {
    id: 'stk_space',
    worldId: 'exp_29_lunar_outpost',
    sector: 'Space',
    title: 'Lunar Outpost Mining',
    symbol: '$SPACE',
    currentPrice: 174,
    change24h: 0,
    history: [170, 172, 175, 173, 174, 174],
    dividendYield: 8.6,
    volatility: 'High',
    insiderSignal: 'Hold',
    analysisNote: 'Zero-G helium-3 extraction convoys scaling weekly dividend payouts.',
  },
  {
    id: 'stk_dojo',
    worldId: 'exp_31_shogun_summit',
    sector: 'Martial Arts',
    title: 'Shogun Summit Dojo',
    symbol: '$DOJO',
    currentPrice: 126,
    change24h: 0,
    history: [123, 125, 126, 124, 127, 126],
    dividendYield: 5.2,
    volatility: 'Medium',
    insiderSignal: 'Hold',
    analysisNote: 'High-altitude sparring tournaments driving arena engagement.',
  },
  {
    id: 'stk_pirate',
    worldId: 'exp_33_kraken_cove',
    sector: 'Pirate',
    title: 'Kraken Armada Shipping',
    symbol: '$PIRATE',
    currentPrice: 109,
    change24h: 0,
    history: [106, 108, 110, 108, 109, 109],
    dividendYield: 6.5,
    volatility: 'Medium',
    insiderSignal: 'Hold',
    analysisNote: 'Galleon treasure hunts recovering strong gold cargo volume.',
  },
  {
    id: 'stk_cyber',
    worldId: 'exp_35_chromapunk_2099',
    sector: 'Cyberpunk',
    title: 'ChromaPunk Holdings',
    symbol: '$CYBER',
    currentPrice: 192,
    change24h: 0,
    history: [188, 190, 194, 191, 193, 192],
    dividendYield: 6.1,
    volatility: 'Extreme',
    insiderSignal: 'Hold',
    analysisNote: 'Blue-chip neon megacity district with high-beta price swings.',
  },
  {
    id: 'stk_coop',
    worldId: 'exp_37_bridge_builders',
    sector: 'Co-op',
    title: 'Co-op Bridge Works',
    symbol: '$COOP',
    currentPrice: 58,
    change24h: 0,
    history: [57, 58, 59, 57, 58, 58],
    dividendYield: 7.8,
    volatility: 'Low',
    insiderSignal: 'Hold',
    analysisNote: 'Friendly squad engineering challenges maintain steady retention.',
  },
  {
    id: 'stk_mini',
    worldId: 'exp_39_pixel_party_island',
    sector: 'Minigames',
    title: 'Party Arcade Ventures',
    symbol: '$MINI',
    currentPrice: 79,
    change24h: 0,
    history: [77, 78, 80, 79, 78, 79],
    dividendYield: 6.3,
    volatility: 'Medium',
    insiderSignal: 'Hold',
    analysisNote: '60-second lightning rounds keep lobby queues constantly spinning.',
  },
];

const BASE_PRICE_BY_ID: Record<string, number> = Object.fromEntries(
  INITIAL_STOCKS.map((s) => [s.id, s.currentPrice])
);

function createFreshDailyStocks(): GameStock[] {
  return INITIAL_STOCKS.map((s) => ({
    ...s,
    history: [...s.history],
  }));
}

function mergeMissingStocks(existing: GameStock[]): GameStock[] {
  const byId = new Map(existing.map((s) => [s.id, s]));
  return INITIAL_STOCKS.map((def) => {
    const found = byId.get(def.id);
    return found ? { ...def, ...found } : { ...def, history: [...def.history] };
  });
}

function saveMarketStateSafe(stocks: GameStock[], lastTickAt: number, marketDay: string) {
  try {
    localStorage.setItem(STOCK_STORAGE_KEY, JSON.stringify({ stocks, lastTickAt, marketDay }));
  } catch {
    // Ignore storage quota or restricted context errors
  }
}

function loadPortfolioSafe(): { [symbol: string]: number } {
  try {
    const saved = localStorage.getItem(PORTFOLIO_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch {
    // Ignore parse error
  }
  return { '$OBBY': 2 };
}

function loadCostBasisSafe(): { [symbol: string]: number } {
  try {
    const saved = localStorage.getItem(COST_BASIS_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch {
    // Ignore parse error
  }
  return { '$OBBY': 72 };
}

function applyMarketTick(stocks: GameStock[]): GameStock[] {
  return stocks.map((stock) => {
    const basePrice = BASE_PRICE_BY_ID[stock.id] ?? stock.currentPrice;
    const maxSwing =
      stock.volatility === 'Extreme'
        ? 0.1
        : stock.volatility === 'High'
          ? 0.08
          : stock.volatility === 'Medium'
            ? 0.05
            : 0.03;

    const randomSwing = (Math.random() * 2 - 1) * maxSwing;
    const meanReversion = ((basePrice - stock.currentPrice) / Math.max(1, basePrice)) * 0.22;
    const deltaPct = randomSwing + meanReversion;

    const minPrice = Math.max(12, Math.round(basePrice * 0.6));
    const maxPrice = Math.max(minPrice + 5, Math.round(basePrice * 1.55));

    let nextPrice = Math.round(stock.currentPrice * (1 + deltaPct));
    nextPrice = Math.max(minPrice, Math.min(maxPrice, nextPrice));

    if (nextPrice === stock.currentPrice) {
      const preferredStep = deltaPct >= 0 ? 1 : -1;
      if (stock.currentPrice + preferredStep >= minPrice && stock.currentPrice + preferredStep <= maxPrice) {
        nextPrice = stock.currentPrice + preferredStep;
      } else {
        nextPrice = Math.max(minPrice, Math.min(maxPrice, stock.currentPrice - preferredStep));
      }
    }

    const dailyChangePct = Number(
      (((nextPrice - basePrice) / Math.max(1, basePrice)) * 100).toFixed(1)
    );
    const nextHistory = [...stock.history.slice(-5), nextPrice];

    let nextSignal: GameStock['insiderSignal'] = 'Hold';
    if (nextPrice <= basePrice * 0.85) nextSignal = 'Strong Buy';
    else if (dailyChangePct <= -2) nextSignal = 'Accumulate';
    else if (dailyChangePct >= 20) nextSignal = 'Profit Take';

    return {
      ...stock,
      currentPrice: nextPrice,
      change24h: dailyChangePct,
      history: nextHistory,
      insiderSignal: nextSignal,
    };
  });
}

function syncMarketWithClock(
  currentStocks?: GameStock[],
  currentLastTickAt?: number,
  currentMarketDay?: string,
  now = Date.now()
): { stocks: GameStock[]; lastTickAt: number; marketDay: string; didTick: boolean; didDailyReset: boolean } {
  const todayKey = getTodayDateString();
  let stocks = currentStocks && currentStocks.length > 0 ? mergeMissingStocks(currentStocks) : createFreshDailyStocks();
  let lastTickAt = typeof currentLastTickAt === 'number' && Number.isFinite(currentLastTickAt) ? currentLastTickAt : 0;
  let marketDay = typeof currentMarketDay === 'string' ? currentMarketDay : '';
  let hasStored = Boolean(currentStocks && currentLastTickAt && currentMarketDay);

  if (!hasStored) {
    try {
      const raw = localStorage.getItem(STOCK_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (
          Array.isArray(parsed?.stocks) &&
          parsed.stocks.length > 0 &&
          typeof parsed?.lastTickAt === 'number' &&
          Number.isFinite(parsed.lastTickAt)
        ) {
          stocks = mergeMissingStocks(parsed.stocks);
          lastTickAt = parsed.lastTickAt;
          marketDay = typeof parsed?.marketDay === 'string' ? parsed.marketDay : '';
          hasStored = true;
        }
      }
    } catch {
      // Fallback to fresh daily stocks
    }
  }

  if (!hasStored || marketDay !== todayKey || lastTickAt <= 0 || lastTickAt > now + 5000) {
    const resetStocks = createFreshDailyStocks();
    const freshLast = now;
    saveMarketStateSafe(resetStocks, freshLast, todayKey);
    return {
      stocks: resetStocks,
      lastTickAt: freshLast,
      marketDay: todayKey,
      didTick: hasStored && marketDay !== todayKey,
      didDailyReset: hasStored && marketDay !== todayKey,
    };
  }

  const elapsed = Math.max(0, now - lastTickAt);
  if (elapsed >= STOCK_TICK_MS) {
    const totalTicks = Math.floor(elapsed / STOCK_TICK_MS);
    const ticksToSimulate = Math.min(20, totalTicks);
    let updatedStocks = stocks;
    for (let i = 0; i < ticksToSimulate; i++) {
      updatedStocks = applyMarketTick(updatedStocks);
    }
    const remainder = elapsed % STOCK_TICK_MS;
    const nextLastTickAt = now - remainder;
    saveMarketStateSafe(updatedStocks, nextLastTickAt, todayKey);
    return {
      stocks: updatedStocks,
      lastTickAt: nextLastTickAt,
      marketDay: todayKey,
      didTick: true,
      didDailyReset: false,
    };
  }

  return { stocks, lastTickAt, marketDay: todayKey, didTick: false, didDailyReset: false };
}

export const BloxStockModal: React.FC<BloxStockModalProps> = ({
  isOpen,
  onClose,
  bloxCoins,
  onUpdateCoins,
  currentTier,
  onOpenPremium,
  isDarkMode,
}) => {
  const marketRef = React.useRef<{ stocks: GameStock[]; lastTickAt: number; marketDay: string } | null>(null);
  if (!marketRef.current) {
    const init = syncMarketWithClock();
    marketRef.current = { stocks: init.stocks, lastTickAt: init.lastTickAt, marketDay: init.marketDay };
  }

  const [stocks, setStocks] = useState<GameStock[]>(() => marketRef.current!.stocks);
  const [secondsUntilTick, setSecondsUntilTick] = useState<number>(() => {
    const remainingMs = marketRef.current!.lastTickAt + STOCK_TICK_MS - Date.now();
    return Math.max(1, Math.min(60, Math.ceil(remainingMs / 1000)));
  });
  const [dailyResetCountdown, setDailyResetCountdown] = useState<string>(() =>
    formatCountdownMs(getMsUntilMidnight())
  );
  const [selectedStockId, setSelectedStockId] = useState<string>(() => marketRef.current!.stocks[0].id);
  const [tradeAmount, setTradeAmount] = useState<number>(1);
  const [notice, setNotice] = useState<string | null>(null);
  const [justTicked, setJustTicked] = useState<boolean>(false);
  const [searchTicker, setSearchTicker] = useState<string>('');
  const [sectorFilter, setSectorFilter] = useState<string>('All');

  const [portfolio, setPortfolio] = useState<{ [symbol: string]: number }>(() => loadPortfolioSafe());
  const [costBasis, setCostBasis] = useState<{ [symbol: string]: number }>(() => loadCostBasisSafe());
  const [dividendClaimedToday, setDividendClaimedToday] = useState<boolean>(() => {
    try {
      return localStorage.getItem(DIVIDEND_DATE_STORAGE_KEY) === getTodayDateString();
    } catch {
      return false;
    }
  });

  useEffect(() => {
    let flashTimeoutId: number | null = null;
    let resetNoticeTimeoutId: number | null = null;

    const runSync = (preferStorage = false) => {
      const now = Date.now();
      const base = preferStorage ? undefined : marketRef.current?.stocks;
      const baseTime = preferStorage ? undefined : marketRef.current?.lastTickAt;
      const baseDay = preferStorage ? undefined : marketRef.current?.marketDay;
      const result = syncMarketWithClock(base, baseTime, baseDay, now);

      marketRef.current = {
        stocks: result.stocks,
        lastTickAt: result.lastTickAt,
        marketDay: result.marketDay,
      };

      if (result.didTick || result.didDailyReset || (isOpen && preferStorage)) {
        setStocks(result.stocks);
      }
      if (result.didDailyReset) {
        setDividendClaimedToday(false);
        if (isOpen) {
          setNotice('New trading day! BloxStock market prices reset to daily opening values.');
          if (resetNoticeTimeoutId !== null) window.clearTimeout(resetNoticeTimeoutId);
          resetNoticeTimeoutId = window.setTimeout(() => setNotice(null), 5000);
        }
      } else if (result.didTick && isOpen) {
        setJustTicked(true);
        if (flashTimeoutId !== null) window.clearTimeout(flashTimeoutId);
        flashTimeoutId = window.setTimeout(() => setJustTicked(false), 1800);
      }

      if (isOpen) {
        const remainingMs = Math.max(1, result.lastTickAt + STOCK_TICK_MS - now);
        setSecondsUntilTick(Math.max(1, Math.min(60, Math.ceil(remainingMs / 1000))));
        setDailyResetCountdown(formatCountdownMs(getMsUntilMidnight()));
      }
    };

    runSync(true);

    const timer = window.setInterval(() => {
      runSync(false);
    }, 500);

    const onVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        runSync(true);
      }
    };

    const onStorageSync = (e: StorageEvent) => {
      if (e.key === STOCK_STORAGE_KEY) {
        runSync(true);
      }
    };

    document.addEventListener('visibilitychange', onVisibilityOrFocus);
    window.addEventListener('focus', onVisibilityOrFocus);
    window.addEventListener('storage', onStorageSync);

    return () => {
      clearInterval(timer);
      if (flashTimeoutId !== null) window.clearTimeout(flashTimeoutId);
      if (resetNoticeTimeoutId !== null) window.clearTimeout(resetNoticeTimeoutId);
      document.removeEventListener('visibilitychange', onVisibilityOrFocus);
      window.removeEventListener('focus', onVisibilityOrFocus);
      window.removeEventListener('storage', onStorageSync);
    };
  }, [isOpen]);

  const sectors = useMemo(() => {
    const uniq = Array.from(new Set(stocks.map((s) => s.sector).filter((x): x is GameCategory => Boolean(x))));
    return ['All', 'Owned', ...uniq];
  }, [stocks]);

  const visibleStocks = useMemo(() => {
    const q = searchTicker.trim().toLowerCase();
    return stocks.filter((s) => {
      if (sectorFilter === 'Owned' && (portfolio[s.symbol] || 0) <= 0) return false;
      if (sectorFilter !== 'All' && sectorFilter !== 'Owned' && s.sector !== sectorFilter) return false;
      if (!q) return true;
      return (
        s.symbol.toLowerCase().includes(q) ||
        s.title.toLowerCase().includes(q) ||
        (s.sector || '').toLowerCase().includes(q)
      );
    });
  }, [stocks, searchTicker, sectorFilter, portfolio]);

  if (!isOpen) return null;

  const selectedStock = stocks.find((s) => s.id === selectedStockId) || stocks[0];
  const isSupreme = currentTier === 'supreme';
  const isPremiumOrSupreme = currentTier === 'premium' || currentTier === 'supreme';

  const userShares = portfolio[selectedStock.symbol] || 0;
  const avgBuyPrice = costBasis[selectedStock.symbol] || selectedStock.currentPrice;
  const unrealizedPnl = userShares > 0 ? Math.round((selectedStock.currentPrice - avgBuyPrice) * userShares) : 0;
  const totalCost = selectedStock.currentPrice * tradeAmount;
  const totalProceeds = selectedStock.currentPrice * tradeAmount;

  const totalPortfolioValue = Object.entries(portfolio).reduce((acc, [sym, count]) => {
    const stk = stocks.find((s) => s.symbol === sym);
    return acc + (stk ? stk.currentPrice * count : 0);
  }, 0);

  const estimatedDailyDividend = Math.max(
    0,
    Math.round(
      Object.entries(portfolio).reduce((acc, [sym, count]) => {
        if (count <= 0) return acc;
        const stk = stocks.find((s) => s.symbol === sym);
        if (!stk) return acc;
        const vipBoost = isSupreme ? 1.12 : isPremiumOrSupreme ? 1.05 : 1.0;
        return acc + stk.currentPrice * count * (stk.dividendYield / 100) * vipBoost;
      }, 0)
    )
  );

  const showTempNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 3500);
  };

  const handleBuy = () => {
    if (bloxCoins < totalCost) {
      soundEngine.playOof();
      showTempNotice(`Not enough B$! Need ${totalCost} B$ (You have ${bloxCoins} B$).`);
      return;
    }

    soundEngine.playCoin();
    onUpdateCoins(bloxCoins - totalCost);

    const newShareCount = userShares + tradeAmount;
    const prevCostTotal = userShares * (costBasis[selectedStock.symbol] || selectedStock.currentPrice);
    const nextAvgBasis = Math.round((prevCostTotal + totalCost) / newShareCount);

    const updatedPortfolio = { ...portfolio, [selectedStock.symbol]: newShareCount };
    const updatedBasis = { ...costBasis, [selectedStock.symbol]: nextAvgBasis };
    setPortfolio(updatedPortfolio);
    setCostBasis(updatedBasis);
    try {
      localStorage.setItem(PORTFOLIO_STORAGE_KEY, JSON.stringify(updatedPortfolio));
      localStorage.setItem(COST_BASIS_STORAGE_KEY, JSON.stringify(updatedBasis));
    } catch {
      // Ignore storage error
    }

    confetti({ particleCount: 50, spread: 60, origin: { y: 0.6 } });
    showTempNotice(`Bought ${tradeAmount}x ${selectedStock.symbol} for ${totalCost} B$!`);
  };

  const handleSell = () => {
    if (userShares < tradeAmount) {
      soundEngine.playOof();
      showTempNotice(`You do not own ${tradeAmount} shares of ${selectedStock.symbol}.`);
      return;
    }

    soundEngine.playCoin();
    onUpdateCoins(bloxCoins + totalProceeds);

    const updatedPortfolio = { ...portfolio, [selectedStock.symbol]: userShares - tradeAmount };
    setPortfolio(updatedPortfolio);
    try {
      localStorage.setItem(PORTFOLIO_STORAGE_KEY, JSON.stringify(updatedPortfolio));
    } catch {
      // Ignore storage error
    }

    showTempNotice(`Sold ${tradeAmount}x ${selectedStock.symbol} for +${totalProceeds} B$!`);
  };

  const handleClaimDividends = () => {
    if (dividendClaimedToday || estimatedDailyDividend <= 0) return;
    soundEngine.playCheckpoint();
    onUpdateCoins(bloxCoins + estimatedDailyDividend);
    setDividendClaimedToday(true);
    try {
      localStorage.setItem(DIVIDEND_DATE_STORAGE_KEY, getTodayDateString());
    } catch {
      // Ignore storage error
    }
    confetti({ particleCount: 75, spread: 70, origin: { y: 0.55 } });
    showTempNotice(`Collected +${estimatedDailyDividend} B$ in daily BloxStock dividends!`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-fadeIn">
      <div
        className={`relative w-full max-w-5xl rounded-3xl border shadow-2xl flex flex-col max-h-[92vh] overflow-hidden ${
          isDarkMode ? 'bg-[#0e131f] border-slate-800 text-slate-100 shadow-emerald-500/10' : 'bg-white border-slate-200 text-slate-900 shadow-slate-400/20'
        }`}
      >
        {/* Top Header */}
        <div className="p-5 sm:p-6 border-b border-slate-800/60 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center shadow-lg shadow-emerald-500/10 shrink-0">
              <TrendingUp className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl font-black tracking-tight">BloxStock Exchange</h2>
                <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                  {stocks.length} Game Tickers
                </span>
                <span
                  className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border flex items-center gap-1 transition-colors ${
                    justTicked
                      ? 'bg-emerald-500/30 text-emerald-200 border-emerald-400'
                      : 'bg-slate-800/80 text-cyan-300 border-slate-700'
                  }`}
                >
                  <Clock className="w-3 h-3" />
                  {justTicked ? 'Ticked!' : `Next Tick: ${secondsUntilTick}s`}
                </span>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 flex items-center gap-1">
                  <RotateCcw className="w-3 h-3" />
                  Daily Reset: {dailyResetCountdown}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Invest B$ across 25 game sectors, collect daily dividends, and track real-time P/L
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex flex-col text-right">
              <span className="text-[10px] text-slate-400 font-bold uppercase">Portfolio Value</span>
              <span className="text-sm font-black text-emerald-400 font-mono">
                {totalPortfolioValue.toLocaleString()} B$
              </span>
            </div>
            <button
              onClick={handleClaimDividends}
              disabled={dividendClaimedToday || estimatedDailyDividend <= 0}
              className={`px-3 py-2 rounded-2xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer ${
                !dividendClaimedToday && estimatedDailyDividend > 0
                  ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-md'
                  : 'bg-slate-800/70 text-slate-500 cursor-not-allowed'
              }`}
              title="Collect daily yield payout based on your stock holdings"
            >
              <Gift className="w-3.5 h-3.5" />
              <span className="hidden md:inline">
                {dividendClaimedToday ? 'Yield Claimed' : `Claim +${estimatedDailyDividend} B$`}
              </span>
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-2xl hover:bg-slate-800/60 text-slate-400 hover:text-white transition-all cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Notice Toast */}
        {notice && (
          <div className="mx-6 mt-4 p-3 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-bold text-xs flex items-center gap-2">
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        {/* Main Content Area */}
        <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-0">
          {/* Left Column: Stocks Ticker List (5 cols) */}
          <div className="lg:col-span-5 flex flex-col gap-3 min-h-0">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTicker}
                onChange={(e) => setSearchTicker(e.target.value)}
                placeholder="Search symbol ($SPACE) or sector..."
                className={`w-full pl-9 pr-3 py-2 rounded-xl text-xs font-medium border focus:outline-none focus:border-emerald-500 ${
                  isDarkMode ? 'bg-slate-900 border-slate-800 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                }`}
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
              {sectors.map((sec) => (
                <button
                  key={sec}
                  onClick={() => setSectorFilter(sec)}
                  className={`px-2.5 py-1 rounded-xl text-[10px] font-black whitespace-nowrap cursor-pointer border transition-colors ${
                    sectorFilter === sec
                      ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                      : isDarkMode
                        ? 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                        : 'bg-slate-100 text-slate-600 border-slate-200 hover:text-slate-900'
                  }`}
                >
                  {sec}
                </button>
              ))}
            </div>

            <div className="space-y-2 overflow-y-auto max-h-[430px] pr-1">
              {visibleStocks.map((stock) => {
                const isSelected = selectedStock.id === stock.id;
                const isPositive = stock.change24h >= 0;
                const owned = portfolio[stock.symbol] || 0;

                return (
                  <button
                    key={stock.id}
                    onClick={() => {
                      soundEngine.playClick?.();
                      setSelectedStockId(stock.id);
                    }}
                    className={`w-full p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between ${
                      isSelected
                        ? 'bg-emerald-950/40 border-emerald-500 ring-2 ring-emerald-500/30 shadow-lg'
                        : isDarkMode
                          ? 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
                          : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="min-w-0 pr-2">
                      <div className="flex items-center gap-2">
                        <span className="font-black text-sm">{stock.symbol}</span>
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-800/80 text-cyan-300">
                          {stock.sector || 'Core'}
                        </span>
                      </div>
                      <div className="text-xs text-slate-400 truncate max-w-[170px] mt-0.5">{stock.title}</div>
                      {owned > 0 && (
                        <span className="text-[10px] text-cyan-400 font-bold">Owned: {owned} shares</span>
                      )}
                    </div>

                    <div className="text-right shrink-0">
                      <div className={`font-mono font-black text-sm ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
                        {stock.currentPrice} B$
                      </div>
                      <div
                        className={`text-xs font-bold flex items-center justify-end gap-0.5 ${
                          isPositive ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {isPositive ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
                        <span>
                          {isPositive ? '+' : ''}
                          {stock.change24h}%
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Column: Selected Stock Deep-Dive & Trading (7 cols) */}
          <div className="lg:col-span-7 space-y-5">
            <div
              className={`p-5 rounded-3xl border space-y-4 ${
                isDarkMode ? 'bg-slate-900/80 border-slate-800' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="text-xl font-black">
                      {selectedStock.title} ({selectedStock.symbol})
                    </h4>
                    {selectedStock.sector && (
                      <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-lg bg-cyan-500/15 text-cyan-400 border border-cyan-500/30">
                        {selectedStock.sector}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Yield: {selectedStock.dividendYield}%/day • Volatility: {selectedStock.volatility}
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-2xl font-black font-mono text-emerald-400">{selectedStock.currentPrice} B$</span>
                  <div className="text-xs text-slate-400">per share</div>
                </div>
              </div>

              {/* Position Summary & P/L */}
              <div
                className={`grid grid-cols-3 gap-2 p-3 rounded-2xl border text-xs ${
                  isDarkMode ? 'bg-slate-950/60 border-slate-800' : 'bg-white border-slate-200'
                }`}
              >
                <div>
                  <span className="text-[10px] text-slate-400 block font-bold uppercase">Your Shares</span>
                  <span className="font-mono font-black text-sm flex items-center gap-1">
                    <Briefcase className="w-3.5 h-3.5 text-cyan-400" />
                    {userShares}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block font-bold uppercase">Avg Cost</span>
                  <span className="font-mono font-black text-sm">{userShares > 0 ? `${avgBuyPrice} B$` : '—'}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block font-bold uppercase">Live P/L</span>
                  <span
                    className={`font-mono font-black text-sm ${
                      unrealizedPnl > 0 ? 'text-emerald-400' : unrealizedPnl < 0 ? 'text-rose-400' : 'text-slate-400'
                    }`}
                  >
                    {userShares > 0 ? `${unrealizedPnl >= 0 ? '+' : ''}${unrealizedPnl} B$` : '0 B$'}
                  </span>
                </div>
              </div>

              {/* Simulated Price Trend Sparkline / Bar Graph */}
              <div className="space-y-1.5">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">6-Cycle Price Trend</span>
                <div className="h-20 w-full flex items-end gap-2 p-2 rounded-2xl bg-black/30 border border-slate-800">
                  {selectedStock.history.map((val, idx) => {
                    const max = Math.max(...selectedStock.history);
                    const min = Math.min(...selectedStock.history);
                    const heightPercent = Math.max(20, Math.min(100, ((val - min) / (max - min || 1)) * 80 + 20));
                    return (
                      <div key={idx} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                        <div
                          className="w-full rounded-t-lg bg-gradient-to-t from-emerald-600 to-emerald-400 transition-all duration-300"
                          style={{ height: `${heightPercent}%` }}
                        />
                        <span className="text-[9px] font-mono text-slate-400">{val}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Trading Controls */}
              <div className="pt-2 border-t border-slate-800/60 space-y-3">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-slate-400">Shares to trade:</span>
                  <div className="flex items-center gap-2">
                    {[1, 5, 10, 25].map((amt) => (
                      <button
                        key={amt}
                        onClick={() => setTradeAmount(amt)}
                        className={`px-2.5 py-1 rounded-lg border text-xs font-bold cursor-pointer transition-all ${
                          tradeAmount === amt
                            ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                            : 'bg-slate-800 text-slate-300 border-slate-700'
                        }`}
                      >
                        {amt}x
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={handleBuy}
                    className="py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-slate-950 font-black text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 active:scale-95 transition-all cursor-pointer"
                  >
                    <Coins className="w-4 h-4" />
                    <span>
                      Buy {tradeAmount}x ({totalCost} B$)
                    </span>
                  </button>

                  <button
                    onClick={handleSell}
                    disabled={userShares < tradeAmount}
                    className={`py-3 rounded-2xl font-black text-xs flex items-center justify-center gap-2 transition-all cursor-pointer ${
                      userShares >= tradeAmount
                        ? 'bg-rose-500/20 border border-rose-500/40 text-rose-300 hover:bg-rose-500/30 active:scale-95'
                        : 'bg-slate-800/40 text-slate-600 border border-slate-800 cursor-not-allowed'
                    }`}
                  >
                    <span>
                      Sell {tradeAmount}x (+{totalProceeds} B$)
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {/* Boosted Market Analysis (Premium & Supreme Exclusive Perk!) */}
            <div
              className={`p-5 rounded-3xl border relative overflow-hidden ${
                isSupreme
                  ? 'bg-gradient-to-r from-purple-950/40 via-slate-900 to-purple-900/30 border-purple-500/40'
                  : isPremiumOrSupreme
                    ? 'bg-gradient-to-r from-amber-950/40 via-slate-900 to-amber-900/30 border-amber-500/40'
                    : 'bg-slate-900/40 border-slate-800'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <h4 className="font-black text-sm text-white">
                    {isSupreme
                      ? '✦ Supreme Insider Intelligence'
                      : isPremiumOrSupreme
                        ? '★ Premium Boosted Analytics'
                        : 'Boosted Market Analysis'}
                  </h4>
                </div>
                {isSupreme ? (
                  <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-purple-500 text-slate-950">
                    Supreme Whale Tier
                  </span>
                ) : isPremiumOrSupreme ? (
                  <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-amber-400 text-slate-950">
                    Premium VIP Active
                  </span>
                ) : (
                  <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-slate-800 text-amber-400 border border-amber-500/30">
                    VIP Locked
                  </span>
                )}
              </div>

              {isPremiumOrSupreme ? (
                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Algorithm Consensus:</span>
                    <span className="font-extrabold text-emerald-400 px-2 py-0.5 rounded-lg bg-emerald-500/20 border border-emerald-500/30">
                      {selectedStock.insiderSignal}
                    </span>
                  </div>
                  <p className="text-slate-300 leading-relaxed font-sans">{selectedStock.analysisNote}</p>
                  <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-[11px] text-amber-300 font-bold">
                    <span>Daily Dividend Boost:</span>
                    <span className="font-mono">{isSupreme ? '+12% Bonus Payout' : '+5% Bonus Payout'}</span>
                  </div>
                </div>
              ) : (
                <div className="space-y-3 pt-1">
                  <p className="text-xs text-slate-400">
                    Premium and Supreme members receive Boosted Market Analysis: Trend signals, whale accumulation notes, and up to +12% daily dividends!
                  </p>
                  <button
                    onClick={() => {
                      soundEngine.playBlockPlace();
                      onOpenPremium();
                    }}
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-xs shadow-md transition-all active:scale-95 cursor-pointer flex items-center gap-1.5"
                  >
                    <Crown className="w-3.5 h-3.5" />
                    <span>Unlock Boosted Analysis</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
