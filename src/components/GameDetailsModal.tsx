/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Play, 
  ThumbsUp, 
  Users, 
  X, 
  Sparkles, 
  Shield, 
  Coins, 
  Clock, 
  Trophy, 
  CheckCircle2, 
  ShoppingBag, 
  Server, 
  Info,
  Zap,
  Wrench,
  Check,
  Lock,
  Trash2,
  Crown,
  Gem,
  AlertTriangle,
  Award
} from 'lucide-react';
import { GameWorld, GamePass, MembershipTier } from '../types/game';
import { soundEngine } from '../audio/soundEngine';
import {
  GAME_BADGES_UPDATED_EVENT,
  getBadgeProgressValue,
  getBadgesForWorld,
  getWorldProgress,
  loadGameBadgesStore,
} from '../utils/gameBadges';
import confetti from 'canvas-confetti';

interface GameDetailsModalProps {
  world: GameWorld | null;
  isOpen: boolean;
  onClose: () => void;
  onPlay: (world: GameWorld) => void;
  onEditInStudio: (world: GameWorld) => void;
  bloxCoins: number;
  ownedPasses: string[];
  onBuyPass: (pass: GamePass) => void;
  isDarkMode: boolean;
  currentTier: MembershipTier;
  unlockedPaidWorlds: string[];
  onUnlockPaidWorld: (worldId: string, cost: number) => void;
  onDeleteWorld?: (worldId: string) => void;
  onOpenPremiumModal: () => void;
  onOpenServerBrowser?: (world: GameWorld) => void;
}

export const GameDetailsModal: React.FC<GameDetailsModalProps> = ({
  world,
  isOpen,
  onClose,
  onPlay,
  onEditInStudio,
  bloxCoins,
  ownedPasses,
  onBuyPass,
  isDarkMode,
  currentTier,
  unlockedPaidWorlds,
  onUnlockPaidWorld,
  onDeleteWorld,
  onOpenPremiumModal,
  onOpenServerBrowser,
}) => {
  const [activeTab, setActiveTab] = useState<'about' | 'store' | 'badges' | 'servers'>('about');
  const [purchaseNotice, setPurchaseNotice] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<boolean>(false);
  const [badgeStore, setBadgeStore] = useState(() => loadGameBadgesStore());

  useEffect(() => {
    setActiveTab('about');
    setPurchaseNotice(null);
    setShowDeleteConfirm(false);
    setBadgeStore(loadGameBadgesStore());
  }, [world?.id]);

  useEffect(() => {
    const syncBadges = () => setBadgeStore(loadGameBadgesStore());
    window.addEventListener(GAME_BADGES_UPDATED_EVENT, syncBadges);
    return () => window.removeEventListener(GAME_BADGES_UPDATED_EVENT, syncBadges);
  }, []);

  if (!isOpen || !world) return null;

  const passes = world.gamePasses || [];
  const gameBadges = getBadgesForWorld(world);
  const worldProgress = getWorldProgress(badgeStore, world.id);
  const earnedGameBadgesCount = gameBadges.filter((b) => badgeStore.earnedIds.includes(b.id)).length;
  const isPaidAccess = world.accessType === 'paid';
  const accessPrice = world.accessPrice || 100;
  const isPaidUnlocked = !isPaidAccess || unlockedPaidWorlds.includes(world.id);

  const isUserCreated = Boolean(world.isCustom || world.author === 'You' || world.author === 'Player_1');

  const isPremiumLocked = world.accessType === 'premium_only' && currentTier === 'standard';
  const isSupremeLocked = world.accessType === 'supreme_only' && currentTier !== 'supreme';
  const isAccessBlocked = !isPaidUnlocked || isPremiumLocked || isSupremeLocked;

  const handleBuy = (pass: GamePass) => {
    if (ownedPasses.includes(pass.id) && pass.isPermanent) {
      return;
    }
    if (bloxCoins < pass.price) {
      soundEngine.playOof();
      setPurchaseNotice(`Need ${pass.price - bloxCoins} more B$! Claim your Daily Login Bonus or finish Daily Quests!`);
      setTimeout(() => setPurchaseNotice(null), 3500);
      return;
    }
    soundEngine.playCoin();
    confetti({
      particleCount: 60,
      spread: 60,
      origin: { y: 0.6 },
    });
    onBuyPass(pass);
    setPurchaseNotice(`Unlocked ${pass.name}! 🎉`);
    setTimeout(() => setPurchaseNotice(null), 3000);
  };

  const handleUnlockPaid = () => {
    if (bloxCoins < accessPrice) {
      soundEngine.playOof();
      setPurchaseNotice(`Need ${accessPrice - bloxCoins} more B$ to unlock Paid Access!`);
      setTimeout(() => setPurchaseNotice(null), 3500);
      return;
    }
    soundEngine.playLevelUp();
    onUnlockPaidWorld(world.id, accessPrice);
    confetti({ particleCount: 90, spread: 80 });
    setPurchaseNotice(`Paid Access Granted to ${world.title}!`);
    setTimeout(() => setPurchaseNotice(null), 3000);
  };

  const handlePlayClicked = () => {
    if (isPremiumLocked || isSupremeLocked) {
      onOpenPremiumModal();
      return;
    }
    if (!isPaidUnlocked) {
      handleUnlockPaid();
      return;
    }
    soundEngine.playJump();
    onPlay(world);
  };

  const handleDelete = () => {
    if (onDeleteWorld) {
      soundEngine.playDamage();
      onDeleteWorld(world.id);
      onClose();
    }
  };

  const mockServers = [
    { id: 'srv_1', name: 'US-East Server #1 (Fastest)', players: 18, max: 20, ping: '24ms' },
    { id: 'srv_2', name: 'US-West Server #2', players: 14, max: 20, ping: '42ms' },
    { id: 'srv_3', name: 'EU-Central Server #3', players: 12, max: 20, ping: '78ms' },
    { id: 'srv_4', name: 'Asia Server #4', players: 8, max: 20, ping: '110ms' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-md select-none animate-fadeIn">
      <div 
        className={`w-full max-w-4xl max-h-[92vh] rounded-3xl border shadow-2xl flex flex-col overflow-hidden transition-all ${
          isDarkMode 
            ? 'bg-[#181a1d] border-slate-700/80 text-slate-100 shadow-cyan-500/10' 
            : 'bg-white border-slate-300 text-slate-800 shadow-2xl'
        }`}
      >
        {/* Header / Hero Banner */}
        <div 
          className="relative h-56 sm:h-72 w-full p-6 sm:p-8 flex flex-col justify-between shrink-0"
          style={{ background: world.thumbnailBg }}
        >
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/65 to-transparent" />

          {/* Close & Badges Row */}
          <div className="relative z-10 flex items-center justify-between">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-3 py-1 rounded-2xl text-xs font-black uppercase tracking-wider bg-black/60 text-cyan-300 border border-cyan-500/30 backdrop-blur-md">
                {world.category}
              </span>
              <span className="px-3 py-1 rounded-2xl text-xs font-black bg-amber-500 text-slate-950 shadow-md">
                {world.badge}
              </span>
              {world.accessType === 'paid' && (
                <span className="px-3 py-1 rounded-2xl text-xs font-black bg-purple-600 text-white shadow-md flex items-center gap-1">
                  <Coins className="w-3.5 h-3.5 fill-current" />
                  <span>Paid Access ({world.accessPrice} B$)</span>
                </span>
              )}
              {world.accessType === 'premium_only' && (
                <span className="px-3 py-1 rounded-2xl text-xs font-black bg-amber-500 text-slate-950 shadow-md flex items-center gap-1">
                  <Crown className="w-3.5 h-3.5 fill-current" />
                  <span>Premium VIP Only</span>
                </span>
              )}
              {world.accessType === 'supreme_only' && (
                <span className="px-3 py-1 rounded-2xl text-xs font-black bg-gradient-to-r from-purple-500 to-indigo-500 text-white shadow-md flex items-center gap-1">
                  <Gem className="w-3.5 h-3.5 fill-current" />
                  <span>Supreme Only</span>
                </span>
              )}
              {world.isEventHub && (
                <span className="px-3 py-1 rounded-2xl text-xs font-black bg-pink-600 text-white shadow-md animate-pulse">
                  🌟 10-MIN EVENT HUB
                </span>
              )}
            </div>

            <button
              onClick={onClose}
              className="p-2 rounded-2xl bg-black/50 hover:bg-black/70 text-white transition-all cursor-pointer backdrop-blur-md border border-white/20 active:scale-90"
              title="Close Details"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Title & Quick Stats */}
          <div className="relative z-10 space-y-2 text-white">
            <h1 className="text-2xl sm:text-4xl font-black tracking-tight leading-snug drop-shadow-md">
              {world.title}
            </h1>
            <div className="flex flex-wrap items-center gap-4 text-xs font-bold text-slate-200">
              <div className="flex items-center gap-1.5 bg-black/50 px-3 py-1.5 rounded-2xl border border-white/10 backdrop-blur-md">
                <ThumbsUp className="w-4 h-4 text-emerald-400" />
                <span>{world.rating}% Rating ({world.likes.toLocaleString()} likes)</span>
              </div>
              <div className="flex items-center gap-1.5 bg-black/50 px-3 py-1.5 rounded-2xl border border-white/10 backdrop-blur-md">
                <Users className="w-4 h-4 text-cyan-400" />
                <span>{world.playingCount.toLocaleString()} Active Players</span>
              </div>
              <div className="flex items-center gap-1.5 bg-black/50 px-3 py-1.5 rounded-2xl border border-white/10 backdrop-blur-md">
                <Trophy className="w-4 h-4 text-amber-400" />
                <span>By {world.author}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Action Bar */}
        <div className={`px-6 py-3 border-b flex flex-wrap items-center justify-between gap-4 shrink-0 ${
          isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-slate-50 border-slate-200'
        }`}>
          {/* Tabs */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('about')}
              className={`px-4 py-2 rounded-2xl text-xs sm:text-sm font-black flex items-center gap-1.5 transition-all cursor-pointer ${
                activeTab === 'about'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                  : isDarkMode
                    ? 'text-slate-400 hover:text-white hover:bg-slate-800'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200'
              }`}
            >
              <Info className="w-4 h-4" />
              <span>About</span>
            </button>

            <button
              onClick={() => setActiveTab('store')}
              className={`px-4 py-2 rounded-2xl text-xs sm:text-sm font-black flex items-center gap-1.5 transition-all cursor-pointer relative ${
                activeTab === 'store'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                  : isDarkMode
                    ? 'text-slate-400 hover:text-white hover:bg-slate-800'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200'
              }`}
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Store ({passes.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('badges')}
              className={`px-4 py-2 rounded-2xl text-xs sm:text-sm font-black flex items-center gap-1.5 transition-all cursor-pointer ${
                activeTab === 'badges'
                  ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/30'
                  : isDarkMode
                    ? 'text-slate-400 hover:text-white hover:bg-slate-800'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200'
              }`}
            >
              <Award className="w-4 h-4" />
              <span>Badges ({earnedGameBadgesCount}/{gameBadges.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('servers')}
              className={`px-4 py-2 rounded-2xl text-xs sm:text-sm font-black flex items-center gap-1.5 transition-all cursor-pointer ${
                activeTab === 'servers'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                  : isDarkMode
                    ? 'text-slate-400 hover:text-white hover:bg-slate-800'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200'
              }`}
            >
              <Server className="w-4 h-4" />
              <span>Servers</span>
            </button>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2.5">
            {/* Delete / Takedown Game Option */}
            {onDeleteWorld && (
              <>
                {showDeleteConfirm ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={handleDelete}
                      className="px-3 py-2 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs cursor-pointer"
                    >
                      Confirm Delete
                    </button>
                    <button
                      onClick={() => setShowDeleteConfirm(false)}
                      className="px-2 py-2 rounded-2xl bg-slate-800 text-slate-300 text-xs font-bold"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setShowDeleteConfirm(true)}
                    className="p-2.5 rounded-2xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 text-xs font-bold cursor-pointer"
                    title="Takedown / Delete Game"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </>
            )}

            {/* Only allow Studio Edit on games the user created */}
            {isUserCreated && (
              <button
                onClick={() => {
                  soundEngine.playBlockPlace();
                  onEditInStudio(world);
                }}
                className={`px-4 py-2.5 rounded-2xl border text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 ${
                  isDarkMode 
                    ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700' 
                    : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300'
                }`}
                title="Inspect & Edit in Studio"
              >
                <Wrench className="w-4 h-4" />
                <span>Studio Edit</span>
              </button>
            )}

            {/* Access Barrier / Big Green Play Button */}
            {isPremiumLocked ? (
              <button
                onClick={onOpenPremiumModal}
                className="px-6 py-2.5 rounded-2xl bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 font-black text-xs sm:text-sm flex items-center gap-2 shadow-lg shadow-amber-500/20 cursor-pointer active:scale-95"
              >
                <Crown className="w-4 h-4 fill-slate-950 text-slate-950" />
                <span>BUY PREMIUM</span>
              </button>
            ) : isSupremeLocked ? (
              <button
                onClick={onOpenPremiumModal}
                className="px-6 py-2.5 rounded-2xl bg-gradient-to-r from-purple-500 to-indigo-500 text-white font-black text-xs sm:text-sm flex items-center gap-2 shadow-lg shadow-purple-500/30 cursor-pointer active:scale-95"
              >
                <Gem className="w-4 h-4 fill-white text-white" />
                <span>BUY SUPREME</span>
              </button>
            ) : isPaidAccess && !isPaidUnlocked ? (
              <button
                onClick={handleUnlockPaid}
                className="px-6 py-2.5 rounded-2xl bg-purple-600 hover:bg-purple-500 text-white font-black text-xs sm:text-sm flex items-center gap-2 shadow-lg shadow-purple-600/30 cursor-pointer active:scale-95"
              >
                <Lock className="w-4 h-4" />
                <span>Unlock for {accessPrice} B$</span>
              </button>
            ) : (
              <button
                onClick={handlePlayClicked}
                className="px-8 py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm flex items-center gap-2 shadow-lg shadow-emerald-500/25 transition-all cursor-pointer active:scale-95"
              >
                <Play className="w-5 h-5 fill-slate-950 text-slate-950" />
                <span>PLAY</span>
              </button>
            )}
          </div>
        </div>

        {/* Purchase Notification Toast */}
        {purchaseNotice && (
          <div className="px-6 py-2.5 bg-amber-500/20 border-b border-amber-500/30 text-amber-300 text-xs font-black flex items-center justify-between animate-fadeIn">
            <span>{purchaseNotice}</span>
            <div className="flex items-center gap-1 text-slate-300">
              <span>Your Balance:</span>
              <span className="text-amber-400 font-mono font-bold">{bloxCoins} B$</span>
            </div>
          </div>
        )}

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* TAB 1: ABOUT */}
          {activeTab === 'about' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-sm font-black uppercase tracking-wider text-slate-400 mb-2">Description</h3>
                <p className={`text-sm leading-relaxed whitespace-pre-line ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                  {world.description}
                </p>
              </div>

              {/* Tags */}
              <div>
                <h3 className="text-sm font-black uppercase tracking-wider text-slate-400 mb-2">Tags</h3>
                <div className="flex flex-wrap gap-2">
                  {world.tags.map((tag) => (
                    <span 
                      key={tag}
                      className={`text-xs px-3 py-1 rounded-2xl font-bold border ${
                        isDarkMode 
                          ? 'bg-slate-800 text-cyan-300 border-slate-700' 
                          : 'bg-slate-100 text-blue-700 border-slate-200'
                      }`}
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              </div>

              {/* Experience Details Grid */}
              <div className={`p-4 rounded-3xl border grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs ${
                isDarkMode ? 'bg-slate-900/60 border-slate-800' : 'bg-slate-50 border-slate-200'
              }`}>
                <div>
                  <span className="text-slate-400 block font-bold">Category</span>
                  <span className="font-extrabold text-sm">{world.category}</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-bold">Access Type</span>
                  <span className="font-extrabold text-sm capitalize text-cyan-400">
                    {world.accessType ? world.accessType.replace('_', ' ') : 'Free'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block font-bold">Max Players</span>
                  <span className="font-extrabold text-sm">20 Players</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-bold">Server Regions</span>
                  <span className="font-extrabold text-sm">US, EU, ASIA</span>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: STORE & GAME PASSES */}
          {activeTab === 'store' && (
            <div className="space-y-4">
              <div className={`flex items-center justify-between pb-2 border-b ${isDarkMode ? 'border-slate-800' : 'border-slate-200'}`}>
                <div>
                  <h3 className="text-base font-black">Game Passes & Power-ups</h3>
                  <p className="text-xs text-slate-400">
                    Buy permanent abilities or one-time stage boosters using your BloxCoins (B$).
                  </p>
                </div>
                <div className="flex items-center gap-2 bg-amber-500/20 px-3 py-1.5 rounded-2xl border border-amber-500/30">
                  <Coins className="w-4 h-4 text-amber-400" />
                  <span className="text-xs font-black text-amber-300">{bloxCoins} B$</span>
                </div>
              </div>

              {passes.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {passes.map((pass) => {
                    const isOwned = ownedPasses.includes(pass.id) && pass.isPermanent;
                    const canAfford = bloxCoins >= pass.price;

                    return (
                      <div 
                        key={pass.id}
                        className={`p-4 rounded-3xl border flex flex-col justify-between gap-3 transition-all ${
                          isOwned
                            ? 'bg-emerald-950/20 border-emerald-500/40'
                            : isDarkMode
                              ? 'bg-slate-900/80 border-slate-800 hover:border-slate-700'
                              : 'bg-white border-slate-200 shadow-sm'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-2xl shrink-0 shadow-inner">
                            {pass.icon}
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <h4 className="font-extrabold text-sm">{pass.name}</h4>
                              <span className={`text-[10px] px-2 py-0.5 rounded-xl font-bold uppercase ${
                                pass.isPermanent 
                                  ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30' 
                                  : 'bg-purple-500/20 text-purple-400 border border-purple-500/30'
                              }`}>
                                {pass.isPermanent ? 'Permanent Pass' : 'One-Time Boost'}
                              </span>
                            </div>
                            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                              {pass.description}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-slate-800/60">
                          <div className="flex items-center gap-1.5">
                            <Coins className="w-4 h-4 text-amber-400 fill-amber-400" />
                            <span className="font-black text-sm text-amber-400">{pass.price}</span>
                            <span className="text-[10px] text-amber-500 font-bold">B$</span>
                          </div>

                          {isOwned ? (
                            <span className="px-4 py-2 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 text-xs font-black flex items-center gap-1.5">
                              <Check className="w-4 h-4" />
                              Owned
                            </span>
                          ) : (
                            <button
                              onClick={() => handleBuy(pass)}
                              className={`px-5 py-2 rounded-2xl font-black text-xs flex items-center gap-1.5 shadow-md transition-all cursor-pointer active:scale-95 ${
                                canAfford
                                  ? 'bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 hover:brightness-110 shadow-amber-500/20'
                                  : 'bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-700'
                              }`}
                            >
                              <ShoppingBag className="w-3.5 h-3.5" />
                              <span>{pass.isPermanent ? 'Buy Pass' : 'Buy 1-Time'}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-12 text-slate-400 text-xs">
                  No game passes available for this world yet.
                </div>
              )}
            </div>
          )}

          {/* TAB 3: GAME BADGES */}
          {activeTab === 'badges' && (
            <div className="space-y-4">
              <div className={`flex items-center justify-between pb-2 border-b ${isDarkMode ? 'border-slate-800' : 'border-slate-200'}`}>
                <div>
                  <h3 className="text-base font-black">Experience Badges</h3>
                  <p className="text-xs text-slate-400">
                    Complete welcome, coin, climb, and mastery goals inside {world.title} to earn its badges!
                  </p>
                </div>
                <div className="px-3 py-1.5 rounded-2xl bg-amber-500/20 border border-amber-500/30 text-xs font-black text-amber-300 shrink-0">
                  {earnedGameBadgesCount} / {gameBadges.length} Earned
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {gameBadges.map((badge) => {
                  const isEarned = badgeStore.earnedIds.includes(badge.id);
                  const currentVal = getBadgeProgressValue(badge, worldProgress);
                  const pct = Math.min(100, Math.round((currentVal / Math.max(1, badge.targetValue)) * 100));

                  return (
                    <div
                      key={badge.id}
                      className={`p-4 rounded-3xl border flex flex-col justify-between gap-3 transition-all ${
                        isEarned
                          ? isDarkMode
                            ? 'bg-emerald-950/25 border-emerald-500/50 shadow-md shadow-emerald-500/10'
                            : 'bg-emerald-50 border-emerald-300 shadow-sm'
                          : isDarkMode
                            ? 'bg-slate-900/80 border-slate-800'
                            : 'bg-white border-slate-200 shadow-sm'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className={`w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shrink-0 border ${
                            isEarned
                              ? 'bg-emerald-500/20 border-emerald-400/50'
                              : 'bg-slate-800/80 border-slate-700 grayscale opacity-80'
                          }`}
                        >
                          {badge.icon}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <h4 className="font-extrabold text-sm truncate">{badge.name}</h4>
                            <span
                              className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full shrink-0 ${
                                badge.rarity === 'Legendary'
                                  ? 'bg-purple-500/25 text-purple-300 border border-purple-400/40'
                                  : badge.rarity === 'Epic'
                                    ? 'bg-amber-500/25 text-amber-300 border border-amber-400/40'
                                    : badge.rarity === 'Rare'
                                      ? 'bg-cyan-500/25 text-cyan-300 border border-cyan-400/40'
                                      : 'bg-slate-700/70 text-slate-300'
                              }`}
                            >
                              {badge.rarity}
                            </span>
                          </div>
                          <p className="text-xs text-slate-400 mt-1 leading-relaxed">{badge.description}</p>
                        </div>
                      </div>

                      {isEarned ? (
                        <div className="flex items-center gap-1.5 text-xs font-black text-emerald-400 pt-2 border-t border-emerald-500/20">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Badge Earned!</span>
                        </div>
                      ) : (
                        <div className="space-y-1.5 pt-2 border-t border-slate-800/60">
                          <div className="flex items-center justify-between text-[11px] font-bold">
                            <span className="text-slate-400">Progress</span>
                            <span className="font-mono text-amber-400">
                              {Math.min(currentVal, badge.targetValue)} / {badge.targetValue} {badge.unitLabel}
                            </span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-amber-400 to-cyan-400 transition-all duration-300"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 4: SERVERS */}
          {activeTab === 'servers' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <div>
                  <h3 className="text-base font-black">Active Servers</h3>
                  <p className="text-xs text-slate-400">
                    Connect to an active multiplayer instance with lowest latency.
                  </p>
                </div>
                {onOpenServerBrowser && (
                  <button
                    onClick={() => {
                      onClose();
                      onOpenServerBrowser(world);
                    }}
                    className="px-4 py-2 rounded-2xl bg-cyan-600 hover:bg-cyan-500 text-white font-black text-xs flex items-center gap-1.5 shadow-md active:scale-95 transition-all cursor-pointer"
                  >
                    <Server className="w-3.5 h-3.5" />
                    <span>Server Browser (VIP & Paid)</span>
                  </button>
                )}
              </div>

              <div className="space-y-3">
                {mockServers.map((srv) => (
                  <div 
                    key={srv.id}
                    className={`p-4 rounded-3xl border flex items-center justify-between gap-4 transition-all ${
                      isDarkMode 
                        ? 'bg-slate-900/80 border-slate-800 hover:border-slate-700' 
                        : 'bg-white border-slate-200 shadow-sm'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-2xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center font-bold text-xs shrink-0">
                        <Server className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="font-extrabold text-sm">{srv.name}</h4>
                        <div className="flex items-center gap-3 text-xs text-slate-400 mt-0.5">
                          <span>{srv.players}/{srv.max} Players</span>
                          <span className="text-emerald-400 font-mono">Ping: {srv.ping}</span>
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={handlePlayClicked}
                      className="px-5 py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-md transition-all cursor-pointer active:scale-95"
                    >
                      <Play className="w-3.5 h-3.5 fill-slate-950" />
                      <span>Join</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
