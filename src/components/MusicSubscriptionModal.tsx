/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Music, Play, Pause, Disc3, Coins, Clock, Check, X, Sparkles, Volume2 } from 'lucide-react';
import { MembershipTier, MusicSubscriptionState, MusicTrack } from '../types/game';
import { soundEngine } from '../audio/soundEngine';
import confetti from 'canvas-confetti';

interface MusicSubscriptionModalProps {
  isOpen: boolean;
  onClose: () => void;
  subscription: MusicSubscriptionState;
  onSubscribe: (cost: number, durationMs: number) => void;
  bloxCoins: number;
  onSelectTrack: (trackId: string) => void;
  isDarkMode: boolean;
  tier?: MembershipTier;
}

export const MUSIC_TRACKS: (MusicTrack & { isFree?: boolean })[] = [
  { id: 'blox_2012', title: 'Roblox 2012 Nostalgia Theme', genre: 'Classic 8-Bit Retro', duration: '2:45', bpm: 128, isFree: true },
  { id: 'chill_lofi', title: 'Blox Cafe Chill Lo-Fi Study', genre: 'Lo-Fi Chillhop', duration: '2:50', bpm: 85, isFree: true },
  { id: 'synth_city', title: 'Cyber City Neon Synthwave', genre: 'Retro Synthwave', duration: '3:10', bpm: 110 },
  { id: 'arcade_rush', title: '8-Bit Speedrun Rush', genre: 'Chiptune High Energy', duration: '2:15', bpm: 140 },
  { id: 'brookhaven_lounge', title: 'Pet Paradise Cozy Lounge', genre: 'Acoustic Chill', duration: '3:05', bpm: 95 },
];

export const MusicSubscriptionModal: React.FC<MusicSubscriptionModalProps> = ({
  isOpen,
  onClose,
  subscription,
  onSubscribe,
  bloxCoins,
  onSelectTrack,
  isDarkMode,
  tier = 'standard',
}) => {
  const [timeLeftMs, setTimeLeftMs] = useState<number>(0);
  const [isMusicPlaying, setIsMusicPlaying] = useState<boolean>(() => soundEngine.isMusicPlaying());

  const isSupreme = tier === 'supreme';
  const hasAccess = isSupreme || subscription.isActive;

  useEffect(() => {
    const syncState = () => setIsMusicPlaying(soundEngine.isMusicPlaying());
    syncState();
    window.addEventListener('novablox-music-change', syncState);
    return () => window.removeEventListener('novablox-music-change', syncState);
  }, [isOpen]);

  useEffect(() => {
    if (!subscription.isActive) return;

    const interval = setInterval(() => {
      const remaining = Math.max(0, subscription.expiresAt - Date.now());
      setTimeLeftMs(remaining);
    }, 1000);

    return () => clearInterval(interval);
  }, [subscription]);

  const handleTogglePause = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const nowPlaying = soundEngine.toggleMusic();
    setIsMusicPlaying(nowPlaying);
  };

  if (!isOpen) return null;

  const minutes = Math.floor(timeLeftMs / 60000);
  const seconds = Math.floor((timeLeftMs % 60000) / 1000);

  const handleBuyHour = () => {
    if (bloxCoins < 200) {
      soundEngine.playOof();
      return;
    }
    soundEngine.playCoin();
    confetti({ particleCount: 75, spread: 75, origin: { y: 0.5 } });
    onSubscribe(200, 60 * 60 * 1000); // 1 hour
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md select-none animate-fadeIn">
      <div className={`w-full max-w-lg rounded-3xl border shadow-2xl overflow-hidden flex flex-col ${
        isDarkMode ? 'bg-[#12131a] border-cyan-500/40 text-slate-100 shadow-cyan-500/10' : 'bg-white border-cyan-300 text-slate-800 shadow-2xl'
      }`}>
        {/* Header */}
        <div className="p-6 bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500 text-white flex items-center justify-between shadow-md">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-black/20 flex items-center justify-center text-white shrink-0 shadow-inner">
              <Disc3 className={`w-7 h-7 text-cyan-200 ${isMusicPlaying ? 'animate-spin' : ''}`} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-xl font-black tracking-tight">NovaTunes Jukebox</h3>
                {isSupreme ? (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-purple-500 text-white">
                    Supreme Included
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-black/30 border border-white/20">
                    200 B$ / Hour
                  </span>
                )}
              </div>
              <p className="text-xs text-cyan-100">2 Free tracks included + VIP synthesizers</p>
            </div>
          </div>

          <button onClick={onClose} className="p-2 rounded-xl bg-black/20 hover:bg-black/30 text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Subscription Status Card */}
        <div className="p-6 space-y-4">
          <div className={`p-4 rounded-2xl border flex items-center justify-between gap-4 ${
            isSupreme
              ? 'bg-purple-500/15 border-purple-500/40 text-purple-300'
              : subscription.isActive 
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300' 
                : isDarkMode ? 'bg-slate-900 border-slate-800 text-slate-400' : 'bg-slate-100 border-slate-200 text-slate-700'
          }`}>
            <div>
              <span className="text-[10px] uppercase font-bold block">Status</span>
              <span className="font-black text-sm">
                {isSupreme 
                  ? '👑 Supreme Perk: Music Included Free!' 
                  : subscription.isActive 
                    ? '★ Music Subscription Active' 
                    : '2 Free Tracks Available • VIP Pass Optional'}
              </span>
              {subscription.isActive && !isSupreme && (
                <span className="text-xs font-mono block text-emerald-400 mt-0.5">
                  Expires in: {minutes}m {seconds}s
                </span>
              )}
            </div>

            {!isSupreme && (
              <button
                onClick={handleBuyHour}
                disabled={bloxCoins < 200}
                className={`px-5 py-2.5 rounded-2xl font-black text-xs flex items-center gap-1.5 shadow-md transition-all cursor-pointer active:scale-95 ${
                  bloxCoins >= 200
                    ? 'bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 hover:brightness-110 shadow-amber-500/20'
                    : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                }`}
              >
                <Coins className="w-4 h-4 fill-current" />
                <span>{subscription.isActive ? '+1 Hour (200 B$)' : 'Buy VIP (200 B$)'}</span>
              </button>
            )}
          </div>

          {/* Track Selection */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-400">
                Select Soundtrack
              </h4>
              <button
                type="button"
                onClick={handleTogglePause}
                className={`px-3 py-1.5 rounded-xl font-black text-xs flex items-center gap-1.5 border transition-all cursor-pointer active:scale-95 ${
                  isMusicPlaying
                    ? 'bg-amber-500/20 border-amber-500/40 text-amber-300 hover:bg-amber-500/30'
                    : 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/30'
                }`}
              >
                {isMusicPlaying ? (
                  <>
                    <Pause className="w-3.5 h-3.5 fill-current" />
                    <span>Pause Music</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Resume Music</span>
                  </>
                )}
              </button>
            </div>
            <div className="space-y-2">
              {MUSIC_TRACKS.map((track) => {
                const canPlay = track.isFree || hasAccess;
                const isCurrent = subscription.currentTrackId === track.id;
                return (
                  <div
                    key={track.id}
                    onClick={() => {
                      if (canPlay) {
                        soundEngine.playBlockPlace();
                        onSelectTrack(track.id);
                        soundEngine.setTrack(track.id);
                        soundEngine.playTrack(track.id);
                      }
                    }}
                    className={`p-3 rounded-2xl border flex items-center justify-between gap-3 transition-all ${
                      isCurrent
                        ? 'bg-blue-600/20 border-blue-500 text-blue-300 shadow-md ring-1 ring-blue-400/50'
                        : canPlay
                          ? isDarkMode ? 'bg-slate-900/60 border-slate-800 hover:border-slate-700 cursor-pointer' : 'bg-white border-slate-200 hover:border-slate-300 cursor-pointer'
                          : 'opacity-50 border-slate-800/50 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-sm ${
                        isCurrent && isMusicPlaying ? 'bg-blue-500 text-white' : isCurrent ? 'bg-amber-500/25 text-amber-300' : 'bg-slate-800 text-slate-400'
                      }`}>
                        {isCurrent && isMusicPlaying ? (
                          <Volume2 className="w-4 h-4 animate-pulse" />
                        ) : isCurrent ? (
                          <Pause className="w-4 h-4" />
                        ) : (
                          <Music className="w-4 h-4" />
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <h5 className="font-bold text-xs">{track.title}</h5>
                          {track.isFree && (
                            <span className="text-[9px] font-black uppercase px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                              Free
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] text-slate-400">{track.genre} • {track.duration}</p>
                      </div>
                    </div>

                    {isCurrent ? (
                      <button
                        type="button"
                        onClick={handleTogglePause}
                        className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase flex items-center gap-1 cursor-pointer transition-all active:scale-95 ${
                          isMusicPlaying
                            ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                            : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                        }`}
                      >
                        {isMusicPlaying ? (
                          <>
                            <Pause className="w-3 h-3 fill-current" />
                            <span>Pause</span>
                          </>
                        ) : (
                          <>
                            <Play className="w-3 h-3 fill-current" />
                            <span>Resume</span>
                          </>
                        )}
                      </button>
                    ) : canPlay ? (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          soundEngine.playBlockPlace();
                          onSelectTrack(track.id);
                          soundEngine.setTrack(track.id);
                          soundEngine.playTrack(track.id);
                        }}
                        className="px-3 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold hover:text-white cursor-pointer"
                      >
                        Play
                      </button>
                    ) : (
                      <span className="text-[10px] text-amber-400 font-bold px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/30">
                        VIP Pass Req.
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className={`p-4 border-t text-center text-xs text-slate-400 ${
          isDarkMode ? 'border-slate-800 bg-slate-950/60' : 'border-slate-200 bg-slate-50'
        }`}>
          Your Balance: <span className="text-amber-400 font-bold font-mono">{bloxCoins} B$</span> • Subscriptions play in all home menus.
        </div>
      </div>
    </div>
  );
};
