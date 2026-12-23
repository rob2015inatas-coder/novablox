/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  Coins,
  Clock,
  CheckCircle2,
  X,
  Sparkles,
  ArrowRight,
  CalendarCheck,
} from 'lucide-react';
import { DailyQuest } from '../types/game';
import { soundEngine } from '../audio/soundEngine';
import { getMsUntilMidnight, formatCountdownMs } from '../utils/limitedUgc';
import confetti from 'canvas-confetti';

export function createDailyQuestsForDate(): DailyQuest[] {
  return [
    {
      id: 'dq_worlds',
      title: 'World Hopper',
      description: 'Jump into 2 experiences on NovaBlox today.',
      category: 'worlds_played',
      reward: 25,
      targetCount: 2,
      currentCount: 0,
      isCompleted: false,
      isClaimed: false,
      icon: '🌍',
    },
    {
      id: 'dq_orbs',
      title: 'Star Orb Hunter',
      description: 'Collect 5 floating Star Orbs across any worlds.',
      category: 'orbs',
      reward: 45,
      targetCount: 5,
      currentCount: 0,
      isCompleted: false,
      isClaimed: false,
      icon: '⭐',
    },
    {
      id: 'dq_checkpoints',
      title: 'Checkpoint Sprinter',
      description: 'Reach 3 obby or course checkpoints.',
      category: 'checkpoints',
      reward: 75,
      targetCount: 3,
      currentCount: 0,
      isCompleted: false,
      isClaimed: false,
      icon: '🚩',
    },
    {
      id: 'dq_kills',
      title: 'Arena Sharpshooter',
      description: 'Tag 3 opponents in Arena laser battles.',
      category: 'kills',
      reward: 100,
      targetCount: 3,
      currentCount: 0,
      isCompleted: false,
      isClaimed: false,
      icon: '🔫',
    },
    {
      id: 'dq_social',
      title: 'Squad Emote & Chat',
      description: 'Send 4 chat messages or perform emotes in-game.',
      category: 'social',
      reward: 125,
      targetCount: 4,
      currentCount: 0,
      isCompleted: false,
      isClaimed: false,
      icon: '💬',
    },
    {
      id: 'dq_score',
      title: 'High Score Champion',
      description: 'Earn 500 PTS Score across any NovaBlox games.',
      category: 'score',
      reward: 150,
      targetCount: 500,
      currentCount: 0,
      isCompleted: false,
      isClaimed: false,
      icon: '🏆',
    },
  ];
}

interface TimedQuestsModalProps {
  isOpen: boolean;
  onClose: () => void;
  quests: DailyQuest[];
  onClaimQuest: (questId: string) => void;
  bloxCoins: number;
  isDarkMode: boolean;
}

export const TimedQuestsModal: React.FC<TimedQuestsModalProps> = ({
  isOpen,
  onClose,
  quests,
  onClaimQuest,
  bloxCoins,
  isDarkMode,
}) => {
  const [msLeft, setMsLeft] = useState<number>(() => getMsUntilMidnight());

  useEffect(() => {
    if (!isOpen) return;
    setMsLeft(getMsUntilMidnight());
    const interval = setInterval(() => {
      setMsLeft(getMsUntilMidnight());
    }, 1000);
    return () => clearInterval(interval);
  }, [isOpen]);

  if (!isOpen) return null;

  const handleClaim = (quest: DailyQuest) => {
    if (!quest.isCompleted || quest.isClaimed) return;
    soundEngine.playCoin();
    confetti({
      particleCount: 80,
      spread: 70,
      origin: { y: 0.5 },
    });
    onClaimQuest(quest.id);
  };

  const claimedCount = quests.filter((q) => q.isClaimed).length;
  const readyCount = quests.filter((q) => q.isCompleted && !q.isClaimed).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-md select-none animate-fadeIn">
      <div
        className={`w-full max-w-2xl rounded-3xl border shadow-2xl overflow-hidden flex flex-col max-h-[90vh] ${
          isDarkMode
            ? 'bg-[#12141a] border-amber-500/40 text-slate-100 shadow-amber-500/10'
            : 'bg-white border-amber-300 text-slate-800 shadow-2xl'
        }`}
      >
        {/* Header */}
        <div className="p-6 bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 text-slate-950 flex items-center justify-between shadow-md shrink-0">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-black/20 flex items-center justify-center text-slate-950 text-2xl shadow-inner">
              <CalendarCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-xl font-black tracking-tight">6 Daily Quests</h3>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-black/30 text-amber-200">
                  10–150 B$ REWARDS ({claimedCount}/6)
                </span>
                {readyCount > 0 && (
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-400 text-slate-950 animate-pulse">
                    {readyCount} Ready to Claim!
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-900/85 font-bold mt-0.5 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                <span>Resets daily at midnight in {formatCountdownMs(msLeft)}</span>
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-2xl bg-black/20 hover:bg-black/30 text-slate-950 transition-all cursor-pointer active:scale-95"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Strict Economy Info Banner */}
        <div className="px-6 py-2.5 bg-amber-500/10 border-b border-amber-500/20 text-[11px] font-bold text-amber-300 flex items-center justify-between">
          <span>BloxCoins (B$) are earned strictly from Daily Login Rewards and these 6 Daily Quests.</span>
        </div>

        {/* Quests List */}
        <div className="p-6 space-y-3.5 flex-1 overflow-y-auto custom-scrollbar">
          {quests.map((quest) => {
            const progressPct = Math.min(100, Math.round((quest.currentCount / quest.targetCount) * 100));

            return (
              <div
                key={quest.id}
                className={`p-4 rounded-3xl border flex flex-col justify-between gap-3 transition-all ${
                  quest.isClaimed
                    ? 'opacity-50 border-slate-800 bg-slate-950/40'
                    : quest.isCompleted
                      ? 'bg-amber-500/15 border-amber-500/50 shadow-md shadow-amber-500/10 ring-1 ring-amber-400/40'
                      : isDarkMode
                        ? 'bg-slate-900/80 border-slate-800 hover:border-slate-700'
                        : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center text-2xl shrink-0 shadow-inner">
                      {quest.icon}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-black text-sm">{quest.title}</h4>
                        {quest.isCompleted && !quest.isClaimed && (
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase bg-emerald-500 text-slate-950 animate-pulse">
                            Ready!
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                        {quest.description}
                      </p>
                    </div>
                  </div>

                  {/* Reward Badge */}
                  <div className="text-right shrink-0">
                    <div className="flex items-center gap-1.5 font-black text-amber-400 text-sm justify-end">
                      <Coins className="w-4 h-4 fill-amber-400" />
                      <span>+{quest.reward} B$</span>
                    </div>
                    <span className="text-[10px] font-bold text-slate-500 uppercase">Daily Reward</span>
                  </div>
                </div>

                {/* Progress Bar & Action */}
                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-400">
                    <span>
                      Progress: {Math.min(quest.currentCount, quest.targetCount)} / {quest.targetCount}
                    </span>
                    <span>{progressPct}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        quest.isCompleted
                          ? 'bg-gradient-to-r from-emerald-400 to-teal-400'
                          : 'bg-gradient-to-r from-amber-500 to-yellow-400'
                      }`}
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end pt-1">
                  {quest.isClaimed ? (
                    <span className="text-xs font-bold text-slate-500 flex items-center gap-1">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                      Reward Claimed
                    </span>
                  ) : quest.isCompleted ? (
                    <button
                      onClick={() => handleClaim(quest)}
                      className="px-6 py-2 rounded-2xl bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 text-slate-950 font-black text-xs flex items-center gap-2 shadow-lg shadow-amber-500/30 hover:brightness-110 active:scale-95 transition-all cursor-pointer animate-bounce"
                    >
                      <Sparkles className="w-4 h-4 fill-slate-950" />
                      <span>Claim +{quest.reward} B$</span>
                    </button>
                  ) : (
                    <span className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                      <span>Play Worlds to Complete</span>
                      <ArrowRight className="w-3 h-3" />
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div
          className={`p-4 border-t flex items-center justify-between gap-3 text-xs ${
            isDarkMode ? 'border-slate-800 bg-slate-950/80' : 'border-slate-200 bg-slate-50'
          }`}
        >
          <div className="flex items-center gap-2">
            <span className="text-slate-400">Your BloxCoins:</span>
            <span className="font-mono font-black text-amber-400">{bloxCoins.toLocaleString()} B$</span>
          </div>
          <span className="text-slate-400 font-medium">New 6 Daily Quests drop every day at midnight!</span>
        </div>
      </div>
    </div>
  );
};
