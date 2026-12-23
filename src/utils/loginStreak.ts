/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { getTodayDateString } from './limitedUgc';

export const LOGIN_STREAK_STORAGE_KEY = 'novablox_login_streak_v1';

export interface LoginStreakData {
  currentStreak: number;
  bestStreak: number;
  lastPlayedDate: string;
}

export interface StreakTierInfo {
  isHighStreak: boolean;
  tierName: string;
  bonusBadgeLabel: string;
  nextMilestone: number;
}

export interface StreakRewardMilestone {
  days: number;
  title: string;
  rewardCoins: number;
  rewardLabel: string;
}

export const STREAK_REWARD_MILESTONES: StreakRewardMilestone[] = [
  { days: 1, title: 'Day 1 Kickoff', rewardCoins: 25, rewardLabel: '+25 B$' },
  { days: 3, title: '3-Day Spark', rewardCoins: 50, rewardLabel: '+50 B$' },
  { days: 7, title: '7-Day Weekly Flame', rewardCoins: 120, rewardLabel: '+120 B$' },
  { days: 14, title: '14-Day Veteran Blaze', rewardCoins: 250, rewardLabel: '+250 B$' },
  { days: 30, title: '30-Day Mythic Legend', rewardCoins: 500, rewardLabel: '+500 B$' },
];

export const STREAK_CLAIMED_STORAGE_KEY = 'novablox_claimed_streak_rewards_v1';

const MS_PER_DAY = 86_400_000;

function parseDateToUtcDayMs(dateStr: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) {
    return null;
  }
  return Date.UTC(year, month - 1, day);
}

/**
 * Loads and updates the user's consecutive daily login streak for today's local date.
 * Persists automatically under novablox_login_streak_v1.
 */
export function syncDailyLoginStreak(todayDate: string = getTodayDateString()): LoginStreakData {
  const todayMs = parseDateToUtcDayMs(todayDate);
  let next: LoginStreakData = {
    currentStreak: 1,
    bestStreak: 1,
    lastPlayedDate: todayDate,
  };

  try {
    const raw = localStorage.getItem(LOGIN_STREAK_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LoginStreakData> | null;
      if (parsed && typeof parsed.lastPlayedDate === 'string') {
        const prevStreak =
          typeof parsed.currentStreak === 'number' && Number.isFinite(parsed.currentStreak) && parsed.currentStreak >= 1
            ? Math.floor(parsed.currentStreak)
            : 1;
        const prevBest =
          typeof parsed.bestStreak === 'number' && Number.isFinite(parsed.bestStreak) && parsed.bestStreak >= prevStreak
            ? Math.floor(parsed.bestStreak)
            : prevStreak;

        const lastMs = parseDateToUtcDayMs(parsed.lastPlayedDate);
        if (lastMs !== null && todayMs !== null) {
          const dayDiff = Math.round((todayMs - lastMs) / MS_PER_DAY);
          if (dayDiff === 0) {
            next = {
              currentStreak: prevStreak,
              bestStreak: Math.max(prevBest, prevStreak),
              lastPlayedDate: todayDate,
            };
          } else if (dayDiff === 1) {
            const incremented = prevStreak + 1;
            next = {
              currentStreak: incremented,
              bestStreak: Math.max(prevBest, incremented),
              lastPlayedDate: todayDate,
            };
          } else if (dayDiff > 1) {
            next = {
              currentStreak: 1,
              bestStreak: Math.max(prevBest, 1),
              lastPlayedDate: todayDate,
            };
          } else {
            // Clock shifted backward — preserve existing streak safely
            next = {
              currentStreak: prevStreak,
              bestStreak: Math.max(prevBest, prevStreak),
              lastPlayedDate: parsed.lastPlayedDate,
            };
          }
        }
      }
    }
  } catch {
    // Fall back to fresh Day 1 streak on storage errors
  }

  try {
    localStorage.setItem(LOGIN_STREAK_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore quota or restricted storage errors
  }

  return next;
}

/**
 * Returns visual bonus tier metadata based on consecutive days played.
 * High streak threshold activates at 3+ consecutive days.
 */
export function getStreakTierInfo(streak: number): StreakTierInfo {
  if (streak >= 14) {
    return {
      isHighStreak: true,
      tierName: 'Mythic Flame',
      bonusBadgeLabel: '14+ Day Mythic Streak Bonus',
      nextMilestone: 30,
    };
  }
  if (streak >= 7) {
    return {
      isHighStreak: true,
      tierName: 'Blazing Streak',
      bonusBadgeLabel: '7+ Day Hot Streak Bonus',
      nextMilestone: 14,
    };
  }
  if (streak >= 3) {
    return {
      isHighStreak: true,
      tierName: 'On Fire',
      bonusBadgeLabel: '3+ Day Streak Bonus Active',
      nextMilestone: 7,
    };
  }
  return {
    isHighStreak: false,
    tierName: 'Getting Started',
    bonusBadgeLabel: 'Play 3+ Days for Streak Bonus',
    nextMilestone: 3,
  };
}
