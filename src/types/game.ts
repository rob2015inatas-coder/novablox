/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type AvatarBodyType = 'classic_blocky' | 'modern_r15' | 'cyber_mech' | 'golden_legend';

export type AvatarFace = 
  | 'smile' 
  | 'cool_shades' 
  | 'giga_smile' 
  | 'anime_eyes' 
  | 'gamer_visor' 
  | 'hacker_skull'
  | 'supreme_glow'
  | 'vampire_fangs'
  | 'blush_joy'
  | 'cyborg_eye'
  | 'lim_crystal_visor'
  | 'lim_star_eyes';

export type AvatarHat = 
  | 'none' 
  | 'dominus_hood' 
  | 'valkyrie_helm' 
  | 'neon_tophat' 
  | 'cat_ears' 
  | 'astro_helmet' 
  | 'golden_crown' 
  | 'ninja_headband'
  // UGC & Event items
  | 'ugc_golden_dominus_supreme'
  | 'ugc_valkyrie_light'
  | 'ugc_cosmic_halo'
  | 'ugc_celestial_crown'
  // Daily Rotating Limited UGC Hats
  | 'lim_neon_fedora'
  | 'lim_plasma_horns'
  | 'lim_void_crown'
  | 'lim_cyber_samurai'
  | 'lim_star_halo'
  | 'lim_emerald_hood';

export type AvatarBackItem = 
  | 'none' 
  | 'cyber_wings' 
  | 'katana_scabbard' 
  | 'rocket_jetpack' 
  | 'neon_guitar' 
  | 'star_cape'
  // UGC & Event items
  | 'ugc_supreme_dragon_wings'
  | 'ugc_galaxy_star_cape'
  // Daily Rotating Limited UGC Back Items
  | 'lim_angel_wings'
  | 'lim_prism_cape'
  | 'lim_cyber_katana';

export type AvatarAura = 
  | 'none' 
  | 'fire' 
  | 'sparkles' 
  | 'neon_matrix' 
  | 'rainbow_trail' 
  | 'cosmic_void' 
  | 'supreme_prismatic'
  // Daily Rotating Limited UGC Auras
  | 'lim_phoenix_aura'
  | 'lim_galactic_orbit';

export interface LimitedUgcItem {
  id: string;
  name: string;
  category: 'hat' | 'backItem' | 'face' | 'aura';
  price: number;
  rarity: 'Limited' | 'Collector' | 'Mythic';
  stockTotal: number;
  description: string;
  accentGradient: string;
  dayKey?: string;
}

export type AvatarEmote = 'idle' | 'walk' | 'jump' | 'dance_default' | 'dance_floss' | 'wave' | 'cheer' | 'backflip';

export type MembershipTier = 'standard' | 'premium' | 'supreme';

export type CustomThemeType = 
  | 'dark' 
  | 'light' 
  | 'nebula' 
  | 'sunset' 
  | 'matrix' 
  | 'amethyst' 
  | 'rainbow'
  | 'obsidian_gold'
  | 'cyber_abyss'
  | 'prismatic_supreme';

export interface AvatarProfileStyle {
  pose: 'normal' | 'thumbs_up' | 'salute' | 'cool' | 'warrior';
  frame: 'default' | 'golden_sparkle' | 'diamond_crest' | 'neon_matrix' | 'rainbow_pulse';
  bgTheme: 'studio' | 'cyberpunk' | 'sunset' | 'void' | 'golden_vault';
}

export type ProfileBadgeId =
  | 'alpha_tester'
  | 'top_tycoon'
  | 'obby_king'
  | 'arena_champion'
  | 'fashion_icon'
  | 'social_star'
  | 'world_architect'
  | 'vip_legend';

export interface ProfileBadge {
  id: ProfileBadgeId;
  name: string;
  description: string;
  icon: string;
  gradient: string;
  borderColor: string;
  textColor: string;
  rarity: 'Common' | 'Rare' | 'Epic' | 'Mythic';
  requirementText: string;
}

export interface AvatarConfig {
  name: string;
  bodyType: AvatarBodyType;
  skinColor: string;
  torsoColor: string;
  leftArmColor: string;
  rightArmColor: string;
  leftLegColor: string;
  rightLegColor: string;
  face: AvatarFace;
  hat: AvatarHat;
  backItem: AvatarBackItem;
  aura: AvatarAura;
  currentEmote: AvatarEmote;
  profileStyle?: AvatarProfileStyle;
  badges?: ProfileBadgeId[];
}

export type ObjectMaterialType = 'plastic' | 'neon' | 'metal' | 'glass' | 'wood' | 'ice' | 'checker';

export type WorldObjectType = 
  | 'block'
  | 'ramp'
  | 'jumppad'
  | 'speedpad'
  | 'lava'
  | 'checkpoint'
  | 'coin'
  | 'spawner'
  | 'bouncy'
  | 'spinner'
  | 'dropper'
  | 'collector'
  | 'conveyor'
  | 'laser_barrier'
  | 'tree'
  | 'crate'
  | 'trampoline'
  | 'disappearing_block'
  | 'sofa'
  | 'lounge_table'
  | 'bar_counter'
  | 'dj_booth'
  | 'arcade_cabinet'
  | 'fountain'
  | 'planter'
  | 'lamp'
  | 'dance_floor'
  | 'neon_arch'
  | 'pool_table';

export interface WorldObject {
  id: string;
  type: WorldObjectType;
  name?: string;
  position: [number, number, number];
  size: [number, number, number];
  rotation?: [number, number, number];
  color: string;
  material: ObjectMaterialType;
  isSolid: boolean;
  metadata?: {
    jumpBoost?: number;
    speedBoost?: number;
    spinSpeed?: number;
    damage?: number;
    checkpointIndex?: number;
    dropperRate?: number;
    cost?: number;
    targetPropId?: string;
    unlocked?: boolean;
    conveyorSpeed?: number;
    disappearDelay?: number;
    style?: string;
    interactiveLabel?: string;
  };
}

export interface GamePass {
  id: string;
  name: string;
  description: string;
  price: number;
  icon: string;
  isPermanent: boolean;
  gameId?: string;
  effect: 
    | 'double_jump' 
    | 'vip_crown' 
    | 'speed_boost' 
    | 'skip_stage' 
    | 'orb_magnet' 
    | 'boombox' 
    | 'laser_beam'
    | 'grappling_hook'
    | 'gravity_boots'
    | 'nuke_server';
}

export type GameCategory =
  | 'Obby'
  | 'Arena'
  | 'Tycoon'
  | 'Physics'
  | 'Sandbox'
  | 'Survival'
  | 'Casual'
  | 'Racing'
  | 'RPG'
  | 'Horror'
  | 'Simulator'
  | 'Roleplay'
  | 'Stealth'
  | 'Tower Defense'
  | 'Mystery'
  | 'Sports'
  | 'Sci-Fi'
  | 'Fantasy'
  | 'Adventure'
  | 'Rhythm'
  | 'Puzzle'
  | 'Space'
  | 'Martial Arts'
  | 'Pirate'
  | 'Cyberpunk'
  | 'Co-op'
  | 'Minigames';

export const GAME_CATEGORIES: { id: GameCategory; label: string; icon: string }[] = [
  { id: 'Casual', label: 'Casual', icon: '🎈' },
  { id: 'Obby', label: 'Obby', icon: '🏃' },
  { id: 'Arena', label: 'Arena', icon: '🔫' },
  { id: 'Tycoon', label: 'Tycoon', icon: '💎' },
  { id: 'Physics', label: 'Physics', icon: '🪐' },
  { id: 'Sandbox', label: 'Sandbox', icon: '🧱' },
  { id: 'Survival', label: 'Survival', icon: '🏕️' },
  { id: 'Racing', label: 'Racing', icon: '🏎️' },
  { id: 'RPG', label: 'RPG', icon: '⚔️' },
  { id: 'Horror', label: 'Horror', icon: '👻' },
  { id: 'Simulator', label: 'Simulator', icon: '⚙️' },
  { id: 'Roleplay', label: 'Roleplay', icon: '🏙️' },
  { id: 'Stealth', label: 'Stealth', icon: '🥷' },
  { id: 'Tower Defense', label: 'Tower Defense', icon: '🏰' },
  { id: 'Mystery', label: 'Mystery', icon: '🔍' },
  { id: 'Sports', label: 'Sports', icon: '⚽' },
  { id: 'Sci-Fi', label: 'Sci-Fi', icon: '🛸' },
  { id: 'Fantasy', label: 'Fantasy', icon: '🐉' },
  { id: 'Adventure', label: 'Adventure', icon: '🗺️' },
  { id: 'Rhythm', label: 'Rhythm', icon: '🎵' },
  { id: 'Puzzle', label: 'Puzzle', icon: '🧩' },
  { id: 'Space', label: 'Space', icon: '🚀' },
  { id: 'Martial Arts', label: 'Martial Arts', icon: '🥋' },
  { id: 'Pirate', label: 'Pirate', icon: '🏴‍☠️' },
  { id: 'Cyberpunk', label: 'Cyberpunk', icon: '🌆' },
  { id: 'Co-op', label: 'Co-op', icon: '🤝' },
  { id: 'Minigames', label: 'Minigames', icon: '🎲' },
];

export interface GameWorld {
  id: string;
  title: string;
  category: GameCategory;
  description: string;
  author: string;
  thumbnailBg: string;
  badge: string;
  likes: number;
  rating: number;
  playingCount: number;
  tags: string[];
  gravity: number;
  skyColor: string;
  horizonColor: string;
  groundColor: string;
  spawnPoint: [number, number, number];
  objects: WorldObject[];
  difficulty: 'Casual' | 'Easy' | 'Medium' | 'Challenging';
  gamePasses?: GamePass[];
  // Access control
  accessType?: 'free' | 'paid' | 'premium_only' | 'supreme_only';
  accessPrice?: number; // 50 B$ - 500 B$
  isEarlyAccess?: boolean;
  isEventHub?: boolean;
  isDeleted?: boolean;
  isCustom?: boolean;
}

export interface PlayerStats {
  health: number;
  maxHealth: number;
  bloxCoins: number;
  score: number;
  checkpointsPassed: number;
  kills: number;
  deaths: number;
  activeTool: 'hands' | 'laser_blaster' | 'gravity_gun' | 'builder_wand';
  hasDoubleJump?: boolean;
  speedMultiplier?: number;
  ownedPasses?: string[];
  unlockedPaidWorlds?: string[];
}

export interface BotPlayer {
  id: string;
  name: string;
  avatar: AvatarConfig;
  position: [number, number, number];
  velocity: [number, number, number];
  targetPos: [number, number, number];
  health: number;
  score: number;
  kills: number;
  tier?: MembershipTier;
  speechBubble?: {
    text: string;
    expiresAt: number;
  };
}

export interface ChatMessage {
  id: string;
  sender: string;
  text: string;
  isSystem?: boolean;
  isPremium?: boolean;
  isSupreme?: boolean;
  timestamp: string;
}

export interface FloatingPopup {
  id: string;
  text: string;
  color: string;
  x: number;
  y: number;
}

export interface KillFeedItem {
  id: string;
  killer: string;
  victim: string;
  weapon: string;
}

export interface GameSettings {
  shiftLock: boolean;
  cameraSensitivity: number;
  fov: number;
  sfxVolume: number;
  bgmVolume: number;
  graphicsQuality?: 'ultra' | 'high' | 'balanced';
  weatherPreset?: 'auto' | 'day' | 'sunset' | 'night';
  showMinimap?: boolean;
}

export interface VirtualControlInput {
  forward: number;
  strafe: number;
  jump: boolean;
  sprint?: boolean;
  fire?: boolean;
}

export interface FriendUser {
  id: string;
  name: string;
  avatar: AvatarConfig;
  isOnline: boolean;
  status: 'online' | 'offline' | 'in_game';
  currentWorld?: string;
  tier?: MembershipTier;
}

export interface NovaNewsItem {
  id: string;
  title: string;
  summary: string;
  content: string;
  date: string;
  category: 'Community' | 'Update' | 'Event' | 'SuperVIP' | 'SupremeVIP' | 'Economy';
  isSuperVip: boolean;
  isSupremeVip?: boolean;
  author: string;
  coverBg: string;
  badge?: string;
  createdAt?: number;
  isAutoGenerated?: boolean;
}

export interface BloxAd {
  id: string;
  title: string;
  tagline: string;
  sponsor: string;
  actionLabel: string;
  icon: string;
  bgGradient: string;
  rewardCoins?: number;
  isVideo?: boolean;
  videoDuration?: number;
  target?: string;
  targetWorldId?: string;
  isBigBanner?: boolean;
  isUserCreated?: boolean;
  createdAt?: number;
  expiresAt?: number;
  presenterId?: 'chad' | 'marcus' | 'arthur' | 'devon_sam';
}

export interface DonationOffer {
  id: string;
  fromName: string;
  amount: number;
  message?: string;
  expiresAt?: number;
}

export interface UgcListing {
  id: string;
  itemId: string;
  itemName: string;
  itemType: 'hat' | 'back' | 'face' | 'aura';
  sellerName: string;
  listingType: 'sale' | 'auction';
  price: number;
  currentBid: number;
  createdAt: number;
  expiresAt: number;
  isSold: boolean;
  isExpired: boolean;
  originalPrice: number;
  highestBidder?: string;
  bidsCount?: number;
}

export interface GameStock {
  id: string;
  worldId: string;
  title: string;
  symbol: string;
  sector?: GameCategory;
  currentPrice: number;
  change24h: number;
  history: number[];
  dividendYield: number;
  volatility: 'Low' | 'Medium' | 'High' | 'Extreme';
  insiderSignal?: 'Strong Buy' | 'Accumulate' | 'Hold' | 'Profit Take';
  analysisNote?: string;
}

export interface GameServer {
  id: string;
  name: string;
  worldId: string;
  serverType: 'standard' | 'premium_only' | 'supreme_only' | 'paid_vip';
  entryCost: number;
  playerCount: number;
  maxPlayers: number;
  ping: number;
}

// Ban & Moderation System (200 B$ fine, 10-min chat swear ban, 20% appeal chance)
export interface BanState {
  isBanned: boolean;
  reason: string;
  bannedAt: number;
  banExpiresAt: number;
  fineAmount: number; // 200 B$
  hasAppealed: boolean;
  appealResult?: 'success' | 'failed';
}

// Currency Sending / Gifting (max 50 B$, 15 mins cooldown)
export interface CurrencyGiftRecord {
  recipientName: string;
  amount: number;
  sentAt: number;
}

// Marketplace Auction / Sale System
export interface MarketListing {
  id: string;
  type: 'sale' | 'auction';
  itemId: string;
  itemName: string;
  itemType: 'hat' | 'back' | 'face' | 'aura';
  sellerName: string;
  originalPrice: number;
  price: number; // Sale: auto-priced at 20% less than original
  currentBid: number; // Auction
  highestBidder?: string;
  bidsCount: number;
  createdAt: number;
  expiresAt: number; // Sale: 10 mins; Auction: 5 mins
  status: 'active' | 'sold' | 'expired';
}

// Music Player Subscription (200 B$ / hour)
export interface MusicSubscriptionState {
  isActive: boolean;
  expiresAt: number;
  costPerHour: number; // 200 B$
  currentTrackId: string;
}

export interface MusicTrack {
  id: string;
  title: string;
  genre: string;
  duration: string;
  bpm: number;
}

// Event Hub State (Quests, Free UGC, 10-min duration, 2h cooldown)
export interface EventQuest {
  id: string;
  title: string;
  description: string;
  completed: boolean;
  targetCount: number;
  currentCount: number;
}

export interface EventHubState {
  isActive: boolean;
  eventExpiresAt: number; // 10 mins
  nextEventAt: number; // 2 hours
  quests: EventQuest[];
  claimedUgcIds: string[];
}

// 6 Daily Quests (10 - 150 B$ rewards, refreshes each calendar day)
export type DailyQuestCategory = 'worlds_played' | 'orbs' | 'checkpoints' | 'kills' | 'social' | 'score';

export interface DailyQuest {
  id: string;
  title: string;
  description: string;
  category: DailyQuestCategory;
  reward: number; // 10 - 150 B$
  targetCount: number;
  currentCount: number;
  isCompleted: boolean;
  isClaimed: boolean;
  icon: string;
}

export interface TimedQuest {
  id: string;
  title: string;
  description: string;
  category: 'checkpoints' | 'coins' | 'dances' | 'survive' | 'kills';
  reward: number;
  durationMinutes: number;
  expiresAt: number;
  targetCount: number;
  currentCount: number;
  isCompleted: boolean;
  isClaimed: boolean;
  icon: string;
}

// Galactic Groups (costs 100 B$ to create)
export interface GalacticGroup {
  id: string;
  name: string;
  emblem: string;
  description: string;
  ownerName: string;
  bannerGradient: string;
  memberCount: number;
  isJoined: boolean;
  isVerified?: boolean;
  createdAt: number;
  shout: string;
}

export type ReportReason =
  | 'Inappropriate Language'
  | 'Harassment / Bullying'
  | 'Cheating / Exploiting'
  | 'Spam / Scam'
  | 'Inappropriate Username / Avatar'
  | 'Other';

export type ReportSource = 'friends' | 'chat';

export interface UserReport {
  id: string;
  reportedUser: string;
  reporter: string;
  reason: ReportReason;
  details: string;
  source: ReportSource;
  messageId?: string;
  messageSnippet?: string;
  createdAt: string;
  status: 'pending' | 'reviewed';
}
