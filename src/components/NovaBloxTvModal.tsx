/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Tv,
  X,
  Play,
  Pause,
  Volume2,
  VolumeX,
  RotateCcw,
  Heart,
  MessageSquare,
  Send,
  Crown,
  Gem,
  Lock,
  Gamepad2,
  Clock,
  Radio,
} from 'lucide-react';
import { AvatarConfig, GameWorld, MembershipTier } from '../types/game';
import { soundEngine } from '../audio/soundEngine';
import {
  findMatchingWorldForTv,
  getNextTvDropInfo,
  loadTvComments,
  loadTvLikes,
  saveTvComment,
  SIMULATED_LIVE_CHAT_POOL,
  syncAndLoadTvLibrary,
  toggleTvLike,
  TV_STREAMERS,
  TvChatMessage,
  TvSceneTheme,
  TvVideoEntry,
} from '../utils/novabloxTvData';
import { NovaBloxTvCanvas, TvReactionBurst } from './NovaBloxTvCanvas';

interface NovaBloxTvModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentTier: MembershipTier;
  worlds: GameWorld[];
  avatarConfig: AvatarConfig;
  isDarkMode: boolean;
  onOpenPremium: () => void;
  onPlayWorld: (world: GameWorld) => void;
}

const SCENE_THUMB_GRADIENT: Record<TvSceneTheme, string> = {
  obby: 'from-sky-600 via-cyan-500 to-blue-700',
  shooter: 'from-slate-900 via-indigo-900 to-cyan-900',
  tycoon: 'from-slate-800 via-emerald-900 to-amber-900',
  volcano: 'from-red-950 via-orange-800 to-amber-600',
  showcase: 'from-indigo-950 via-purple-900 to-violet-800',
};

const SCENE_THUMB_ICON: Record<TvSceneTheme, string> = {
  obby: '🏃',
  shooter: '🔫',
  tycoon: '💎',
  volcano: '🌋',
  showcase: '⭐',
};

function formatTimeSec(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

export const NovaBloxTvModal: React.FC<NovaBloxTvModalProps> = ({
  isOpen,
  onClose,
  currentTier,
  worlds,
  avatarConfig,
  isDarkMode,
  onOpenPremium,
  onPlayWorld,
}) => {
  const hasAccess = currentTier === 'premium' || currentTier === 'supreme';

  const [library, setLibrary] = useState(() => syncAndLoadTvLibrary());
  const [countdown, setCountdown] = useState(() => getNextTvDropInfo().formattedCountdown);
  const [filter, setFilter] = useState<'all' | 'live' | 'video' | 'new'>('all');
  const [selectedId, setSelectedId] = useState<string>(() => {
    const initial = syncAndLoadTvLibrary();
    return initial.liveStreams[0]?.id || initial.videos[0]?.id || '';
  });

  const [elapsedSec, setElapsedSec] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [resetToken, setResetToken] = useState(0);
  const [reactionBursts, setReactionBursts] = useState<TvReactionBurst[]>([]);

  const [likesMap, setLikesMap] = useState<Record<string, boolean>>(() => loadTvLikes());
  const [commentsMap, setCommentsMap] = useState<Record<string, TvChatMessage[]>>(() => loadTvComments());
  const [liveChat, setLiveChat] = useState<TvChatMessage[]>([]);
  const [draftText, setDraftText] = useState('');

  const lastFrameRef = useRef<number | null>(null);
  const speechBusyBeatRef = useRef<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  // Refresh library + live 5-hour countdown ticker
  useEffect(() => {
    if (!isOpen) {
      speechBusyBeatRef.current = null;
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      return;
    }

    const synced = syncAndLoadTvLibrary();
    setLibrary(synced);
    setCountdown(synced.formattedCountdown);

    const tick = window.setInterval(() => {
      const info = getNextTvDropInfo();
      setCountdown(info.formattedCountdown);
      if (info.remainingMs <= 1200) {
        const refreshed = syncAndLoadTvLibrary(Date.now() + 1500);
        setLibrary(refreshed);
      }
    }, 1000);

    return () => window.clearInterval(tick);
  }, [isOpen]);

  const allEntries = useMemo(
    () => [...library.liveStreams, ...library.videos],
    [library.liveStreams, library.videos]
  );

  const selectedEntry: TvVideoEntry | undefined = useMemo(
    () => allEntries.find((e) => e.id === selectedId) || allEntries[0],
    [allEntries, selectedId]
  );

  const streamer = selectedEntry ? TV_STREAMERS[selectedEntry.streamerId] || TV_STREAMERS.kai : TV_STREAMERS.kai;
  const matchedWorld = useMemo(
    () => (selectedEntry ? findMatchingWorldForTv(selectedEntry, worlds) : null),
    [selectedEntry, worlds]
  );

  const filteredEntries = useMemo(() => {
    if (filter === 'live') return library.liveStreams;
    if (filter === 'video') return library.videos;
    if (filter === 'new') return library.videos.filter((v) => v.isNewDrop || typeof v.slotIndex === 'number');
    return allEntries;
  }, [filter, library.liveStreams, library.videos, allEntries]);

  // Reset playback cleanly on video switch
  useEffect(() => {
    if (!isOpen || !selectedEntry) return;
    setElapsedSec(0);
    setIsPlaying(hasAccess);
    setResetToken((n) => n + 1);
    speechBusyBeatRef.current = null;
    lastFrameRef.current = null;

    if (selectedEntry.kind === 'live') {
      // Seed a few lively opening chat messages
      const seed = SIMULATED_LIVE_CHAT_POOL.slice(0, 4).map((m, idx) => ({
        id: `seed_${selectedEntry.id}_${idx}`,
        author: m.author,
        tier: m.tier,
        text: m.text,
        timestamp: Date.now() - (4 - idx) * 6000,
      }));
      setLiveChat(seed);
    } else {
      setLiveChat([]);
    }
  }, [isOpen, selectedEntry?.id, hasAccess]);

  // Smooth playback timer synchronized to streamer commentary
  useEffect(() => {
    if (!isOpen || !hasAccess || !isPlaying || !selectedEntry) {
      lastFrameRef.current = null;
      return;
    }

    let rafId = 0;
    const step = (now: number) => {
      if (lastFrameRef.current === null) lastFrameRef.current = now;
      const dt = Math.min(0.1, (now - lastFrameRef.current) / 1000);
      lastFrameRef.current = now;

      setElapsedSec((prev) => {
        const curBeat =
          selectedEntry.beats.find((b) => prev >= b.startSec && prev < b.endSec) ||
          selectedEntry.beats[selectedEntry.beats.length - 1];
        let next = Math.min(selectedEntry.durationSec, prev + dt);

        if (
          !isMuted &&
          curBeat &&
          speechBusyBeatRef.current === curBeat.id &&
          next >= curBeat.endSec - 0.06
        ) {
          return Math.max(prev, curBeat.endSec - 0.06);
        }

        if (next >= selectedEntry.durationSec) {
          if (selectedEntry.kind === 'live') {
            // Live streams loop seamlessly through fresh gameplay highlights
            setResetToken((n) => n + 1);
            return 0;
          }
          setIsPlaying(false);
        }
        return next;
      });

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [isOpen, hasAccess, isPlaying, isMuted, selectedEntry]);

  // Simulated moving live chat for live streams
  useEffect(() => {
    if (!isOpen || !hasAccess || !selectedEntry || selectedEntry.kind !== 'live') return;
    const chatTimer = window.setInterval(() => {
      const pick = SIMULATED_LIVE_CHAT_POOL[Math.floor(Math.random() * SIMULATED_LIVE_CHAT_POOL.length)];
      setLiveChat((prev) => [
        ...prev.slice(-29),
        {
          id: `sim_${Date.now()}_${Math.random()}`,
          author: pick.author,
          tier: pick.tier,
          text: pick.text,
          timestamp: Date.now(),
        },
      ]);
    }, 3600);
    return () => window.clearInterval(chatTimer);
  }, [isOpen, hasAccess, selectedEntry?.id, selectedEntry?.kind]);

  // Clean up expired floating reactions
  useEffect(() => {
    if (!isOpen || reactionBursts.length === 0) return;
    const cleaner = window.setInterval(() => {
      const cutoff = Date.now() - 2300;
      setReactionBursts((prev) => prev.filter((b) => b.createdAt > cutoff));
    }, 450);
    return () => window.clearInterval(cleaner);
  }, [isOpen, reactionBursts.length]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [liveChat.length]);

  if (!isOpen || !selectedEntry) return null;

  const isLiked = Boolean(likesMap[selectedEntry.id]);
  const displayLikes = selectedEntry.baseLikes + (isLiked ? 1 : 0);
  const progressPct = Math.min(100, (elapsedSec / Math.max(1, selectedEntry.durationSec)) * 100);
  const isFinished = selectedEntry.kind === 'video' && elapsedSec >= selectedEntry.durationSec - 0.05;
  const activeComments = selectedEntry.kind === 'live' ? liveChat : commentsMap[selectedEntry.id] || [];

  const handleTogglePlay = () => {
    if (!hasAccess) return;
    if (isFinished) {
      speechBusyBeatRef.current = null;
      setResetToken((n) => n + 1);
      setElapsedSec(0);
      setIsPlaying(true);
    } else {
      setIsPlaying((p) => !p);
    }
  };

  const handleReplay = () => {
    soundEngine.playClick();
    speechBusyBeatRef.current = null;
    setResetToken((n) => n + 1);
    setElapsedSec(0);
    setIsPlaying(true);
  };

  const handleSelectEntry = (entry: TvVideoEntry) => {
    soundEngine.playClick();
    setSelectedId(entry.id);
    if (!hasAccess) {
      onOpenPremium();
    }
  };

  const handleReactionBurst = (emoji: string) => {
    if (!hasAccess) return;
    soundEngine.playClick();
    setReactionBursts((prev) => [
      ...prev.slice(-14),
      { id: Date.now() + Math.random(), emoji, xRatio: 0.14 + Math.random() * 0.56, createdAt: Date.now() },
    ]);
  };

  const handleToggleLike = () => {
    if (!hasAccess) {
      onOpenPremium();
      return;
    }
    soundEngine.playCoin();
    setLikesMap(toggleTvLike(selectedEntry.id));
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    const text = draftText.trim();
    if (!text || !hasAccess) return;
    soundEngine.playBlockPlace();
    const msg: TvChatMessage = {
      id: `user_${Date.now()}`,
      author: avatarConfig.name || 'Player',
      tier: currentTier,
      text,
      timestamp: Date.now(),
      isUser: true,
    };
    if (selectedEntry.kind === 'live') {
      setLiveChat((prev) => [...prev.slice(-29), msg]);
    } else {
      setCommentsMap(saveTvComment(selectedEntry.id, msg));
    }
    setDraftText('');
  };

  const handlePlayFeaturedGame = () => {
    if (!matchedWorld) return;
    soundEngine.playClick();
    onClose();
    onPlayWorld(matchedWorld);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-5 bg-black/85 backdrop-blur-md select-none animate-fadeIn">
      <div
        className={`w-full max-w-6xl max-h-[94vh] rounded-3xl border shadow-2xl overflow-hidden flex flex-col ${
          isDarkMode
            ? 'bg-[#0b1020] border-slate-700/80 text-white'
            : 'bg-white border-slate-300 text-slate-900'
        }`}
      >
        {/* Header */}
        <div
          className={`px-5 py-3.5 border-b flex items-center justify-between gap-3 shrink-0 ${
            isDarkMode ? 'bg-slate-950/90 border-slate-800' : 'bg-slate-50 border-slate-200'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-rose-500 to-amber-500 flex items-center justify-center text-white shrink-0">
              <Tv className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="font-black text-base sm:text-lg tracking-tight leading-none">
                  NovaBlox TV
                </h2>
                <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider badge-shimmer-supreme text-white">
                  <Crown className="w-2.5 h-2.5" />
                  Premium &amp; Supreme
                </span>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-1">
                <span>Live streams &amp; game reactions</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
                  <Clock className="w-3 h-3" />
                  New video in {countdown}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close NovaBlox TV"
            className={`p-2 rounded-xl transition-colors cursor-pointer shrink-0 ${
              isDarkMode ? 'hover:bg-slate-800 text-slate-400 hover:text-white' : 'hover:bg-slate-200 text-slate-600'
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
          {!hasAccess ? (
            /* Locked Paywall View for Standard (free) members */
            <div
              className={`rounded-3xl border p-6 sm:p-10 text-center space-y-5 ${
                isDarkMode
                  ? 'bg-gradient-to-br from-slate-900 via-purple-950/35 to-amber-950/25 border-amber-500/35'
                  : 'bg-gradient-to-br from-amber-50 via-white to-purple-50 border-amber-300'
              }`}
            >
              <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-amber-400 via-orange-500 to-purple-600 flex items-center justify-center shadow-lg">
                <Lock className="w-8 h-8 text-white" />
              </div>
              <div className="space-y-1.5 max-w-lg mx-auto">
                <h3 className="text-2xl sm:text-3xl font-black tracking-tight">
                  NovaBlox TV is VIP Only
                </h3>
                <p className={`text-sm ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
                  Watch live streams, creators reacting to NovaBlox games, and 1 brand new video drop every 5 hours. Available exclusively for Premium and Supreme members.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onOpenPremium();
                  }}
                  className="px-6 py-3 rounded-xl font-black text-xs uppercase tracking-wider badge-shimmer-premium text-slate-950 flex items-center gap-2 shadow-lg hover:scale-[1.02] active:scale-95 transition-transform cursor-pointer"
                >
                  <Crown className="w-4 h-4 fill-slate-950" />
                  Buy Premium
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onOpenPremium();
                  }}
                  className="px-6 py-3 rounded-xl font-black text-xs uppercase tracking-wider badge-shimmer-supreme text-white flex items-center gap-2 shadow-lg hover:scale-[1.02] active:scale-95 transition-transform cursor-pointer"
                >
                  <Gem className="w-4 h-4" />
                  Buy Supreme
                </button>
              </div>

              <p className="text-xs text-slate-400">
                {library.liveStreams.length} live streams on air right now · Next video drop in {countdown}
              </p>
            </div>
          ) : (
            /* Main Stage + Live Chat / Comments */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Left 8 cols: Video Player + Info */}
              <div className="lg:col-span-8 space-y-3">
                <div
                  onClick={handleTogglePlay}
                  className="relative aspect-video w-full rounded-2xl overflow-hidden bg-black cursor-pointer border border-white/10"
                >
                  <NovaBloxTvCanvas
                    entry={selectedEntry}
                    streamer={streamer}
                    elapsedSec={elapsedSec}
                    isPlaying={isPlaying}
                    isMuted={isMuted}
                    resetToken={resetToken}
                    reactionBursts={reactionBursts}
                    onSpeechBusyBeatChange={(beatId) => {
                      speechBusyBeatRef.current = beatId;
                    }}
                  />
                </div>

                {/* Progress Bar */}
                {selectedEntry.kind === 'video' && (
                  <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-rose-500 to-amber-400 transition-[width] duration-75"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                )}

                {/* Controls & Reaction Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleTogglePlay}
                      aria-label={isPlaying ? 'Pause' : 'Play'}
                      className={`px-3 py-2 rounded-xl flex items-center gap-1.5 text-xs font-bold cursor-pointer ${
                        isDarkMode ? 'bg-slate-800 hover:bg-slate-700 text-white' : 'bg-slate-200 hover:bg-slate-300 text-slate-900'
                      }`}
                    >
                      {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                      <span>{isPlaying ? 'Pause' : isFinished ? 'Replay' : 'Play'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsMuted((m) => !m)}
                      aria-label={isMuted ? 'Unmute' : 'Mute'}
                      className={`p-2 rounded-xl cursor-pointer ${
                        isMuted
                          ? 'bg-rose-500/20 text-rose-400'
                          : isDarkMode ? 'bg-slate-800 hover:bg-slate-700 text-white' : 'bg-slate-200 hover:bg-slate-300 text-slate-900'
                      }`}
                    >
                      {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                    </button>

                    {selectedEntry.kind === 'video' && (
                      <button
                        type="button"
                        onClick={handleReplay}
                        aria-label="Restart video"
                        className={`p-2 rounded-xl cursor-pointer ${
                          isDarkMode ? 'bg-slate-800 hover:bg-slate-700 text-white' : 'bg-slate-200 hover:bg-slate-300 text-slate-900'
                        }`}
                      >
                        <RotateCcw className="w-4 h-4" />
                      </button>
                    )}

                    <span className="text-xs text-slate-400 font-mono pl-1">
                      {selectedEntry.kind === 'live'
                        ? 'LIVE'
                        : `${formatTimeSec(elapsedSec)} / ${formatTimeSec(selectedEntry.durationSec)}`}
                    </span>
                  </div>

                  {/* Floating reaction buttons + Like */}
                  <div className="flex items-center gap-1.5">
                    {['🔥', '😂', '😱', '👑'].map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => handleReactionBurst(emoji)}
                        title={`Send ${emoji} reaction`}
                        className={`w-8 h-8 rounded-lg text-sm flex items-center justify-center transition-transform hover:scale-110 active:scale-90 cursor-pointer ${
                          isDarkMode ? 'bg-slate-800/80 hover:bg-slate-700' : 'bg-slate-100 hover:bg-slate-200'
                        }`}
                      >
                        {emoji}
                      </button>
                    ))}

                    <button
                      type="button"
                      onClick={handleToggleLike}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                        isLiked
                          ? 'bg-rose-500 text-white'
                          : isDarkMode ? 'bg-slate-800 hover:bg-slate-700 text-slate-200' : 'bg-slate-200 hover:bg-slate-300 text-slate-800'
                      }`}
                    >
                      <Heart className={`w-3.5 h-3.5 ${isLiked ? 'fill-white' : ''}`} />
                      <span>{displayLikes.toLocaleString()}</span>
                    </button>
                  </div>
                </div>

                {/* Title, Streamer Info & Play Game Shortcut */}
                <div
                  className={`pt-3 border-t flex flex-wrap items-start justify-between gap-3 ${
                    isDarkMode ? 'border-slate-800' : 'border-slate-200'
                  }`}
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <h3 className="text-base sm:text-lg font-black leading-snug">
                      {selectedEntry.title}
                    </h3>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                      <span className="font-bold text-sky-400">{streamer.name}</span>
                      <span aria-hidden="true">·</span>
                      <span>{streamer.handle}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {selectedEntry.kind === 'live'
                          ? `${selectedEntry.viewerCount.toLocaleString()} watching live`
                          : `${selectedEntry.viewerCount.toLocaleString()} views`}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{selectedEntry.gameTitle}</span>
                    </div>
                  </div>

                  {matchedWorld && (
                    <button
                      type="button"
                      onClick={handlePlayFeaturedGame}
                      className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
                    >
                      <Gamepad2 className="w-4 h-4" />
                      Play This Game
                    </button>
                  )}
                </div>
              </div>

              {/* Right 4 cols: Live Chat / Comments */}
              <div
                className={`lg:col-span-4 rounded-2xl border flex flex-col h-[340px] lg:h-[465px] overflow-hidden ${
                  isDarkMode ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div
                  className={`px-3.5 py-2.5 border-b flex items-center justify-between text-xs font-black shrink-0 ${
                    isDarkMode ? 'border-slate-800' : 'border-slate-200'
                  }`}
                >
                  <span className="flex items-center gap-1.5">
                    {selectedEntry.kind === 'live' ? (
                      <Radio className="w-3.5 h-3.5 text-rose-500" />
                    ) : (
                      <MessageSquare className="w-3.5 h-3.5 text-sky-400" />
                    )}
                    {selectedEntry.kind === 'live' ? 'Live Stream Chat' : 'Comments'}
                  </span>
                  <span className="text-[11px] font-normal text-slate-400">
                    {activeComments.length} messages
                  </span>
                </div>

                <div className="flex-1 overflow-y-auto p-3 space-y-2 text-xs">
                  {activeComments.length === 0 ? (
                    <p className="text-center text-slate-400 py-8">
                      No comments yet. Share your reaction!
                    </p>
                  ) : (
                    activeComments.map((msg) => (
                      <div key={msg.id} className="leading-relaxed">
                        <span
                          className={`font-black mr-1.5 ${
                            msg.tier === 'supreme'
                              ? 'text-fuchsia-400'
                              : msg.tier === 'premium'
                                ? 'text-amber-400'
                                : 'text-sky-400'
                          }`}
                        >
                          {msg.author}
                          {msg.isUser ? ' (You)' : ''}:
                        </span>
                        <span className={isDarkMode ? 'text-slate-200' : 'text-slate-700'}>
                          {msg.text}
                        </span>
                      </div>
                    ))
                  )}
                  <div ref={chatEndRef} />
                </div>

                <form
                  onSubmit={handleSendMessage}
                  className={`p-2.5 border-t flex items-center gap-1.5 shrink-0 ${
                    isDarkMode ? 'border-slate-800' : 'border-slate-200'
                  }`}
                >
                  <input
                    type="text"
                    value={draftText}
                    onChange={(e) => setDraftText(e.target.value)}
                    placeholder={selectedEntry.kind === 'live' ? 'Chat live...' : 'Add a comment...'}
                    maxLength={140}
                    className={`flex-1 min-w-0 px-3 py-2 rounded-xl text-xs border focus:outline-none focus:border-sky-500 ${
                      isDarkMode
                        ? 'bg-slate-900 border-slate-700 text-white placeholder-slate-500'
                        : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400'
                    }`}
                  />
                  <button
                    type="submit"
                    aria-label="Send message"
                    className="p-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-white cursor-pointer shrink-0"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* Bottom Browse Library with Filter Tabs & 5-Hour Drop Schedule */}
          <div className="space-y-3 pt-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div
                className={`flex items-center gap-1 p-1 rounded-xl ${
                  isDarkMode ? 'bg-slate-900' : 'bg-slate-100'
                }`}
              >
                {(
                  [
                    { id: 'all', label: `All (${allEntries.length})` },
                    { id: 'live', label: `Live Now (${library.liveStreams.length})` },
                    { id: 'video', label: `Videos (${library.videos.length})` },
                    { id: 'new', label: 'New 5h Drops' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setFilter(tab.id);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      filter === tab.id
                        ? 'bg-rose-500 text-white'
                        : isDarkMode
                          ? 'text-slate-400 hover:text-white'
                          : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <span className="text-xs text-slate-400">
                1 new video every 5 hours · Next drop in <strong className="text-emerald-400">{countdown}</strong>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {filteredEntries.map((item) => {
                const st = TV_STREAMERS[item.streamerId] || TV_STREAMERS.kai;
                const active = hasAccess && selectedEntry.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectEntry(item)}
                    className={`text-left rounded-2xl border overflow-hidden transition-all cursor-pointer group ${
                      active
                        ? 'border-rose-500 ring-2 ring-rose-500/40'
                        : isDarkMode
                          ? 'border-slate-800 bg-slate-900/60 hover:border-slate-600'
                          : 'border-slate-200 bg-white hover:border-slate-400'
                    }`}
                  >
                    <div
                      className={`relative aspect-video bg-gradient-to-br ${SCENE_THUMB_GRADIENT[item.sceneTheme]} flex items-center justify-center`}
                    >
                      <span className="text-4xl group-hover:scale-110 transition-transform">
                        {SCENE_THUMB_ICON[item.sceneTheme]}
                      </span>

                      {!hasAccess && (
                        <div className="absolute inset-0 bg-black/55 flex items-center justify-center">
                          <Lock className="w-6 h-6 text-amber-400" />
                        </div>
                      )}

                      <div className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/75 text-[10px] font-bold text-white font-mono">
                        {item.kind === 'live' ? 'LIVE' : formatTimeSec(item.durationSec)}
                      </div>
                      {item.kind === 'live' && (
                        <div className="absolute top-2 left-2 flex items-center gap-1 px-1.5 py-0.5 rounded bg-rose-600 text-[10px] font-black text-white">
                          <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                          LIVE
                        </div>
                      )}
                      {item.isNewDrop && (
                        <div className="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-emerald-500 text-[10px] font-black text-slate-950">
                          NEW DROP
                        </div>
                      )}
                    </div>

                    <div className="p-3 space-y-1">
                      <h4 className="text-xs font-black line-clamp-2 leading-snug">
                        {item.title}
                      </h4>
                      <div className="text-[11px] text-slate-400 truncate">
                        {st.name} · {item.kind === 'live' ? `${item.viewerCount.toLocaleString()} live` : `${item.viewerCount.toLocaleString()} views`}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
