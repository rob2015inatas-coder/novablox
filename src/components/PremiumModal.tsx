/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  Crown, 
  Sparkles, 
  Check, 
  Zap, 
  Coins, 
  ShieldCheck, 
  X,
  Flame,
  Star,
  Gift,
  AlertTriangle,
  Clock,
  Gem,
  Award,
  Tv
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import confetti from 'canvas-confetti';
import { MembershipTier } from '../types/game';

interface PremiumModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentTier: MembershipTier;
  onSelectTier: (tier: MembershipTier) => void;
  bloxCoins: number;
  isDarkMode: boolean;
  nextBillingAt?: number;
}

export const PremiumModal: React.FC<PremiumModalProps> = ({
  isOpen,
  onClose,
  currentTier,
  onSelectTier,
  bloxCoins,
  isDarkMode,
  nextBillingAt,
}) => {
  const [selectedTab, setSelectedTab] = useState<'premium' | 'supreme'>('premium');

  if (!isOpen) return null;

  const handleUpgrade = (tier: MembershipTier, cost: number) => {
    if (bloxCoins < cost && tier !== currentTier) {
      soundEngine.playDamage();
      return;
    }
    soundEngine.playLevelUp();
    onSelectTier(tier);
    confetti({
      particleCount: 150,
      spread: 100,
      origin: { y: 0.5 },
    });
  };

  const handleDowngrade = () => {
    soundEngine.playDamage();
    onSelectTier('standard');
  };

  const formatRemainingTime = (timestamp?: number) => {
    if (!timestamp) return '1 hour';
    const diff = Math.max(0, timestamp - Date.now());
    const mins = Math.floor(diff / 60000);
    const secs = Math.floor((diff % 60000) / 1000);
    return `${mins}m ${secs}s`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-md select-none animate-fadeIn">
      <div
        className={`w-full max-w-2xl rounded-3xl border shadow-2xl overflow-hidden flex flex-col max-h-[92vh] ${
          isDarkMode
            ? 'bg-slate-900 border-amber-500/50 text-slate-100 shadow-amber-500/20'
            : 'bg-white border-amber-300 text-slate-800 shadow-amber-500/20'
        }`}
      >
        {/* Hero Header */}
        <div className="relative p-6 sm:p-7 bg-gradient-to-br from-amber-500 via-yellow-400 to-orange-500 text-slate-950 flex flex-col items-center text-center shrink-0">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-2xl bg-black/20 hover:bg-black/30 text-slate-950 transition-colors cursor-pointer active:scale-95"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="w-16 h-16 rounded-3xl bg-slate-950/20 backdrop-blur-md flex items-center justify-center mb-3 shadow-inner">
            <Crown className="w-10 h-10 text-slate-950 fill-slate-950" />
          </div>

          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/20 text-xs font-black uppercase tracking-wider mb-2">
            <Star className="w-3.5 h-3.5 fill-slate-950" />
            <span>NovaBlox VIP Memberships</span>
          </div>

          <h2 className="text-2xl sm:text-3xl font-black tracking-tight">Upgrade Your NovaBlox Experience</h2>
          <p className="text-xs font-bold text-slate-900/80 mt-1 max-w-md">
            Unlock exclusive UGC, zero video ads, custom backgrounds, marketplace boosts, and VIP access!
          </p>

          {/* Tier Switcher Tabs */}
          <div className="flex gap-2 mt-4 p-1.5 rounded-2xl bg-black/25 backdrop-blur-md">
            <button
              onClick={() => setSelectedTab('premium')}
              className={`px-5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                selectedTab === 'premium'
                  ? 'bg-amber-400 text-slate-950 shadow-md scale-105'
                  : 'text-amber-950 hover:bg-black/10'
              }`}
            >
              ★ Premium (1,000 B$)
            </button>
            <button
              onClick={() => setSelectedTab('supreme')}
              className={`px-5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${
                selectedTab === 'supreme'
                  ? 'bg-gradient-to-r from-purple-500 to-indigo-500 text-white shadow-lg shadow-purple-500/30 scale-105'
                  : 'text-purple-950 hover:bg-black/10'
              }`}
            >
              <Gem className="w-3.5 h-3.5 fill-current" />
              <span>✦ Supreme (5,000 B$)</span>
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="p-6 space-y-4 flex-1 overflow-y-auto">
          {selectedTab === 'premium' ? (
            <div className="space-y-4">
              {/* Pricing Card */}
              <div className={`p-4 rounded-2xl border flex items-center justify-between ${
                isDarkMode ? 'bg-amber-950/20 border-amber-500/30' : 'bg-amber-50 border-amber-200'
              }`}>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-black text-lg text-amber-400">NovaBlox Premium</span>
                    {currentTier === 'premium' && (
                      <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-amber-500 text-slate-950">
                        Current Active Tier
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400">Initial: 1,000 B$ • Hourly Renewal: 500 B$/hr</p>
                  {currentTier === 'premium' && nextBillingAt && (
                    <p className="text-[11px] font-bold text-amber-300 mt-1 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> Next hourly charge in {formatRemainingTime(nextBillingAt)}
                    </p>
                  )}
                </div>
                <div className="text-right">
                  <div className="text-xl font-black text-amber-400">1,000 B$</div>
                  <div className="text-[10px] text-slate-400 font-bold">500 B$ / hr renewal</div>
                </div>
              </div>

              {/* Free UGC items for Premium */}
              <div className={`p-4 rounded-2xl border ${
                isDarkMode ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'
              }`}>
                <div className="flex items-center gap-2 mb-2">
                  <Gift className="w-4 h-4 text-amber-400" />
                  <span className="text-xs font-black uppercase tracking-wider text-amber-400">
                    Included Free UGC Items (Premium Only)
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-amber-500/20 flex items-center justify-center font-black text-amber-300 text-xs">⚔️</div>
                    <div>
                      <div className="font-bold text-slate-200">Silver-Gold Valkyrie</div>
                      <div className="text-[10px] text-amber-400">Free UGC Hat</div>
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-amber-500/20 flex items-center justify-center font-black text-amber-300 text-xs">✨</div>
                    <div>
                      <div className="font-bold text-slate-200">Luminescent Cosmic Halo</div>
                      <div className="text-[10px] text-amber-400">Free UGC Hat</div>
                    </div>
                  </div>
                </div>
                <p className="text-[10px] text-amber-300/80 mt-2 flex items-center gap-1 font-semibold">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  Notice: Free UGC items are removed from your avatar inventory if you downgrade or cancel.
                </p>
              </div>

              {/* Perks List */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {[
                  { icon: ShieldCheck, title: '100% Ad-Free', desc: 'Never see video ads when entering games or menus!' },
                  { icon: Coins, title: '+250 B$ Daily Allowance', desc: '5x boost on daily login rewards!' },
                  { icon: Crown, title: 'Golden VIP Badge', desc: 'Stands out in chat and game leaderboards.' },
                  { icon: Sparkles, title: 'Cool Background Themes', desc: 'Unlocks Cosmic Nebula, Sunset, Matrix & Amethyst.' },
                  { icon: Zap, title: 'Market Listing Boost', desc: 'Reduced cooldowns: 10m sell & 20m auction.' },
                  { icon: Flame, title: 'VIP-Only Games Access', desc: 'Play exclusive experiences like Super VIP Lounge.' },
                  { icon: Tv, title: 'NovaBlox TV Access', desc: 'Live streams, game reactions & 1 new video every 5 hours.' },
                ].map((p, idx) => {
                  const Icon = p.icon;
                  return (
                    <div
                      key={idx}
                      className={`p-3 rounded-2xl border flex items-start gap-3 ${
                        isDarkMode ? 'bg-slate-950/40 border-slate-800/80' : 'bg-white border-slate-200'
                      }`}
                    >
                      <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="font-bold text-xs">{p.title}</h4>
                        <p className="text-[11px] text-slate-400 mt-0.5">{p.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Supreme Pricing Card */}
              <div className={`p-4 rounded-2xl border flex items-center justify-between ${
                isDarkMode ? 'bg-purple-950/30 border-purple-500/40' : 'bg-purple-50 border-purple-200'
              }`}>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-black text-lg text-purple-400">NovaBlox Premium Supreme</span>
                    {currentTier === 'supreme' && (
                      <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-purple-500 text-white">
                        Active Supreme
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400">Initial: 5,000 B$ • Hourly Renewal: 3,500 B$/hr</p>
                  {currentTier === 'supreme' && nextBillingAt && (
                    <p className="text-[11px] font-bold text-purple-300 mt-1 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> Next hourly charge in {formatRemainingTime(nextBillingAt)}
                    </p>
                  )}
                </div>
                <div className="text-right">
                  <div className="text-xl font-black text-purple-400">5,000 B$</div>
                  <div className="text-[10px] text-slate-400 font-bold">3,500 B$ / hr renewal</div>
                </div>
              </div>

              {/* Free UGC items for Supreme */}
              <div className={`p-4 rounded-2xl border ${
                isDarkMode ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'
              }`}>
                <div className="flex items-center gap-2 mb-2">
                  <Award className="w-4 h-4 text-purple-400" />
                  <span className="text-xs font-black uppercase tracking-wider text-purple-400">
                    Supreme Exclusive Free UGC Items
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div className="p-2 rounded-xl bg-purple-500/10 border border-purple-500/20 text-center">
                    <div className="text-base mb-1">👑</div>
                    <div className="font-bold text-[11px] text-slate-200">Gold Dominus Supreme</div>
                    <div className="text-[9px] text-purple-400 font-bold">Supreme UGC</div>
                  </div>
                  <div className="p-2 rounded-xl bg-purple-500/10 border border-purple-500/20 text-center">
                    <div className="text-base mb-1">🪽</div>
                    <div className="font-bold text-[11px] text-slate-200">Supreme Dragon Wings</div>
                    <div className="text-[9px] text-purple-400 font-bold">Supreme UGC</div>
                  </div>
                  <div className="p-2 rounded-xl bg-purple-500/10 border border-purple-500/20 text-center">
                    <div className="text-base mb-1">💎</div>
                    <div className="font-bold text-[11px] text-slate-200">Celestial Crown</div>
                    <div className="text-[9px] text-purple-400 font-bold">Supreme UGC</div>
                  </div>
                </div>
                <p className="text-[10px] text-purple-300/80 mt-2 flex items-center gap-1 font-semibold">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  Notice: Supreme UGC items leave your account if you downgrade to Premium or Standard.
                </p>
              </div>

              {/* Supreme Perks */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {[
                  { icon: Gem, title: 'Supreme Prismatic Aura', desc: 'Unlocks glowing rainbow prism aura for your character!' },
                  { icon: Sparkles, title: 'Free NovaTunes Music Pass', desc: 'All VIP tracks unlocked free while Supreme is active (ends when Supreme ends).' },
                  { icon: ShieldCheck, title: 'Supreme-Only Games', desc: 'Exclusive access to Supreme Celestial Citadel & secrets.' },
                  { icon: Tv, title: 'NovaBlox TV All-Access', desc: 'Watch live streams, creator reactions & 5-hour video drops.' },
                  { icon: Flame, title: 'Prismatic [SUPREME] Tag', desc: 'Rainbow glowing chat and leaderboard prestige tag.' },
                  { icon: Star, title: 'All Premium Perks Included', desc: 'Zero ads, custom themes, market boosts & daily coins.' },
                ].map((p, idx) => {
                  const Icon = p.icon;
                  return (
                    <div
                      key={idx}
                      className={`p-3 rounded-2xl border flex items-start gap-3 ${
                        isDarkMode ? 'bg-slate-950/40 border-slate-800/80' : 'bg-white border-slate-200'
                      }`}
                    >
                      <div className="w-8 h-8 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="font-bold text-xs">{p.title}</h4>
                        <p className="text-[11px] text-slate-400 mt-0.5">{p.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Billing reminder notice */}
          <div className="p-3 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center gap-2.5 text-xs text-blue-300">
            <Clock className="w-4 h-4 shrink-0 text-blue-400" />
            <span>
              <strong>10-Minute Advance Notice:</strong> You will receive an in-app prompt 10 minutes before each hourly subscription charge.
            </span>
          </div>
        </div>

        {/* Footer Actions */}
        <div className={`p-5 border-t flex items-center justify-between gap-4 shrink-0 ${
          isDarkMode ? 'border-slate-800 bg-slate-950/80' : 'border-slate-100 bg-slate-50'
        }`}>
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Current Status</span>
            <span className={`text-xs font-black flex items-center gap-1 ${
              currentTier === 'supreme' ? 'text-purple-400' : currentTier === 'premium' ? 'text-amber-400' : 'text-slate-400'
            }`}>
              {currentTier === 'supreme' ? '✦ Supreme Member' : currentTier === 'premium' ? '★ Premium Member' : 'Standard Tier'}
            </span>
            <span className="text-[10px] text-slate-500 font-bold block mt-0.5">
              Your Balance: {bloxCoins.toLocaleString()} B$
            </span>
          </div>

          <div className="flex items-center gap-2">
            {currentTier !== 'standard' && (
              <button
                onClick={handleDowngrade}
                className="px-4 py-2.5 rounded-2xl text-xs font-bold text-rose-400 hover:bg-rose-500/10 border border-rose-500/30 transition-all cursor-pointer active:scale-95"
              >
                Cancel / Downgrade
              </button>
            )}

            {selectedTab === 'premium' ? (
              <button
                onClick={() => handleUpgrade('premium', currentTier === 'premium' ? 0 : 1000)}
                disabled={currentTier === 'premium' || bloxCoins < 1000}
                className={`px-6 py-3 rounded-2xl font-black text-xs sm:text-sm flex items-center gap-2 shadow-xl transition-all cursor-pointer active:scale-95 ${
                  currentTier === 'premium'
                    ? 'bg-slate-800 text-slate-400 cursor-not-allowed opacity-60'
                    : bloxCoins < 1000
                      ? 'bg-slate-800 text-slate-400 border border-slate-700 cursor-not-allowed'
                      : 'bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 text-slate-950 hover:brightness-110 shadow-amber-500/30 ring-2 ring-amber-400/50'
                }`}
              >
                <Crown className="w-4 h-4 fill-slate-950 text-slate-950" />
                <span>
                  {currentTier === 'premium' 
                    ? 'Active (500 B$/hr)' 
                    : bloxCoins < 1000 
                      ? `Need ${(1000 - bloxCoins).toLocaleString()} More B$` 
                      : 'Join Premium (1,000 B$)'}
                </span>
              </button>
            ) : (
              <button
                onClick={() => handleUpgrade('supreme', currentTier === 'supreme' ? 0 : 5000)}
                disabled={currentTier === 'supreme' || bloxCoins < 5000}
                className={`px-6 py-3 rounded-2xl font-black text-xs sm:text-sm flex items-center gap-2 shadow-xl transition-all cursor-pointer active:scale-95 ${
                  currentTier === 'supreme'
                    ? 'bg-slate-800 text-slate-400 cursor-not-allowed opacity-60'
                    : bloxCoins < 5000
                      ? 'bg-slate-800 text-slate-400 border border-slate-700 cursor-not-allowed'
                      : 'bg-gradient-to-r from-purple-500 via-indigo-500 to-purple-600 text-white hover:brightness-110 shadow-purple-500/40 ring-2 ring-purple-400/50'
                }`}
              >
                <Gem className="w-4 h-4 fill-white text-white" />
                <span>
                  {currentTier === 'supreme' 
                    ? 'Active (3,500 B$/hr)' 
                    : bloxCoins < 5000 
                      ? `Need ${(5000 - bloxCoins).toLocaleString()} More B$` 
                      : 'Join Supreme (5,000 B$)'}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
