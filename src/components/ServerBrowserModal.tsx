/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { X, Server, Crown, Shield, Users, Radio, Zap, Lock, Coins, ArrowRight } from 'lucide-react';
import { GameWorld, MembershipTier, GameServer } from '../types/game';
import { soundEngine } from '../audio/soundEngine';

interface ServerBrowserModalProps {
  isOpen: boolean;
  onClose: () => void;
  world: GameWorld | null;
  currentTier: MembershipTier;
  bloxCoins: number;
  onJoinServer: (world: GameWorld, server: GameServer) => void;
  onOpenPremium: () => void;
  isDarkMode: boolean;
}

export const ServerBrowserModal: React.FC<ServerBrowserModalProps> = ({
  isOpen,
  onClose,
  world,
  currentTier,
  bloxCoins,
  onJoinServer,
  onOpenPremium,
  isDarkMode,
}) => {
  const [filter, setFilter] = useState<'all' | 'public' | 'premium' | 'supreme' | 'paid'>('all');

  if (!isOpen || !world) return null;

  const servers: GameServer[] = [
    {
      id: `srv_pub_1_${world.id}`,
      name: `${world.title} - Public Server #1`,
      worldId: world.id,
      serverType: 'standard',
      entryCost: 0,
      playerCount: 14,
      maxPlayers: 20,
      ping: 28,
    },
    {
      id: `srv_pub_2_${world.id}`,
      name: `${world.title} - Public Server #2`,
      worldId: world.id,
      serverType: 'standard',
      entryCost: 0,
      playerCount: 8,
      maxPlayers: 20,
      ping: 34,
    },
    {
      id: `srv_prem_1_${world.id}`,
      name: `${world.title} - ★ Premium Elite Server`,
      worldId: world.id,
      serverType: 'premium_only',
      entryCost: 0,
      playerCount: 11,
      maxPlayers: 16,
      ping: 19,
    },
    {
      id: `srv_sup_1_${world.id}`,
      name: `${world.title} - ✦ Supreme Sanctuary (VIP Exclusive)`,
      worldId: world.id,
      serverType: 'supreme_only',
      entryCost: 0,
      playerCount: 6,
      maxPlayers: 12,
      ping: 14,
    },
    {
      id: `srv_paid_1_${world.id}`,
      name: `${world.title} - High Roller Paid Arena (+50% PTS Score Boost)`,
      worldId: world.id,
      serverType: 'paid_vip',
      entryCost: 50,
      playerCount: 9,
      maxPlayers: 15,
      ping: 22,
    },
  ];

  const filteredServers = servers.filter((s) => {
    if (filter === 'public') return s.serverType === 'standard';
    if (filter === 'premium') return s.serverType === 'premium_only';
    if (filter === 'supreme') return s.serverType === 'supreme_only';
    if (filter === 'paid') return s.serverType === 'paid_vip';
    return true;
  });

  const handleJoin = (server: GameServer) => {
    soundEngine.playBlockPlace();
    if (server.serverType === 'supreme_only' && currentTier !== 'supreme') {
      soundEngine.playOof();
      onOpenPremium();
      return;
    }
    if (server.serverType === 'premium_only' && currentTier === 'standard') {
      soundEngine.playOof();
      onOpenPremium();
      return;
    }
    if (server.serverType === 'paid_vip' && bloxCoins < server.entryCost) {
      soundEngine.playOof();
      return;
    }
    onJoinServer(world, server);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-fadeIn">
      <div 
        className={`relative w-full max-w-2xl rounded-3xl border shadow-2xl flex flex-col max-h-[85vh] overflow-hidden ${
          isDarkMode 
            ? 'bg-slate-900 border-slate-800 text-slate-100 shadow-cyan-500/10' 
            : 'bg-white border-slate-200 text-slate-900 shadow-slate-400/20'
        }`}
      >
        {/* Header */}
        <div className="p-6 border-b border-slate-800/60 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 flex items-center justify-center">
              <Server className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-black tracking-tight">{world.title}</h3>
              <p className="text-xs text-slate-400">Choose server instance: Public, Premium, Supreme, or Paid VIP</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 rounded-2xl hover:bg-slate-800/60 text-slate-400 hover:text-white transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filters */}
        <div className="px-6 py-3 border-b border-slate-800/40 flex items-center gap-2 overflow-x-auto text-xs font-bold">
          {[
            { id: 'all', label: 'All Servers' },
            { id: 'public', label: 'Public' },
            { id: 'premium', label: '★ Premium Only' },
            { id: 'supreme', label: '✦ Supreme Only' },
            { id: 'paid', label: '💎 Paid VIP Access' },
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => {
                soundEngine.playClick?.();
                setFilter(f.id as any);
              }}
              className={`px-3 py-1.5 rounded-xl border transition-all cursor-pointer whitespace-nowrap ${
                filter === f.id
                  ? 'bg-cyan-500 text-slate-950 font-black border-cyan-400 shadow-md shadow-cyan-500/20'
                  : isDarkMode
                    ? 'bg-slate-800/80 hover:bg-slate-800 text-slate-300 border-slate-700'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Server List */}
        <div className="p-6 overflow-y-auto space-y-3 flex-1">
          {filteredServers.map((server) => {
            const isSupremeLocked = server.serverType === 'supreme_only' && currentTier !== 'supreme';
            const isPremiumLocked = server.serverType === 'premium_only' && currentTier === 'standard';
            const isAffordable = server.entryCost === 0 || bloxCoins >= server.entryCost;

            return (
              <div
                key={server.id}
                className={`p-4 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  server.serverType === 'supreme_only'
                    ? 'bg-gradient-to-r from-purple-950/40 to-slate-900 border-purple-500/40'
                    : server.serverType === 'premium_only'
                      ? 'bg-gradient-to-r from-amber-950/40 to-slate-900 border-amber-500/40'
                      : isDarkMode
                        ? 'bg-slate-800/50 border-slate-800 hover:border-slate-700'
                        : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-sm">{server.name}</span>
                    <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                      server.serverType === 'supreme_only'
                        ? 'bg-purple-500 text-slate-950'
                        : server.serverType === 'premium_only'
                          ? 'bg-amber-400 text-slate-950'
                          : server.serverType === 'paid_vip'
                            ? 'bg-cyan-400 text-slate-950'
                            : 'bg-slate-700 text-slate-200'
                    }`}>
                      {server.serverType === 'supreme_only' ? 'Supreme Bots Only' : server.serverType === 'premium_only' ? 'Premium Bots Only' : server.serverType === 'paid_vip' ? '50 B$ Paid Ticket' : 'Public'}
                    </span>
                  </div>

                  <div className="flex items-center gap-4 text-xs text-slate-400 font-semibold">
                    <span className="flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-slate-400" />
                      {server.playerCount} / {server.maxPlayers} Players
                    </span>
                    <span className="flex items-center gap-1 font-mono">
                      <Radio className="w-3.5 h-3.5 text-emerald-400" />
                      {server.ping}ms
                    </span>
                    {server.entryCost > 0 && (
                      <span className="flex items-center gap-1 text-amber-400 font-bold">
                        <Coins className="w-3.5 h-3.5" />
                        {server.entryCost} B$
                      </span>
                    )}
                  </div>
                </div>

                <div>
                  <button
                    onClick={() => handleJoin(server)}
                    disabled={server.serverType === 'paid_vip' && !isAffordable}
                    className={`px-4 py-2.5 rounded-xl font-black text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-md ${
                      isSupremeLocked
                        ? 'bg-purple-600/30 text-purple-300 border border-purple-500/40 hover:bg-purple-600/50'
                        : isPremiumLocked
                          ? 'bg-amber-500/30 text-amber-300 border border-amber-500/40 hover:bg-amber-500/50'
                          : server.serverType === 'paid_vip' && !isAffordable
                            ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                            : 'bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 shadow-cyan-500/20 active:scale-95'
                    }`}
                  >
                    {isSupremeLocked ? (
                      <>
                        <Lock className="w-3.5 h-3.5" />
                        <span>Unlock Supreme</span>
                      </>
                    ) : isPremiumLocked ? (
                      <>
                        <Lock className="w-3.5 h-3.5" />
                        <span>Unlock Premium</span>
                      </>
                    ) : server.entryCost > 0 ? (
                      <>
                        <Coins className="w-3.5 h-3.5" />
                        <span>Enter ({server.entryCost} B$)</span>
                      </>
                    ) : (
                      <>
                        <span>Join Server</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
