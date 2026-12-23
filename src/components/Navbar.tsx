/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { 
  Gamepad2, 
  Sparkles, 
  Wrench, 
  Coins, 
  Volume2, 
  VolumeX, 
  Music, 
  Gift, 
  Users, 
  Crown, 
  Sun, 
  Moon, 
  Search, 
  Check, 
  Newspaper,
  Send,
  Radio,
  Palette,
  Gem,
  TrendingUp,
  Trophy,
  Rocket,
  Award,
  ArrowLeftRight,
  Dices,
  Play,
  Pause,
  Tv
} from 'lucide-react';
import { AvatarConfig, MembershipTier, CustomThemeType } from '../types/game';
import { RobloxIcon } from './RobloxIcon';
import { generateAvatarPortraitUrl } from '../utils/avatarPortrait';
import { soundEngine } from '../audio/soundEngine';
import { PlayerHoverCard } from './PlayerHoverCard';

interface NavbarProps {
  currentTab: 'discover' | 'play' | 'avatar' | 'studio' | 'leaderboard';
  onSelectTab: (tab: 'discover' | 'play' | 'avatar' | 'studio' | 'leaderboard') => void;
  bloxCoins: number;
  score?: number;
  onOpenExchange?: () => void;
  onClaimDailyBonus: () => void;
  dailyBonusAvailable: boolean;
  isInGame: boolean;
  avatarConfig: AvatarConfig;
  isDarkMode: boolean;
  onToggleTheme: () => void;
  currentTier: MembershipTier;
  onOpenPremium: () => void;
  onOpenFriends: () => void;
  friendsCount: number;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onOpenNews: () => void;
  unreadNewsCount?: number;
  onOpenTv?: () => void;
  onOpenGiftModal?: () => void;
  onOpenMusicModal?: () => void;
  onOpenStockMarket?: () => void;
  onOpenQuests?: () => void;
  readyQuestsCount?: number;
  onOpenGalacticGroups?: () => void;
  groupsCount?: number;
  onOpenBadges?: () => void;
  onOpenSpinWheel?: () => void;
  activeTheme?: CustomThemeType;
  onChangeTheme?: (theme: CustomThemeType) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentTab,
  onSelectTab,
  bloxCoins,
  score = 0,
  onOpenExchange,
  onClaimDailyBonus,
  dailyBonusAvailable,
  isInGame,
  avatarConfig,
  isDarkMode,
  onToggleTheme,
  currentTier,
  onOpenPremium,
  onOpenFriends,
  friendsCount,
  searchQuery,
  onSearchChange,
  onOpenNews,
  unreadNewsCount = 0,
  onOpenTv,
  onOpenGiftModal,
  onOpenMusicModal,
  onOpenStockMarket,
  onOpenQuests,
  readyQuestsCount = 0,
  onOpenGalacticGroups,
  groupsCount = 0,
  onOpenBadges,
  onOpenSpinWheel,
  activeTheme = 'dark',
  onChangeTheme,
}) => {
  const [isMuted, setIsMuted] = useState(soundEngine.getMuted());
  const [isMusicPlaying, setIsMusicPlaying] = useState(soundEngine.isMusicPlaying());

  useEffect(() => {
    const syncMusic = () => setIsMusicPlaying(soundEngine.isMusicPlaying());
    window.addEventListener('novablox-music-change', syncMusic);
    return () => window.removeEventListener('novablox-music-change', syncMusic);
  }, []);
  const [isThemePickerOpen, setIsThemePickerOpen] = useState(false);
  const [isProfileHovered, setIsProfileHovered] = useState(false);
  const themePickerRef = useRef<HTMLDivElement | null>(null);

  const avatarPortraitUrl = generateAvatarPortraitUrl(avatarConfig, 48);
  const isPremiumOrSupreme = currentTier === 'premium' || currentTier === 'supreme';

  useEffect(() => {
    if (!isThemePickerOpen) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (themePickerRef.current && !themePickerRef.current.contains(e.target as Node)) {
        setIsThemePickerOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [isThemePickerOpen]);

  const handleToggleMute = () => {
    const next = !isMuted;
    soundEngine.setMuted(next);
    setIsMuted(next);
  };

  const coolThemes: { id: CustomThemeType; name: string; color: string; swatch: string; tierReq?: MembershipTier }[] = [
    { id: 'dark', name: 'Classic Dark', color: '#111315', swatch: '#111315' },
    { id: 'light', name: 'Classic Light', color: '#f2f4f5', swatch: '#f2f4f5' },
    { id: 'nebula', name: '🌌 Cosmic Nebula', color: '#6366f1', swatch: 'linear-gradient(135deg, #4338ca, #7c3aed)', tierReq: 'premium' },
    { id: 'sunset', name: '🌅 Golden Sunset', color: '#f97316', swatch: 'linear-gradient(135deg, #ea580c, #be185d)', tierReq: 'premium' },
    { id: 'matrix', name: '🟢 Emerald Matrix', color: '#10b981', swatch: 'linear-gradient(135deg, #059669, #065f46)', tierReq: 'premium' },
    { id: 'amethyst', name: '🔮 Royal Amethyst', color: '#a855f7', swatch: 'linear-gradient(135deg, #7e22ce, #c026d3)', tierReq: 'premium' },
    { id: 'rainbow', name: '🌈 Prismatic Prism', color: '#ec4899', swatch: 'linear-gradient(135deg, #f43f5e, #6366f1, #14b8a6)', tierReq: 'supreme' },
    { id: 'obsidian_gold', name: '👑 Obsidian Gold', color: '#eab308', swatch: 'linear-gradient(135deg, #ca8a04, #451a03)', tierReq: 'supreme' },
    { id: 'cyber_abyss', name: '⚡ Cyber Abyss', color: '#06b6d4', swatch: 'linear-gradient(135deg, #0891b2, #1d4ed8)', tierReq: 'supreme' },
    { id: 'prismatic_supreme', name: '✦ Celestial Aura', color: '#e879f9', swatch: 'linear-gradient(135deg, #9333ea, #ec4899, #38bdf8)', tierReq: 'supreme' },
  ];

  const activeThemeEntry = coolThemes.find((t) => t.id === activeTheme) || coolThemes[0];

  const headerThemeClass = (() => {
    switch (activeTheme) {
      case 'light':
        return 'bg-white/95 border-slate-200 text-slate-800 shadow-sm';
      case 'nebula':
        return 'bg-indigo-950/75 backdrop-blur-md border-indigo-500/35 text-slate-100';
      case 'sunset':
        return 'bg-orange-950/75 backdrop-blur-md border-amber-500/35 text-slate-100';
      case 'matrix':
        return 'bg-emerald-950/75 backdrop-blur-md border-emerald-500/35 text-slate-100';
      case 'amethyst':
        return 'bg-purple-950/75 backdrop-blur-md border-purple-500/35 text-slate-100';
      case 'rainbow':
        return 'bg-slate-950/70 backdrop-blur-md border-pink-500/45 text-slate-100';
      case 'obsidian_gold':
        return 'bg-stone-950/80 backdrop-blur-md border-amber-500/45 text-amber-50';
      case 'cyber_abyss':
        return 'bg-cyan-950/75 backdrop-blur-md border-cyan-400/40 text-slate-100';
      case 'prismatic_supreme':
        return 'bg-fuchsia-950/75 backdrop-blur-md border-fuchsia-400/45 text-slate-100';
      default:
        return 'bg-slate-900/95 border-slate-800 text-slate-100';
    }
  })();

  return (
    <header 
      className={`w-full shrink-0 z-40 select-none border-b transition-colors relative flex flex-col ${headerThemeClass}`}
    >
      {/* Primary Single-Row Desktop / Laptop Bar */}
      <div className="h-14 xl:h-16 w-full px-2.5 sm:px-4 flex items-center justify-between gap-2 min-w-0">
        {/* Left: Brand Logo, User Profile Chip & Navigation */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 flex-1">
          <button
            onClick={() => onSelectTab('discover')}
            className="flex items-center gap-2 group cursor-pointer shrink-0"
            title="NovaBlox Home"
          >
            <RobloxIcon size={32} />
            <div className="hidden sm:block text-left leading-tight">
              <div className="flex items-center gap-1 leading-none">
                <span className={`font-black text-base xl:text-lg tracking-tight ${
                  isDarkMode ? 'text-white' : 'text-slate-900'
                }`}>
                  NOVABLOX
                </span>
              </div>
              <span className="hidden 2xl:block text-[10px] text-cyan-500 font-bold uppercase tracking-wider">
                {currentTier === 'supreme' ? '✦ Supreme Edition' : currentTier === 'premium' ? '★ Premium Edition' : 'Next-Gen Platform'}
              </span>
            </div>
          </button>

          {/* User Profile Badge (Top Left Avatar View + Player Hover Card with Badges) */}
          <div
            className="relative shrink-0"
            onMouseEnter={() => setIsProfileHovered(true)}
            onMouseLeave={() => setIsProfileHovered(false)}
          >
            <button
              onClick={() => onSelectTab('avatar')}
              className={`flex items-center gap-1.5 pl-1 pr-2 xl:pr-2.5 py-1 rounded-2xl border transition-all cursor-pointer ${
                isDarkMode 
                  ? 'bg-slate-950/70 border-slate-800 hover:border-slate-700' 
                  : 'bg-slate-100/90 border-slate-200 hover:border-slate-300'
              }`}
              title={`${avatarConfig.name} — Customize Avatar & Badges`}
            >
              <div className="relative shrink-0">
                <img
                  src={avatarPortraitUrl}
                  alt="Avatar"
                  className="w-7 h-7 xl:w-8 xl:h-8 rounded-xl object-cover border border-black/20"
                />
                <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 border border-black/40" />
              </div>

              <div className="text-left hidden xl:block">
                <div className="flex items-center gap-1">
                  <span className="text-xs font-black truncate max-w-[78px] 2xl:max-w-[100px]">{avatarConfig.name}</span>
                  {currentTier === 'supreme' ? (
                    <Gem className="w-3 h-3 text-purple-400 fill-purple-400 shrink-0" />
                  ) : currentTier === 'premium' ? (
                    <Crown className="w-3 h-3 text-amber-400 fill-amber-400 shrink-0" />
                  ) : null}
                  {(avatarConfig.badges?.length ?? 0) > 0 && (
                    <span className="px-1 py-0.2 rounded bg-amber-500/20 text-amber-400 border border-amber-500/30 text-[9px] font-black">
                      🏅{avatarConfig.badges?.length}
                    </span>
                  )}
                </div>
                <span className="hidden 2xl:block text-[10px] text-slate-400 -mt-0.5">Edit Profile</span>
              </div>
            </button>

            {isProfileHovered && (
              <div className="absolute left-0 top-full mt-2 z-50">
                <PlayerHoverCard
                  name={avatarConfig.name}
                  avatar={avatarConfig}
                  tier={currentTier}
                  statusLabel={isInGame ? 'Currently In-Game' : 'Online in Lobby'}
                  isOnline={true}
                  isDarkMode={isDarkMode}
                />
              </div>
            )}
          </div>

          {/* Main Navigation Tabs (Overflow-safe on all desktop screens) */}
          <nav className="hidden lg:flex items-center gap-0.5 xl:gap-1 min-w-0 overflow-x-auto no-scrollbar">
            <button
              onClick={() => onSelectTab('discover')}
              className={`px-2 xl:px-2.5 py-1.5 rounded-2xl text-[11px] xl:text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                currentTab === 'discover'
                  ? isDarkMode ? 'bg-blue-600 text-white' : 'bg-slate-900 text-white shadow-sm'
                  : isDarkMode ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Gamepad2 className="w-3.5 h-3.5 shrink-0" />
              <span>Discover</span>
            </button>

            {isInGame && (
              <button
                onClick={() => onSelectTab('play')}
                className={`px-2 xl:px-2.5 py-1.5 rounded-2xl text-[11px] xl:text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  currentTab === 'play'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : isDarkMode ? 'text-slate-400 hover:text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                <span>In Game</span>
              </button>
            )}

            <button
              onClick={() => onSelectTab('avatar')}
              className={`px-2 xl:px-2.5 py-1.5 rounded-2xl text-[11px] xl:text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                currentTab === 'avatar'
                  ? 'bg-purple-600 text-white'
                  : isDarkMode ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-600 hover:bg-slate-100'
              }`}
              title="Avatar Shop & Market"
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>Avatar Shop<span className="hidden 2xl:inline"> & Market</span></span>
            </button>

            <button
              onClick={() => onSelectTab('studio')}
              className={`px-2 xl:px-2.5 py-1.5 rounded-2xl text-[11px] xl:text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                currentTab === 'studio'
                  ? 'bg-amber-600 text-white'
                  : isDarkMode ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Wrench className="w-3.5 h-3.5 shrink-0" />
              <span>Create</span>
            </button>

            <button
              onClick={() => onSelectTab('leaderboard')}
              className={`px-2 xl:px-2.5 py-1.5 rounded-2xl text-[11px] xl:text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                currentTab === 'leaderboard'
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : isDarkMode ? 'text-amber-300 hover:text-white hover:bg-amber-950/40' : 'text-amber-700 hover:bg-amber-50'
              }`}
              title="Global Daily B$ Leaderboard"
            >
              <Trophy className="w-3.5 h-3.5 shrink-0" />
              <span>Ranks</span>
            </button>

            <button
              onClick={onOpenFriends}
              className={`px-2 xl:px-2.5 py-1.5 rounded-2xl text-[11px] xl:text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                isDarkMode ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Users className="w-3.5 h-3.5 shrink-0" />
              <span>Friends</span>
              <span className="px-1.5 py-0.2 rounded-full text-[10px] font-black bg-blue-500/20 text-blue-400">
                {friendsCount}
              </span>
            </button>

            <button
              onClick={onOpenNews}
              className={`px-2 xl:px-2.5 py-1.5 rounded-2xl text-[11px] xl:text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer relative whitespace-nowrap shrink-0 ${
                currentTier === 'supreme'
                  ? 'text-purple-400 hover:text-purple-300 hover:bg-purple-950/30'
                  : currentTier === 'premium' 
                    ? 'text-amber-400 hover:text-amber-300 hover:bg-amber-950/30' 
                    : isDarkMode ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-600 hover:bg-slate-100'
              }`}
              title="Read NovaBlox Gazette & VIP News"
            >
              <Newspaper className="w-3.5 h-3.5 shrink-0" />
              <span>
                <span className="hidden 2xl:inline">
                  {currentTier === 'supreme' ? 'Supreme News' : currentTier === 'premium' ? 'Super News' : 'News'}
                </span>
                <span className="2xl:hidden">News</span>
              </span>
              {unreadNewsCount > 0 ? (
                <span className="px-1.5 py-0.2 rounded-full text-[9px] font-black bg-emerald-500 text-slate-950">
                  {unreadNewsCount}
                </span>
              ) : (
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400 absolute top-1 right-1" />
              )}
            </button>

            {onOpenTv && (
              <button
                onClick={onOpenTv}
                className={`px-2 xl:px-2.5 py-1.5 rounded-2xl text-[11px] xl:text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer relative whitespace-nowrap shrink-0 ${
                  isPremiumOrSupreme
                    ? 'text-rose-400 hover:text-rose-300 hover:bg-rose-950/30'
                    : isDarkMode
                      ? 'text-slate-400 hover:text-white hover:bg-slate-800'
                      : 'text-slate-600 hover:bg-slate-100'
                }`}
                title="NovaBlox TV — Live streams & game reactions (Premium & Supreme)"
              >
                <Tv className="w-3.5 h-3.5 shrink-0" />
                <span>TV</span>
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
              </button>
            )}

            {onOpenGalacticGroups && (
              <button
                onClick={onOpenGalacticGroups}
                className={`px-2 xl:px-2.5 py-1.5 rounded-2xl text-[11px] xl:text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  isDarkMode ? 'text-indigo-300 hover:text-white hover:bg-indigo-950/40' : 'text-indigo-700 hover:bg-indigo-50'
                }`}
                title="Galactic Groups (Create group for 100 B$)"
              >
                <Rocket className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                <span>Groups</span>
                {groupsCount > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full text-[10px] font-black bg-indigo-500/20 text-indigo-300">
                    {groupsCount}
                  </span>
                )}
              </button>
            )}
          </nav>
        </div>

        {/* Center: Wide-Screen Search Bar (Discover view also has a dedicated search bar) */}
        <div className="hidden 2xl:flex items-center w-48 shrink-0 mx-1">
          <div className="relative w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search games..."
              value={searchQuery}
              onChange={(e) => {
                onSearchChange(e.target.value);
                if (currentTab !== 'discover') onSelectTab('discover');
              }}
              className={`w-full pl-8 pr-3 py-1.5 rounded-2xl text-xs font-medium border focus:outline-none focus:border-cyan-500 transition-colors ${
                isDarkMode
                  ? 'bg-slate-950/80 border-slate-800 text-white placeholder-slate-500'
                  : 'bg-slate-100 border-slate-300 text-slate-900 placeholder-slate-400'
              }`}
            />
          </div>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-1 sm:gap-1.5 min-w-0 overflow-x-auto sm:overflow-visible no-scrollbar shrink">
          {/* 6 Daily Quests (10 - 150 B$) */}
          {onOpenQuests && (
            <button
              onClick={onOpenQuests}
              className={`p-1.5 xl:px-2.5 xl:py-1.5 rounded-2xl border transition-all cursor-pointer flex items-center gap-1 relative shrink-0 ${
                isDarkMode 
                  ? 'bg-amber-950/40 text-amber-300 border-amber-500/30 hover:bg-amber-900/40' 
                  : 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
              }`}
              title="6 Daily Quests (Earn 10–150 B$ each)"
            >
              <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="hidden 2xl:inline text-[11px] font-black">Quests</span>
              {readyQuestsCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-emerald-500 text-slate-950 text-[10px] font-black animate-pulse">
                  {readyQuestsCount}
                </span>
              )}
            </button>
          )}

          {/* My Badges Showcase */}
          {onOpenBadges && (
            <button
              onClick={onOpenBadges}
              className={`p-1.5 xl:px-2.5 xl:py-1.5 rounded-2xl border transition-all cursor-pointer flex items-center gap-1 shrink-0 ${
                isDarkMode 
                  ? 'bg-amber-950/30 text-amber-200 border-amber-500/30 hover:bg-amber-900/40' 
                  : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
              }`}
              title="View all earned & locked Profile Badges"
            >
              <Award className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="hidden 2xl:inline text-[11px] font-black">Badges</span>
              <span className="px-1.5 py-0.2 rounded-full bg-amber-500/25 text-amber-300 text-[10px] font-black">
                {avatarConfig.badges?.length || 0}
              </span>
            </button>
          )}

          {/* Daily Lucky Spin Wheel */}
          {onOpenSpinWheel && (
            <button
              onClick={() => {
                soundEngine.playClick();
                onOpenSpinWheel();
              }}
              className={`p-1.5 xl:px-2.5 xl:py-1.5 rounded-2xl border transition-all cursor-pointer flex items-center gap-1 shrink-0 ${
                isDarkMode
                  ? 'bg-fuchsia-950/40 text-fuchsia-300 border-fuchsia-500/35 hover:bg-fuchsia-900/40'
                  : 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200 hover:bg-fuchsia-100'
              }`}
              title="Daily Lucky Spin Wheel"
            >
              <Dices className="w-4 h-4 text-fuchsia-400 shrink-0" />
              <span className="hidden 2xl:inline text-[11px] font-black">Spin</span>
            </button>
          )}

          {/* NovaTunes Music Subscription Pass + Quick Pause/Play */}
          {onOpenMusicModal && (
            <div className="flex items-center gap-1 shrink-0">
              <button
                onClick={onOpenMusicModal}
                className={`p-1.5 xl:px-2.5 xl:py-1.5 rounded-2xl border transition-all cursor-pointer flex items-center gap-1 shrink-0 ${
                  isDarkMode 
                    ? 'bg-purple-950/40 text-purple-300 border-purple-500/30 hover:bg-purple-900/40' 
                    : 'bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100'
                }`}
                title="NovaTunes Music Pass (200 B$/hr, Free w/ Supreme)"
              >
                <Radio className={`w-4 h-4 text-purple-400 shrink-0 ${isMusicPlaying ? 'animate-pulse' : ''}`} />
                <span className="hidden 2xl:inline text-[11px] font-black">Music</span>
              </button>
              <button
                type="button"
                onClick={() => setIsMusicPlaying(soundEngine.toggleMusic())}
                aria-label={isMusicPlaying ? 'Pause music' : 'Play music'}
                title={isMusicPlaying ? 'Pause Music' : 'Resume Music'}
                className={`p-1.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-center shrink-0 ${
                  isMusicPlaying
                    ? isDarkMode
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 hover:bg-amber-500/30'
                      : 'bg-amber-100 text-amber-800 border-amber-300 hover:bg-amber-200'
                    : isDarkMode
                      ? 'bg-slate-800/80 text-slate-300 border-slate-700 hover:bg-slate-700'
                      : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                }`}
              >
                {isMusicPlaying ? (
                  <Pause className="w-3.5 h-3.5 fill-current" />
                ) : (
                  <Play className="w-3.5 h-3.5 fill-current" />
                )}
              </button>
            </div>
          )}

          {/* BloxStock Game Stock Market */}
          {onOpenStockMarket && (
            <button
              onClick={onOpenStockMarket}
              className={`p-1.5 xl:px-2.5 xl:py-1.5 rounded-2xl border transition-all cursor-pointer flex items-center gap-1 shrink-0 ${
                isDarkMode 
                  ? 'bg-emerald-950/40 text-emerald-300 border-emerald-500/30 hover:bg-emerald-900/40' 
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
              }`}
              title="BloxStock Market: Invest B$ into games and collect dividends!"
            >
              <TrendingUp className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="hidden 2xl:inline text-[11px] font-black">BloxStock</span>
            </button>
          )}

          {/* Currency Gifting Button */}
          {onOpenGiftModal && (
            <button
              onClick={onOpenGiftModal}
              className={`p-1.5 xl:px-2.5 xl:py-1.5 rounded-2xl border transition-all cursor-pointer flex items-center gap-1 shrink-0 ${
                isDarkMode 
                  ? 'bg-cyan-950/40 text-cyan-300 border-cyan-500/30 hover:bg-cyan-900/40' 
                  : 'bg-cyan-50 text-cyan-700 border-cyan-200 hover:bg-cyan-100'
              }`}
              title="Gift B$ to a Friend (Max 50 B$)"
            >
              <Send className="w-4 h-4 text-cyan-400 shrink-0" />
              <span className="hidden 2xl:inline text-[11px] font-black">Gift B$</span>
            </button>
          )}

          {/* NovaBlox Premium / Supreme Button */}
          <button
            onClick={onOpenPremium}
            className={`px-2.5 py-1.5 rounded-2xl text-[11px] xl:text-xs font-black flex items-center gap-1 transition-all cursor-pointer shrink-0 border ${
              currentTier === 'supreme'
                ? 'badge-shimmer-supreme'
                : currentTier === 'premium'
                  ? 'badge-shimmer-premium'
                  : isDarkMode 
                    ? 'bg-amber-950/40 text-amber-400 border-amber-500/40 hover:bg-amber-900/50' 
                    : 'bg-amber-100 text-amber-800 border-amber-300 hover:bg-amber-200'
            }`}
            title="NovaBlox VIP Memberships"
          >
            {currentTier === 'supreme' ? (
              <Gem className="w-3.5 h-3.5 fill-white text-white shrink-0" />
            ) : (
              <Crown className="w-3.5 h-3.5 fill-current shrink-0" />
            )}
            <span className="hidden sm:inline whitespace-nowrap">
              {currentTier === 'supreme' ? 'Supreme' : currentTier === 'premium' ? 'Premium' : 'Get VIP'}
            </span>
          </button>

          {/* BloxCoins Currency Widget */}
          <div 
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-2xl border shadow-inner shrink-0 ${
              isDarkMode 
                ? 'bg-slate-950/80 border-amber-500/40' 
                : 'bg-amber-50 border-amber-300 text-amber-900'
            }`}
          >
            <Coins className="w-3.5 h-3.5 xl:w-4 xl:h-4 text-amber-400 fill-amber-400 shrink-0" />
            <span className="font-black text-xs">{bloxCoins.toLocaleString()}</span>
            <span className="text-[10px] text-amber-500 font-extrabold uppercase">B$</span>
          </div>

          {/* PTS to B$ (0.5 B$ per PTS) Exchange Button */}
          {onOpenExchange && (
            <button
              onClick={() => {
                soundEngine.playClick();
                onOpenExchange();
              }}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-2xl border transition-all cursor-pointer shrink-0 ${
                isDarkMode
                  ? 'bg-cyan-950/50 border-cyan-500/40 text-cyan-300 hover:bg-cyan-900/50'
                  : 'bg-cyan-50 border-cyan-300 text-cyan-800 hover:bg-cyan-100'
              }`}
              title="Exchange PTS for B$ (Rate: 1 PTS = 0.5 B$)"
            >
              <span className="font-black text-xs font-mono">{score.toLocaleString()}</span>
              <span className="text-[10px] font-extrabold uppercase">PTS</span>
              <ArrowLeftRight className="w-3 h-3 text-amber-400 shrink-0" />
            </button>
          )}

          {/* Daily Bonus Button */}
          <button
            onClick={onClaimDailyBonus}
            disabled={!dailyBonusAvailable}
            className={`px-2.5 py-1.5 rounded-2xl text-[11px] xl:text-xs font-bold flex items-center gap-1 transition-all cursor-pointer shrink-0 ${
              dailyBonusAvailable
                ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-md shadow-emerald-600/30 active:scale-95'
                : isDarkMode 
                  ? 'bg-slate-800 text-slate-500 border border-slate-700/50 cursor-not-allowed' 
                  : 'bg-slate-200 text-slate-400 border border-slate-300 cursor-not-allowed'
            }`}
            title={dailyBonusAvailable ? `Claim free ${currentTier === 'supreme' ? '500' : currentTier === 'premium' ? '250' : '50'} B$ Daily Login Bonus!` : 'Come back tomorrow for your next daily reward!'}
          >
            {dailyBonusAvailable ? (
              <>
                <Gift className="w-3.5 h-3.5 text-yellow-300 shrink-0" />
                <span className="hidden md:inline whitespace-nowrap">
                  +{currentTier === 'supreme' ? '500' : currentTier === 'premium' ? '250' : '50'} B$
                </span>
              </>
            ) : (
              <>
                <Check className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden xl:inline">Claimed</span>
              </>
            )}
          </button>

          {/* Theme Picker Dropdown */}
          <div ref={themePickerRef} className="relative shrink-0">
            <button
              onClick={() => setIsThemePickerOpen(!isThemePickerOpen)}
              className={`p-1.5 xl:p-2 rounded-2xl border transition-all cursor-pointer flex items-center gap-1.5 ${
                isDarkMode 
                  ? 'bg-slate-800/90 text-amber-300 border-slate-700 hover:bg-slate-700' 
                  : 'bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200'
              }`}
              title={`Active Theme: ${activeThemeEntry.name}`}
            >
              <Palette className="w-4 h-4" />
              {activeTheme !== 'dark' && activeTheme !== 'light' && (
                <span
                  className="w-2.5 h-2.5 rounded-full border border-white/40 hidden sm:inline-block"
                  style={{ background: activeThemeEntry.swatch }}
                />
              )}
            </button>

            {isThemePickerOpen && (
              <div className="absolute right-0 mt-2 w-60 rounded-2xl bg-slate-900/95 backdrop-blur-xl border border-slate-700/80 shadow-2xl p-2 z-50 text-xs">
                <div className="px-2 py-1 flex items-center justify-between">
                  <span className="font-bold text-slate-400 text-[10px] uppercase tracking-wider">
                    Background Themes
                  </span>
                  <span
                    className={`text-[10px] font-black capitalize px-1.5 py-0.5 rounded-md border ${
                      currentTier === 'supreme'
                        ? 'badge-shimmer-supreme'
                        : currentTier === 'premium'
                          ? 'badge-shimmer-premium'
                          : 'border-transparent text-cyan-400'
                    }`}
                  >
                    {currentTier}
                  </span>
                </div>
                <div className="space-y-0.5 mt-1">
                  {coolThemes.map((t) => {
                    const isLocked = t.tierReq === 'supreme' ? currentTier !== 'supreme' : t.tierReq === 'premium' ? !isPremiumOrSupreme : false;
                    const isActive = activeTheme === t.id;

                    return (
                      <button
                        key={t.id}
                        onClick={() => {
                          if (isLocked) {
                            setIsThemePickerOpen(false);
                            onOpenPremium();
                            return;
                          }
                          if (onChangeTheme) {
                            onChangeTheme(t.id);
                          } else {
                            if (t.id === 'light' && isDarkMode) onToggleTheme();
                            if (t.id !== 'light' && !isDarkMode) onToggleTheme();
                          }
                          setIsThemePickerOpen(false);
                        }}
                        className={`w-full px-3 py-2 rounded-xl flex items-center justify-between transition-all cursor-pointer ${
                          isActive
                            ? 'bg-purple-600 text-white font-bold shadow-md'
                            : 'text-slate-300 hover:bg-slate-800/90'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="w-3.5 h-3.5 rounded-full border border-white/30 shrink-0" style={{ background: t.swatch }} />
                          <span>{t.name}</span>
                        </div>
                        {isLocked ? (
                          <span className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded border ${
                            t.tierReq === 'supreme'
                              ? 'badge-shimmer-supreme'
                              : 'badge-shimmer-premium'
                          }`}>
                            {t.tierReq === 'supreme' ? 'SUPREME' : 'VIP'}
                          </span>
                        ) : isActive ? (
                          <Check className="w-3.5 h-3.5 text-white shrink-0" />
                        ) : t.tierReq ? (
                          <span className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded ${
                            t.tierReq === 'supreme'
                              ? 'text-purple-300 bg-purple-500/15'
                              : 'text-amber-300 bg-amber-500/15'
                          }`}>
                            {t.tierReq === 'supreme' ? '✦' : '★'}
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Sound Effects Mute Toggle */}
          <button
            onClick={handleToggleMute}
            className={`p-1.5 xl:p-2 rounded-2xl border transition-all cursor-pointer shrink-0 ${
              isMuted
                ? 'bg-rose-500/20 text-rose-400 border-rose-500/40'
                : isDarkMode ? 'bg-slate-800 text-slate-400 border-slate-700 hover:text-white' : 'bg-slate-100 text-slate-600 border-slate-300'
            }`}
            title={isMuted ? 'Unmute Audio' : 'Mute SFX'}
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Compact Secondary Navigation Strip for Narrow Split-Windows (< 1024px) */}
      <nav
        className={`flex lg:hidden items-center gap-1 px-2.5 pb-2 pt-0.5 overflow-x-auto no-scrollbar border-t ${
          isDarkMode ? 'border-slate-800/70' : 'border-slate-200/80'
        }`}
      >
        <button
          onClick={() => onSelectTab('discover')}
          className={`px-2.5 py-1 rounded-xl text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer ${
            currentTab === 'discover'
              ? isDarkMode ? 'bg-blue-600 text-white' : 'bg-slate-900 text-white'
              : isDarkMode ? 'text-slate-400 hover:text-white bg-slate-800/60' : 'text-slate-600 bg-slate-100'
          }`}
        >
          <Gamepad2 className="w-3.5 h-3.5" />
          Discover
        </button>

        <button
          onClick={() => onSelectTab('leaderboard')}
          className={`px-2.5 py-1 rounded-xl text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer ${
            currentTab === 'leaderboard'
              ? 'bg-amber-500 text-slate-950'
              : isDarkMode ? 'text-amber-300 bg-amber-950/40' : 'text-amber-700 bg-amber-50'
          }`}
        >
          <Trophy className="w-3.5 h-3.5" />
          Ranks
        </button>

        {isInGame && (
          <button
            onClick={() => onSelectTab('play')}
            className={`px-2.5 py-1 rounded-xl text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer ${
              currentTab === 'play'
                ? 'bg-emerald-600 text-white'
                : isDarkMode ? 'text-slate-400 bg-slate-800/60' : 'text-slate-600 bg-slate-100'
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            In Game
          </button>
        )}

        <button
          onClick={() => onSelectTab('avatar')}
          className={`px-2.5 py-1 rounded-xl text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer ${
            currentTab === 'avatar'
              ? 'bg-purple-600 text-white'
              : isDarkMode ? 'text-slate-400 hover:text-white bg-slate-800/60' : 'text-slate-600 bg-slate-100'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          Avatar Shop
        </button>

        <button
          onClick={() => onSelectTab('studio')}
          className={`px-2.5 py-1 rounded-xl text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer ${
            currentTab === 'studio'
              ? 'bg-amber-600 text-white'
              : isDarkMode ? 'text-slate-400 hover:text-white bg-slate-800/60' : 'text-slate-600 bg-slate-100'
          }`}
        >
          <Wrench className="w-3.5 h-3.5" />
          Create
        </button>

        <button
          onClick={onOpenFriends}
          className={`px-2.5 py-1 rounded-xl text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer ${
            isDarkMode ? 'text-slate-400 hover:text-white bg-slate-800/60' : 'text-slate-600 bg-slate-100'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          Friends ({friendsCount})
        </button>

        <button
          onClick={onOpenNews}
          className={`px-2.5 py-1 rounded-xl text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer ${
            isDarkMode ? 'text-slate-400 hover:text-white bg-slate-800/60' : 'text-slate-600 bg-slate-100'
          }`}
        >
          <Newspaper className="w-3.5 h-3.5" />
          News
        </button>

        {onOpenTv && (
          <button
            onClick={onOpenTv}
            className={`px-2.5 py-1 rounded-xl text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer ${
              isPremiumOrSupreme
                ? 'text-rose-400 bg-rose-950/40'
                : isDarkMode
                  ? 'text-slate-400 hover:text-white bg-slate-800/60'
                  : 'text-slate-600 bg-slate-100'
            }`}
          >
            <Tv className="w-3.5 h-3.5" />
            TV
          </button>
        )}

        {onOpenGalacticGroups && (
          <button
            onClick={onOpenGalacticGroups}
            className={`px-2.5 py-1 rounded-xl text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer ${
              isDarkMode ? 'text-indigo-300 bg-indigo-950/50' : 'text-indigo-700 bg-indigo-50'
            }`}
          >
            <Rocket className="w-3.5 h-3.5" />
            Groups
          </button>
        )}

        {onOpenSpinWheel && (
          <button
            onClick={onOpenSpinWheel}
            className={`px-2.5 py-1 rounded-xl text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer ${
              isDarkMode ? 'text-fuchsia-300 bg-fuchsia-950/50' : 'text-fuchsia-700 bg-fuchsia-50'
            }`}
          >
            <Dices className="w-3.5 h-3.5" />
            Spin
          </button>
        )}
      </nav>
    </header>
  );
};
