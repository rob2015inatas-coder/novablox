/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  X,
  Users,
  Plus,
  Sparkles,
  Coins,
  Check,
  ShieldCheck,
  MessageSquare,
  Rocket,
  Crown,
} from 'lucide-react';
import { GalacticGroup } from '../types/game';
import { soundEngine } from '../audio/soundEngine';
import confetti from 'canvas-confetti';

interface GalacticGroupsModalProps {
  isOpen: boolean;
  onClose: () => void;
  groups: GalacticGroup[];
  bloxCoins: number;
  playerName: string;
  onCreateGroup: (group: GalacticGroup, cost: number) => void;
  onToggleJoinGroup: (groupId: string) => void;
  onUpdateShout: (groupId: string, shout: string) => void;
  isDarkMode: boolean;
}

const CREATE_COST = 100;

const EMBLEMS = ['🌌', '🚀', '⚡', '👑', '💎', '🛡️', '🔥', '☄️', '🌟'];
const GRADIENTS = [
  'linear-gradient(135deg, #4f46e5 0%, #9333ea 100%)',
  'linear-gradient(135deg, #0284c7 0%, #06b6d4 100%)',
  'linear-gradient(135deg, #be185d 0%, #f43f5e 100%)',
  'linear-gradient(135deg, #059669 0%, #10b981 100%)',
  'linear-gradient(135deg, #d97706 0%, #f59e0b 100%)',
];

export const GalacticGroupsModal: React.FC<GalacticGroupsModalProps> = ({
  isOpen,
  onClose,
  groups,
  bloxCoins,
  playerName,
  onCreateGroup,
  onToggleJoinGroup,
  onUpdateShout,
  isDarkMode,
}) => {
  const [tab, setTab] = useState<'browse' | 'my' | 'create'>('browse');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [emblem, setEmblem] = useState('🌌');
  const [gradient, setGradient] = useState(GRADIENTS[0]);
  const [notice, setNotice] = useState<string | null>(null);
  const [shoutDrafts, setShoutDrafts] = useState<Record<string, string>>({});

  if (!isOpen) return null;

  const myGroups = groups.filter((g) => g.isJoined || g.ownerName === playerName);
  const shownGroups = tab === 'my' ? myGroups : groups;

  const handleCreate = () => {
    if (!name.trim() || !description.trim()) {
      setNotice('Please enter a Galactic Group name and description.');
      return;
    }
    if (bloxCoins < CREATE_COST) {
      soundEngine.playOof();
      setNotice(`You need ${CREATE_COST} B$ to found a Galactic Group (You have ${bloxCoins} B$).`);
      return;
    }

    const newGroup: GalacticGroup = {
      id: `grp_${Date.now()}`,
      name: name.trim(),
      emblem,
      description: description.trim(),
      ownerName: playerName,
      bannerGradient: gradient,
      memberCount: 1,
      isJoined: true,
      isVerified: true,
      createdAt: Date.now(),
      shout: `Welcome to ${name.trim()}! Let's conquer NovaBlox together!`,
    };

    soundEngine.playCheckpoint();
    confetti({ particleCount: 90, spread: 75, origin: { y: 0.5 } });
    onCreateGroup(newGroup, CREATE_COST);
    setName('');
    setDescription('');
    setNotice(`Founded Galactic Group "${newGroup.name}" for 100 B$!`);
    setTab('my');
    setTimeout(() => setNotice(null), 4000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md select-none animate-fadeIn">
      <div
        className={`w-full max-w-3xl rounded-3xl border shadow-2xl overflow-hidden flex flex-col max-h-[90vh] ${
          isDarkMode
            ? 'bg-[#10131d] border-indigo-500/40 text-slate-100 shadow-indigo-500/15'
            : 'bg-white border-indigo-300 text-slate-800'
        }`}
      >
        {/* Header */}
        <div className="p-6 bg-gradient-to-r from-indigo-600 via-purple-600 to-fuchsia-600 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-black/25 flex items-center justify-center text-2xl shadow-inner">
              🌌
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-black tracking-tight">Galactic Groups</h2>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-amber-400 text-slate-950">
                  100 B$ TO CREATE
                </span>
              </div>
              <p className="text-xs text-indigo-100 mt-0.5">
                Build squads, post group shouts, and unite across NovaBlox worlds!
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-2xl bg-black/25 hover:bg-black/40 text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-6 py-3 border-b border-slate-800/60 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            {[
              { id: 'browse', label: `All Groups (${groups.length})` },
              { id: 'my', label: `My Groups (${myGroups.length})` },
              { id: 'create', label: '+ Create Group (100 B$)' },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => {
                  soundEngine.playClick();
                  setTab(t.id as 'browse' | 'my' | 'create');
                  setNotice(null);
                }}
                className={`px-4 py-2 rounded-2xl text-xs font-black transition-all cursor-pointer ${
                  tab === t.id
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/30'
                    : isDarkMode
                      ? 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 text-xs font-black text-amber-400 bg-slate-950/60 px-3 py-1.5 rounded-xl border border-amber-500/30">
            <Coins className="w-3.5 h-3.5 fill-amber-400" />
            <span>{bloxCoins.toLocaleString()} B$</span>
          </div>
        </div>

        {notice && (
          <div className="mx-6 mt-4 p-3 rounded-2xl bg-indigo-500/20 border border-indigo-400/40 text-indigo-200 text-xs font-bold flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        {/* Body */}
        <div className="p-6 overflow-y-auto custom-scrollbar flex-1 space-y-4">
          {tab === 'create' ? (
            <div className="space-y-4">
              <div
                className="p-5 rounded-3xl text-white shadow-lg flex items-center gap-4"
                style={{ background: gradient }}
              >
                <div className="w-16 h-16 rounded-2xl bg-black/30 flex items-center justify-center text-3xl shrink-0">
                  {emblem}
                </div>
                <div>
                  <span className="text-[10px] font-black uppercase bg-black/40 px-2 py-0.5 rounded-full">
                    Galactic Group Preview
                  </span>
                  <h3 className="text-lg font-black mt-1">{name || 'Starlight Vanguard'}</h3>
                  <p className="text-xs text-white/85">
                    {description || 'Unite explorers and obby champions across the cosmos!'}
                  </p>
                </div>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="font-bold text-slate-400 block mb-1">Group Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Cosmic Obby Legends"
                    maxLength={36}
                    className={`w-full p-3 rounded-2xl border focus:outline-none focus:border-indigo-500 ${
                      isDarkMode
                        ? 'bg-slate-950 border-slate-800 text-white'
                        : 'bg-slate-50 border-slate-300 text-slate-900'
                    }`}
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-400 block mb-1">Group Motto / Description</label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Tell players what your Galactic Group is about..."
                    maxLength={140}
                    rows={2}
                    className={`w-full p-3 rounded-2xl border focus:outline-none focus:border-indigo-500 ${
                      isDarkMode
                        ? 'bg-slate-950 border-slate-800 text-white'
                        : 'bg-slate-50 border-slate-300 text-slate-900'
                    }`}
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-400 block mb-1.5">Choose Emblem</label>
                  <div className="flex flex-wrap gap-2">
                    {EMBLEMS.map((e) => (
                      <button
                        key={e}
                        type="button"
                        onClick={() => setEmblem(e)}
                        className={`w-10 h-10 rounded-xl text-xl flex items-center justify-center cursor-pointer transition-all ${
                          emblem === e
                            ? 'bg-indigo-600 ring-2 ring-indigo-300 scale-110'
                            : 'bg-slate-800 hover:bg-slate-700'
                        }`}
                      >
                        {e}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="font-bold text-slate-400 block mb-1.5">Banner Theme</label>
                  <div className="flex flex-wrap gap-2">
                    {GRADIENTS.map((g, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setGradient(g)}
                        className={`w-12 h-8 rounded-xl border-2 cursor-pointer transition-all ${
                          gradient === g ? 'border-white scale-110 shadow-md' : 'border-transparent opacity-70'
                        }`}
                        style={{ background: g }}
                      />
                    ))}
                  </div>
                </div>

                <button
                  onClick={handleCreate}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-indigo-500 to-purple-600 hover:brightness-110 text-white font-black text-xs flex items-center justify-center gap-2 shadow-xl cursor-pointer active:scale-95 transition-all"
                >
                  <Rocket className="w-4 h-4" />
                  <span>Create Galactic Group (100 B$)</span>
                </button>
              </div>
            </div>
          ) : shownGroups.length === 0 ? (
            <div className="text-center py-12 space-y-3">
              <div className="text-4xl">🌌</div>
              <p className="text-sm font-bold text-slate-400">
                You haven&apos;t joined any Galactic Groups yet.
              </p>
              <button
                onClick={() => setTab('browse')}
                className="px-5 py-2.5 rounded-2xl bg-indigo-600 text-white font-black text-xs cursor-pointer"
              >
                Browse Galactic Groups
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {shownGroups.map((g) => {
                const isOwner = g.ownerName === playerName;
                return (
                  <div
                    key={g.id}
                    className={`rounded-3xl border overflow-hidden flex flex-col justify-between ${
                      isDarkMode ? 'bg-slate-900/90 border-slate-800' : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="p-4 text-white flex items-center gap-3" style={{ background: g.bannerGradient }}>
                      <div className="w-12 h-12 rounded-2xl bg-black/30 flex items-center justify-center text-2xl shrink-0">
                        {g.emblem}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <h4 className="font-black text-sm truncate">{g.name}</h4>
                          {g.isVerified && <ShieldCheck className="w-4 h-4 text-cyan-300 shrink-0" />}
                        </div>
                        <p className="text-[11px] text-white/80">
                          Owner: {g.ownerName} • {g.memberCount.toLocaleString()} members
                        </p>
                      </div>
                    </div>

                    <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                      <p className="text-xs text-slate-400 leading-relaxed">{g.description}</p>

                      {g.shout && (
                        <div className="p-2.5 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-[11px]">
                          <div className="flex items-center gap-1 font-black text-indigo-400 mb-0.5">
                            <MessageSquare className="w-3 h-3" />
                            <span>Group Shout</span>
                          </div>
                          <p className="text-slate-300">{g.shout}</p>
                        </div>
                      )}

                      {isOwner && (
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            placeholder="Post new group shout..."
                            value={shoutDrafts[g.id] || ''}
                            onChange={(e) => setShoutDrafts((prev) => ({ ...prev, [g.id]: e.target.value }))}
                            className="flex-1 px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none"
                          />
                          <button
                            onClick={() => {
                              const s = (shoutDrafts[g.id] || '').trim();
                              if (!s) return;
                              onUpdateShout(g.id, s);
                              setShoutDrafts((prev) => ({ ...prev, [g.id]: '' }));
                              soundEngine.playBlockPlace();
                            }}
                            className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold cursor-pointer"
                          >
                            Post
                          </button>
                        </div>
                      )}

                      <div className="flex items-center justify-between pt-2 border-t border-slate-800/60">
                        <span className="text-[11px] font-bold text-slate-400 flex items-center gap-1">
                          <Users className="w-3.5 h-3.5" />
                          {g.memberCount.toLocaleString()} Members
                        </span>

                        {isOwner ? (
                          <span className="px-3 py-1.5 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[11px] font-black flex items-center gap-1">
                            <Crown className="w-3 h-3" />
                            Founder
                          </span>
                        ) : (
                          <button
                            onClick={() => {
                              soundEngine.playBlockPlace();
                              onToggleJoinGroup(g.id);
                            }}
                            className={`px-4 py-1.5 rounded-xl text-xs font-black flex items-center gap-1 cursor-pointer transition-all ${
                              g.isJoined
                                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 hover:bg-rose-500/20 hover:text-rose-300'
                                : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                            }`}
                          >
                            {g.isJoined ? (
                              <>
                                <Check className="w-3.5 h-3.5" />
                                <span>Joined</span>
                              </>
                            ) : (
                              <>
                                <Plus className="w-3.5 h-3.5" />
                                <span>Join Group</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
