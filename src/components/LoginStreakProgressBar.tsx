/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Flame, Gift, Check, ArrowRight, Trophy } from 'lucide-react';
import {
  STREAK_REWARD_MILESTONES,
  StreakRewardMilestone,
  getStreakTierInfo,
} from '../utils/loginStreak';
import { soundEngine } from '../audio/soundEngine';

interface LoginStreakProgressBarProps {
  currentStreak: number;
  bestStreak: number;
  claimedDays: number[];
  onClaimMilestone: (milestone: StreakRewardMilestone) => void;
  isDarkMode: boolean;
}

export const LoginStreakProgressBar: React.FC<LoginStreakProgressBarProps> = ({
  currentStreak,
  bestStreak,
  claimedDays,
  onClaimMilestone,
  isDarkMode,
}) => {
  const tierInfo = getStreakTierInfo(currentStreak);
  const maxMilestoneDays = STREAK_REWARD_MILESTONES[STREAK_REWARD_MILESTONES.length - 1].days;

  // Compute piecewise progress along the 5 evenly spaced milestone steps so early days feel visibly responsive
  const computeVisualPercent = (): number => {
    const totalSteps = STREAK_REWARD_MILESTONES.length;
    if (currentStreak >= maxMilestoneDays) return 100;
    for (let i = 0; i < totalSteps; i++) {
      const m = STREAK_REWARD_MILESTONES[i];
      const stepPct = ((i + 1) / totalSteps) * 100;
      const prevDays = i === 0 ? 0 : STREAK_REWARD_MILESTONES[i - 1].days;
      const prevPct = (i / totalSteps) * 100;
      if (currentStreak <= m.days) {
        const ratio = Math.max(0, Math.min(1, (currentStreak - prevDays) / Math.max(1, m.days - prevDays)));
        return prevPct + ratio * (stepPct - prevPct);
      }
    }
    return 100;
  };

  const progressPct = Math.round(computeVisualPercent());

  // Next locked milestone OR highest reached unclaimed milestone
  const claimableMilestone = STREAK_REWARD_MILESTONES.find(
    (m) => currentStreak >= m.days && !claimedDays.includes(m.days)
  );
  const upcomingMilestone =
    STREAK_REWARD_MILESTONES.find((m) => currentStreak < m.days) ||
    STREAK_REWARD_MILESTONES[STREAK_REWARD_MILESTONES.length - 1];

  const daysRemaining = Math.max(0, upcomingMilestone.days - currentStreak);

  return (
    <section
      aria-label="Login Streak Progress"
      className={`rounded-3xl border px-5 py-4 shadow-lg transition-colors ${
        isDarkMode
          ? 'bg-slate-900/90 border-slate-800 text-slate-100'
          : 'bg-white border-slate-200 text-slate-900 shadow-slate-200/70'
      }`}
    >
      {/* Top Summary Line */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-3.5 min-w-0">
          <div
            className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border ${
              tierInfo.isHighStreak
                ? 'bg-amber-500/15 border-amber-500/40 text-amber-400'
                : isDarkMode
                  ? 'bg-slate-800 border-slate-700 text-orange-400'
                  : 'bg-orange-50 border-orange-200 text-orange-500'
            }`}
          >
            <Flame className="w-5 h-5" />
          </div>

          <div className="min-w-0">
            <div className="flex items-baseline gap-2.5 flex-wrap">
              <h2 className="text-sm sm:text-base font-black tracking-tight tabular-nums">
                {currentStreak}-Day Login Streak
              </h2>
              <span
                className={`text-xs font-bold ${
                  isDarkMode ? 'text-amber-400' : 'text-amber-600'
                }`}
              >
                {tierInfo.tierName}
              </span>
              <span className={`text-xs ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>·</span>
              <span className={`text-xs font-semibold tabular-nums ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                Best: {bestStreak} {bestStreak === 1 ? 'day' : 'days'}
              </span>
            </div>

            <p className={`text-xs mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
              {claimableMilestone ? (
                <span>
                  Milestone unlocked: <strong className="text-emerald-400">{claimableMilestone.title}</strong> ({claimableMilestone.rewardLabel} ready to claim)
                </span>
              ) : daysRemaining > 0 ? (
                <span className="inline-flex items-center gap-1 flex-wrap">
                  <span>Next reward:</span>
                  <strong className={isDarkMode ? 'text-slate-200' : 'text-slate-900'}>
                    {upcomingMilestone.title} ({upcomingMilestone.rewardLabel})
                  </strong>
                  <span>in {daysRemaining} {daysRemaining === 1 ? 'day' : 'days'}</span>
                </span>
              ) : (
                <span>All 30-day streak milestones completed. Keep the flame alive daily!</span>
              )}
            </p>
          </div>
        </div>

        {/* Right Action / Next Reward Indicator */}
        <div className="flex items-center gap-3 shrink-0">
          {claimableMilestone ? (
            <button
              type="button"
              onClick={() => {
                soundEngine.playCoin();
                onClaimMilestone(claimableMilestone);
              }}
              className="px-4 py-2 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-md shadow-emerald-500/20 active:scale-95 transition-all cursor-pointer whitespace-nowrap"
            >
              <Gift className="w-3.5 h-3.5" />
              <span>Claim {claimableMilestone.rewardLabel}</span>
            </button>
          ) : (
            <div
              className={`px-3.5 py-2 rounded-2xl border text-xs font-bold flex items-center gap-2 whitespace-nowrap tabular-nums ${
                isDarkMode
                  ? 'bg-slate-950/70 border-slate-800 text-slate-300'
                  : 'bg-slate-50 border-slate-200 text-slate-700'
              }`}
            >
              <Trophy className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>Next: {upcomingMilestone.rewardLabel}</span>
              <ArrowRight className="w-3 h-3 text-slate-400" />
              <span className="font-mono">{currentStreak}/{upcomingMilestone.days}d</span>
            </div>
          )}
        </div>
      </div>

      {/* Visual Progress Track & Milestone Nodes */}
      <div className="mt-4 space-y-2">
        <div
          className={`relative h-2.5 w-full rounded-full overflow-hidden ${
            isDarkMode ? 'bg-slate-800' : 'bg-slate-200'
          }`}
          role="progressbar"
          aria-valuenow={progressPct}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-orange-500 via-amber-400 to-emerald-400 transition-all duration-500"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="grid grid-cols-5 gap-2 pt-0.5">
          {STREAK_REWARD_MILESTONES.map((milestone) => {
            const reached = currentStreak >= milestone.days;
            const claimed = claimedDays.includes(milestone.days);
            const canClaim = reached && !claimed;

            return (
              <button
                key={milestone.days}
                type="button"
                disabled={!canClaim}
                onClick={() => {
                  if (canClaim) {
                    soundEngine.playCoin();
                    onClaimMilestone(milestone);
                  }
                }}
                className={`text-left px-2.5 py-1.5 rounded-xl border transition-all flex items-center justify-between gap-1 ${
                  canClaim
                    ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-400 hover:bg-emerald-500/25 cursor-pointer'
                    : claimed
                      ? isDarkMode
                        ? 'bg-slate-950/60 border-slate-800 text-slate-400 cursor-default'
                        : 'bg-slate-50 border-slate-200 text-slate-500 cursor-default'
                      : isDarkMode
                        ? 'bg-slate-950/40 border-slate-800/80 text-slate-500 cursor-default'
                        : 'bg-slate-50/70 border-slate-200/80 text-slate-500 cursor-default'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-black tabular-nums leading-tight">
                    Day {milestone.days}
                  </div>
                  <div
                    className={`text-[10px] font-bold truncate ${
                      canClaim
                        ? 'text-emerald-300'
                        : reached
                          ? isDarkMode
                            ? 'text-amber-400'
                            : 'text-amber-600'
                          : isDarkMode
                            ? 'text-slate-400'
                            : 'text-slate-500'
                    }`}
                  >
                    {milestone.rewardLabel}
                  </div>
                </div>
                <span className="shrink-0">
                  {claimed ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : canClaim ? (
                    <Gift className="w-3.5 h-3.5 text-emerald-400" />
                  ) : null}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
