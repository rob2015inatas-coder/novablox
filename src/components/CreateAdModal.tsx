/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Megaphone, Coins, X, Film, Sparkles, Dices, Gamepad2 } from 'lucide-react';
import { BloxAd, GameWorld } from '../types/game';
import { soundEngine } from '../audio/soundEngine';
import { AD_PRESENTER_LIST, AdPresenterId } from '../utils/adCommercials';
import confetti from 'canvas-confetti';

interface CreateAdModalProps {
  isOpen: boolean;
  onClose: () => void;
  bloxCoins: number;
  onPublishAd: (ad: BloxAd) => void;
  isDarkMode: boolean;
  worlds?: GameWorld[];
  playerName?: string;
}

const RANDOM_AD_PRESETS = [
  {
    title: 'ULTRA SKY OBBY — CAN YOU BEAT STAGE 50?!',
    tagline: 'Checkpoints every jump, rainbow speed pads, and hidden secret trophies waiting at the summit!',
    sponsor: 'SkyCrafter_Dev',
    actionLabel: 'Play Obby',
    icon: '🌈',
    gradient: 'linear-gradient(135deg, #ec4899 0%, #8b5cf6 50%, #3b82f6 100%)',
  },
  {
    title: 'NEON LASER TAG ARENA — 2X ACTION!',
    tagline: 'Grab your Cyber Blaster, launch off neon jump pads, and climb the Arena Leaderboard!',
    sponsor: 'Vexel_Interactive',
    actionLabel: 'Enter Arena',
    icon: '🔫',
    gradient: 'linear-gradient(135deg, #06b6d4 0%, #3b82f6 50%, #4f46e5 100%)',
  },
  {
    title: 'GALACTIC LIMITED UGC DROPPING NOW!',
    tagline: '3 brand-new Limited Collector items today only — gone at midnight forever!',
    sponsor: 'NovaUGC_Collective',
    actionLabel: 'Browse Shop',
    icon: '💎',
    gradient: 'linear-gradient(135deg, #7c3aed 0%, #db2777 50%, #f43f5e 100%)',
  },
  {
    title: 'BLOXY PIZZA FACTORY ROLLOUT!',
    tagline: 'Fresh ingredients, wild conveyor chaos, and mega bounce trampolines in town!',
    sponsor: 'BloxyPizza_Official',
    actionLabel: 'Jump In!',
    icon: '🍕',
    gradient: 'linear-gradient(135deg, #ea580c 0%, #f97316 50%, #facc15 100%)',
  },
  {
    title: 'ZERO-G ASTEROID SANDBOX EVENT',
    tagline: 'Blast TNT crates into orbit and surf cosmic gravity rings with your squad!',
    sponsor: 'NewtonLabs_3D',
    actionLabel: 'Launch Now',
    icon: '🚀',
    gradient: 'linear-gradient(135deg, #059669 0%, #10b981 50%, #06b6d4 100%)',
  },
];

export const CreateAdModal: React.FC<CreateAdModalProps> = ({
  isOpen,
  onClose,
  bloxCoins,
  onPublishAd,
  isDarkMode,
  worlds = [],
  playerName = 'My Creator Studio',
}) => {
  const [title, setTitle] = useState('');
  const [tagline, setTagline] = useState('');
  const [sponsorName, setSponsorName] = useState(playerName);
  const [actionLabel, setActionLabel] = useState('Play Now');
  const [icon, setIcon] = useState('🚀');
  const [selectedWorldId, setSelectedWorldId] = useState<string>('');
  const [isVideo, setIsVideo] = useState(false);
  const [presenterId, setPresenterId] = useState<AdPresenterId>('chad');
  const [isBigBanner, setIsBigBanner] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);

  const icons = ['🚀', '⚡', '👑', '💎', '🎮', '🍕', '🔥', '🏆', '⭐'];
  const gradients = [
    'linear-gradient(135deg, #2563eb 0%, #1d4ed8 50%, #4338ca 100%)',
    'linear-gradient(135deg, #7c3aed 0%, #9333ea 50%, #db2777 100%)',
    'linear-gradient(135deg, #059669 0%, #10b981 50%, #06b6d4 100%)',
    'linear-gradient(135deg, #ea580c 0%, #f97316 50%, #facc15 100%)',
  ];
  const [selectedGradient, setSelectedGradient] = useState(gradients[0]);

  if (!isOpen) return null;

  const AD_COST = 200;
  const activeWorlds = worlds.filter((w) => !w.isDeleted);
  const userWorlds = activeWorlds.filter(
    (w) => w.isCustom || w.author.toLowerCase() === playerName.toLowerCase() || w.author === 'You'
  );

  const handleSelectGameToPromote = (worldId: string) => {
    setSelectedWorldId(worldId);
    const w = activeWorlds.find((item) => item.id === worldId);
    if (w) {
      setTitle(`PLAY: ${w.title}`);
      setTagline(w.description.slice(0, 95));
      setSponsorName(w.author);
      setActionLabel('Play Game');
      setSelectedGradient(w.thumbnailBg || gradients[0]);
      soundEngine.playClick();
    }
  };

  const handleRandomizeAd = () => {
    soundEngine.playBlockPlace();
    // 50% chance to promote a random world, 50% chance to generate a random slogan ad
    if (activeWorlds.length > 0 && Math.random() < 0.5) {
      const rw = activeWorlds[Math.floor(Math.random() * activeWorlds.length)];
      setSelectedWorldId(rw.id);
      setTitle(`🔥 ${rw.title}`);
      setTagline(rw.description.slice(0, 90));
      setSponsorName(rw.author);
      setActionLabel('Play Now');
      setIcon(icons[Math.floor(Math.random() * icons.length)]);
      setSelectedGradient(rw.thumbnailBg || gradients[Math.floor(Math.random() * gradients.length)]);
    } else {
      const preset = RANDOM_AD_PRESETS[Math.floor(Math.random() * RANDOM_AD_PRESETS.length)];
      setSelectedWorldId('');
      setTitle(preset.title);
      setTagline(preset.tagline);
      setSponsorName(preset.sponsor);
      setActionLabel(preset.actionLabel);
      setIcon(preset.icon);
      setSelectedGradient(preset.gradient);
    }
    setIsVideo(Math.random() < 0.35);
    setNotice('Randomized campaign filled! Tweak anything or launch now.');
    setTimeout(() => setNotice(null), 2500);
  };

  const handlePublish = () => {
    if (!title.trim() || !tagline.trim()) {
      setNotice('Please provide both an ad title and catchy tagline, or click Randomize Ad.');
      return;
    }
    if (bloxCoins < AD_COST) {
      soundEngine.playOof();
      setNotice(`Not enough B$! Promoting an ad costs ${AD_COST} B$ (You have ${bloxCoins} B$).`);
      return;
    }

    const now = Date.now();
    const ONE_HOUR_MS = 60 * 60 * 1000;

    const newAd: BloxAd = {
      id: `custom_ad_${now}`,
      title: title.trim(),
      tagline: tagline.trim(),
      sponsor: sponsorName.trim() || 'Community Creator',
      actionLabel: actionLabel.trim() || 'Explore',
      icon,
      bgGradient: selectedGradient,
      target: selectedWorldId ? 'game' : 'shop',
      targetWorldId: selectedWorldId || undefined,
      isVideo,
      videoDuration: isVideo ? 20 : undefined,
      presenterId: isVideo ? presenterId : undefined,
      isBigBanner,
      isUserCreated: true,
      createdAt: now,
      expiresAt: now + ONE_HOUR_MS,
    };

    soundEngine.playCoin();
    confetti({ particleCount: 80, spread: 70, origin: { y: 0.5 } });
    onPublishAd(newAd);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md select-none animate-fadeIn">
      <div
        className={`w-full max-w-lg rounded-3xl border shadow-2xl overflow-hidden flex flex-col max-h-[92vh] ${
          isDarkMode ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-300 text-slate-800'
        }`}
      >
        <div className="p-6 pb-3 border-b border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center">
              <Megaphone className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black tracking-tight">Promote Your Games & Ads</h2>
              <p className="text-xs text-slate-400">200 B$ per hour per ad • Game Ads & Random Ads</p>
            </div>
          </div>

          <button onClick={onClose} className="p-2 text-slate-400 hover:text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 pt-4 overflow-y-auto custom-scrollbar space-y-4">
          {/* Quick Promote Game & Randomize Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="text-[10px] font-black uppercase text-slate-400 flex items-center gap-1 mb-1">
                <Gamepad2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Promote a Game as Ad</span>
              </label>
              <select
                value={selectedWorldId}
                onChange={(e) => handleSelectGameToPromote(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs font-bold focus:outline-none focus:border-cyan-500"
              >
                <option value="">-- Custom / Non-Game Ad --</option>
                {userWorlds.length > 0 && (
                  <optgroup label="Your Studio Games">
                    {userWorlds.map((w) => (
                      <option key={w.id} value={w.id}>
                        ★ {w.title}
                      </option>
                    ))}
                  </optgroup>
                )}
                <optgroup label="All Platform Games">
                  {activeWorlds.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.title}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>

            <div className="flex flex-col justify-end">
              <button
                type="button"
                onClick={handleRandomizeAd}
                className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:brightness-110 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow-md cursor-pointer active:scale-95 transition-all"
              >
                <Dices className="w-4 h-4" />
                <span>Make Random Ad</span>
              </button>
            </div>
          </div>

          {/* Live Ad Preview */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-black uppercase text-slate-400 block tracking-wider">Live Ad Preview</label>
            <div
              className="p-3.5 rounded-2xl text-white shadow-lg flex items-center gap-3"
              style={{ background: selectedGradient }}
            >
              <div className="text-3xl shrink-0">{icon}</div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-[9px] uppercase px-1.5 py-0.2 rounded bg-black/40 font-bold">
                    {selectedWorldId ? 'Promoted Game' : 'Sponsored'}
                  </span>
                  <span className="text-[10px] text-white/80 truncate">{sponsorName}</span>
                </div>
                <h4 className="font-black text-sm truncate">{title || 'Your Ad Title Here'}</h4>
                <p className="text-xs text-white/80 truncate">{tagline || 'Your catchy promotional slogan goes here!'}</p>
              </div>
              <span className="px-3 py-1.5 rounded-xl bg-white text-slate-950 font-black text-xs shrink-0 shadow-md">
                {actionLabel}
              </span>
            </div>
          </div>

          {/* Form Fields */}
          <div className="space-y-3 text-xs">
            <div>
              <label className="font-bold text-slate-400 block mb-1">Ad Headline / Title</label>
              <input
                type="text"
                placeholder="e.g. Join the Mega Obby Challenge!"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={50}
                className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none"
              />
            </div>

            <div>
              <label className="font-bold text-slate-400 block mb-1">Tagline Slogan</label>
              <input
                type="text"
                placeholder="e.g. Over 50 stages with zero lag and giant summit prizes!"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                maxLength={100}
                className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-slate-400 block mb-1">Sponsor Brand</label>
                <input
                  type="text"
                  placeholder="Studio name"
                  value={sponsorName}
                  onChange={(e) => setSponsorName(e.target.value)}
                  maxLength={25}
                  className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none"
                />
              </div>
              <div>
                <label className="font-bold text-slate-400 block mb-1">Button Label</label>
                <input
                  type="text"
                  placeholder="Play Now"
                  value={actionLabel}
                  onChange={(e) => setActionLabel(e.target.value)}
                  maxLength={15}
                  className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none"
                />
              </div>
            </div>

            {/* Icon & Gradient Choice */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <label className="font-bold text-slate-400 block mb-1">Ad Icon</label>
                <div className="flex items-center gap-1.5">
                  {icons.map((ic) => (
                    <button
                      key={ic}
                      type="button"
                      onClick={() => setIcon(ic)}
                      className={`w-8 h-8 rounded-xl text-base flex items-center justify-center cursor-pointer transition-all ${
                        icon === ic ? 'bg-cyan-500 scale-110 shadow-md' : 'bg-slate-800 hover:bg-slate-700'
                      }`}
                    >
                      {ic}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Video Ad Option */}
            <div className="p-3 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Film className="w-4 h-4 text-cyan-400" />
                  <div>
                    <span className="font-bold text-xs block text-white">Enable Video Commercial Mode (20s)</span>
                    <span className="text-[10px] text-slate-400">Animated host spokesperson with voiceover &amp; studio set</span>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={isVideo}
                  onChange={(e) => setIsVideo(e.target.checked)}
                  className="w-4 h-4 accent-cyan-500 cursor-pointer"
                />
              </div>

              {isVideo && (
                <div className="pt-2 border-t border-slate-800/80 space-y-1.5">
                  <span className="text-[10px] font-black uppercase text-cyan-400 block">
                    Choose Your Sponsor Guy
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {AD_PRESENTER_LIST.map((p) => {
                      const active = presenterId === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            setPresenterId(p.id);
                            soundEngine.playClick();
                          }}
                          className={`px-2.5 py-2 rounded-xl border text-left transition-all cursor-pointer ${
                            active
                              ? 'bg-cyan-500/20 border-cyan-400 text-white'
                              : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
                          }`}
                        >
                          <div className="text-[11px] font-black truncate">{p.shortLabel}</div>
                          <div className="text-[9px] text-slate-400 truncate">{p.role}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* RLLY BIG BANNER Option */}
            <div className="flex items-center justify-between p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <div>
                  <span className="font-bold text-xs block text-white">Billboard Size: RLLY BIG BANNER</span>
                  <span className="text-[10px] text-amber-300/80">Massive high-visibility top display across discovery hubs</span>
                </div>
              </div>
              <input
                type="checkbox"
                checked={isBigBanner}
                onChange={(e) => setIsBigBanner(e.target.checked)}
                className="w-4 h-4 accent-amber-500 cursor-pointer"
              />
            </div>
          </div>

          {notice && (
            <div className="p-3 rounded-xl bg-amber-500/20 border border-amber-500/30 text-amber-200 text-xs font-bold">
              {notice}
            </div>
          )}

          <button
            onClick={handlePublish}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-black text-xs shadow-xl hover:brightness-110 active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-2"
          >
            <Coins className="w-4 h-4 fill-amber-300 text-amber-300" />
            <span>Launch 1-Hour Promotion Campaign (Pay 200 B$)</span>
          </button>
        </div>
      </div>
    </div>
  );
};
