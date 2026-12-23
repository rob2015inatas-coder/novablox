/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { Award, CheckCircle2, Lock, Sparkles, X, Crown, Gem, BarChart3, Clock, Timer, Flag, Trophy, Flame, Gamepad2 } from 'lucide-react';
import { AvatarConfig, MembershipTier, ProfileBadgeId } from '../types/game';
import { AchievementSnapshot, PROFILE_BADGES } from '../utils/profileBadges';
import { generateAvatarPortraitUrl } from '../utils/avatarPortrait';
import { getStreakTierInfo } from '../utils/loginStreak';
import { soundEngine } from '../audio/soundEngine';
import { GAME_BADGES_UPDATED_EVENT, loadGameBadgesStore } from '../utils/gameBadges';

interface BadgesModalProps {
  isOpen: boolean;
  onClose: () => void;
  avatarConfig: AvatarConfig;
  currentTier: MembershipTier;
  snapshot: AchievementSnapshot;
  totalPlaySeconds?: number;
  sessionSeconds?: number;
  loginStreak?: number;
  bestLoginStreak?: number;
  isDarkMode: boolean;
  onGoToAvatarShop?: () => void;
  onOpenExchange?: () => void;
}

function getBadgeProgress(
  id: ProfileBadgeId,
  snapshot: AchievementSnapshot
): { current: number; target: number; label: string } {
  switch (id) {
    case 'alpha_tester':
      return { current: 1, target: 1, label: '1 / 1 Pioneer' };
    case 'obby_king':
      return {
        current: Math.min(3, snapshot.checkpointsPassed),
        target: 3,
        label: `${Math.min(3, snapshot.checkpointsPassed)} / 3 Checkpoints`,
      };
    case 'top_tycoon':
      return {
        current: Math.min(500, snapshot.bloxCoins),
        target: 500,
        label: `${Math.min(500, snapshot.bloxCoins)} / 500 B$ (or 400 score)`,
      };
    case 'arena_champion':
      return {
        current: Math.min(3, snapshot.kills),
        target: 3,
        label: `${Math.min(3, snapshot.kills)} / 3 Eliminations`,
      };
    case 'fashion_icon':
      return {
        current: Math.min(4, snapshot.ownedItemsCount),
        target: 4,
        label: `${Math.min(4, snapshot.ownedItemsCount)} / 4 Shop Items`,
      };
    case 'social_star':
      return {
        current: Math.min(4, snapshot.friendsCount),
        target: 4,
        label: `${Math.min(4, snapshot.friendsCount)} / 4 Friends`,
      };
    case 'world_architect':
      return {
        current: Math.min(1, snapshot.customWorldsCount),
        target: 1,
        label: `${Math.min(1, snapshot.customWorldsCount)} / 1 Studio World`,
      };
    case 'vip_legend':
      return {
        current: snapshot.tier !== 'standard' ? 1 : 0,
        target: 1,
        label: snapshot.tier !== 'standard' ? 'VIP Active' : 'Requires Premium or Supreme',
      };
  }
}

export const BadgesModal: React.FC<BadgesModalProps> = ({
  isOpen,
  onClose,
  avatarConfig,
  currentTier,
  snapshot,
  totalPlaySeconds = 0,
  sessionSeconds = 0,
  loginStreak = 1,
  bestLoginStreak = 1,
  isDarkMode,
  onGoToAvatarShop,
  onOpenExchange,
}) => {
  const [filter, setFilter] = useState<'all' | 'earned' | 'locked'>('all');
  const [gameBadgeStore, setGameBadgeStore] = useState(() => loadGameBadgesStore());

  useEffect(() => {
    const syncGameBadges = () => setGameBadgeStore(loadGameBadgesStore());
    syncGameBadges();
    window.addEventListener(GAME_BADGES_UPDATED_EVENT, syncGameBadges);
    return () => window.removeEventListener(GAME_BADGES_UPDATED_EVENT, syncGameBadges);
  }, [isOpen]);

  if (!isOpen) return null;

  const totalMinutesPlayed = Math.floor(totalPlaySeconds / 60);
  const currentSessionMin = Math.floor(sessionSeconds / 60);
  const currentSessionRemSec = sessionSeconds % 60;
  const formattedSession = `${currentSessionMin}m ${currentSessionRemSec < 10 ? '0' : ''}${currentSessionRemSec}s`;
  const effectiveBestStreak = Math.max(bestLoginStreak, loginStreak);
  const streakTier = getStreakTierInfo(loginStreak);
  const streakProgressPct = Math.min(100, Math.round((loginStreak / streakTier.nextMilestone) * 100));

  const earnedSet = new Set<ProfileBadgeId>(avatarConfig.badges || []);
  const earnedCount = PROFILE_BADGES.filter((b) => earnedSet.has(b.id)).length;
  const totalCount = PROFILE_BADGES.length;
  const completionPct = Math.round((earnedCount / totalCount) * 100);
  const portraitUrl = generateAvatarPortraitUrl(avatarConfig, 96);

  const visibleBadges = PROFILE_BADGES.filter((badge) => {
    const isUnlocked = earnedSet.has(badge.id);
    if (filter === 'earned') return isUnlocked;
    if (filter === 'locked') return !isUnlocked;
    return true;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 animate-in fade-in duration-150">
      <div
        className={`w-full max-w-2xl rounded-3xl border shadow-2xl overflow-hidden flex flex-col max-h-[88vh] ${
          isDarkMode
            ? 'bg-slate-900 border-slate-800 text-slate-100'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        {/* Header Banner */}
        <div
          className={`p-5 border-b flex items-center justify-between gap-4 ${
            isDarkMode
              ? 'border-slate-800 bg-gradient-to-r from-amber-950/50 via-slate-900 to-indigo-950/40'
              : 'border-slate-200 bg-gradient-to-r from-amber-50 via-white to-indigo-50'
          }`}
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <img
              src={portraitUrl}
              alt={avatarConfig.name}
              className="w-14 h-14 rounded-2xl object-cover border-2 border-amber-400/60 shadow-lg shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <Award className="w-5 h-5 text-amber-400 shrink-0" />
                <h2 className="font-black text-lg tracking-tight">My Profile Badges</h2>
                {currentTier === 'supreme' ? (
                  <span className="badge-shimmer-supreme inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[10px] font-black">
                    <Gem className="w-3 h-3" /> SUPREME
                  </span>
                ) : currentTier === 'premium' ? (
                  <span className="badge-shimmer-premium inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[10px] font-black">
                    <Crown className="w-3 h-3" /> PREMIUM
                  </span>
                ) : null}
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                {avatarConfig.name} &bull; {earnedCount} of {totalCount} badges unlocked ({completionPct}%)
              </p>
              <div className="mt-2 w-60 max-w-full h-2 rounded-full bg-slate-800/80 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-amber-400 to-cyan-400 transition-all duration-300"
                  style={{ width: `${completionPct}%` }}
                />
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
            aria-label="Close badges showcase"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filter Bar */}
        <div
          className={`px-5 py-3 border-b flex flex-wrap items-center justify-between gap-2 ${
            isDarkMode ? 'border-slate-800 bg-slate-950/40' : 'border-slate-100 bg-slate-50'
          }`}
        >
          <div className="flex items-center gap-1.5">
            {(
              [
                { id: 'all', label: `All (${totalCount})` },
                { id: 'earned', label: `Earned (${earnedCount})` },
                { id: 'locked', label: `Locked (${totalCount - earnedCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setFilter(tab.id);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                  filter === tab.id
                    ? 'bg-amber-500 text-slate-950 shadow-sm'
                    : isDarkMode
                      ? 'text-slate-400 hover:bg-slate-800 hover:text-white'
                      : 'text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {onGoToAvatarShop && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onClose();
                onGoToAvatarShop();
              }}
              className="px-3 py-1.5 rounded-xl bg-purple-600/20 hover:bg-purple-600/30 border border-purple-500/40 text-purple-300 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Customize Profile</span>
            </button>
          )}
        </div>

        {/* Statistics & Badge Cards Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Statistics Section */}
          <div
            className={`p-4 rounded-2xl border ${
              isDarkMode
                ? 'bg-slate-950/70 border-slate-800'
                : 'bg-slate-50 border-slate-200'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-cyan-400" />
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
                  Statistics
                </h3>
              </div>
              <span className="text-[11px] font-mono font-bold text-emerald-400 flex items-center gap-1">
                <Timer className="w-3.5 h-3.5" />
                Session Live: {formattedSession}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div
                className={`p-3 rounded-xl border ${
                  isDarkMode ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200'
                }`}
              >
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400">
                  <Clock className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Total Playtime</span>
                </div>
                <div className="text-lg font-black font-mono text-cyan-400 mt-1">
                  {totalMinutesPlayed} {totalMinutesPlayed === 1 ? 'min' : 'mins'}
                </div>
                <div className="text-[10px] text-slate-500 font-semibold">
                  {totalPlaySeconds % 60}s toward next min
                </div>
              </div>

              <div
                className={`p-3 rounded-xl border ${
                  isDarkMode ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200'
                }`}
              >
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400">
                  <Timer className="w-3.5 h-3.5 text-emerald-400" />
                  <span>This Session</span>
                </div>
                <div className="text-lg font-black font-mono text-emerald-400 mt-1">
                  {formattedSession}
                </div>
                <div className="text-[10px] text-slate-500 font-semibold">
                  Active timer running
                </div>
              </div>

              <div
                className={`p-3 rounded-xl border ${
                  isDarkMode ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200'
                }`}
              >
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400">
                  <Flag className="w-3.5 h-3.5 text-amber-400" />
                  <span>Checkpoints</span>
                </div>
                <div className="text-lg font-black font-mono text-amber-400 mt-1">
                  {snapshot.checkpointsPassed}
                </div>
                <div className="text-[10px] text-slate-500 font-semibold">
                  {snapshot.kills} Arena KOs
                </div>
              </div>

              <div
                className={`p-3 rounded-xl border ${
                  isDarkMode ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between gap-1 text-[11px] font-bold text-slate-400">
                  <span className="flex items-center gap-1.5">
                    <Trophy className="w-3.5 h-3.5 text-purple-400" />
                    <span>Available PTS</span>
                  </span>
                </div>
                <div className="text-lg font-black font-mono text-purple-400 mt-1">
                  {snapshot.score.toLocaleString()}
                </div>
                <div className="flex items-center justify-between gap-1 mt-0.5">
                  <span className="text-[10px] text-slate-500 font-semibold">
                    {snapshot.ownedItemsCount} Shop Items
                  </span>
                  {onOpenExchange && (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        onClose();
                        onOpenExchange();
                      }}
                      className="text-[10px] font-black text-amber-400 hover:text-amber-300 cursor-pointer"
                    >
                      0.5x → B$
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Daily Login Streak Card with High-Streak Visual Bonus Indicator */}
            <div
              className={`mt-2.5 p-3.5 rounded-xl border transition-all ${
                loginStreak >= 14
                  ? isDarkMode
                    ? 'bg-gradient-to-r from-purple-950/70 via-amber-950/40 to-rose-950/60 border-amber-400/60 shadow-lg shadow-amber-500/15'
                    : 'bg-gradient-to-r from-purple-50 via-amber-50 to-rose-50 border-amber-400 shadow-md shadow-amber-500/10'
                  : loginStreak >= 7
                    ? isDarkMode
                      ? 'bg-gradient-to-r from-orange-950/70 via-rose-950/50 to-slate-900 border-orange-400/60 shadow-lg shadow-orange-500/15'
                      : 'bg-gradient-to-r from-orange-50 via-rose-50 to-amber-50 border-orange-400 shadow-md shadow-orange-500/10'
                    : loginStreak >= 3
                      ? isDarkMode
                        ? 'bg-gradient-to-r from-amber-950/60 via-orange-950/40 to-slate-900 border-amber-500/50 shadow-md shadow-amber-500/10'
                        : 'bg-gradient-to-r from-amber-50 via-orange-50 to-yellow-50 border-amber-300 shadow-sm'
                      : isDarkMode
                        ? 'bg-slate-900/90 border-slate-800'
                        : 'bg-white border-slate-200'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center border shrink-0 relative ${
                      loginStreak >= 14
                        ? 'bg-gradient-to-br from-purple-500/30 to-amber-500/30 border-amber-400/70 text-amber-300'
                        : loginStreak >= 7
                          ? 'bg-gradient-to-br from-orange-500/30 to-rose-500/30 border-orange-400/70 text-orange-400'
                          : loginStreak >= 3
                            ? 'bg-amber-500/20 border-amber-400/60 text-amber-400'
                            : isDarkMode
                              ? 'bg-slate-800 border-slate-700 text-slate-400'
                              : 'bg-slate-100 border-slate-200 text-slate-500'
                    }`}
                  >
                    <Flame className={`w-5 h-5 ${streakTier.isHighStreak ? 'animate-pulse fill-current' : ''}`} />
                    {streakTier.isHighStreak && (
                      <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-amber-400 border-2 border-slate-900" />
                    )}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">
                        Daily Login Streak
                      </span>
                      <span
                        className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded-md ${
                          streakTier.isHighStreak
                            ? isDarkMode
                              ? 'bg-amber-500/20 text-amber-300 border border-amber-400/40'
                              : 'bg-amber-500/15 text-amber-800 border border-amber-400/60'
                            : isDarkMode
                              ? 'bg-slate-800 text-slate-400'
                              : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {streakTier.tierName}
                      </span>
                    </div>
                    <div className="flex items-baseline gap-2 mt-0.5">
                      <span
                        className={`text-xl font-black font-mono ${
                          loginStreak >= 14
                            ? isDarkMode ? 'text-amber-300' : 'text-amber-700'
                            : loginStreak >= 7
                              ? isDarkMode ? 'text-orange-400' : 'text-orange-600'
                              : loginStreak >= 3
                                ? isDarkMode ? 'text-amber-400' : 'text-amber-700'
                                : isDarkMode
                                  ? 'text-slate-100'
                                  : 'text-slate-900'
                        }`}
                      >
                        {loginStreak} {loginStreak === 1 ? 'Day' : 'Days'}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-500">
                        Best: {effectiveBestStreak} {effectiveBestStreak === 1 ? 'day' : 'days'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* High-Streak Visual Bonus Indicator */}
                <div className="flex flex-col items-start sm:items-end gap-1.5">
                  <div
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-black border ${
                      loginStreak >= 14
                        ? isDarkMode
                          ? 'bg-gradient-to-r from-purple-500/30 to-amber-500/30 border-amber-400/70 text-amber-200 shadow-sm shadow-amber-500/20'
                          : 'bg-gradient-to-r from-purple-100 to-amber-100 border-amber-400 text-amber-900 shadow-sm shadow-amber-500/10'
                        : loginStreak >= 7
                          ? isDarkMode
                            ? 'bg-gradient-to-r from-orange-500/25 to-rose-500/25 border-orange-400/60 text-orange-200 shadow-sm shadow-orange-500/20'
                            : 'bg-gradient-to-r from-orange-100 to-rose-100 border-orange-400 text-orange-900 shadow-sm shadow-orange-500/10'
                          : loginStreak >= 3
                            ? isDarkMode
                              ? 'bg-amber-500/20 border-amber-400/60 text-amber-300'
                              : 'bg-amber-100 border-amber-400 text-amber-900'
                            : isDarkMode
                              ? 'bg-slate-800/80 border-slate-700 text-slate-400'
                              : 'bg-slate-100 border-slate-200 text-slate-600'
                    }`}
                  >
                    <Sparkles
                      className={`w-3.5 h-3.5 ${
                        streakTier.isHighStreak
                          ? isDarkMode ? 'text-amber-300 animate-spin' : 'text-amber-600 animate-spin'
                          : 'text-slate-400'
                      }`}
                      style={streakTier.isHighStreak ? { animationDuration: '6s' } : undefined}
                    />
                    <span>{streakTier.bonusBadgeLabel}</span>
                  </div>

                  <div className="w-40 max-w-full flex items-center gap-2">
                    <div
                      className={`flex-1 h-1.5 rounded-full overflow-hidden ${
                        isDarkMode ? 'bg-slate-800' : 'bg-slate-200'
                      }`}
                    >
                      <div
                        className={`h-full transition-all duration-300 ${
                          loginStreak >= 14
                            ? 'bg-gradient-to-r from-purple-400 via-amber-400 to-rose-400'
                            : loginStreak >= 7
                              ? 'bg-gradient-to-r from-orange-400 to-rose-400'
                              : streakTier.isHighStreak
                                ? 'bg-gradient-to-r from-amber-400 to-orange-400'
                                : 'bg-cyan-400'
                        }`}
                        style={{ width: `${streakProgressPct}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-mono font-bold text-slate-400 shrink-0">
                      {loginStreak}/{streakTier.nextMilestone}d
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {visibleBadges.length === 0 ? (
            <div className="text-center py-14 text-slate-400 text-sm">
              No badges match this filter yet. Play games, earn coins, and customize your avatar!
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {visibleBadges.map((badge) => {
                const isUnlocked = earnedSet.has(badge.id);
                const progress = getBadgeProgress(badge.id, snapshot);
                const pct = Math.min(100, Math.round((progress.current / progress.target) * 100));

                return (
                  <div
                    key={badge.id}
                    className={`p-4 rounded-2xl border transition-all flex flex-col justify-between gap-3 ${
                      isUnlocked
                        ? `bg-gradient-to-br ${badge.gradient} ${badge.borderColor} shadow-lg`
                        : isDarkMode
                          ? 'bg-slate-950/60 border-slate-800 opacity-80'
                          : 'bg-slate-50 border-slate-200 opacity-85'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shrink-0 border ${
                          isUnlocked
                            ? `${badge.borderColor} bg-black/25`
                            : 'border-slate-700 bg-slate-800/70 grayscale'
                        }`}
                      >
                        {badge.icon}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <h3
                            className={`font-black text-sm truncate ${
                              isUnlocked
                                ? badge.textColor
                                : isDarkMode
                                  ? 'text-slate-300'
                                  : 'text-slate-700'
                            }`}
                          >
                            {badge.name}
                          </h3>
                          <span
                            className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider shrink-0 ${
                              badge.rarity === 'Mythic'
                                ? 'bg-purple-500/25 text-purple-300 border border-purple-500/40'
                                : badge.rarity === 'Epic'
                                  ? 'bg-amber-500/25 text-amber-300 border border-amber-500/40'
                                  : badge.rarity === 'Rare'
                                    ? 'bg-cyan-500/25 text-cyan-300 border border-cyan-500/40'
                                    : 'bg-slate-700/60 text-slate-300'
                            }`}
                          >
                            {badge.rarity}
                          </span>
                        </div>

                        <p
                          className={`text-xs mt-1 leading-relaxed ${
                            isDarkMode ? 'text-slate-300/90' : 'text-slate-600'
                          }`}
                        >
                          {badge.description}
                        </p>
                      </div>
                    </div>

                    {isUnlocked ? (
                      <div className="flex items-center justify-between text-[11px] font-bold text-emerald-400 pt-2 border-t border-white/10">
                        <span className="inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Unlocked & Displayed on Profile
                        </span>
                      </div>
                    ) : (
                      <div className="pt-2 border-t border-slate-800/50 space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] font-bold">
                          <span className="inline-flex items-center gap-1 text-slate-400">
                            <Lock className="w-3 h-3" />
                            {badge.requirementText}
                          </span>
                          <span className="text-amber-400">{progress.label}</span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className="h-full bg-amber-400 transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Earned Per-Game Badges Section */}
          <div className="pt-4 border-t border-slate-800/70 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Gamepad2 className="w-4 h-4 text-emerald-400" />
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
                  Game Badges Earned
                </h3>
              </div>
              <span className="text-[11px] font-black text-emerald-400">
                {gameBadgeStore.earnedIds.length} Collected
              </span>
            </div>

            {gameBadgeStore.earnedIds.length === 0 ? (
              <div
                className={`p-4 rounded-2xl border text-center text-xs text-slate-400 ${
                  isDarkMode ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'
                }`}
              >
                Play any game to earn its Welcome, B$, Climb, and Mastery badges! Check the Badges tab on any game page.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {gameBadgeStore.earnedIds
                  .map((id) => gameBadgeStore.earnedMeta[id])
                  .filter(Boolean)
                  .reverse()
                  .map((gb) => (
                    <div
                      key={gb.id}
                      className={`p-3 rounded-2xl border flex items-center gap-3 ${
                        isDarkMode
                          ? 'bg-emerald-950/20 border-emerald-500/35'
                          : 'bg-emerald-50 border-emerald-200'
                      }`}
                    >
                      <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-xl shrink-0">
                        {gb.icon}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <h4 className="font-black text-xs truncate">{gb.name}</h4>
                          <span className="text-[9px] font-black uppercase px-1.5 py-0.2 rounded bg-black/25 text-emerald-300 shrink-0">
                            {gb.rarity}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-400 truncate mt-0.5">{gb.worldTitle}</p>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
