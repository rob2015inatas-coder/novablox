/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Play, 
  ThumbsUp, 
  Users, 
  Search, 
  Wrench, 
  Trophy, 
  Flame, 
  Compass, 
  X,
  Info,
  Newspaper,
  Crown,
  Clock,
  Lock,
  Gem,
  Coins,
  TrendingUp,
  Server,
  Rocket,
  Sparkles,
  Star,
  Shuffle,
  ArrowUpDown,
  ChevronDown,
  ChevronUp,
  History,
  Dices
} from 'lucide-react';
import { GameWorld, GamePass, MembershipTier, BloxAd, GAME_CATEGORIES } from '../types/game';
import { soundEngine } from '../audio/soundEngine';
import { GameDetailsModal } from './GameDetailsModal';
import { BloxAdBanner } from './BloxAdBanner';
import { LoginStreakProgressBar } from './LoginStreakProgressBar';
import { StreakRewardMilestone } from '../utils/loginStreak';
import { getMsUntilMidnight, formatCountdownMs } from '../utils/limitedUgc';

interface DiscoverViewProps {
  worlds: GameWorld[];
  onPlayWorld: (world: GameWorld) => void;
  onEditInStudio: (world: GameWorld) => void;
  isDarkMode: boolean;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  bloxCoins: number;
  ownedPasses: string[];
  onBuyPass: (pass: GamePass) => void;
  currentTier: MembershipTier;
  onOpenNews: () => void;
  onOpenPremium: () => void;
  unlockedPaidWorlds?: string[];
  onUnlockPaidWorld?: (worldId: string, cost: number) => void;
  onDeleteWorld?: (worldId: string) => void;
  onOpenServerBrowser?: (world: GameWorld) => void;
  onOpenStockMarket?: () => void;
  onOpenCreateAd?: () => void;
  onOpenVideoAd?: (ad: BloxAd) => void;
  onOpenQuests?: () => void;
  readyQuestsCount?: number;
  onOpenGalacticGroups?: () => void;
  groupsCount?: number;
  eventHubActive?: boolean;
  eventExpiresAt?: number;
  nextEventAt?: number;
  onUnlockEventEarlyAccess?: () => void;
  customAds?: BloxAd[];
  loginStreak?: number;
  bestLoginStreak?: number;
  claimedStreakDays?: number[];
  onClaimStreakMilestone?: (milestone: StreakRewardMilestone) => void;
  onOpenSpinWheel?: () => void;
  recentWorldIds?: string[];
  unreadNewsCount?: number;
  latestNewsHeadline?: string | null;
}

export const DiscoverView: React.FC<DiscoverViewProps> = ({
  worlds,
  onPlayWorld,
  onEditInStudio,
  isDarkMode,
  searchQuery,
  onSearchChange,
  bloxCoins,
  ownedPasses,
  onBuyPass,
  currentTier,
  onOpenNews,
  onOpenPremium,
  unlockedPaidWorlds = [],
  onUnlockPaidWorld = () => {},
  onDeleteWorld,
  onOpenServerBrowser,
  onOpenStockMarket,
  onOpenCreateAd,
  onOpenVideoAd,
  onOpenQuests,
  readyQuestsCount = 0,
  onOpenGalacticGroups,
  groupsCount = 0,
  eventHubActive = true,
  eventExpiresAt = Date.now() + 10 * 60 * 1000,
  nextEventAt = Date.now() + 30 * 60 * 1000,
  onUnlockEventEarlyAccess,
  customAds = [],
  loginStreak = 1,
  bestLoginStreak = 1,
  claimedStreakDays = [],
  onClaimStreakMilestone,
  onOpenSpinWheel,
  recentWorldIds = [],
  unreadNewsCount = 0,
  latestNewsHeadline = null,
}) => {
  // Locked Premium / Supreme games display BUY PREMIUM / BUY SUPREME and trigger the paywall
  const getTierLock = (world: GameWorld): 'premium' | 'supreme' | null => {
    if (world.accessType === 'supreme_only' && currentTier !== 'supreme') return 'supreme';
    if (world.accessType === 'premium_only' && currentTier === 'standard') return 'premium';
    return null;
  };

  const handleWorldAction = (world: GameWorld, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const lock = getTierLock(world);
    if (lock) {
      soundEngine.playOof();
      onOpenPremium();
      return;
    }
    soundEngine.playJump();
    onPlayWorld(world);
  };

  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [sortBy, setSortBy] = useState<'featured' | 'playing' | 'rating' | 'newest'>('featured');
  const [showAllGenres, setShowAllGenres] = useState<boolean>(false);
  const [activeViewTab, setActiveViewTab] = useState<'all' | 'favorites'>('all');
  const [favoriteWorldIds, setFavoriteWorldIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('novablox_favorite_worlds');
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
    } catch {
      return [];
    }
  });
  const [selectedWorldForDetails, setSelectedWorldForDetails] = useState<GameWorld | null>(null);
  const [midnightMs, setMidnightMs] = useState<number>(() => getMsUntilMidnight());
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const toggleFavoriteWorld = (worldId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setFavoriteWorldIds((prev) => {
      const exists = prev.includes(worldId);
      const next = exists ? prev.filter((id) => id !== worldId) : [worldId, ...prev];
      try {
        localStorage.setItem('novablox_favorite_worlds', JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      if (exists) {
        soundEngine.playBlockPlace();
      } else {
        soundEngine.playCoin();
      }
      return next;
    });
  };

  useEffect(() => {
    const timer = setInterval(() => {
      setMidnightMs(getMsUntilMidnight());
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const genreMetaMap = new Map<string, string>([
    ['All', '🌟 All Games'],
    ['Daily Drops', '🔥 Daily Drops'],
    ...GAME_CATEGORIES.map((c) => [c.id, `${c.icon} ${c.id}`] as [string, string]),
  ]);
  const categories: string[] = ['All', 'Daily Drops', ...GAME_CATEGORIES.map((c) => c.id)];

  // Filter out deleted games
  const activeWorlds = worlds.filter(w => !w.isDeleted);

  // Recently played worlds resolved in order
  const recentWorlds = recentWorldIds
    .map((id) => activeWorlds.find((w) => w.id === id))
    .filter((w): w is GameWorld => Boolean(w));

  // Favorite worlds list
  const favoriteWorlds = activeWorlds.filter((w) => favoriteWorldIds.includes(w.id));

  // Identify today's 2 newly uploaded games
  const dailyUploads = activeWorlds.filter((w) => w.id.startsWith('daily_') || w.badge.includes('NEW TODAY'));

  // Clean, case-insensitive multi-field search + All / Favorites tab filtering + Sorting
  const filteredWorlds = activeWorlds
    .filter((w) => {
      if (activeViewTab === 'favorites' && !favoriteWorldIds.includes(w.id)) {
        return false;
      }

      let matchesCat = true;
      if (selectedCategory === 'Daily Drops') {
        matchesCat = w.id.startsWith('daily_') || w.badge.includes('NEW TODAY');
      } else if (selectedCategory !== 'All') {
        matchesCat = w.category === selectedCategory;
      }

      if (!searchQuery.trim()) return matchesCat;

      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        w.title.toLowerCase().includes(q) ||
        w.description.toLowerCase().includes(q) ||
        w.category.toLowerCase().includes(q) ||
        w.author.toLowerCase().includes(q) ||
        w.tags.some((t) => t.toLowerCase().includes(q));

      return matchesCat && matchesSearch;
    })
    .sort((a, b) => {
      if (sortBy === 'playing') return b.playingCount - a.playingCount;
      if (sortBy === 'rating') return b.rating - a.rating || b.likes - a.likes;
      if (sortBy === 'newest') {
        const aScore = (a.isCustom ? 2 : 0) + (a.id.startsWith('daily_') ? 1 : 0);
        const bScore = (b.isCustom ? 2 : 0) + (b.id.startsWith('daily_') ? 1 : 0);
        return bScore - aScore;
      }
      return 0;
    });

  const handleSurpriseMe = () => {
    const playablePool = activeWorlds.filter((w) => {
      if (w.accessType === 'premium_only' && currentTier === 'standard') return false;
      if (w.accessType === 'supreme_only' && currentTier !== 'supreme') return false;
      if (w.accessType === 'paid' && !unlockedPaidWorlds.includes(w.id)) return false;
      return true;
    });
    const pool = playablePool.length > 0 ? playablePool : activeWorlds;
    if (pool.length === 0) return;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    soundEngine.playJump();
    onPlayWorld(pick);
  };

  const featured = activeWorlds[0];
  const isPremiumOrSupreme = currentTier === 'premium' || currentTier === 'supreme';

  return (
    <div 
      className={`w-full h-full overflow-y-auto p-4 md:p-8 transition-colors select-none bg-transparent ${
        isDarkMode ? 'text-slate-100' : 'text-slate-800'
      }`}
    >
      <div className="max-w-7xl mx-auto space-y-8 pb-16">

        {/* Visual Login Streak Progress & Reward Milestones Header */}
        {onClaimStreakMilestone && (
          <LoginStreakProgressBar
            currentStreak={loginStreak}
            bestStreak={bestLoginStreak}
            claimedDays={claimedStreakDays}
            onClaimMilestone={onClaimStreakMilestone}
            isDarkMode={isDarkMode}
          />
        )}
        
        {/* News Announcement Bar & Super VIP Banner */}
        <div className={`p-4 rounded-3xl border flex flex-col sm:flex-row items-center justify-between gap-4 shadow-lg transition-all ${
          currentTier === 'supreme'
            ? 'bg-gradient-to-r from-purple-950/60 via-indigo-950/50 to-purple-950/60 border-purple-500/50 text-purple-200'
            : currentTier === 'premium'
              ? isDarkMode 
                ? 'bg-gradient-to-r from-amber-950/40 via-yellow-950/30 to-amber-950/40 border-amber-500/40 text-amber-200' 
                : 'bg-amber-50 border-amber-300 text-amber-900'
              : isDarkMode
                ? 'bg-slate-900/90 border-slate-800 text-slate-200'
                : 'bg-white border-slate-200 text-slate-800'
        }`}>
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-2xl flex items-center justify-center text-xl shrink-0 ${
              currentTier === 'supreme' 
                ? 'bg-purple-500/20 text-purple-300' 
                : currentTier === 'premium' 
                  ? 'bg-amber-500/20 text-amber-400' 
                  : 'bg-blue-600/20 text-blue-500'
            }`}>
              {currentTier === 'supreme' ? '✦' : currentTier === 'premium' ? '👑' : <Newspaper className="w-5 h-5" />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-black text-sm">
                  {currentTier === 'supreme'
                    ? 'SUPREME CELESTIAL GAZETTE' 
                    : currentTier === 'premium' 
                      ? 'SUPER NOVABLOX VIP DISPATCH' 
                      : 'NovaBlox Daily Gazette & News'}
                </span>
                <span className="px-2 py-0.2 rounded-full text-[10px] font-black uppercase bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  Auto-Updates Active
                </span>
                {unreadNewsCount > 0 && (
                  <span className="px-2 py-0.2 rounded-full text-[10px] font-black uppercase bg-cyan-500 text-slate-950">
                    {unreadNewsCount} NEW
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 mt-0.5 line-clamp-1">
                {latestNewsHeadline
                  ? `Latest: ${latestNewsHeadline}`
                  : currentTier === 'supreme'
                    ? 'Supreme exclusive world portals & developer leaks active.'
                    : currentTier === 'premium' 
                      ? 'Classified developer world leaks & 5x coin multiplier schedules ready to read.' 
                      : 'News auto-publishes on every platform update, daily drop, and Studio world edit.'}
              </p>
            </div>
          </div>

          <button
            onClick={onOpenNews}
            className={`px-5 py-2.5 rounded-2xl font-black text-xs flex items-center gap-2 shadow-md transition-all cursor-pointer active:scale-95 whitespace-nowrap ${
              currentTier === 'supreme'
                ? 'bg-gradient-to-r from-purple-500 to-indigo-500 text-white hover:brightness-110 shadow-purple-500/30'
                : currentTier === 'premium' 
                  ? 'bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 hover:brightness-110 shadow-amber-500/20' 
                  : 'bg-blue-600 hover:bg-blue-500 text-white shadow-blue-600/20'
            }`}
          >
            <Newspaper className="w-3.5 h-3.5" />
            <span>{currentTier === 'supreme' ? 'Read Supreme Dispatch' : currentTier === 'premium' ? 'Read Super News' : 'Read NovaBlox News'}</span>
          </button>
        </div>

        {/* Featured Hero Banner */}
        {!searchQuery.trim() && featured && (
          <div 
            onClick={() => setSelectedWorldForDetails(featured)}
            className="relative rounded-3xl overflow-hidden p-6 md:p-10 border shadow-2xl transition-all cursor-pointer group hover:border-cyan-500/50"
            style={{ 
              background: featured.thumbnailBg,
              borderColor: isDarkMode ? 'rgba(51, 65, 85, 0.6)' : 'rgba(226, 232, 240, 0.8)' 
            }}
          >
            <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/70 to-transparent pointer-events-none" />

            <div className="relative z-10 max-w-2xl space-y-4 text-white">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-3 py-1 rounded-2xl text-xs font-black uppercase tracking-wider bg-amber-500 text-slate-950 flex items-center gap-1.5 shadow-md">
                  <Flame className="w-3.5 h-3.5 fill-slate-950" />
                  Featured Experience
                </span>
                <span className="px-3 py-1 rounded-2xl text-xs font-bold bg-white/20 text-white backdrop-blur-sm border border-white/20">
                  {featured.category}
                </span>
                <span className="px-3 py-1 rounded-2xl text-xs font-bold bg-emerald-500/30 text-emerald-300 border border-emerald-500/40">
                  {featured.difficulty}
                </span>
                {featured.accessType === 'paid' && (
                  <span className="px-3 py-1 rounded-2xl text-xs font-black bg-purple-600 text-white">
                    {featured.accessPrice} B$ Paid Access
                  </span>
                )}
              </div>

              <h1 className="text-3xl md:text-5xl font-black tracking-tight leading-tight group-hover:text-cyan-300 transition-colors">
                {featured.title}
              </h1>

              <p className="text-sm md:text-base text-slate-200 line-clamp-3 leading-relaxed">
                {featured.description}
              </p>

              <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-300">
                <div className="flex items-center gap-1.5 bg-black/40 px-3 py-1.5 rounded-2xl border border-white/10">
                  <ThumbsUp className="w-4 h-4 text-emerald-400" />
                  <span>{featured.rating}% Liked</span>
                </div>
                <div className="flex items-center gap-1.5 bg-black/40 px-3 py-1.5 rounded-2xl border border-white/10">
                  <Users className="w-4 h-4 text-cyan-400" />
                  <span>{featured.playingCount.toLocaleString()} Playing</span>
                </div>
                <div className="flex items-center gap-1.5 bg-black/40 px-3 py-1.5 rounded-2xl border border-white/10">
                  <Trophy className="w-4 h-4 text-amber-400" />
                  <span>By {featured.author}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                {(() => {
                  const featuredLock = getTierLock(featured);
                  if (featuredLock === 'supreme') {
                    return (
                      <button
                        onClick={(e) => handleWorldAction(featured, e)}
                        className="px-7 py-3.5 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:brightness-110 text-white font-black text-sm md:text-base flex items-center gap-2.5 shadow-xl shadow-purple-600/30 hover:scale-105 active:scale-95 transition-all cursor-pointer"
                      >
                        <Gem className="w-5 h-5 fill-white text-white" />
                        BUY SUPREME
                      </button>
                    );
                  }
                  if (featuredLock === 'premium') {
                    return (
                      <button
                        onClick={(e) => handleWorldAction(featured, e)}
                        className="px-7 py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 to-yellow-400 hover:brightness-110 text-slate-950 font-black text-sm md:text-base flex items-center gap-2.5 shadow-xl shadow-amber-500/30 hover:scale-105 active:scale-95 transition-all cursor-pointer"
                      >
                        <Crown className="w-5 h-5 fill-slate-950 text-slate-950" />
                        BUY PREMIUM
                      </button>
                    );
                  }
                  return (
                    <button
                      onClick={(e) => handleWorldAction(featured, e)}
                      className="px-7 py-3.5 rounded-2xl bg-white text-slate-950 font-black text-sm md:text-base flex items-center gap-2.5 shadow-xl hover:bg-slate-100 hover:scale-105 active:scale-95 transition-all cursor-pointer"
                    >
                      <Play className="w-5 h-5 fill-slate-950 text-slate-950" />
                      PLAY NOW
                    </button>
                  );
                })()}

                <button
                  onClick={(e) => toggleFavoriteWorld(featured.id, e)}
                  className={`px-4 py-3.5 rounded-2xl font-bold text-sm md:text-base flex items-center gap-2 border backdrop-blur-md active:scale-95 transition-all cursor-pointer ${
                    favoriteWorldIds.includes(featured.id)
                      ? 'bg-amber-500/90 border-amber-300 text-slate-950 shadow-lg shadow-amber-500/30'
                      : 'bg-black/50 hover:bg-black/70 text-white border-white/20'
                  }`}
                  title={favoriteWorldIds.includes(featured.id) ? 'Remove from My Favorites' : 'Save to My Favorites'}
                >
                  <Star className={`w-4 h-4 ${favoriteWorldIds.includes(featured.id) ? 'fill-slate-950 text-slate-950' : 'text-amber-400'}`} />
                  <span>{favoriteWorldIds.includes(featured.id) ? 'Favorited' : 'Favorite'}</span>
                </button>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedWorldForDetails(featured);
                  }}
                  className="px-5 py-3.5 rounded-2xl bg-black/50 hover:bg-black/70 text-white font-bold text-sm md:text-base flex items-center gap-2 border border-white/20 backdrop-blur-md active:scale-95 transition-all cursor-pointer"
                >
                  <Info className="w-4 h-4" />
                  Details & Passes
                </button>

                {Boolean(featured.isCustom || featured.author === 'You' || featured.author === 'Player_1') ? (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      soundEngine.playBlockPlace();
                      onEditInStudio(featured);
                    }}
                    className="px-5 py-3.5 rounded-2xl bg-black/50 hover:bg-black/70 text-white font-bold text-sm md:text-base flex items-center gap-2 border border-white/20 backdrop-blur-md active:scale-95 transition-all cursor-pointer"
                  >
                    <Wrench className="w-4 h-4" />
                    Studio Edit
                  </button>
                ) : (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      if (onOpenServerBrowser) {
                        onOpenServerBrowser(featured);
                      } else {
                        setSelectedWorldForDetails(featured);
                      }
                    }}
                    className="px-5 py-3.5 rounded-2xl bg-black/50 hover:bg-black/70 text-white font-bold text-sm md:text-base flex items-center gap-2 border border-white/20 backdrop-blur-md active:scale-95 transition-all cursor-pointer"
                  >
                    <Server className="w-4 h-4" />
                    Servers
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* BloxStock, Daily Quests, Lucky Wheel, Galactic Groups & Game Promotion Hub Row */}
        <div className={`grid grid-cols-1 sm:grid-cols-2 ${onOpenSpinWheel ? 'lg:grid-cols-4' : 'lg:grid-cols-3'} gap-4`}>
          {/* BloxStock & Ads */}
          <div className={`p-4 rounded-3xl border flex flex-col justify-between gap-3 shadow-lg ${
            isDarkMode ? 'bg-slate-900/80 border-slate-800' : 'bg-white border-slate-200'
          }`}>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                <TrendingUp className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-black text-sm">BloxStock (25 Sectors)</span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  Invest B$ in 25 sectors, claim dividends & promote ads.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {onOpenStockMarket && (
                <button
                  onClick={onOpenStockMarket}
                  className="flex-1 px-3 py-2 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 shadow-md active:scale-95 transition-all cursor-pointer"
                >
                  <TrendingUp className="w-3.5 h-3.5" />
                  <span>BloxStock</span>
                </button>
              )}
              {onOpenCreateAd && (
                <button
                  onClick={onOpenCreateAd}
                  className="flex-1 px-3 py-2 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 shadow-md active:scale-95 transition-all cursor-pointer"
                >
                  <span>Promote Ad</span>
                </button>
              )}
            </div>
          </div>

          {/* 6 Daily Quests Shortcut */}
          <div className={`p-4 rounded-3xl border flex flex-col justify-between gap-3 shadow-lg ${
            isDarkMode ? 'bg-slate-900/80 border-amber-500/30' : 'bg-amber-50/70 border-amber-200'
          }`}>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
                <Trophy className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-black text-sm">6 Daily Quests (10–150 B$)</span>
                  {readyQuestsCount > 0 && (
                    <span className="px-2 py-0.2 rounded-full text-[10px] font-black bg-emerald-500 text-slate-950">
                      {readyQuestsCount} READY
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  Daily Login & Quests reset in {formatCountdownMs(midnightMs)}.
                </p>
              </div>
            </div>
            {onOpenQuests && (
              <button
                onClick={onOpenQuests}
                className="w-full px-4 py-2 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 shadow-md active:scale-95 transition-all cursor-pointer"
              >
                <Trophy className="w-3.5 h-3.5" />
                <span>Open Daily Quests</span>
              </button>
            )}
          </div>

          {/* Daily Lucky Wheel Shortcut */}
          {onOpenSpinWheel && (
            <div className={`p-4 rounded-3xl border flex flex-col justify-between gap-3 shadow-lg ${
              isDarkMode ? 'bg-slate-900/80 border-fuchsia-500/30' : 'bg-fuchsia-50/70 border-fuchsia-200'
            }`}>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-fuchsia-500/20 text-fuchsia-400 flex items-center justify-center shrink-0">
                  <Dices className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-black text-sm">Daily Lucky Wheel</span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    1 free daily spin for up to 500 B$ + PTS jackpots!
                  </p>
                </div>
              </div>
              <button
                onClick={onOpenSpinWheel}
                className="w-full px-4 py-2 rounded-2xl bg-gradient-to-r from-fuchsia-500 to-pink-500 hover:brightness-110 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow-md active:scale-95 transition-all cursor-pointer"
              >
                <Dices className="w-3.5 h-3.5" />
                <span>Spin Lucky Wheel</span>
              </button>
            </div>
          )}

          {/* Galactic Groups Shortcut */}
          <div className={`p-4 rounded-3xl border flex flex-col justify-between gap-3 shadow-lg ${
            isDarkMode ? 'bg-slate-900/80 border-indigo-500/30' : 'bg-indigo-50/70 border-indigo-200'
          }`}>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0">
                <Rocket className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-black text-sm">Galactic Groups ({groupsCount})</span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  Join squads for free or found your own Group for 100 B$!
                </p>
              </div>
            </div>
            {onOpenGalacticGroups && (
              <button
                onClick={onOpenGalacticGroups}
                className="w-full px-4 py-2 rounded-2xl bg-gradient-to-r from-indigo-500 to-purple-600 hover:brightness-110 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow-md active:scale-95 transition-all cursor-pointer"
              >
                <Rocket className="w-3.5 h-3.5" />
                <span>Open Galactic Groups</span>
              </button>
            )}
          </div>
        </div>

        {/* Live Event Hub Portal Status Bar (Actually Expires + 150 B$ Early Access) */}
        {(() => {
          const eventWorld = activeWorlds.find((w) => w.isEventHub);
          if (!eventWorld) return null;
          const remainingLiveMs = Math.max(0, eventExpiresAt - nowMs);
          const remainingNextMs = Math.max(0, nextEventAt - nowMs);
          const isLiveNow = eventHubActive && remainingLiveMs > 0;

          return (
            <div className={`p-5 rounded-3xl border shadow-xl flex flex-col md:flex-row items-center justify-between gap-4 ${
              isLiveNow
                ? 'bg-gradient-to-r from-fuchsia-950/70 via-purple-950/60 to-indigo-950/70 border-fuchsia-500/50 text-white'
                : isDarkMode
                  ? 'bg-slate-900/90 border-slate-700 text-slate-200'
                  : 'bg-slate-100 border-slate-300 text-slate-900'
            }`}>
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-fuchsia-500/20 border border-fuchsia-400/40 flex items-center justify-center text-2xl shrink-0">
                  {isLiveNow ? '🌟' : '⏳'}
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-black text-sm sm:text-base">{eventWorld.title}</span>
                    {isLiveNow ? (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-500 text-slate-950 animate-pulse">
                        LIVE NOW • Expires in {formatCountdownMs(remainingLiveMs)}
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-rose-500/20 text-rose-400 border border-rose-500/40">
                        EXPIRED • Next Upload in {formatCountdownMs(remainingNextMs)}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-300 mt-0.5">
                    {isLiveNow
                      ? 'Event Hub portal is open right now! When the 10-min countdown hits 00:00, it expires cleanly.'
                      : 'The previous Event Hub expired! Unlock 10-Minute Early Access right now for 150 B$ or wait for the next upload.'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {isLiveNow ? (
                  <button
                    onClick={() => onPlayWorld(eventWorld)}
                    className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-fuchsia-500 to-purple-600 text-white font-black text-xs flex items-center gap-2 shadow-lg hover:brightness-110 active:scale-95 transition-all cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Enter Event Hub</span>
                  </button>
                ) : (
                  <button
                    onClick={onUnlockEventEarlyAccess}
                    disabled={bloxCoins < 150}
                    className={`px-5 py-2.5 rounded-2xl font-black text-xs flex items-center gap-2 shadow-lg transition-all cursor-pointer ${
                      bloxCoins >= 150
                        ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 active:scale-95'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>10-Min Early Access (150 B$)</span>
                  </button>
                )}
              </div>
            </div>
          );
        })()}

        {/* Sponsor Ads Billboard (RLLY BIG BANNER - Zero Ads for Premium & Supreme) */}
        <BloxAdBanner
          tier={currentTier}
          isPremium={isPremiumOrSupreme}
          customAds={customAds}
          onOpenPremium={onOpenPremium}
          onOpenCreateAd={onOpenCreateAd}
          onOpenVideoAd={onOpenVideoAd}
          onPlayWorldId={(wid) => {
            const match = activeWorlds.find((w) => w.id === wid);
            if (match) onPlayWorld(match);
          }}
          variant="banner_xl"
          isDarkMode={isDarkMode}
        />

        {/* MY FAVORITES SECTION (Visible on All tab when starred worlds exist) */}
        {activeViewTab === 'all' && !searchQuery.trim() && favoriteWorlds.length > 0 && (
          <div className="space-y-4">
            <div className={`flex items-center justify-between pb-2 border-b ${
              isDarkMode ? 'border-slate-800' : 'border-slate-200'
            }`}>
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-2xl bg-gradient-to-tr from-amber-400 to-yellow-500 flex items-center justify-center text-slate-950 shadow-md">
                  <Star className="w-4 h-4 fill-slate-950" />
                </div>
                <div>
                  <h2 className="text-lg font-black tracking-tight flex items-center gap-2">
                    <span>My Favorites</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-amber-500/20 text-amber-400 border border-amber-500/30">
                      {favoriteWorlds.length} Saved
                    </span>
                  </h2>
                  <p className="text-xs text-slate-400">
                    Your starred worlds ready for instant launch.
                  </p>
                </div>
              </div>

              <button
                onClick={() => setActiveViewTab('favorites')}
                className={`px-3 py-1.5 rounded-2xl text-xs font-extrabold border transition-all cursor-pointer flex items-center gap-1.5 ${
                  isDarkMode
                    ? 'bg-slate-900 border-amber-500/40 text-amber-300 hover:bg-amber-500/20'
                    : 'bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100'
                }`}
              >
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                <span>Open Favorites Tab</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {favoriteWorlds.map((fw) => (
                <div
                  key={`fav_${fw.id}`}
                  onClick={() => setSelectedWorldForDetails(fw)}
                  className={`group rounded-3xl border overflow-hidden flex flex-col transition-all duration-300 hover:-translate-y-1 hover:shadow-xl cursor-pointer ${
                    isDarkMode
                      ? 'bg-slate-900/90 border-amber-500/35 hover:border-amber-400'
                      : 'bg-white border-amber-200 hover:border-amber-400 shadow-sm'
                  }`}
                >
                  <div
                    className="relative h-32 w-full p-3 flex flex-col justify-between"
                    style={{ background: fw.thumbnailBg }}
                  >
                    <div className="absolute inset-0 bg-slate-950/30 group-hover:bg-slate-950/15 transition-colors" />
                    <div className="relative z-10 flex items-center justify-between gap-2">
                      <span className="px-2 py-0.5 rounded-xl text-[10px] font-black uppercase bg-slate-950/75 text-cyan-300 border border-cyan-500/30">
                        {fw.category}
                      </span>
                      <button
                        onClick={(e) => toggleFavoriteWorld(fw.id, e)}
                        className="p-1.5 rounded-xl bg-amber-400 text-slate-950 shadow-md hover:scale-110 active:scale-95 transition-all cursor-pointer"
                        title="Remove from My Favorites"
                      >
                        <Star className="w-3.5 h-3.5 fill-slate-950" />
                      </button>
                    </div>
                    <div className="relative z-10 flex items-center justify-between text-[11px] font-bold text-white/95">
                      <span className="bg-black/50 px-2 py-0.5 rounded-xl">{fw.rating}% Liked</span>
                      <span className="bg-black/50 px-2 py-0.5 rounded-xl">{fw.playingCount} Playing</span>
                    </div>
                  </div>
                  <div className="p-3.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className={`font-extrabold text-sm truncate ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                        {fw.title}
                      </h3>
                      <p className="text-[11px] text-slate-400 truncate">By {fw.author}</p>
                    </div>
                    {(() => {
                      const fwLock = getTierLock(fw);
                      if (fwLock === 'supreme') {
                        return (
                          <button
                            onClick={(e) => handleWorldAction(fw, e)}
                            className="px-3 py-2 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:brightness-110 text-white font-black text-[11px] flex items-center gap-1 shrink-0 shadow-md active:scale-95 transition-all cursor-pointer"
                          >
                            <Gem className="w-3 h-3 fill-white" />
                            BUY SUPREME
                          </button>
                        );
                      }
                      if (fwLock === 'premium') {
                        return (
                          <button
                            onClick={(e) => handleWorldAction(fw, e)}
                            className="px-3 py-2 rounded-2xl bg-gradient-to-r from-amber-500 to-yellow-400 hover:brightness-110 text-slate-950 font-black text-[11px] flex items-center gap-1 shrink-0 shadow-md active:scale-95 transition-all cursor-pointer"
                          >
                            <Crown className="w-3 h-3 fill-slate-950" />
                            BUY PREMIUM
                          </button>
                        );
                      }
                      return (
                        <button
                          onClick={(e) => handleWorldAction(fw, e)}
                          className="px-3 py-2 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center gap-1 shrink-0 shadow-md active:scale-95 transition-all cursor-pointer"
                        >
                          <Play className="w-3 h-3 fill-slate-950" />
                          Play
                        </button>
                      );
                    })()}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 2 NEW GAMES UPLOADED EACH DAY SHOWCASE */}
        {activeViewTab === 'all' && !searchQuery.trim() && dailyUploads.length > 0 && selectedCategory === 'All' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-2xl bg-gradient-to-tr from-amber-500 to-rose-500 flex items-center justify-center text-white shadow-md">
                  <Flame className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-lg font-black tracking-tight flex items-center gap-2">
                    <span>Today&apos;s Daily Drops</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-rose-500 text-white animate-pulse">
                      2 NEW GAMES TODAY
                    </span>
                  </h2>
                  <p className="text-xs text-slate-400">
                    2 fresh experiences automatically uploaded every single calendar day!
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 text-xs text-cyan-400 font-mono font-bold bg-slate-900/80 px-3 py-1.5 rounded-2xl border border-slate-800">
                <Clock className="w-3.5 h-3.5 text-cyan-400" />
                <span>Next drop in {formatCountdownMs(midnightMs)}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {dailyUploads.slice(0, 2).map((dw) => {
                const isFav = favoriteWorldIds.includes(dw.id);
                return (
                <div
                  key={dw.id}
                  onClick={() => setSelectedWorldForDetails(dw)}
                  className={`group rounded-3xl border overflow-hidden flex flex-col transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl cursor-pointer ${
                    isDarkMode
                      ? 'bg-slate-900/90 border-amber-500/40 hover:border-amber-400 hover:shadow-amber-500/10'
                      : 'bg-white border-amber-200 hover:border-amber-400 hover:shadow-slate-300/60 shadow-sm'
                  }`}
                >
                  <div 
                    className="relative h-44 w-full p-4 flex flex-col justify-between"
                    style={{ background: dw.thumbnailBg }}
                  >
                    <div className="absolute inset-0 bg-slate-950/30 group-hover:bg-slate-950/10 transition-colors" />

                    <div className="relative z-10 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="px-2.5 py-1 rounded-xl text-[11px] font-black uppercase tracking-wider bg-rose-600 text-white shadow-md">
                          🔥 NEW TODAY
                        </span>
                        {dw.accessType === 'supreme_only' && (
                          <span className="px-2.5 py-1 rounded-xl text-[10px] font-black uppercase bg-gradient-to-r from-purple-500 to-indigo-500 text-white flex items-center gap-1 shadow-md">
                            <Gem className="w-3 h-3 fill-white" />
                            Supreme
                          </span>
                        )}
                        {dw.accessType === 'premium_only' && (
                          <span className="px-2.5 py-1 rounded-xl text-[10px] font-black uppercase bg-amber-500 text-slate-950 flex items-center gap-1 shadow-md">
                            <Crown className="w-3 h-3 fill-slate-950" />
                            Premium
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="px-2.5 py-1 rounded-xl text-[11px] font-bold bg-slate-950/80 text-cyan-300 border border-cyan-500/30">
                          {dw.category}
                        </span>
                        <button
                          onClick={(e) => toggleFavoriteWorld(dw.id, e)}
                          className={`p-1.5 rounded-xl border transition-all cursor-pointer shadow-md ${
                            isFav
                              ? 'bg-amber-400 border-amber-200 text-slate-950'
                              : 'bg-slate-950/75 border-white/20 text-amber-300 hover:bg-slate-900'
                          }`}
                          title={isFav ? 'Remove from My Favorites' : 'Add to My Favorites'}
                        >
                          <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-slate-950' : ''}`} />
                        </button>
                      </div>
                    </div>

                    {(() => {
                      const dwLock = getTierLock(dw);
                      return (
                        <button
                          onClick={(e) => handleWorldAction(dw, e)}
                          className={`relative z-10 self-center w-14 h-14 rounded-2xl flex items-center justify-center shadow-xl opacity-90 group-hover:opacity-100 group-hover:scale-110 active:scale-95 transition-all cursor-pointer ${
                            dwLock === 'supreme'
                              ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white'
                              : dwLock === 'premium'
                                ? 'bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950'
                                : 'bg-white text-slate-950'
                          }`}
                          title={dwLock === 'supreme' ? 'BUY SUPREME' : dwLock === 'premium' ? 'BUY PREMIUM' : 'Play Experience'}
                        >
                          {dwLock === 'supreme' ? (
                            <Gem className="w-6 h-6 fill-white text-white" />
                          ) : dwLock === 'premium' ? (
                            <Crown className="w-6 h-6 fill-slate-950 text-slate-950" />
                          ) : (
                            <Play className="w-6 h-6 fill-slate-950 text-slate-950 translate-x-0.5" />
                          )}
                        </button>
                      );
                    })()}

                    <div className="relative z-10 flex items-center justify-between text-xs font-semibold text-white/90">
                      <div className="flex items-center gap-1 bg-black/50 px-2 py-1 rounded-xl backdrop-blur-sm">
                        <ThumbsUp className="w-3.5 h-3.5 text-emerald-400" />
                        <span>{dw.rating}%</span>
                      </div>
                      <div className="flex items-center gap-1 bg-black/50 px-2 py-1 rounded-xl backdrop-blur-sm">
                        <Users className="w-3.5 h-3.5 text-cyan-400" />
                        <span>{dw.playingCount} Playing</span>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                    <div>
                      <h3 className={`font-extrabold text-base group-hover:text-amber-400 transition-colors ${
                        isDarkMode ? 'text-white' : 'text-slate-900'
                      }`}>
                        {dw.title}
                      </h3>
                      <p className="text-xs text-slate-400 line-clamp-2 mt-1 leading-relaxed">
                        {dw.description}
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                      <span className="text-xs font-bold text-slate-400">By {dw.author}</span>
                      {(() => {
                        const dwLock = getTierLock(dw);
                        if (dwLock === 'supreme') {
                          return (
                            <button
                              onClick={(e) => handleWorldAction(dw, e)}
                              className="px-4 py-2 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:brightness-110 text-white font-black text-xs flex items-center gap-1.5 shadow-md active:scale-95 transition-all cursor-pointer"
                            >
                              <Gem className="w-3.5 h-3.5 fill-white" />
                              BUY SUPREME
                            </button>
                          );
                        }
                        if (dwLock === 'premium') {
                          return (
                            <button
                              onClick={(e) => handleWorldAction(dw, e)}
                              className="px-4 py-2 rounded-2xl bg-gradient-to-r from-amber-500 to-yellow-400 hover:brightness-110 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-md active:scale-95 transition-all cursor-pointer"
                            >
                              <Crown className="w-3.5 h-3.5 fill-slate-950" />
                              BUY PREMIUM
                            </button>
                          );
                        }
                        return (
                          <button
                            onClick={(e) => handleWorldAction(dw, e)}
                            className="px-5 py-2 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-md active:scale-95 transition-all cursor-pointer"
                          >
                            <Play className="w-3.5 h-3.5 fill-slate-950" />
                            Play Today
                          </button>
                        );
                      })()}
                    </div>
                  </div>
                </div>
                );
              })}
            </div>
          </div>
        )}

        {/* RECENTLY PLAYED SHELF */}
        {activeViewTab === 'all' && !searchQuery.trim() && recentWorlds.length > 0 && (
          <div className="space-y-3">
            <div className={`flex items-center justify-between pb-2 border-b ${
              isDarkMode ? 'border-slate-800' : 'border-slate-200'
            }`}>
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-2xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center">
                  <History className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-lg font-black tracking-tight">Jump Back In</h2>
                  <p className="text-xs text-slate-400">Your recently launched 3D worlds</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {recentWorlds.slice(0, 4).map((rw) => (
                <div
                  key={`recent_${rw.id}`}
                  onClick={() => setSelectedWorldForDetails(rw)}
                  className={`p-3 rounded-2xl border flex items-center justify-between gap-3 cursor-pointer transition-all hover:border-cyan-500/60 ${
                    isDarkMode ? 'bg-slate-900/85 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
                  }`}
                >
                  <div
                    className="w-12 h-12 rounded-xl shrink-0 border border-white/10"
                    style={{ background: rw.thumbnailBg }}
                  />
                  <div className="min-w-0 flex-1">
                    <h3 className={`font-extrabold text-xs truncate ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                      {rw.title}
                    </h3>
                    <span className="text-[10px] font-bold text-cyan-400 uppercase">{rw.category}</span>
                  </div>
                  {(() => {
                    const rwLock = getTierLock(rw);
                    if (rwLock === 'supreme') {
                      return (
                        <button
                          onClick={(e) => handleWorldAction(rw, e)}
                          className="px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:brightness-110 text-white font-black text-[10px] shrink-0 cursor-pointer flex items-center gap-1"
                        >
                          <Gem className="w-3 h-3 fill-white" />
                          BUY SUPREME
                        </button>
                      );
                    }
                    if (rwLock === 'premium') {
                      return (
                        <button
                          onClick={(e) => handleWorldAction(rw, e)}
                          className="px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 hover:brightness-110 text-slate-950 font-black text-[10px] shrink-0 cursor-pointer flex items-center gap-1"
                        >
                          <Crown className="w-3 h-3 fill-slate-950" />
                          BUY PREMIUM
                        </button>
                      );
                    }
                    return (
                      <button
                        onClick={(e) => handleWorldAction(rw, e)}
                        className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs shrink-0 cursor-pointer"
                      >
                        Play
                      </button>
                    );
                  })()}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* All vs Favorites Tab Switcher + Sort + Surprise Me + Search & 27-Genre Filter Header */}
        <div className="space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            {/* Primary 'All' / 'Favorites' Tab Toggle + Controls */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div className={`inline-flex items-center gap-1.5 p-1.5 rounded-2xl border self-start ${
                isDarkMode ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
              }`}>
                <button
                  onClick={() => {
                    soundEngine.playBlockPlace();
                    setActiveViewTab('all');
                  }}
                  className={`px-4 py-2 rounded-xl text-xs md:text-sm font-black flex items-center gap-2 transition-all cursor-pointer ${
                    activeViewTab === 'all'
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-600/25'
                      : isDarkMode
                        ? 'text-slate-400 hover:text-white hover:bg-slate-800'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <Compass className="w-4 h-4" />
                  <span>All</span>
                  <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                    activeViewTab === 'all' ? 'bg-white/20 text-white' : 'bg-slate-800 text-slate-300'
                  }`}>
                    {activeWorlds.length}
                  </span>
                </button>

                <button
                  onClick={() => {
                    soundEngine.playBlockPlace();
                    setActiveViewTab('favorites');
                  }}
                  className={`px-4 py-2 rounded-xl text-xs md:text-sm font-black flex items-center gap-2 transition-all cursor-pointer ${
                    activeViewTab === 'favorites'
                      ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/25'
                      : isDarkMode
                        ? 'text-slate-400 hover:text-amber-300 hover:bg-slate-800'
                        : 'text-slate-600 hover:text-amber-700 hover:bg-amber-50'
                  }`}
                >
                  <Star className={`w-4 h-4 ${activeViewTab === 'favorites' ? 'fill-slate-950' : 'text-amber-400 fill-amber-400'}`} />
                  <span>Favorites</span>
                  <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                    activeViewTab === 'favorites'
                      ? 'bg-slate-950/20 text-slate-950'
                      : 'bg-amber-500/20 text-amber-400'
                  }`}>
                    {favoriteWorlds.length}
                  </span>
                </button>
              </div>

              {/* Sort Dropdown */}
              <div className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-2xl border text-xs font-bold ${
                isDarkMode ? 'bg-slate-900 border-slate-800 text-slate-200' : 'bg-white border-slate-200 text-slate-700 shadow-sm'
              }`}>
                <ArrowUpDown className="w-3.5 h-3.5 text-cyan-400" />
                <select
                  aria-label="Sort games"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as 'featured' | 'playing' | 'rating' | 'newest')}
                  className="bg-transparent focus:outline-none cursor-pointer font-bold"
                >
                  <option value="featured" className="bg-slate-900 text-white">Sort: Featured</option>
                  <option value="playing" className="bg-slate-900 text-white">Most Playing</option>
                  <option value="rating" className="bg-slate-900 text-white">Top Rated</option>
                  <option value="newest" className="bg-slate-900 text-white">Newest &amp; Custom</option>
                </select>
              </div>

              {/* Surprise Me Random Launcher */}
              <button
                type="button"
                onClick={handleSurpriseMe}
                className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:brightness-110 text-white font-black text-xs flex items-center gap-1.5 shadow-md active:scale-95 transition-all cursor-pointer"
                title="Launch a random playable experience right now"
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>Surprise Me!</span>
              </button>
            </div>

            {/* Search Input */}
            <div className="relative w-full lg:w-80">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder={activeViewTab === 'favorites' ? 'Search your favorites...' : `Search all ${activeWorlds.length} games, genres, tags...`}
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                className={`w-full pl-10 pr-9 py-2.5 rounded-2xl text-xs md:text-sm font-medium border focus:outline-none focus:border-cyan-500 transition-colors ${
                  isDarkMode 
                    ? 'bg-slate-900 border-slate-800 text-white placeholder-slate-500' 
                    : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400 shadow-sm'
                }`}
              />
              {searchQuery && (
                <button
                  onClick={() => onSearchChange('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-0.5 rounded-full hover:bg-slate-700/40 text-slate-400 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* 27-Genre Filter Bar (Horizontal Strip + Expand All 27 Toggle) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                Genres ({GAME_CATEGORIES.length} Game Types)
              </span>
              <button
                type="button"
                onClick={() => setShowAllGenres((prev) => !prev)}
                className={`px-3 py-1 rounded-xl text-[11px] font-bold border flex items-center gap-1 cursor-pointer transition-colors ${
                  isDarkMode
                    ? 'bg-slate-900 border-slate-800 text-cyan-300 hover:bg-slate-800'
                    : 'bg-white border-slate-200 text-blue-600 hover:bg-slate-100'
                }`}
              >
                <span>{showAllGenres ? 'Compact Row' : `View All ${GAME_CATEGORIES.length} Genres`}</span>
                {showAllGenres ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
            </div>

            <div className={showAllGenres ? 'flex flex-wrap items-center gap-2' : 'flex items-center gap-2 overflow-x-auto pb-1 max-w-full'}>
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3.5 py-2 rounded-2xl text-xs font-extrabold transition-all whitespace-nowrap cursor-pointer ${
                    selectedCategory === cat
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30 ring-2 ring-blue-400/30'
                      : isDarkMode
                        ? 'bg-slate-900 text-slate-400 hover:text-white hover:bg-slate-800 border border-slate-800'
                        : 'bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 shadow-sm'
                  }`}
                >
                  {genreMetaMap.get(cat) || cat}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Results Counter */}
        <div className="flex items-center justify-between text-xs text-slate-400 font-bold px-1">
          <span>
            {activeViewTab === 'favorites'
              ? `My Favorites (${filteredWorlds.length} ${filteredWorlds.length === 1 ? 'world' : 'worlds'}) — Click any star to add or remove favorites`
              : filteredWorlds.length === activeWorlds.length 
                ? `Showing All Experiences (${activeWorlds.length}) — Click any game to view passes & details!` 
                : `Found ${filteredWorlds.length} games`}
          </span>
          {searchQuery && (
            <span className="text-cyan-500">Matching &quot;{searchQuery}&quot;</span>
          )}
        </div>

        {/* Game Cards Grid */}
        {filteredWorlds.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {filteredWorlds.map((world) => {
              const isPaid = world.accessType === 'paid';
              const isPremiumOnly = world.accessType === 'premium_only';
              const isSupremeOnly = world.accessType === 'supreme_only';
              const isUserCreated = Boolean(world.isCustom || world.author === 'You' || world.author === 'Player_1');
              const isFav = favoriteWorldIds.includes(world.id);

              return (
                <div
                  key={world.id}
                  onClick={() => setSelectedWorldForDetails(world)}
                  className={`group rounded-3xl border overflow-hidden flex flex-col transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl cursor-pointer ${
                    isDarkMode
                      ? 'bg-slate-900/90 border-slate-800 hover:border-cyan-500/60 hover:shadow-cyan-500/10'
                      : 'bg-white border-slate-200 hover:border-blue-400 hover:shadow-slate-300/60 shadow-sm'
                  }`}
                >
                  {/* Thumbnail */}
                  <div 
                    className="relative h-44 w-full p-4 flex flex-col justify-between"
                    style={{ background: world.thumbnailBg }}
                  >
                    <div className="absolute inset-0 bg-slate-950/30 group-hover:bg-slate-950/15 transition-colors" />

                    <div className="relative z-10 flex items-center justify-between flex-wrap gap-1">
                      <span className="px-2.5 py-1 rounded-xl text-[11px] font-black uppercase tracking-wider bg-slate-950/70 text-cyan-300 border border-cyan-500/30 backdrop-blur-sm">
                        {world.category}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {isPaid ? (
                          <span className="px-2.5 py-1 rounded-xl text-[10px] font-black bg-purple-600 text-white flex items-center gap-1 shadow-md">
                            <Coins className="w-3 h-3 fill-current" />
                            <span>{world.accessPrice} B$</span>
                          </span>
                        ) : isSupremeOnly ? (
                          <span className="px-2.5 py-1 rounded-xl text-[10px] font-black bg-gradient-to-r from-purple-500 to-indigo-500 text-white flex items-center gap-1 shadow-md">
                            <Gem className="w-3 h-3 fill-current" />
                            <span>Supreme</span>
                          </span>
                        ) : isPremiumOnly ? (
                          <span className="px-2.5 py-1 rounded-xl text-[10px] font-black bg-amber-500 text-slate-950 flex items-center gap-1 shadow-md">
                            <Crown className="w-3 h-3 fill-current" />
                            <span>VIP Only</span>
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-xl text-[11px] font-bold bg-amber-500 text-slate-950 shadow-md">
                            {world.badge}
                          </span>
                        )}

                        <button
                          onClick={(e) => toggleFavoriteWorld(world.id, e)}
                          className={`p-1.5 rounded-xl border transition-all cursor-pointer shadow-md hover:scale-110 active:scale-95 ${
                            isFav
                              ? 'bg-amber-400 border-amber-200 text-slate-950'
                              : 'bg-slate-950/75 border-white/20 text-amber-300 hover:bg-slate-900'
                          }`}
                          title={isFav ? 'Remove from My Favorites' : 'Save to My Favorites'}
                        >
                          <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-slate-950' : ''}`} />
                        </button>
                      </div>
                    </div>

                    {/* Play / Upgrade Button on Hover */}
                    {(() => {
                      const tierLock = getTierLock(world);
                      return (
                        <button
                          onClick={(e) => handleWorldAction(world, e)}
                          className={`relative z-10 self-center w-14 h-14 rounded-2xl flex items-center justify-center shadow-xl opacity-90 group-hover:opacity-100 group-hover:scale-110 active:scale-95 transition-all cursor-pointer ${
                            tierLock === 'supreme'
                              ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white'
                              : tierLock === 'premium'
                                ? 'bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950'
                                : 'bg-emerald-500 text-slate-950'
                          }`}
                          title={tierLock === 'supreme' ? 'BUY SUPREME' : tierLock === 'premium' ? 'BUY PREMIUM' : 'Play Experience'}
                        >
                          {tierLock === 'supreme' ? (
                            <Gem className="w-6 h-6 fill-white text-white" />
                          ) : tierLock === 'premium' ? (
                            <Crown className="w-6 h-6 fill-slate-950 text-slate-950" />
                          ) : (
                            <Play className="w-6 h-6 fill-slate-950 text-slate-950 translate-x-0.5" />
                          )}
                        </button>
                      );
                    })()}

                    <div className="relative z-10 flex items-center justify-between text-xs font-semibold text-white/90">
                      <div className="flex items-center gap-1 bg-black/50 px-2 py-1 rounded-xl backdrop-blur-sm">
                        <ThumbsUp className="w-3.5 h-3.5 text-emerald-400" />
                        <span>{world.rating}%</span>
                      </div>
                      <div className="flex items-center gap-1 bg-black/50 px-2 py-1 rounded-xl backdrop-blur-sm">
                        <Users className="w-3.5 h-3.5 text-cyan-400" />
                        <span>{world.playingCount.toLocaleString()}</span>
                      </div>
                    </div>
                  </div>

                  {/* Body */}
                  <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                    <div>
                      <h3 className={`font-extrabold text-base transition-colors line-clamp-1 ${
                        isDarkMode ? 'text-white group-hover:text-cyan-400' : 'text-slate-900 group-hover:text-blue-600'
                      }`}>
                        {world.title}
                      </h3>
                      <p className="text-xs text-slate-400 line-clamp-2 mt-1 leading-relaxed">
                        {world.description}
                      </p>
                    </div>

                    {/* Tags */}
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {world.tags.slice(0, 3).map((tag) => (
                        <span 
                          key={tag}
                          className={`text-[10px] px-2 py-0.5 rounded-xl font-medium border ${
                            isDarkMode
                              ? 'bg-slate-800 text-slate-300 border-slate-700/60'
                              : 'bg-slate-100 text-slate-600 border-slate-200'
                          }`}
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>

                    {/* Action Buttons */}
                    <div className={`flex items-center gap-2 pt-2 border-t ${
                      isDarkMode ? 'border-slate-800/80' : 'border-slate-100'
                    }`}>
                      {(() => {
                        const tierLock = getTierLock(world);
                        if (tierLock === 'supreme') {
                          return (
                            <button
                              onClick={(e) => handleWorldAction(world, e)}
                              className="flex-1 py-2.5 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:brightness-110 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow-md shadow-purple-600/25 active:scale-95 transition-all cursor-pointer"
                            >
                              <Gem className="w-3.5 h-3.5 fill-white" />
                              BUY SUPREME
                            </button>
                          );
                        }
                        if (tierLock === 'premium') {
                          return (
                            <button
                              onClick={(e) => handleWorldAction(world, e)}
                              className="flex-1 py-2.5 rounded-2xl bg-gradient-to-r from-amber-500 to-yellow-400 hover:brightness-110 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 shadow-md shadow-amber-500/25 active:scale-95 transition-all cursor-pointer"
                            >
                              <Crown className="w-3.5 h-3.5 fill-slate-950" />
                              BUY PREMIUM
                            </button>
                          );
                        }
                        return (
                          <button
                            onClick={(e) => handleWorldAction(world, e)}
                            className="flex-1 py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 shadow-md shadow-emerald-500/20 active:scale-95 transition-all cursor-pointer"
                          >
                            <Play className="w-3.5 h-3.5 fill-slate-950" />
                            Play
                          </button>
                        );
                      })()}

                      <button
                        onClick={(e) => toggleFavoriteWorld(world.id, e)}
                        className={`p-2.5 rounded-2xl border transition-all cursor-pointer ${
                          isFav
                            ? 'bg-amber-500/20 text-amber-400 border-amber-500/40 hover:bg-amber-500/30'
                            : isDarkMode
                              ? 'bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-amber-300 border-slate-700'
                              : 'bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-amber-600 border-slate-200'
                        }`}
                        title={isFav ? 'Unstar Favorite' : 'Star as Favorite'}
                      >
                        <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-amber-400 text-amber-400' : ''}`} />
                      </button>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedWorldForDetails(world);
                        }}
                        className={`p-2.5 rounded-2xl border transition-all cursor-pointer ${
                          isDarkMode
                            ? 'bg-slate-800 hover:bg-slate-700 text-cyan-400 border-slate-700'
                            : 'bg-slate-100 hover:bg-slate-200 text-blue-600 border-slate-200'
                        }`}
                        title="View Details"
                      >
                        <Info className="w-3.5 h-3.5" />
                      </button>

                      {isUserCreated ? (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            soundEngine.playBlockPlace();
                            onEditInStudio(world);
                          }}
                          className={`p-2.5 rounded-2xl border transition-all cursor-pointer ${
                            isDarkMode
                              ? 'bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border-slate-700'
                              : 'bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 border-slate-200'
                          }`}
                          title="Studio Inspector & Map Edit"
                        >
                          <Wrench className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (onOpenServerBrowser) {
                              onOpenServerBrowser(world);
                            } else {
                              setSelectedWorldForDetails(world);
                            }
                          }}
                          className={`p-2.5 rounded-2xl border transition-all cursor-pointer ${
                            isDarkMode
                              ? 'bg-slate-800 hover:bg-slate-700 text-cyan-400 border-slate-700'
                              : 'bg-slate-100 hover:bg-slate-200 text-cyan-600 border-slate-200'
                          }`}
                          title="Multiplayer Server Browser"
                        >
                          <Server className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-16 space-y-3">
            {activeViewTab === 'favorites' && favoriteWorlds.length === 0 ? (
              <>
                <Star className="w-12 h-12 text-amber-400 mx-auto" />
                <h3 className="font-bold text-lg">No favorite worlds yet</h3>
                <p className="text-xs text-slate-400 max-w-md mx-auto">
                  Click the star icon on any experience in the All tab to save it to your My Favorites collection!
                </p>
                <button
                  onClick={() => setActiveViewTab('all')}
                  className="px-4 py-2 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs cursor-pointer"
                >
                  Browse All Worlds
                </button>
              </>
            ) : (
              <>
                <Compass className="w-12 h-12 text-slate-500 mx-auto" />
                <h3 className="font-bold text-lg">No games found</h3>
                <p className="text-xs text-slate-400">
                  Try searching for something else or select &quot;All Games&quot;.
                </p>
                <button
                  onClick={() => {
                    onSearchChange('');
                    setSelectedCategory('All');
                  }}
                  className="px-4 py-2 rounded-2xl bg-blue-600 text-white font-bold text-xs cursor-pointer"
                >
                  Reset Filters
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Game Details Modal */}
      <GameDetailsModal
        world={selectedWorldForDetails}
        isOpen={selectedWorldForDetails !== null}
        onClose={() => setSelectedWorldForDetails(null)}
        onPlay={(w) => {
          setSelectedWorldForDetails(null);
          onPlayWorld(w);
        }}
        onEditInStudio={(w) => {
          setSelectedWorldForDetails(null);
          onEditInStudio(w);
        }}
        bloxCoins={bloxCoins}
        ownedPasses={ownedPasses}
        onBuyPass={onBuyPass}
        isDarkMode={isDarkMode}
        currentTier={currentTier}
        unlockedPaidWorlds={unlockedPaidWorlds}
        onUnlockPaidWorld={onUnlockPaidWorld}
        onDeleteWorld={onDeleteWorld}
        onOpenPremiumModal={onOpenPremium}
        onOpenServerBrowser={onOpenServerBrowser}
      />
    </div>
  );
};
