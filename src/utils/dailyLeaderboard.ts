/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  documentId,
} from 'firebase/firestore';
import { AvatarConfig, MembershipTier } from '../types/game';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';

export const DAILY_B_EARNED_STORAGE_KEY = 'novablox_daily_b_earned_v1';

export interface LocalDailyEarnedState {
  dateKey: string;
  earnedToday: number;
}

export interface DailyLeaderboardEntry {
  userId: string;
  dateKey: string;
  displayName: string;
  membershipTier: MembershipTier;
  avatarSkinColor: string;
  avatarTorsoColor: string;
  earnedToday: number;
}

export function getLeaderboardDateKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getMsUntilMidnight(now = new Date()): number {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
  return Math.max(0, next.getTime() - now.getTime());
}

export function formatCountdownToMidnight(ms: number): string {
  const totalSec = Math.floor(Math.max(0, ms) / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${h}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
}

export function loadLocalDailyEarned(todayKey = getLeaderboardDateKey()): LocalDailyEarnedState {
  try {
    const raw = localStorage.getItem(DAILY_B_EARNED_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LocalDailyEarnedState>;
      if (parsed && parsed.dateKey === todayKey && typeof parsed.earnedToday === 'number' && Number.isFinite(parsed.earnedToday)) {
        return { dateKey: todayKey, earnedToday: Math.max(0, Math.round(parsed.earnedToday * 100) / 100) };
      }
    }
  } catch {
    // Ignore storage errors
  }
  return { dateKey: todayKey, earnedToday: 0 };
}

export function saveLocalDailyEarned(state: LocalDailyEarnedState): void {
  try {
    localStorage.setItem(DAILY_B_EARNED_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors
  }
}

function sanitizeHexColor(val: string | undefined, fallback: string): string {
  if (typeof val === 'string' && /^#[0-9a-fA-F]{6}$/.test(val)) {
    return val;
  }
  return fallback;
}

function sanitizeDisplayName(val: string | undefined): string {
  const cleaned = (val || 'Player').replace(/\s+/g, ' ').trim();
  if (!cleaned) return 'Player';
  return cleaned.slice(0, 40);
}

function getEntriesPath(dateKey: string): string {
  return `dailyLeaderboard/${dateKey}/entries`;
}

/**
 * Fetches the top daily B$ earners for the given YYYY-MM-DD date from Firestore.
 * Bounded to top 50 entries and explicitly filtered by dateKey to satisfy hardened list rules.
 */
export async function fetchDailyLeaderboard(dateKey: string): Promise<DailyLeaderboardEntry[]> {
  if (!auth.currentUser) return [];
  const path = getEntriesPath(dateKey);
  try {
    let rows: DailyLeaderboardEntry[] = [];
    try {
      const q = query(
        collection(db, path),
        where('dateKey', '==', dateKey),
        orderBy('earnedToday', 'desc'),
        orderBy(documentId()),
        limit(50)
      );
      const snap = await getDocs(q);
      snap.forEach((docSnap) => {
        const data = docSnap.data() as Partial<DailyLeaderboardEntry>;
        if (typeof data.earnedToday === 'number' && typeof data.displayName === 'string') {
          rows.push({
            userId: docSnap.id,
            dateKey: data.dateKey || dateKey,
            displayName: data.displayName,
            membershipTier:
              data.membershipTier === 'supreme' || data.membershipTier === 'premium'
                ? data.membershipTier
                : 'standard',
            avatarSkinColor: sanitizeHexColor(data.avatarSkinColor, '#f1c27d'),
            avatarTorsoColor: sanitizeHexColor(data.avatarTorsoColor, '#2563eb'),
            earnedToday: Math.max(0, Math.round(data.earnedToday * 100) / 100),
          });
        }
      });
    } catch (innerErr) {
      const code = (innerErr as { code?: string })?.code || '';
      const msg = innerErr instanceof Error ? innerErr.message : '';
      if (code === 'failed-precondition' || msg.toLowerCase().includes('index')) {
        const fallbackQ = query(
          collection(db, path),
          where('dateKey', '==', dateKey),
          limit(100)
        );
        const snap = await getDocs(fallbackQ);
        snap.forEach((docSnap) => {
          const data = docSnap.data() as Partial<DailyLeaderboardEntry>;
          if (typeof data.earnedToday === 'number' && typeof data.displayName === 'string') {
            rows.push({
              userId: docSnap.id,
              dateKey: data.dateKey || dateKey,
              displayName: data.displayName,
              membershipTier:
                data.membershipTier === 'supreme' || data.membershipTier === 'premium'
                  ? data.membershipTier
                  : 'standard',
              avatarSkinColor: sanitizeHexColor(data.avatarSkinColor, '#f1c27d'),
              avatarTorsoColor: sanitizeHexColor(data.avatarTorsoColor, '#2563eb'),
              earnedToday: Math.max(0, Math.round(data.earnedToday * 100) / 100),
            });
          }
        });
        rows = rows.sort((a, b) => b.earnedToday - a.earnedToday).slice(0, 50);
      } else {
        throw innerErr;
      }
    }
    return rows;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

/**
 * Upserts the signed-in player's daily B$ earned score while respecting monotonic updates
 * (earnedToday can only stay equal or increase during the day) and schema bounds.
 */
export async function syncMyDailyLeaderboardScore(params: {
  dateKey: string;
  earnedToday: number;
  avatarConfig: AvatarConfig;
  currentTier: MembershipTier;
}): Promise<number> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return params.earnedToday;

  const { dateKey, avatarConfig, currentTier } = params;
  const safeEarned = Math.min(100000000, Math.max(0, Math.round(params.earnedToday * 100) / 100));
  const path = `${getEntriesPath(dateKey)}/${user.uid}`;
  const docRef = doc(db, getEntriesPath(dateKey), user.uid);

  const displayName = sanitizeDisplayName(avatarConfig.name || user.displayName || 'Player');
  const avatarSkinColor = sanitizeHexColor(avatarConfig.skinColor, '#f1c27d');
  const avatarTorsoColor = sanitizeHexColor(avatarConfig.torsoColor, '#2563eb');

  try {
    const existingSnap = await getDoc(docRef);
    if (!existingSnap.exists()) {
      await setDoc(docRef, {
        userId: user.uid,
        dateKey,
        displayName,
        membershipTier: currentTier,
        avatarSkinColor,
        avatarTorsoColor,
        earnedToday: safeEarned,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return safeEarned;
    }

    const prev = existingSnap.data() as Partial<DailyLeaderboardEntry>;
    const prevEarned = typeof prev.earnedToday === 'number' ? prev.earnedToday : 0;
    const nextEarned = Math.max(prevEarned, safeEarned);

    // Skip no-op writes to conserve Firestore quota.
    if (
      nextEarned === prevEarned &&
      prev.displayName === displayName &&
      prev.membershipTier === currentTier &&
      prev.avatarSkinColor === avatarSkinColor &&
      prev.avatarTorsoColor === avatarTorsoColor
    ) {
      return nextEarned;
    }

    await updateDoc(docRef, {
      displayName,
      membershipTier: currentTier,
      avatarSkinColor,
      avatarTorsoColor,
      earnedToday: nextEarned,
      updatedAt: serverTimestamp(),
    });
    return nextEarned;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
