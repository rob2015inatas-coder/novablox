/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import { Crown, Sparkles, PlusCircle, Video, Play, ExternalLink, Dices, Clock } from 'lucide-react';
import { BloxAd, MembershipTier } from '../types/game';
import { BLOX_ADS } from '../utils/adsData';
import { soundEngine } from '../audio/soundEngine';

function formatAdRemaining(expiresAt: number, now: number): string {
  const remainingSec = Math.max(0, Math.ceil((expiresAt - now) / 1000));
  const mins = Math.floor(remainingSec / 60);
  const secs = remainingSec % 60;
  if (mins >= 60) return '1h 00m left';
  return `${mins}m ${String(secs).padStart(2, '0')}s left`;
}

interface BloxAdBannerProps {
  tier?: MembershipTier;
  isPremium?: boolean;
  customAds?: BloxAd[];
  onOpenPremium: () => void;
  onOpenCreateAd?: () => void;
  onOpenVideoAd?: (ad: BloxAd) => void;
  onNavigateTarget?: (target: string) => void;
  onPlayWorldId?: (worldId: string) => void;
  variant?: 'horizontal' | 'card' | 'banner_xl';
  isDarkMode: boolean;
}

export const BloxAdBanner: React.FC<BloxAdBannerProps> = ({
  tier,
  isPremium = false,
  customAds = [],
  onOpenPremium,
  onOpenCreateAd,
  onOpenVideoAd,
  onNavigateTarget,
  onPlayWorldId,
  variant = 'horizontal',
  isDarkMode,
}) => {
  const [now, setNow] = useState<number>(() => Date.now());
  const hasTimedAds = customAds.some((a) => typeof a.expiresAt === 'number');

  useEffect(() => {
    if (!hasTimedAds) return;
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, [hasTimedAds]);

  const activeCustomAds = useMemo(
    () => customAds.filter((a) => !a.expiresAt || a.expiresAt > now),
    [customAds, now]
  );

  const allAds = useMemo(() => [...activeCustomAds, ...BLOX_ADS], [activeCustomAds]);
  const [currentAdIndex, setCurrentAdIndex] = useState<number>(() =>
    Math.floor(Math.random() * Math.max(1, BLOX_ADS.length))
  );

  const effectiveTier: MembershipTier = tier || (isPremium ? 'premium' : 'standard');

  // If user is Premium or Supreme: no ads shown!
  if (effectiveTier !== 'standard') {
    return (
      <div
        className={`w-full py-2.5 px-4 rounded-3xl border flex items-center justify-between text-xs font-bold ${
          effectiveTier === 'supreme'
            ? 'bg-yellow-950/30 border-yellow-500/40 text-yellow-300'
            : 'bg-amber-950/20 border-amber-500/30 text-amber-300'
        }`}
      >
        <div className="flex items-center gap-2">
          <Crown className="w-4 h-4 fill-current" />
          <span>
            {effectiveTier === 'supreme' ? 'NovaBlox Supreme Active' : 'NovaBlox Premium Active'} — All Advertisements Removed!
          </span>
        </div>
        <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-black/40 uppercase tracking-wider font-extrabold border border-amber-500/40">
          Ad-Free VIP
        </span>
      </div>
    );
  }

  const ad = allAds[currentAdIndex % allAds.length] || BLOX_ADS[0];

  const handleRandomAd = (e: React.MouseEvent) => {
    e.stopPropagation();
    soundEngine.playClick();
    if (allAds.length <= 1) return;
    let next = Math.floor(Math.random() * allAds.length);
    if (next === currentAdIndex % allAds.length) {
      next = (next + 1) % allAds.length;
    }
    setCurrentAdIndex(next);
  };

  const handleAction = () => {
    soundEngine.playClick();
    if (ad.targetWorldId && onPlayWorldId) {
      onPlayWorldId(ad.targetWorldId);
      return;
    }
    if (ad.isVideo && onOpenVideoAd) {
      onOpenVideoAd(ad);
      return;
    }
    if (ad.target === 'premium' || ad.target === 'supreme') {
      onOpenPremium();
      return;
    }
    if (onNavigateTarget) {
      onNavigateTarget(ad.target || 'shop');
    }
  };

  if (variant === 'card') {
    return (
      <div
        className={`rounded-3xl border overflow-hidden p-5 flex flex-col justify-between shadow-xl transition-all relative ${
          isDarkMode ? 'border-slate-800' : 'border-slate-300'
        }`}
        style={{ background: ad.bgGradient }}
      >
        <div className="flex items-center justify-between text-white/90 text-[10px] font-black uppercase tracking-wider mb-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="px-2 py-0.5 rounded-full bg-black/40 border border-white/20">
              {ad.targetWorldId ? 'Promoted Game' : ad.isUserCreated ? 'Community Ad' : 'Sponsored'}
            </span>
            {ad.isVideo && (
              <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white font-black flex items-center gap-1">
                <Video className="w-2.5 h-2.5" /> Video
              </span>
            )}
            {ad.expiresAt && (
              <span className="px-2 py-0.5 rounded-full bg-black/50 border border-amber-400/40 text-amber-300 font-mono flex items-center gap-1">
                <Clock className="w-2.5 h-2.5" /> {formatAdRemaining(ad.expiresAt, now)}
              </span>
            )}
          </div>
          <button
            onClick={onOpenPremium}
            className="flex items-center gap-1 text-amber-300 hover:text-white cursor-pointer underline text-[11px]"
          >
            <Crown className="w-3 h-3" />
            Remove Ads
          </button>
        </div>

        <div className="text-white space-y-1.5 my-3">
          <div className="text-3xl">{ad.icon}</div>
          <h4 className="text-base font-black leading-tight">{ad.title}</h4>
          <p className="text-xs text-white/85 line-clamp-2">{ad.tagline}</p>
          <span className="text-[10px] text-white/70 block font-semibold">By {ad.sponsor}</span>
        </div>

        <div className="flex items-center gap-2 pt-2">
          <button
            onClick={handleAction}
            className="flex-1 py-2.5 px-3 rounded-2xl bg-white text-slate-950 font-black text-xs shadow-lg hover:bg-slate-100 active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-1.5"
          >
            {ad.isVideo || ad.targetWorldId ? <Play className="w-3.5 h-3.5 fill-current" /> : <ExternalLink className="w-3.5 h-3.5" />}
            <span>{ad.actionLabel}</span>
          </button>

          <button
            onClick={handleRandomAd}
            className="p-2.5 rounded-2xl bg-black/30 hover:bg-black/50 text-white cursor-pointer text-xs font-bold flex items-center gap-1"
            title="Show Random Ad"
          >
            <Dices className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }

  if (variant === 'banner_xl' || ad.isBigBanner) {
    return (
      <div
        className="w-full rounded-3xl border-2 border-white/25 overflow-hidden p-7 sm:p-10 shadow-2xl transition-all flex flex-col md:flex-row items-center justify-between gap-6 text-white relative min-h-[200px]"
        style={{ background: ad.bgGradient }}
      >
        <div className="absolute top-3 right-4 flex items-center gap-2">
          <span className="text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full bg-black/50 border border-white/30 text-amber-300 flex items-center gap-1.5 shadow-md">
            <Sparkles className="w-3 h-3 text-amber-300" />
            RLLY BIG SPONSORED BILLBOARD
          </span>
          <button
            onClick={onOpenPremium}
            className="text-[11px] font-bold text-amber-200 hover:text-white underline cursor-pointer"
          >
            Ad-Free with VIP
          </button>
        </div>

        <div className="flex items-center gap-5 z-10">
          <div className="w-24 h-24 rounded-3xl bg-black/40 border border-white/20 flex items-center justify-center text-5xl shrink-0 shadow-2xl">
            {ad.icon}
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-black/50 border border-white/30">
                {ad.targetWorldId ? '🎮 Promoted Game Ad' : ad.isUserCreated ? 'Community Ad' : 'Official Sponsor'}
              </span>
              <span className="text-xs font-bold text-white/90">By {ad.sponsor}</span>
              {ad.expiresAt && (
                <span className="text-[10px] font-mono font-black px-2.5 py-0.5 rounded-full bg-black/55 border border-amber-400/40 text-amber-300 flex items-center gap-1">
                  <Clock className="w-3 h-3" /> {formatAdRemaining(ad.expiresAt, now)}
                </span>
              )}
            </div>
            <h3 className="text-2xl sm:text-4xl font-black tracking-tight leading-tight drop-shadow-md">
              {ad.title}
            </h3>
            <p className="text-sm text-white/90 max-w-xl line-clamp-2 drop-shadow-sm font-medium">
              {ad.tagline}
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto justify-end z-10 shrink-0">
          <button
            onClick={handleAction}
            className="w-full sm:w-auto px-7 py-3.5 rounded-2xl bg-white text-slate-950 hover:bg-slate-100 font-black text-sm shadow-2xl active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-2"
          >
            {ad.isVideo || ad.targetWorldId ? <Play className="w-4 h-4 fill-current" /> : <ExternalLink className="w-4 h-4" />}
            <span>{ad.actionLabel}</span>
          </button>

          {onOpenCreateAd && (
            <button
              onClick={onOpenCreateAd}
              className="w-full sm:w-auto px-5 py-3.5 rounded-2xl bg-black/40 hover:bg-black/60 text-amber-300 font-extrabold text-xs flex items-center justify-center gap-2 cursor-pointer transition-all border border-amber-400/40 shadow-lg active:scale-95"
              title="Promote your games for 200 B$ per hr per ad"
            >
              <PlusCircle className="w-4 h-4 text-amber-300" />
              <span>Promote Game (200 B$/hr)</span>
            </button>
          )}

          <button
            onClick={handleRandomAd}
            className="p-3 rounded-2xl bg-black/35 hover:bg-black/55 text-white cursor-pointer text-xs font-bold flex items-center gap-1.5"
            title="Show Random Ad"
          >
            <Dices className="w-4 h-4" />
            <span className="hidden sm:inline">Random Ad</span>
          </button>
        </div>
      </div>
    );
  }

  // Horizontal Banner Variant
  return (
    <div
      className="w-full rounded-3xl border overflow-hidden p-3 sm:p-4 shadow-lg transition-all flex flex-col sm:flex-row items-center justify-between gap-3 text-white relative"
      style={{ background: ad.bgGradient }}
    >
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-2xl bg-black/30 flex items-center justify-center text-2xl shrink-0 shadow-inner">
          {ad.icon}
        </div>
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-black/40 border border-white/20">
              {ad.targetWorldId ? 'Promoted Game' : ad.isUserCreated ? 'Community Ad' : 'Sponsored'}
            </span>
            {ad.isVideo && (
              <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-rose-500 text-white flex items-center gap-1">
                <Video className="w-2.5 h-2.5" /> Video Ad
              </span>
            )}
            {ad.expiresAt && (
              <span className="text-[10px] font-mono font-black px-2 py-0.5 rounded-full bg-black/50 border border-amber-400/40 text-amber-300 flex items-center gap-1">
                <Clock className="w-2.5 h-2.5" /> {formatAdRemaining(ad.expiresAt, now)}
              </span>
            )}
            <span className="text-[11px] font-bold text-white/80">{ad.sponsor}</span>
          </div>
          <h4 className="font-black text-sm sm:text-base leading-snug">{ad.title}</h4>
          <p className="text-xs text-white/85 line-clamp-1">{ad.tagline}</p>
        </div>
      </div>

      <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
        <button
          onClick={handleAction}
          className="px-4 py-2 rounded-2xl bg-white text-slate-950 font-black text-xs shadow-lg hover:bg-slate-100 active:scale-95 transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
        >
          {ad.isVideo || ad.targetWorldId ? <Play className="w-3.5 h-3.5 fill-current" /> : <ExternalLink className="w-3.5 h-3.5" />}
          <span>{ad.actionLabel}</span>
        </button>

        {onOpenCreateAd && (
          <button
            onClick={onOpenCreateAd}
            className="px-3 py-2 rounded-2xl bg-black/30 hover:bg-black/50 text-indigo-200 text-xs font-bold flex items-center gap-1 cursor-pointer transition-all border border-indigo-300/30 whitespace-nowrap"
            title="Promote your own game for 200 B$ per hr per ad"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Promote (200 B$/hr)</span>
          </button>
        )}

        <button
          onClick={handleRandomAd}
          className="p-2 rounded-2xl bg-black/25 hover:bg-black/45 text-white/90 cursor-pointer text-xs font-bold"
          title="Cycle Random Ad"
        >
          <Dices className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
