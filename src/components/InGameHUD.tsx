/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Heart, 
  Coins, 
  RotateCcw, 
  Crosshair, 
  Hand, 
  Wand2, 
  Music, 
  ChevronDown, 
  ChevronUp, 
  Users, 
  MessageSquare,
  Trophy,
  ArrowLeft,
  Wrench,
  Zap,
  Sliders,
  Timer,
  Volume2,
  Play,
  Pause,
  X,
  Compass,
  ArrowLeftRight,
  Award,
  CheckCircle2
} from 'lucide-react';
import {
  GAME_BADGES_UPDATED_EVENT,
  getBadgeProgressValue,
  getBadgesForWorld,
  getWorldProgress,
  loadGameBadgesStore,
} from '../utils/gameBadges';
import { PlayerStats, BotPlayer, GameWorld, AvatarEmote, GameSettings, KillFeedItem, AvatarConfig, MembershipTier, VirtualControlInput } from '../types/game';
import { soundEngine } from '../audio/soundEngine';
import { PlayerHoverCard } from './PlayerHoverCard';
import { getProfileBadges } from '../utils/profileBadges';
import { MobileControls } from './MobileControls';

interface InGameHUDProps {
  world: GameWorld;
  stats: PlayerStats;
  onUpdateStats: (stats: Partial<PlayerStats>) => void;
  bots: BotPlayer[];
  onTriggerEmote: (emote: AvatarEmote) => void;
  onRespawn: () => void;
  isStudioMode: boolean;
  onToggleStudioMode: () => void;
  onExitGame: () => void;
  onToggleChat: () => void;
  isChatOpen: boolean;
  unreadChatCount: number;
  settings: GameSettings;
  onUpdateSettings: (settings: Partial<GameSettings>) => void;
  killFeed: KillFeedItem[];
  onVirtualMove?: (forward: number, strafe: number) => void;
  onVirtualJump?: (jump: boolean) => void;
  onSkipStage?: () => void;
  onOpenPasses?: () => void;
  avatarName?: string;
  avatarConfig?: AvatarConfig;
  currentTier?: MembershipTier;
  onOpenQuests?: () => void;
  activeQuestsCount?: number;
  onOpenExchange?: () => void;
  isMobile?: boolean;
  virtualInputRef?: React.MutableRefObject<VirtualControlInput>;
  telemetryRef?: React.MutableRefObject<{
    pos: [number, number, number];
    yaw: number;
    botPositions: [number, number, number][];
  }>;
}

export const InGameHUD: React.FC<InGameHUDProps> = ({
  world,
  stats,
  onUpdateStats,
  bots,
  onTriggerEmote,
  onRespawn,
  isStudioMode,
  onToggleStudioMode,
  onExitGame,
  onToggleChat,
  isChatOpen,
  unreadChatCount,
  settings,
  onUpdateSettings,
  killFeed,
  avatarName,
  avatarConfig,
  currentTier = 'standard',
  onOpenQuests,
  activeQuestsCount = 0,
  onOpenExchange,
  isMobile = false,
  virtualInputRef,
  telemetryRef,
}) => {
  const [isDockCollapsed, setIsDockCollapsed] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [showEmotePicker, setShowEmotePicker] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showGameBadges, setShowGameBadges] = useState(false);
  const [gameBadgeStore, setGameBadgeStore] = useState(() => loadGameBadgesStore());
  const [isMusicPlaying, setIsMusicPlaying] = useState<boolean>(() => soundEngine.isMusicPlaying());

  useEffect(() => {
    const syncMusic = () => setIsMusicPlaying(soundEngine.isMusicPlaying());
    const syncBadges = () => setGameBadgeStore(loadGameBadgesStore());
    window.addEventListener('novablox-music-change', syncMusic);
    window.addEventListener(GAME_BADGES_UPDATED_EVENT, syncBadges);
    return () => {
      window.removeEventListener('novablox-music-change', syncMusic);
      window.removeEventListener(GAME_BADGES_UPDATED_EVENT, syncBadges);
    };
  }, []);
  const [radarSnapshot, setRadarSnapshot] = useState<{
    pos: [number, number, number];
    yaw: number;
    botPositions: [number, number, number][];
  }>({ pos: world.spawnPoint || [0, 0, 0], yaw: 0, botPositions: [] });
  const [hoveredLeaderboardPlayer, setHoveredLeaderboardPlayer] = useState<{
    name: string;
    avatar: AvatarConfig;
    tier: MembershipTier;
    score: number;
    kills: number;
    top: number;
    left: number;
  } | null>(null);

  // Speedrun Stopwatch State & Best Time Persistence
  const [stopwatchTime, setStopwatchTime] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(true);
  const [bestTimeMs, setBestTimeMs] = useState<number | null>(() => {
    try {
      const saved = localStorage.getItem(`novablox_best_time_${world.id}`);
      return saved ? parseInt(saved, 10) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    setStopwatchTime(0);
    setIsTimerRunning(true);
    try {
      const saved = localStorage.getItem(`novablox_best_time_${world.id}`);
      setBestTimeMs(saved ? parseInt(saved, 10) : null);
    } catch {
      setBestTimeMs(null);
    }
  }, [world.id]);

  useEffect(() => {
    let interval: number;
    if (isTimerRunning) {
      interval = window.setInterval(() => {
        setStopwatchTime((t) => t + 100);
      }, 100);
    }
    return () => clearInterval(interval);
  }, [isTimerRunning]);

  // Check if player set a new personal record upon stage milestone or completion
  useEffect(() => {
    if (world.category === 'Obby' && stats.checkpointsPassed > 0) {
      const totalCps = world.objects.filter((o) => o.type === 'checkpoint').length;
      if (stats.checkpointsPassed >= Math.max(1, totalCps) && stopwatchTime > 1500) {
        if (!bestTimeMs || stopwatchTime < bestTimeMs) {
          setBestTimeMs(stopwatchTime);
          localStorage.setItem(`novablox_best_time_${world.id}`, String(stopwatchTime));
        }
      }
    }
  }, [stats.checkpointsPassed, stopwatchTime, world.id, world.category, bestTimeMs]);

  const formatTimer = (ms: number) => {
    const mins = Math.floor(ms / 60000);
    const secs = Math.floor((ms % 60000) / 1000);
    const tenths = Math.floor((ms % 1000) / 100);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${tenths}`;
  };

  // Poll telemetry ref for smooth minimap radar without burdening App.tsx
  useEffect(() => {
    if (!telemetryRef || settings.showMinimap === false || isStudioMode) return;
    const id = window.setInterval(() => {
      if (telemetryRef.current) {
        setRadarSnapshot({
          pos: [...telemetryRef.current.pos],
          yaw: telemetryRef.current.yaw,
          botPositions: telemetryRef.current.botPositions.map((b) => [...b]),
        });
      }
    }, 140);
    return () => clearInterval(id);
  }, [telemetryRef, settings.showMinimap, isStudioMode]);

  // Toggle Minimap via [M] keyboard shortcut when not typing in an input
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (e.key === 'm' || e.key === 'M') {
        onUpdateSettings({ showMinimap: settings.showMinimap === false });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [settings.showMinimap, onUpdateSettings]);

  const isArenaMode =
    ['Arena', 'Sci-Fi', 'RPG', 'Martial Arts', 'Pirate', 'Cyberpunk'].includes(world.category) ||
    world.title.toLowerCase().includes('battle') ||
    world.title.toLowerCase().includes('laser');
  const isPhysicsMode = ['Physics', 'Sandbox', 'Space', 'Puzzle'].includes(world.category);
  
  // Studio Editing Rule: Only games created by the user or Sandbox can be live-edited!
  const isCreator = Boolean(
    world.isCustom ||
      (avatarName && world.author.toLowerCase() === avatarName.toLowerCase()) ||
      world.author === 'You'
  );
  const canEditStudio = isStudioMode || world.category === 'Sandbox' || isCreator;
  const isBuildAllowed = isStudioMode || world.category === 'Sandbox';

  // Mode-specific tools: Only allow tools usable in this specific game
  const availableTools = [
    { id: 'hands' as const, name: 'Hands', icon: Hand, key: '1' },
    ...(isArenaMode ? [{ id: 'laser_blaster' as const, name: 'Laser Blaster', icon: Crosshair, key: '2' }] : []),
    ...(isPhysicsMode ? [{ id: 'gravity_gun' as const, name: 'Gravity Tool', icon: Zap, key: '3' }] : []),
    ...(isBuildAllowed ? [{ id: 'builder_wand' as const, name: 'Studio Wand', icon: Wand2, key: '4' }] : []),
  ];

  // Auto-reset activeTool to 'hands' if current tool is not permitted in this game
  useEffect(() => {
    if (!availableTools.some((t) => t.id === stats.activeTool)) {
      onUpdateStats({ activeTool: 'hands' });
    }
  }, [world.id, stats.activeTool, isStudioMode]);

  const emotes: { id: AvatarEmote; name: string; emoji: string }[] = [
    { id: 'dance_default', name: 'Blox Dance', emoji: '🕺' },
    { id: 'dance_floss', name: 'The Floss', emoji: '💃' },
    { id: 'wave', name: 'Wave', emoji: '👋' },
    { id: 'cheer', name: 'Cheer', emoji: '🙌' },
    { id: 'backflip', name: 'Backflip', emoji: '🤸' },
    { id: 'idle', name: 'Stop Dancing', emoji: '🛑' },
  ];

  return (
    <div className={`absolute inset-0 pointer-events-none select-none z-30 flex flex-col justify-between overflow-hidden ${isMobile ? 'p-2.5 sm:p-4' : 'p-4 md:p-6'}`}>
      
      {/* Center Shift-Lock Reticle */}
      {settings.shiftLock && !isStudioMode && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none z-10">
          <div className="w-5 h-5 rounded-full border border-cyan-400/80 flex items-center justify-center">
            <div className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
          </div>
        </div>
      )}

      {/* Top Header Bar */}
      <div className="w-full flex items-start justify-between gap-4">
        
        {/* Left: Game Title, Back Button & Health / Stats */}
        <div className="pointer-events-auto flex flex-col gap-2.5 max-w-sm">
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                soundEngine.playBlockPlace();
                onExitGame();
              }}
              className="p-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700/80 shadow-md backdrop-blur-md transition-all cursor-pointer flex items-center gap-1.5 text-xs font-bold"
              title="Return to Game Discovery Hub"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Exit</span>
            </button>

            <div className="bg-slate-900/90 border border-slate-800 px-3 py-1.5 rounded-xl shadow-md backdrop-blur-md">
              <h2 className="text-xs md:text-sm font-black text-white line-clamp-1">{world.title}</h2>
              <p className="text-[10px] text-cyan-400 font-bold uppercase">{world.category} Mode</p>
            </div>
          </div>

          {/* Health Bar */}
          <div className="bg-slate-900/90 border border-slate-800 p-2.5 rounded-xl shadow-lg backdrop-blur-md space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold">
              <div className="flex items-center gap-1.5 text-rose-400">
                <Heart className="w-4 h-4 fill-rose-500" />
                <span>HEALTH</span>
              </div>
              <span className="text-white font-mono">{stats.health} / {stats.maxHealth}</span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-rose-500 to-emerald-400 transition-all duration-200"
                style={{ width: `${Math.max(0, Math.min(100, (stats.health / stats.maxHealth) * 100))}%` }}
              />
            </div>
          </div>

          {/* Currency, Score & Timer */}
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 bg-slate-900/90 border border-amber-500/30 px-3 py-1.5 rounded-xl shadow-md backdrop-blur-md">
              <Coins className="w-4 h-4 text-amber-400 fill-amber-400" />
              <span className="text-xs font-black text-amber-300">{stats.bloxCoins.toLocaleString()}</span>
              <span className="text-[10px] text-amber-500 font-bold">B$</span>
            </div>

            {(() => {
              const worldBadges = getBadgesForWorld(world);
              const wProg = getWorldProgress(gameBadgeStore, world.id);
              const earnedCount = worldBadges.filter((b) => gameBadgeStore.earnedIds.includes(b.id)).length;
              return (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setShowGameBadges((s) => !s);
                    }}
                    className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border shadow-md backdrop-blur-md text-xs font-black transition-all cursor-pointer ${
                      earnedCount === worldBadges.length
                        ? 'bg-emerald-950/90 border-emerald-400/50 text-emerald-300'
                        : 'bg-slate-900/90 border-amber-400/40 text-amber-300 hover:bg-slate-800'
                    }`}
                    title="View this game's badges & goals"
                  >
                    <Award className="w-3.5 h-3.5" />
                    <span>{earnedCount}/{worldBadges.length}</span>
                  </button>

                  {showGameBadges && (
                    <div className="absolute left-0 top-full mt-2 w-64 rounded-2xl bg-slate-950/95 border border-slate-700/90 shadow-2xl p-3 space-y-2 z-50 backdrop-blur-xl">
                      <div className="flex items-center justify-between pb-1.5 border-b border-slate-800">
                        <span className="text-[10px] font-black uppercase tracking-wider text-amber-400 flex items-center gap-1">
                          <Award className="w-3.5 h-3.5" />
                          Game Badges
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowGameBadges(false)}
                          className="text-slate-400 hover:text-white cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="space-y-1.5">
                        {worldBadges.map((b) => {
                          const earned = gameBadgeStore.earnedIds.includes(b.id);
                          const val = Math.min(getBadgeProgressValue(b, wProg), b.targetValue);
                          return (
                            <div
                              key={b.id}
                              className={`p-2 rounded-xl border flex items-center justify-between gap-2 text-[11px] ${
                                earned
                                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                                  : 'bg-slate-900/80 border-slate-800 text-slate-300'
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="text-base shrink-0">{b.icon}</span>
                                <div className="min-w-0">
                                  <div className="font-extrabold truncate">{b.name}</div>
                                  {!earned && (
                                    <div className="text-[9px] text-slate-400 font-mono">
                                      {val}/{b.targetValue} {b.unitLabel}
                                    </div>
                                  )}
                                </div>
                              </div>
                              {earned && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}

            <button
              type="button"
              onClick={() => {
                if (onOpenExchange) {
                  soundEngine.playClick();
                  onOpenExchange();
                }
              }}
              title="Exchange PTS for B$ (1 PTS = 0.5 B$)"
              className={`flex items-center gap-1.5 bg-slate-900/90 border border-cyan-500/35 hover:border-amber-400/60 px-3 py-1.5 rounded-xl shadow-md backdrop-blur-md transition-colors ${
                onOpenExchange ? 'cursor-pointer' : 'cursor-default'
              }`}
            >
              <Trophy className="w-4 h-4 text-cyan-400" />
              <span className="text-xs font-black text-white">{stats.score.toLocaleString()}</span>
              <span className="text-[10px] text-slate-400 font-bold">PTS</span>
              {onOpenExchange && (
                <span className="ml-0.5 px-1.5 py-0.5 rounded-md bg-amber-500/20 text-amber-300 text-[9px] font-black inline-flex items-center gap-0.5">
                  <ArrowLeftRight className="w-2.5 h-2.5" />
                  B$
                </span>
              )}
            </button>

            {/* Obby Stopwatch Timer & Personal Best Tracker */}
            <div className="flex items-center gap-1.5 bg-slate-900/90 border border-slate-800 px-3 py-1.5 rounded-xl shadow-md backdrop-blur-md text-xs font-mono font-bold text-slate-200">
              <Timer className="w-3.5 h-3.5 text-blue-400" />
              <span>{formatTimer(stopwatchTime)}</span>
              {bestTimeMs !== null && (
                <span className="text-[10px] text-amber-400 ml-1.5 pl-1.5 border-l border-slate-700 font-sans font-bold" title="Personal Record Saved">
                  PB: <span className="font-mono">{formatTimer(bestTimeMs)}</span>
                </span>
              )}
            </div>

            {world.category === 'Obby' && (
              <div className="flex items-center gap-1 bg-slate-900/90 border border-emerald-500/30 px-2.5 py-1.5 rounded-xl shadow-md backdrop-blur-md text-xs font-bold text-emerald-400">
                <span>🚩 Stage: {stats.checkpointsPassed + 1}</span>
              </div>
            )}
          </div>
        </div>

        {/* Right: Kill Feed & Quick Actions */}
        <div className="pointer-events-auto flex flex-col items-end gap-2">
          
          {/* Action Buttons Row */}
          <div className="flex items-center gap-2">
            {/* Shift-Lock Signature Button */}
            <button
              onClick={() => {
                soundEngine.playBlockPlace();
                onUpdateSettings({ shiftLock: !settings.shiftLock });
              }}
              className={`px-3 py-2 rounded-xl border backdrop-blur-md shadow-md flex items-center gap-1.5 text-xs font-bold transition-all cursor-pointer ${
                settings.shiftLock
                  ? 'bg-cyan-500 text-slate-950 border-cyan-300 shadow-cyan-500/30'
                  : 'bg-slate-900/90 text-slate-300 hover:text-white border-slate-800'
              }`}
              title="Shift-Lock Mode (Tap [Shift] or Click to toggle crosshair camera lock)"
            >
              <Crosshair className="w-4 h-4" />
              <span className="hidden sm:inline">Shift-Lock {settings.shiftLock ? 'ON' : 'OFF'}</span>
            </button>

            {/* Chat Toggle Button */}
            <button
              onClick={onToggleChat}
              className={`p-2.5 rounded-xl border backdrop-blur-md shadow-md transition-all cursor-pointer relative ${
                isChatOpen
                  ? 'bg-blue-600 text-white border-blue-400'
                  : 'bg-slate-900/90 text-slate-300 hover:text-white border-slate-800'
              }`}
              title="Toggle Live Chat Log"
            >
              <MessageSquare className="w-4 h-4" />
              {unreadChatCount > 0 && !isChatOpen && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center">
                  {unreadChatCount}
                </span>
              )}
            </button>

            {/* Leaderboard Toggle */}
            <button
              onClick={() => setShowLeaderboard(!showLeaderboard)}
              className={`px-2.5 sm:px-3 py-2 rounded-xl border backdrop-blur-md shadow-md flex items-center gap-1.5 text-xs font-bold transition-all cursor-pointer ${
                showLeaderboard
                  ? 'bg-purple-600 text-white border-purple-400'
                  : 'bg-slate-900/90 text-slate-300 hover:text-white border-slate-800'
              }`}
            >
              <Users className="w-4 h-4" />
              <span className="hidden sm:inline">Players</span>
              <span>({bots.length + 1})</span>
            </button>

            {/* Settings Toggle */}
            <button
              onClick={() => setShowSettings(!showSettings)}
              className="p-2.5 rounded-xl bg-slate-900/90 text-slate-300 hover:text-white border border-slate-800 shadow-md backdrop-blur-md transition-all cursor-pointer"
              title="Game Settings"
            >
              <Sliders className="w-4 h-4" />
            </button>
          </div>

          {/* Kill Feed (Arena mode notifications) */}
          {killFeed.length > 0 && (
            <div className="space-y-1.5 w-64 pt-2">
              {killFeed.slice(-3).map((item) => (
                <div 
                  key={item.id} 
                  className="bg-slate-900/90 border border-slate-800 px-3 py-1.5 rounded-xl text-xs flex items-center justify-between text-slate-200 shadow-md backdrop-blur-md"
                >
                  <span className="font-bold text-cyan-400">{item.killer}</span>
                  <span className="text-[10px] text-amber-400 font-extrabold px-1.5 py-0.5 rounded bg-black/40">
                    ⚡ {item.weapon}
                  </span>
                  <span className="font-bold text-rose-400">{item.victim}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Floating Settings Popover */}
      {showSettings && (
        <div className="pointer-events-auto absolute top-16 sm:top-20 right-3 sm:right-6 w-80 max-w-[calc(100vw-1.5rem)] bg-slate-900/95 border border-slate-800 rounded-2xl p-5 shadow-2xl backdrop-blur-xl space-y-4 z-40 text-slate-200">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <h3 className="text-xs font-black uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5" />
              Engine & Controls Settings
            </h3>
            <button onClick={() => setShowSettings(false)} className="text-slate-400 hover:text-white cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Camera Sensitivity Slider */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold">
              <span>Camera Sensitivity</span>
              <span className="font-mono text-cyan-400">{settings.cameraSensitivity.toFixed(1)}x</span>
            </div>
            <input
              type="range"
              min="0.4"
              max="2.5"
              step="0.1"
              value={settings.cameraSensitivity}
              onChange={(e) => onUpdateSettings({ cameraSensitivity: parseFloat(e.target.value) })}
              className="w-full accent-cyan-500 cursor-pointer"
            />
          </div>

          {/* Field of View (FOV) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold">
              <span>Field of View (FOV)</span>
              <span className="font-mono text-cyan-400">{settings.fov}°</span>
            </div>
            <input
              type="range"
              min="50"
              max="90"
              step="5"
              value={settings.fov}
              onChange={(e) => onUpdateSettings({ fov: parseInt(e.target.value) })}
              className="w-full accent-cyan-500 cursor-pointer"
            />
          </div>

          {/* SFX Volume */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold">
              <span>Sound Effects Volume</span>
              <span className="font-mono text-cyan-400">{Math.round(settings.sfxVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={settings.sfxVolume}
              onChange={(e) => {
                const vol = parseFloat(e.target.value);
                soundEngine.setSfxVolume(vol);
                onUpdateSettings({ sfxVolume: vol });
              }}
              className="w-full accent-cyan-500 cursor-pointer"
            />
          </div>

          {/* BGM Volume + Pause/Resume Button */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold">
              <span>Synth BGM Volume</span>
              <span className="font-mono text-cyan-400">{Math.round(settings.bgmVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={settings.bgmVolume}
              onChange={(e) => {
                const vol = parseFloat(e.target.value);
                soundEngine.setBgmVolume(vol);
                onUpdateSettings({ bgmVolume: vol });
              }}
              className="w-full accent-cyan-500 cursor-pointer"
            />
            <button
              type="button"
              onClick={() => setIsMusicPlaying(soundEngine.toggleMusic())}
              className={`w-full py-2 rounded-xl border text-[11px] font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-95 ${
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

          {/* Graphics Quality Preset */}
          <div className="space-y-1.5 pt-2 border-t border-slate-800">
            <div className="flex items-center justify-between text-xs font-bold">
              <span>3D Graphics Quality</span>
              <span className="font-mono text-cyan-400 uppercase">{settings.graphicsQuality || 'high'}</span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(['balanced', 'high', 'ultra'] as const).map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => onUpdateSettings({ graphicsQuality: q })}
                  className={`py-1.5 rounded-xl text-[10px] font-black uppercase border cursor-pointer transition-all ${
                    (settings.graphicsQuality || 'high') === q
                      ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                      : 'bg-slate-950/70 text-slate-400 border-slate-800 hover:text-white'
                  }`}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          {/* Atmosphere / Time of Day */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold">
              <span>Atmosphere / Lighting</span>
              <span className="font-mono text-amber-400 uppercase">{settings.weatherPreset || 'auto'}</span>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {(['auto', 'day', 'sunset', 'night'] as const).map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => onUpdateSettings({ weatherPreset: w })}
                  className={`py-1.5 rounded-xl text-[10px] font-black uppercase border cursor-pointer transition-all ${
                    (settings.weatherPreset || 'auto') === w
                      ? 'bg-amber-500 text-slate-950 border-amber-300'
                      : 'bg-slate-950/70 text-slate-400 border-slate-800 hover:text-white'
                  }`}
                >
                  {w}
                </button>
              ))}
            </div>
          </div>

          {/* Minimap Radar Toggle */}
          <div className="flex items-center justify-between pt-1">
            <span className="text-xs font-bold flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-emerald-400" />
              <span>Radar Minimap [M]</span>
            </span>
            <button
              type="button"
              onClick={() => onUpdateSettings({ showMinimap: settings.showMinimap === false })}
              className={`px-3 py-1 rounded-xl text-[10px] font-black uppercase cursor-pointer border ${
                settings.showMinimap !== false
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                  : 'bg-slate-800 text-slate-400 border-slate-700'
              }`}
            >
              {settings.showMinimap !== false ? 'Visible' : 'Hidden'}
            </button>
          </div>
        </div>
      )}

      {/* Floating Leaderboard Drawer */}
      {showLeaderboard && (
        <div className="pointer-events-auto absolute top-16 sm:top-18 right-3 sm:right-6 w-72 max-w-[calc(100vw-1.5rem)] bg-slate-900/95 border border-slate-800 rounded-2xl p-4 shadow-2xl backdrop-blur-xl space-y-3 z-40">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Trophy className="w-3.5 h-3.5 text-amber-400" />
              Live Leaderboard
            </h3>
            <span className="text-[10px] text-emerald-400 font-bold">● Online</span>
          </div>

          <div className="space-y-1.5 max-h-60 overflow-y-auto">
            {avatarConfig && (
              <div
                onMouseEnter={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  setHoveredLeaderboardPlayer({
                    name: avatarConfig.name,
                    avatar: avatarConfig,
                    tier: currentTier,
                    score: stats.score,
                    kills: stats.kills,
                    top: Math.max(12, rect.top - 10),
                    left: Math.max(12, rect.left - 300),
                  });
                }}
                onMouseLeave={() => setHoveredLeaderboardPlayer(null)}
                className="flex items-center justify-between p-2 rounded-xl bg-blue-950/60 border border-blue-500/40 hover:border-cyan-400 text-xs transition-colors"
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="w-2 h-2 rounded-full bg-blue-400 shrink-0" />
                  <span className="font-black text-white truncate">{avatarConfig.name}</span>
                  <span className="text-[9px] uppercase px-1 rounded bg-blue-500/30 text-blue-300 font-extrabold">Host</span>
                  {getProfileBadges(avatarConfig.badges).slice(0, 2).map((b) => (
                    <span key={b.id} title={b.name} className="text-[11px]">{b.icon}</span>
                  ))}
                </div>
                <div className="flex items-center gap-2 font-mono font-bold text-amber-300 shrink-0">
                  <span>{stats.score}</span>
                </div>
              </div>
            )}

            {bots.map((b) => (
              <div
                key={b.id}
                onMouseEnter={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  setHoveredLeaderboardPlayer({
                    name: b.name,
                    avatar: b.avatar,
                    tier: b.tier || 'standard',
                    score: b.score,
                    kills: b.kills,
                    top: Math.max(12, rect.top - 10),
                    left: Math.max(12, rect.left - 300),
                  });
                }}
                onMouseLeave={() => setHoveredLeaderboardPlayer(null)}
                className="flex items-center justify-between p-2 rounded-xl bg-slate-950/60 border border-slate-800 hover:border-cyan-500/40 text-xs transition-colors"
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                  <span className="font-bold text-slate-300 truncate">{b.name}</span>
                  {getProfileBadges(b.avatar.badges).slice(0, 2).map((badge) => (
                    <span key={badge.id} title={badge.name} className="text-[11px]">{badge.icon}</span>
                  ))}
                </div>
                <div className="flex items-center gap-2 font-mono font-bold text-slate-400 shrink-0">
                  <span>{b.score}</span>
                </div>
              </div>
            ))}
          </div>

          {hoveredLeaderboardPlayer && (
            <div
              className="fixed z-50 pointer-events-none"
              style={{
                top: `${hoveredLeaderboardPlayer.top}px`,
                left: `${hoveredLeaderboardPlayer.left}px`,
              }}
            >
              <PlayerHoverCard
                name={hoveredLeaderboardPlayer.name}
                avatar={hoveredLeaderboardPlayer.avatar}
                tier={hoveredLeaderboardPlayer.tier}
                currentWorld={world.title}
                score={hoveredLeaderboardPlayer.score}
                kills={hoveredLeaderboardPlayer.kills}
                isDarkMode={true}
              />
            </div>
          )}
        </div>
      )}

      {/* Mobile Touch Virtual Joystick & Action Pad (STRICTLY rendered on Mobile devices only) */}
      {isMobile && virtualInputRef && (
        <MobileControls
          virtualInputRef={virtualInputRef}
          activeTool={stats.activeTool}
          isStudioMode={isStudioMode}
          hasDoubleJump={stats.hasDoubleJump}
        />
      )}

      {/* Interactive Top-Down Minimap Radar */}
      {!isStudioMode && settings.showMinimap !== false && (
        <div
          className={`pointer-events-auto absolute ${
            isMobile ? 'top-28 right-2.5 w-24 h-24' : 'bottom-24 left-6 w-32 h-32'
          } rounded-2xl bg-slate-950/85 border border-cyan-500/35 shadow-2xl backdrop-blur-md overflow-hidden z-20`}
          title="Live Top-Down Radar ([M] to toggle)"
        >
          <div className="absolute inset-0 opacity-25 bg-[radial-gradient(#22d3ee_1px,transparent_1px)] [background-size:12px_12px]" />
          <div className="absolute top-1 left-2 text-[9px] font-black uppercase tracking-wider text-cyan-400/90 flex items-center gap-1">
            <Compass className="w-2.5 h-2.5" />
            <span>Radar</span>
          </div>
          {world.objects
            .filter((o) => o.type === 'coin' || o.type === 'checkpoint')
            .slice(0, 28)
            .map((obj) => {
              const dx = (obj.position[0] - radarSnapshot.pos[0]) * 1.4;
              const dz = (obj.position[2] - radarSnapshot.pos[2]) * 1.4;
              if (Math.abs(dx) > 46 || Math.abs(dz) > 46) return null;
              return (
                <div
                  key={`rad_${obj.id}`}
                  className={`absolute rounded-full -translate-x-1/2 -translate-y-1/2 ${
                    obj.type === 'checkpoint'
                      ? 'w-2 h-2 bg-emerald-400 ring-1 ring-emerald-200'
                      : 'w-1.5 h-1.5 bg-cyan-300/80'
                  }`}
                  style={{
                    left: `${50 + dx}%`,
                    top: `${50 + dz}%`,
                  }}
                />
              );
            })}
          {radarSnapshot.botPositions.map((bp, i) => {
            const dx = (bp[0] - radarSnapshot.pos[0]) * 1.4;
            const dz = (bp[2] - radarSnapshot.pos[2]) * 1.4;
            if (Math.abs(dx) > 46 || Math.abs(dz) > 46) return null;
            return (
              <div
                key={`rad_bot_${i}`}
                className="absolute w-2 h-2 rounded-full bg-rose-400 border border-white/60 -translate-x-1/2 -translate-y-1/2"
                style={{
                  left: `${50 + dx}%`,
                  top: `${50 + dz}%`,
                }}
              />
            );
          })}
          {/* Player Center Directional Arrow */}
          <div
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-3 h-3 flex items-center justify-center"
            style={{ transform: `translate(-50%, -50%) rotate(${-radarSnapshot.yaw}rad)` }}
          >
            <div className="w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-b-[9px] border-b-amber-400 drop-shadow" />
          </div>
        </div>
      )}

      {/* Emote Selector Popover */}
      {showEmotePicker && (
        <div className="pointer-events-auto self-center max-w-full overflow-x-auto no-scrollbar bg-slate-900/95 border border-purple-500/40 p-2 sm:p-3 rounded-2xl shadow-2xl backdrop-blur-xl flex items-center gap-1.5 sm:gap-2 mb-2 z-40">
          {emotes.map((em) => (
            <button
              key={em.id}
              onClick={() => {
                soundEngine.playBlockPlace();
                onTriggerEmote(em.id);
                setShowEmotePicker(false);
              }}
              className="px-2.5 sm:px-3 py-2 rounded-xl bg-slate-950/80 hover:bg-purple-900/50 border border-slate-800 hover:border-purple-500 text-xs font-bold text-slate-200 hover:text-white flex items-center gap-1.5 transition-all cursor-pointer shrink-0"
            >
              <span>{em.emoji}</span>
              <span>{em.name}</span>
            </button>
          ))}
        </div>
      )}

      {/* Unified Bottom Control Dock */}
      <div className="pointer-events-auto self-center flex flex-col items-center gap-1 max-w-[min(940px,96vw)] w-full z-40">
        {/* Cinema / Zen Mode Collapse Toggle */}
        <button
          onClick={() => setIsDockCollapsed(!isDockCollapsed)}
          className="px-3 py-0.5 sm:py-1 rounded-full bg-slate-900/90 border border-slate-800 hover:border-slate-700 text-[10px] sm:text-[11px] font-bold text-slate-400 hover:text-white flex items-center gap-1 shadow-md backdrop-blur-md transition-all cursor-pointer"
        >
          {isDockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          <span>{isDockCollapsed ? 'Show Dock' : isMobile ? 'Hide Dock' : 'Hide Dock (Cinema Mode)'}</span>
        </button>

        {/* The Sleek Bottom Dock */}
        {!isDockCollapsed && (
          <div className={`w-full bg-slate-900/95 border border-slate-800 rounded-2xl shadow-2xl backdrop-blur-xl flex items-center justify-between overflow-x-auto no-scrollbar ${
            isMobile ? 'p-1.5 gap-1.5' : 'p-2.5 md:p-3 gap-3 flex-wrap'
          }`}>
            
            {/* Tool Hotbar (Only shown when weapons or tools are available) */}
            {availableTools.length > 1 && (
              <div className="flex items-center gap-1 sm:gap-1.5 bg-slate-950/70 p-1 rounded-xl border border-slate-800 shrink-0">
                {availableTools.map((t) => {
                  const Icon = t.icon;
                  const isActive = stats.activeTool === t.id;
                  return (
                    <button
                      key={t.id}
                      onClick={() => {
                        soundEngine.playBlockPlace();
                        onUpdateStats({ activeTool: t.id });
                      }}
                      className={`relative px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 sm:gap-2 transition-all cursor-pointer shrink-0 ${
                        isActive
                          ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                          : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span className="hidden sm:inline">{t.name}</span>
                      {!isMobile && (
                        <span className="text-[10px] opacity-60 font-mono">[{t.key}]</span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Quick Action Buttons */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 ml-auto">
              {/* Timed Quests Button */}
              {onOpenQuests && (
                <button
                  onClick={onOpenQuests}
                  className="px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer relative shrink-0"
                  title="6 Daily Quests (10–150 B$ Rewards)"
                >
                  <Trophy className="w-3.5 h-3.5 text-amber-400" />
                  <span className="hidden sm:inline">Quests</span>
                  {activeQuestsCount > 0 && (
                    <span className="w-4 h-4 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black flex items-center justify-center">
                      {activeQuestsCount}
                    </span>
                  )}
                </button>
              )}

              <button
                onClick={() => setShowEmotePicker(!showEmotePicker)}
                className="px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white border border-slate-700 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shrink-0"
                title="Emote Dances"
              >
                <span>🕺</span>
                <span className="hidden sm:inline">Emotes</span>
              </button>

              {/* Studio Edit Live Mode */}
              {canEditStudio ? (
                <button
                  onClick={() => {
                    soundEngine.playBlockPlace();
                    onToggleStudioMode();
                  }}
                  className={`px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shrink-0 ${
                    isStudioMode
                      ? 'bg-amber-600 text-white border-amber-500 shadow-md shadow-amber-600/30'
                      : 'bg-slate-800 text-slate-200 hover:text-white border-slate-700'
                  }`}
                  title="Toggle Live Studio Mode to place or edit blocks"
                >
                  <Wrench className="w-3.5 h-3.5" />
                  <span>{isStudioMode ? 'Play' : isMobile ? 'Build' : 'Build Live'}</span>
                </button>
              ) : (
                <div
                  className="px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl bg-slate-800/40 text-slate-500 border border-slate-800 text-xs font-bold flex items-center gap-1.5 cursor-not-allowed opacity-60 shrink-0"
                  title="Studio Edit is locked: You can only edit worlds you created!"
                >
                  <Wrench className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Locked</span>
                </div>
              )}

              <button
                onClick={() => {
                  soundEngine.playOof();
                  onRespawn();
                }}
                className="px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl bg-rose-950/50 hover:bg-rose-900/60 text-rose-300 hover:text-rose-100 border border-rose-800/60 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shrink-0"
                title="Reset character to latest checkpoint"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{isMobile ? 'Reset' : 'Reset [R]'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
