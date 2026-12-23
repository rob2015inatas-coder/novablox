/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { MembershipTier, ProfileBadge, ProfileBadgeId } from '../types/game';

export const PROFILE_BADGES: ProfileBadge[] = [
  {
    id: 'alpha_tester',
    name: 'Alpha Tester',
    description: 'Early NovaBlox pioneer active during the Alpha launch era.',
    icon: '🧪',
    gradient: 'from-cyan-500/25 to-blue-600/25',
    borderColor: 'border-cyan-400/50',
    textColor: 'text-cyan-300',
    rarity: 'Rare',
    requirementText: 'Join NovaBlox during Alpha',
  },
  {
    id: 'obby_king',
    name: 'Obby King',
    description: 'Master parkour runner who conquered 3+ Obby checkpoints.',
    icon: '👑',
    gradient: 'from-amber-500/25 to-yellow-500/25',
    borderColor: 'border-amber-400/50',
    textColor: 'text-amber-300',
    rarity: 'Epic',
    requirementText: 'Pass 3+ checkpoints in an Obby',
  },
  {
    id: 'top_tycoon',
    name: 'Top Tycoon',
    description: 'Accumulated serious wealth and empire score across worlds.',
    icon: '💰',
    gradient: 'from-emerald-500/25 to-teal-500/25',
    borderColor: 'border-emerald-400/50',
    textColor: 'text-emerald-300',
    rarity: 'Epic',
    requirementText: 'Reach 500+ B$ or 400+ in-game score',
  },
  {
    id: 'arena_champion',
    name: 'Arena Champion',
    description: 'Sharpshooter who scored 3+ eliminations in battle arenas.',
    icon: '⚡',
    gradient: 'from-rose-500/25 to-orange-500/25',
    borderColor: 'border-rose-400/50',
    textColor: 'text-rose-300',
    rarity: 'Epic',
    requirementText: 'Score 3+ eliminations in Arena',
  },
  {
    id: 'fashion_icon',
    name: 'Fashion Icon',
    description: 'Collector with 4+ Avatar Shop items in their wardrobe.',
    icon: '✨',
    gradient: 'from-fuchsia-500/25 to-pink-500/25',
    borderColor: 'border-fuchsia-400/50',
    textColor: 'text-fuchsia-300',
    rarity: 'Rare',
    requirementText: 'Own 4+ Avatar Shop items',
  },
  {
    id: 'social_star',
    name: 'Social Star',
    description: 'Well-connected creator with 4+ friends in Friends Hub.',
    icon: '🤝',
    gradient: 'from-sky-500/25 to-indigo-500/25',
    borderColor: 'border-sky-400/50',
    textColor: 'text-sky-300',
    rarity: 'Common',
    requirementText: 'Have 4+ friends in Friends Hub',
  },
  {
    id: 'world_architect',
    name: 'World Architect',
    description: 'Built or remixed a custom 3D experience in NovaBlox Studio.',
    icon: '🛠️',
    gradient: 'from-orange-500/25 to-amber-600/25',
    borderColor: 'border-orange-400/50',
    textColor: 'text-orange-300',
    rarity: 'Rare',
    requirementText: 'Create or remix a world in Studio',
  },
  {
    id: 'vip_legend',
    name: 'VIP Legend',
    description: 'Unlocked NovaBlox Premium or Supreme VIP prestige.',
    icon: '💎',
    gradient: 'from-purple-500/30 to-indigo-500/30',
    borderColor: 'border-purple-400/60',
    textColor: 'text-purple-300',
    rarity: 'Mythic',
    requirementText: 'Activate Premium or Supreme VIP',
  },
];

export const PROFILE_BADGE_MAP: Record<ProfileBadgeId, ProfileBadge> = PROFILE_BADGES.reduce(
  (acc, b) => {
    acc[b.id] = b;
    return acc;
  },
  {} as Record<ProfileBadgeId, ProfileBadge>
);

export function getProfileBadges(badgeIds?: ProfileBadgeId[]): ProfileBadge[] {
  if (!badgeIds || badgeIds.length === 0) return [];
  const seen = new Set<ProfileBadgeId>();
  const resolved: ProfileBadge[] = [];
  for (const id of badgeIds) {
    if (!seen.has(id) && PROFILE_BADGE_MAP[id]) {
      seen.add(id);
      resolved.push(PROFILE_BADGE_MAP[id]);
    }
  }
  return resolved;
}

export interface AchievementSnapshot {
  bloxCoins: number;
  score: number;
  checkpointsPassed: number;
  kills: number;
  ownedItemsCount: number;
  friendsCount: number;
  customWorldsCount: number;
  tier: MembershipTier;
  hasPlayedWorld: boolean;
}

export function evaluateUnlockedBadges(
  existingBadges: ProfileBadgeId[] | undefined,
  snapshot: AchievementSnapshot
): { nextBadges: ProfileBadgeId[]; newlyUnlocked: ProfileBadge[] } {
  const current = new Set<ProfileBadgeId>(existingBadges || []);
  const newlyUnlocked: ProfileBadge[] = [];

  const check = (id: ProfileBadgeId, condition: boolean) => {
    if (condition && !current.has(id)) {
      current.add(id);
      newlyUnlocked.push(PROFILE_BADGE_MAP[id]);
    }
  };

  // Alpha Tester is awarded on initial profile / joining NovaBlox
  check('alpha_tester', true || snapshot.hasPlayedWorld);
  check('obby_king', snapshot.checkpointsPassed >= 3);
  check('top_tycoon', snapshot.bloxCoins >= 500 || snapshot.score >= 400);
  check('arena_champion', snapshot.kills >= 3);
  check('fashion_icon', snapshot.ownedItemsCount >= 4);
  check('social_star', snapshot.friendsCount >= 4);
  check('world_architect', snapshot.customWorldsCount >= 1);
  check('vip_legend', snapshot.tier !== 'standard');

  return {
    nextBadges: Array.from(current),
    newlyUnlocked,
  };
}
