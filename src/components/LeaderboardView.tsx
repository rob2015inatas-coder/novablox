/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useState } from 'react';
import {
  Trophy,
  Crown,
  Gem,
  RefreshCw,
  Clock,
  LogIn,
  LogOut,
  Coins,
  Medal,
  Users,
} from 'lucide-react';
import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { AvatarConfig, MembershipTier } from '../types/game';
import { auth } from '../firebase';
import { soundEngine } from '../audio/soundEngine';
import {
  DailyLeaderboardEntry,
  fetchDailyLeaderboard,
  formatCountdownToMidnight,
  getLeaderboardDateKey,
  getMsUntilMidnight,
  syncMyDailyLeaderboardScore,
} from '../utils/dailyLeaderboard';

interface LeaderboardViewProps {
  dailyEarnedB: number;
  avatarConfig: AvatarConfig;
  currentTier: MembershipTier;
  isDarkMode: boolean;
  onSyncEarnedFromCloud?: (cloudEarned: number) => void;
}

export const LeaderboardView: React.FC<LeaderboardViewProps> = ({
  dailyEarnedB,
  avatarConfig,
  currentTier,
  isDarkMode,
  onSyncEarnedFromCloud,
}) => {
  const [dateKey, setDateKey] = useState(() => getLeaderboardDateKey());
  const [midnightCountdown, setMidnightCountdown] = useState(() =>
    formatCountdownToMidnight(getMsUntilMidnight())
  );
  const [authUser, setAuthUser] = useState<User | null>(auth.currentUser);
  const [authReady, setAuthReady] = useState(false);
  const [entries, setEntries] = useState<DailyLeaderboardEntry[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setAuthUser(u);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Midnight rollover ticker
  useEffect(() => {
    const timer = window.setInterval(() => {
      const nowKey = getLeaderboardDateKey();
      if (nowKey !== dateKey) {
        setDateKey(nowKey);
      }
      setMidnightCountdown(formatCountdownToMidnight(getMsUntilMidnight()));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [dateKey]);

  const loadRankings = useCallback(
    async (pushMyScoreFirst: boolean) => {
      if (!auth.currentUser) return;
      setIsLoading(true);
      setErrorMsg(null);
      try {
        if (pushMyScoreFirst && auth.currentUser.emailVerified) {
          setIsSyncing(true);
          const mergedEarned = await syncMyDailyLeaderboardScore({
            dateKey,
            earnedToday: dailyEarnedB,
            avatarConfig,
            currentTier,
          });
          if (mergedEarned > dailyEarnedB && onSyncEarnedFromCloud) {
            onSyncEarnedFromCloud(mergedEarned);
          }
          setIsSyncing(false);
        }

        const rows = await fetchDailyLeaderboard(dateKey);
        setEntries(rows);
        setLastSyncedAt(Date.now());
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to load daily rankings right now.';
        setErrorMsg(
          msg.toLowerCase().includes('quota')
            ? 'Daily database quota reached. Resets at midnight Pacific.'
            : 'Could not sync the global leaderboard right now. Please try refreshing.'
        );
      } finally {
        setIsLoading(false);
        setIsSyncing(false);
      }
    },
    [dateKey, dailyEarnedB, avatarConfig, currentTier, onSyncEarnedFromCloud]
  );

  useEffect(() => {
    if (!authReady || !authUser) {
      setEntries([]);
      return;
    }
    void loadRankings(true);
  }, [authReady, authUser?.uid, dateKey]);

  const handleGoogleSignIn = async () => {
    soundEngine.playClick();
    setErrorMsg(null);
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        setErrorMsg('Google sign-in was blocked or cancelled. Please allow popups and try again.');
      }
    }
  };

  const handleSignOut = async () => {
    soundEngine.playClick();
    try {
      await signOut(auth);
      setEntries([]);
    } catch {
      // Ignore sign-out errors
    }
  };

  const myRankIndex = authUser ? entries.findIndex((e) => e.userId === authUser.uid) : -1;
  const myRank = myRankIndex >= 0 ? myRankIndex + 1 : null;
  const topThree = entries.slice(0, 3);

  const formatB = (n: number) =>
    Number.isInteger(n) ? n.toLocaleString() : n.toLocaleString(undefined, { maximumFractionDigits: 1 });

  return (
    <div
      className={`h-full w-full overflow-y-auto px-4 sm:px-6 lg:px-8 py-6 ${
        isDarkMode ? 'text-slate-100' : 'text-slate-900'
      }`}
    >
      <div className="max-w-5xl mx-auto space-y-6 pb-10">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-800/40 pb-5">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-400">
              <Trophy className="w-4 h-4" />
              <span>Global Daily Rankings</span>
              <span aria-hidden="true">·</span>
              <span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>{dateKey}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              Most B$ Earned Today
            </h1>
            <p className={`text-xs sm:text-sm ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
              Counts every B$ you earn today from games, quests, exchanges, spins, and sales. Spending never lowers your score.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold ${
                isDarkMode
                  ? 'bg-slate-900/70 border-slate-800 text-slate-300'
                  : 'bg-slate-100 border-slate-200 text-slate-700'
              }`}
            >
              <Clock className="w-3.5 h-3.5 text-emerald-400" />
              <span>Resets in</span>
              <span className="font-mono text-emerald-400">{midnightCountdown}</span>
            </div>

            {authUser && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  void loadRankings(true);
                }}
                disabled={isLoading || isSyncing}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-colors cursor-pointer disabled:opacity-60 ${
                  isDarkMode
                    ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-white'
                    : 'bg-white hover:bg-slate-100 border-slate-300 text-slate-800'
                }`}
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoading || isSyncing ? 'animate-spin' : ''}`} />
                <span>Sync &amp; Refresh</span>
              </button>
            )}
          </div>
        </div>

        {/* Player's Personal Today Summary */}
        <div
          className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${
            isDarkMode
              ? 'bg-gradient-to-r from-amber-950/30 via-slate-900 to-slate-900 border-amber-500/35'
              : 'bg-gradient-to-r from-amber-50 via-white to-white border-amber-300'
          }`}
        >
          <div className="flex items-center gap-4">
            <div
              className="w-12 h-12 rounded-2xl flex items-center justify-center border-2 border-white/20 shadow-md shrink-0"
              style={{ backgroundColor: avatarConfig.torsoColor || '#2563eb' }}
            >
              <div
                className="w-6 h-6 rounded-md shadow-inner"
                style={{ backgroundColor: avatarConfig.skinColor || '#f1c27d' }}
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-black text-base">{avatarConfig.name || 'Player'}</span>
                {currentTier === 'supreme' && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-black uppercase badge-shimmer-supreme text-white">
                    <Gem className="w-2.5 h-2.5" /> Supreme
                  </span>
                )}
                {currentTier === 'premium' && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-black uppercase badge-shimmer-premium text-slate-950">
                    <Crown className="w-2.5 h-2.5" /> Premium
                  </span>
                )}
              </div>
              <div className={`text-xs mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                {authUser ? (
                  <span>
                    Signed in as {authUser.displayName || authUser.email}
                    {myRank ? ` · Global Rank #${myRank}` : ' · Syncing into Top 50'}
                  </span>
                ) : (
                  <span>Sign in with Google to publish your daily score to the global board</span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Your B$ Earned Today
              </div>
              <div className="text-2xl font-black text-amber-400 flex items-center justify-end gap-1.5">
                <Coins className="w-5 h-5" />
                {formatB(dailyEarnedB)} B$
              </div>
            </div>

            {authUser ? (
              <button
                type="button"
                onClick={handleSignOut}
                title="Sign out of Google leaderboard account"
                className={`p-2.5 rounded-xl border transition-colors cursor-pointer ${
                  isDarkMode
                    ? 'border-slate-700 hover:bg-slate-800 text-slate-400 hover:text-white'
                    : 'border-slate-300 hover:bg-slate-100 text-slate-600'
                }`}
              >
                <LogOut className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleGoogleSignIn}
                className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center gap-2 shadow-md cursor-pointer transition-colors"
              >
                <LogIn className="w-4 h-4" />
                <span>Sign in with Google</span>
              </button>
            )}
          </div>
        </div>

        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/35 text-rose-300 text-xs font-semibold">
            {errorMsg}
          </div>
        )}

        {/* Rankings Area */}
        {!authReady ? (
          <div className="py-12 text-center text-sm text-slate-400">Checking leaderboard connection...</div>
        ) : !authUser ? (
          <div
            className={`rounded-2xl border p-10 text-center space-y-4 ${
              isDarkMode ? 'bg-slate-900/50 border-slate-800' : 'bg-slate-50 border-slate-200'
            }`}
          >
            <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-500/15 text-amber-400 flex items-center justify-center">
              <Users className="w-7 h-7" />
            </div>
            <div className="max-w-md mx-auto space-y-1.5">
              <h2 className="text-lg font-black">Join Today&apos;s Global Leaderboard</h2>
              <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                Your local total of <strong className="text-amber-400">{formatB(dailyEarnedB)} B$</strong> earned today is saved and ready. Sign in with Google to view live rankings and compete with every NovaBlox player today.
              </p>
            </div>
            <button
              type="button"
              onClick={handleGoogleSignIn}
              className="px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs inline-flex items-center gap-2 shadow-lg cursor-pointer transition-colors"
            >
              <LogIn className="w-4 h-4" />
              <span>Sign in with Google</span>
            </button>
          </div>
        ) : isLoading && entries.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-400">Loading global rankings for {dateKey}...</div>
        ) : entries.length === 0 ? (
          <div
            className={`rounded-2xl border p-10 text-center space-y-2 ${
              isDarkMode ? 'bg-slate-900/50 border-slate-800' : 'bg-slate-50 border-slate-200'
            }`}
          >
            <Trophy className="w-10 h-10 mx-auto text-amber-400 opacity-70" />
            <h2 className="font-black text-base">No scores recorded yet today</h2>
            <p className="text-xs text-slate-400">
              Earn B$ in any game, quest, or exchange and click Sync &amp; Refresh to claim #1!
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Top 3 Podium */}
            {topThree.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {topThree.map((entry, idx) => {
                  const isMe = entry.userId === authUser.uid;
                  const accent =
                    idx === 0
                      ? isDarkMode
                        ? 'border-amber-400/70 bg-amber-950/25'
                        : 'border-amber-400 bg-amber-50'
                      : idx === 1
                        ? isDarkMode
                          ? 'border-slate-400/60 bg-slate-800/50'
                          : 'border-slate-300 bg-slate-100'
                        : isDarkMode
                          ? 'border-orange-500/60 bg-orange-950/20'
                          : 'border-orange-300 bg-orange-50';
                  const medalColor = idx === 0 ? 'text-amber-400' : idx === 1 ? 'text-slate-300' : 'text-orange-400';

                  return (
                    <div
                      key={entry.userId}
                      className={`rounded-2xl border p-4 flex flex-col items-center text-center space-y-2 ${accent}`}
                    >
                      <div className={`flex items-center gap-1 text-xs font-black ${medalColor}`}>
                        <Medal className="w-4 h-4" />
                        <span>#{idx + 1} Today</span>
                      </div>

                      <div
                        className="w-12 h-12 rounded-2xl flex items-center justify-center border border-white/20 shadow"
                        style={{ backgroundColor: entry.avatarTorsoColor }}
                      >
                        <div
                          className="w-6 h-6 rounded-md"
                          style={{ backgroundColor: entry.avatarSkinColor }}
                        />
                      </div>

                      <div className="min-w-0 w-full">
                        <div className="font-black text-sm truncate">
                          {entry.displayName} {isMe ? '(You)' : ''}
                        </div>
                        <div className="mt-0.5 flex items-center justify-center gap-1">
                          {entry.membershipTier === 'supreme' && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase badge-shimmer-supreme text-white">
                              Supreme
                            </span>
                          )}
                          {entry.membershipTier === 'premium' && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase badge-shimmer-premium text-slate-950">
                              Premium
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="text-lg font-black text-amber-400">
                        {formatB(entry.earnedToday)} B$
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Full Leaderboard Table */}
            <div
              className={`rounded-2xl border overflow-hidden ${
                isDarkMode ? 'border-slate-800 bg-slate-900/50' : 'border-slate-200 bg-white'
              }`}
            >
              <div
                className={`px-4 py-3 border-b flex items-center justify-between text-xs font-bold ${
                  isDarkMode ? 'border-slate-800 text-slate-400' : 'border-slate-200 text-slate-500'
                }`}
              >
                <span>Top {entries.length} Daily Earners</span>
                {lastSyncedAt && (
                  <span>Updated {new Date(lastSyncedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                )}
              </div>

              <div className="divide-y divide-slate-800/40">
                {entries.map((entry, idx) => {
                  const isMe = entry.userId === authUser.uid;
                  return (
                    <div
                      key={entry.userId}
                      className={`px-4 py-3 flex items-center justify-between gap-3 ${
                        isMe
                          ? isDarkMode
                            ? 'bg-amber-500/10'
                            : 'bg-amber-50'
                          : ''
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-7 text-center text-sm font-black shrink-0 ${
                            idx === 0
                              ? 'text-amber-400'
                              : idx === 1
                                ? 'text-slate-300'
                                : idx === 2
                                  ? 'text-orange-400'
                                  : 'text-slate-500'
                          }`}
                        >
                          #{idx + 1}
                        </span>

                        <div
                          className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border border-white/15"
                          style={{ backgroundColor: entry.avatarTorsoColor }}
                        >
                          <div
                            className="w-4 h-4 rounded-sm"
                            style={{ backgroundColor: entry.avatarSkinColor }}
                          />
                        </div>

                        <div className="min-w-0 flex items-center gap-2">
                          <span className="font-bold text-sm truncate">
                            {entry.displayName}
                          </span>
                          {isMe && (
                            <span className="text-[10px] font-black text-emerald-400 shrink-0">
                              You
                            </span>
                          )}
                          {entry.membershipTier === 'supreme' && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase badge-shimmer-supreme text-white shrink-0">
                              Supreme
                            </span>
                          )}
                          {entry.membershipTier === 'premium' && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase badge-shimmer-premium text-slate-950 shrink-0">
                              Premium
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="font-black text-sm text-amber-400 shrink-0">
                        {formatB(entry.earnedToday)} B$
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
