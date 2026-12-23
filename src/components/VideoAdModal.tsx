/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  SkipForward,
  Crown,
  Volume2,
  VolumeX,
  Play,
  Pause,
  RotateCcw,
  Tv,
} from 'lucide-react';
import { BloxAd } from '../types/game';
import { BLOX_ADS } from '../utils/adsData';
import { soundEngine } from '../audio/soundEngine';
import { buildCommercialScenes, pickPresenterForAd } from '../utils/adCommercials';
import { SponsoredVideoCanvas } from './SponsoredVideoCanvas';

interface VideoAdModalProps {
  isOpen: boolean;
  onComplete: () => void;
  onOpenPremium: () => void;
  isDarkMode: boolean;
  customAds?: BloxAd[];
  selectedAd?: BloxAd | null;
}

export const VideoAdModal: React.FC<VideoAdModalProps> = ({
  isOpen,
  onComplete,
  onOpenPremium,
  isDarkMode,
  customAds = [],
  selectedAd = null,
}) => {
  const [currentAd, setCurrentAd] = useState<BloxAd>(() => BLOX_ADS[0]);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [watchSec, setWatchSec] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [canSkip, setCanSkip] = useState(false);
  const [speechResetToken, setSpeechResetToken] = useState(0);
  const lastFrameRef = useRef<number | null>(null);
  const speechBusySceneRef = useRef<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      speechBusySceneRef.current = null;
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      return;
    }

    const now = Date.now();
    const activeCustomAds = customAds.filter((ad) => !ad.expiresAt || ad.expiresAt > now);
    const pool = [...activeCustomAds, ...BLOX_ADS];
    const validSelected =
      selectedAd && (!selectedAd.expiresAt || selectedAd.expiresAt > now) ? selectedAd : null;
    const picked = validSelected || pool[Math.floor(Math.random() * pool.length)] || BLOX_ADS[0];
    setCurrentAd(picked);

    setElapsedSec(0);
    setWatchSec(0);
    setIsPlaying(true);
    setCanSkip(false);
    setSpeechResetToken((n) => n + 1);
    speechBusySceneRef.current = null;
    lastFrameRef.current = null;
  }, [isOpen, selectedAd, customAds]);

  const presenter = useMemo(() => pickPresenterForAd(currentAd), [currentAd]);
  const minAdDuration = currentAd.videoDuration && currentAd.videoDuration > 10 ? currentAd.videoDuration : 20;
  const scenes = useMemo(
    () => buildCommercialScenes(currentAd, presenter, minAdDuration),
    [currentAd, presenter, minAdDuration]
  );
  const durationSec = useMemo(
    () => (scenes.length > 0 ? scenes[scenes.length - 1].endSec : minAdDuration),
    [scenes, minAdDuration]
  );
  const skipUnlockAt = useMemo(() => Math.min(12, Math.max(1, durationSec - 6)), [durationSec]);

  // Smooth 60fps playback timer that waits at scene cuts until the speaker finishes each line
  useEffect(() => {
    if (!isOpen || !isPlaying) {
      lastFrameRef.current = null;
      return;
    }

    let rafId = 0;

    const step = (now: number) => {
      if (lastFrameRef.current === null) {
        lastFrameRef.current = now;
      }
      const dt = Math.min(0.1, (now - lastFrameRef.current) / 1000);
      lastFrameRef.current = now;

      setWatchSec((prevW) => {
        const nextW = prevW + dt;
        if (nextW >= skipUnlockAt) {
          setCanSkip(true);
        }
        return nextW;
      });

      setElapsedSec((prev) => {
        const curScene =
          scenes.find((s) => prev >= s.startSec && prev < s.endSec) || scenes[scenes.length - 1];
        let next = Math.min(durationSec, prev + dt);

        // Hold right before the cut (or end of ad) until the sponsoring guy finishes speaking his line.
        if (
          !isMuted &&
          curScene &&
          speechBusySceneRef.current === curScene.id &&
          next >= curScene.endSec - 0.06
        ) {
          next = Math.max(prev, curScene.endSec - 0.06);
          return next;
        }

        if (next >= durationSec) {
          setIsPlaying(false);
          setCanSkip(true);
        }
        return next;
      });

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [isOpen, isPlaying, isMuted, scenes, durationSec, skipUnlockAt]);

  if (!isOpen) return null;

  const countdown = Math.max(0, Math.ceil(durationSec - elapsedSec));
  const skipWaitLeft = Math.max(0, Math.ceil(skipUnlockAt - watchSec));
  const progressPct = Math.min(100, (elapsedSec / Math.max(1, durationSec)) * 100);
  const skipMarkerPct = Math.min(95, (skipUnlockAt / Math.max(1, durationSec)) * 100);
  const isFinished = elapsedSec >= durationSec - 0.05;

  const handleCloseAndComplete = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    onComplete();
  };

  const handleSkip = () => {
    if (!canSkip) return;
    soundEngine.playBlockPlace();
    handleCloseAndComplete();
  };

  const handleTogglePlay = () => {
    if (isFinished) {
      speechBusySceneRef.current = null;
      setSpeechResetToken((n) => n + 1);
      setElapsedSec(0);
      setIsPlaying(true);
    } else {
      setIsPlaying((p) => !p);
    }
  };

  const handleReplay = () => {
    soundEngine.playClick();
    speechBusySceneRef.current = null;
    setSpeechResetToken((n) => n + 1);
    setElapsedSec(0);
    setIsPlaying(true);
  };

  const handleJumpScene = (startSec: number) => {
    if (!canSkip && startSec > elapsedSec) return;
    soundEngine.playClick();
    speechBusySceneRef.current = null;
    setSpeechResetToken((n) => n + 1);
    setElapsedSec(startSec);
    setIsPlaying(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/95 backdrop-blur-lg select-none animate-fadeIn">
      <div
        className={`w-full max-w-3xl rounded-3xl border shadow-2xl overflow-hidden flex flex-col ${
          isDarkMode ? 'bg-[#090d16] border-slate-700/80 text-white' : 'bg-white border-slate-300 text-slate-900'
        }`}
      >
        {/* Broadcast Header Bar */}
        <div className="px-4 py-3 bg-slate-950 text-white flex items-center justify-between gap-3 border-b border-white/10 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse shrink-0" />
            <Tv className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span className="font-black uppercase tracking-wider text-[11px] text-slate-200 truncate">
              Sponsored Video Commercial ({countdown}s left)
            </span>
          </div>

          <button
            onClick={() => {
              handleCloseAndComplete();
              onOpenPremium();
            }}
            className="flex items-center gap-1.5 text-amber-400 font-bold hover:underline cursor-pointer shrink-0"
          >
            <Crown className="w-3.5 h-3.5 fill-amber-400" />
            <span>Skip All Ads With VIP</span>
          </button>
        </div>

        {/* 16:9 Animated Spokesperson Video Screen */}
        <div
          onClick={handleTogglePlay}
          className="relative aspect-video w-full bg-black overflow-hidden cursor-pointer group"
        >
          <SponsoredVideoCanvas
            ad={currentAd}
            presenter={presenter}
            scenes={scenes}
            elapsedSec={elapsedSec}
            durationSec={durationSec}
            isPlaying={isPlaying}
            isMuted={isMuted}
            speechResetToken={speechResetToken}
            onSpeechBusySceneChange={(sceneId) => {
              speechBusySceneRef.current = sceneId;
            }}
          />
        </div>

        {/* Video Controls Bar */}
        <div className="px-4 py-3 bg-slate-950 text-white border-t border-white/10 space-y-2.5">
          {/* Interactive Scene Progress Bar */}
          <div className="relative h-2 rounded-full bg-slate-800 overflow-visible">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-400 via-orange-400 to-rose-500 transition-[width] duration-75"
              style={{ width: `${progressPct}%` }}
            />
            {/* Skip-unlock marker */}
            <div
              title="Skip unlocks here"
              className="absolute -top-0.5 w-0.5 h-3 bg-emerald-400 shadow"
              style={{ left: `${skipMarkerPct}%` }}
            />
          </div>

          {/* Scene Chips + Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleTogglePlay}
                aria-label={isPlaying ? 'Pause commercial' : 'Play commercial'}
                className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                {isPlaying ? <Pause className="w-4 h-4 fill-white" /> : <Play className="w-4 h-4 fill-white ml-0.5" />}
              </button>

              <button
                type="button"
                onClick={() => setIsMuted((m) => !m)}
                aria-label={isMuted ? 'Unmute commercial audio' : 'Mute commercial audio'}
                className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                  isMuted ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30' : 'bg-slate-800 hover:bg-slate-700 text-white'
                }`}
              >
                {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={handleReplay}
                aria-label="Replay commercial"
                className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>

              <div className="hidden sm:flex items-center gap-1 ml-1.5">
                {scenes.map((scene) => {
                  const isActive = elapsedSec >= scene.startSec && elapsedSec < scene.endSec;
                  const canJump = canSkip || scene.startSec <= elapsedSec;
                  return (
                    <button
                      key={scene.id}
                      type="button"
                      onClick={() => handleJumpScene(scene.startSec)}
                      disabled={!canJump}
                      className={`px-2 py-1 rounded-lg text-[10px] font-bold transition-all ${
                        isActive
                          ? 'bg-amber-400 text-slate-950'
                          : canJump
                            ? 'bg-slate-800/80 text-slate-300 hover:bg-slate-700 cursor-pointer'
                            : 'bg-slate-900 text-slate-600 cursor-not-allowed'
                      }`}
                    >
                      {scene.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-2.5 ml-auto">
              <div className="hidden md:block text-right leading-tight">
                <div className="text-[11px] font-black text-white">{presenter.name}</div>
                <div className="text-[10px] text-slate-400">Sponsoring: {currentAd.sponsor}</div>
              </div>

              {canSkip ? (
                <button
                  onClick={handleSkip}
                  className="px-5 py-2.5 rounded-2xl bg-white text-slate-950 font-black text-xs flex items-center gap-2 shadow-xl hover:bg-slate-100 active:scale-95 transition-all cursor-pointer ring-2 ring-emerald-400 shrink-0"
                >
                  <span>{isFinished ? 'Continue' : 'Skip & Continue'}</span>
                  <SkipForward className="w-4 h-4 fill-slate-950" />
                </button>
              ) : (
                <div className="px-4 py-2 rounded-2xl bg-slate-900 text-white text-xs font-bold border border-white/15 shrink-0">
                  Skip in <span className="font-mono text-amber-400 font-black">{Math.max(1, skipWaitLeft)}s</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer Guarantee */}
        <div className="px-4 py-2.5 bg-slate-950/90 text-center text-[11px] text-slate-400 border-t border-white/5">
          🔒 NovaBlox Promise: Video commercials never interrupt active gameplay — only before menus or launches for non-VIPs.
        </div>
      </div>
    </div>
  );
};
