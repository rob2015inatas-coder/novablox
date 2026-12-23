/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import { 
  GameWorld, 
  AvatarConfig, 
  PlayerStats, 
  ChatMessage, 
  WorldObject, 
  AvatarEmote, 
  GameSettings,
  KillFeedItem,
  FriendUser,
  GamePass,
  MembershipTier,
  CustomThemeType,
  BanState,
  MusicSubscriptionState,
  MarketListing,
  DailyQuest,
  DailyQuestCategory,
  GalacticGroup,
  BloxAd,
  GameServer,
  VirtualControlInput,
  NovaNewsItem,
  GAME_CATEGORIES
} from './types/game';
import { getAllWorldsWithDaily, getDailyUploadedWorlds, getTodayDateString } from './utils/dailyWorlds';
import { useIsMobileDevice } from './utils/deviceDetection';
import { GameScene } from './engine/GameScene';
import { Navbar } from './components/Navbar';
import { DiscoverView } from './components/DiscoverView';
import { AvatarShopView } from './components/AvatarShopView';
import { InGameHUD } from './components/InGameHUD';
import { StudioView } from './components/StudioView';
import { ChatOverlay } from './components/ChatOverlay';
import { FriendsModal } from './components/FriendsModal';
import { PremiumModal } from './components/PremiumModal';
import { NewsModal } from './components/NewsModal';
import { NovaBloxTvModal } from './components/NovaBloxTvModal';
import { LeaderboardView } from './components/LeaderboardView';
import { BanModal } from './components/BanModal';
import { CurrencyGiftModal } from './components/CurrencyGiftModal';
import { MusicSubscriptionModal } from './components/MusicSubscriptionModal';
import { VideoAdModal } from './components/VideoAdModal';
import { TimedQuestsModal, createDailyQuestsForDate } from './components/TimedQuestsModal';
import { GalacticGroupsModal } from './components/GalacticGroupsModal';
import { CreateAdModal } from './components/CreateAdModal';
import { BloxStockModal } from './components/BloxStockModal';
import { ServerBrowserModal } from './components/ServerBrowserModal';
import { BadgesModal } from './components/BadgesModal';
import { PointsExchangeModal } from './components/PointsExchangeModal';
import { SpinWheelModal } from './components/SpinWheelModal';
import { soundEngine } from './audio/soundEngine';
import { auth } from './firebase';
import {
  getLeaderboardDateKey,
  loadLocalDailyEarned,
  saveLocalDailyEarned,
  syncMyDailyLeaderboardScore,
} from './utils/dailyLeaderboard';
import { getSmartBotReply } from './utils/smartBotChat';
import { CHAT_SWEAR_BAN_DURATION_MS, detectProfanity } from './utils/chatModeration';
import { evaluateUnlockedBadges } from './utils/profileBadges';
import {
  GameBadge,
  evaluateAndPersistGameBadges,
  getWorldProgress,
  loadGameBadgesStore,
} from './utils/gameBadges';
import {
  syncCommunityMarket,
  persistCommunityMarketListings,
} from './utils/communityMarket';
import {
  syncDailyLoginStreak,
  LoginStreakData,
  STREAK_CLAIMED_STORAGE_KEY,
  StreakRewardMilestone,
} from './utils/loginStreak';
import {
  syncAutoUpdateNews,
  recordWorldUpdateNews,
  getCombinedBasicNewsFeed,
  getSeenNewsIds,
  markNewsItemsSeen,
} from './utils/newsData';
import { Clock, X } from 'lucide-react';

function safeJsonParse<T>(key: string, fallback: T): T {
  try {
    const saved = localStorage.getItem(key);
    if (!saved) return fallback;
    return JSON.parse(saved) as T;
  } catch {
    return fallback;
  }
}

const CUSTOM_WORLDS_STORAGE_KEY = 'novablox_custom_worlds_v1';
const RECENT_WORLDS_STORAGE_KEY = 'novablox_recent_worlds_v1';
const SPONSORED_AD_DURATION_MS = 60 * 60 * 1000;

function pruneExpiredCustomAds(ads: BloxAd[], now = Date.now()): {
  active: BloxAd[];
  expired: BloxAd[];
  changed: boolean;
} {
  let changed = false;
  const active: BloxAd[] = [];
  const expired: BloxAd[] = [];

  for (const ad of ads) {
    if (!ad || typeof ad !== 'object') {
      changed = true;
      continue;
    }
    let createdAt = ad.createdAt;
    let expiresAt = ad.expiresAt;

    if (typeof expiresAt !== 'number' || !Number.isFinite(expiresAt)) {
      changed = true;
      // Backfill legacy ads using the timestamp embedded in custom_ad_<ts>
      const idMatch = typeof ad.id === 'string' ? ad.id.match(/^custom_ad_(\d{10,})$/) : null;
      const parsedIdTs = idMatch ? Number(idMatch[1]) : NaN;
      createdAt = typeof createdAt === 'number' && Number.isFinite(createdAt)
        ? createdAt
        : Number.isFinite(parsedIdTs)
          ? parsedIdTs
          : now;
      expiresAt = createdAt + SPONSORED_AD_DURATION_MS;
    }

    const normalized: BloxAd = {
      ...ad,
      createdAt: typeof createdAt === 'number' && Number.isFinite(createdAt) ? createdAt : expiresAt - SPONSORED_AD_DURATION_MS,
      expiresAt,
    };

    if (expiresAt <= now) {
      changed = true;
      expired.push(normalized);
    } else {
      active.push(normalized);
    }
  }

  return { active, expired, changed };
}

export default function App() {
  const isMobile = useIsMobileDevice();
  const virtualInputRef = useRef<VirtualControlInput>({
    forward: 0,
    strafe: 0,
    jump: false,
    sprint: false,
    fire: false,
  });

  const [currentTab, setCurrentTab] = useState<'discover' | 'play' | 'avatar' | 'studio' | 'leaderboard'>('discover');

  useEffect(() => {
    if (currentTab !== 'play') {
      virtualInputRef.current.forward = 0;
      virtualInputRef.current.strafe = 0;
      virtualInputRef.current.jump = false;
      virtualInputRef.current.sprint = false;
      virtualInputRef.current.fire = false;
    }
  }, [currentTab]);
  
  // Player in-game statistics (Starts at 0 B$ and saved PTS)
  const [playerStats, setPlayerStats] = useState<PlayerStats>(() => {
    const savedCoins = localStorage.getItem('novablox_coins');
    const coins = savedCoins !== null ? parseInt(savedCoins, 10) : 0;
    const savedScore = localStorage.getItem('novablox_score');
    const savedPts = savedScore !== null ? parseInt(savedScore, 10) : 0;
    return {
      health: 100,
      maxHealth: 100,
      bloxCoins: isNaN(coins) ? 0 : coins,
      score: isNaN(savedPts) || savedPts < 0 ? 0 : savedPts,
      checkpointsPassed: 0,
      kills: 0,
      deaths: 0,
      activeTool: 'hands',
      hasDoubleJump: false,
      speedMultiplier: 1.0,
      ownedPasses: [],
      unlockedPaidWorlds: [],
    };
  });

  // Worlds Library + 2 Brand New Games Uploaded Every Calendar Day + Saved Custom Studio Worlds
  const [worlds, setWorlds] = useState<GameWorld[]>(() => {
    const savedCustom = safeJsonParse<GameWorld[]>(CUSTOM_WORLDS_STORAGE_KEY, []);
    const validCustom = Array.isArray(savedCustom) ? savedCustom.filter((w) => w && typeof w.id === 'string') : [];
    const customIds = new Set(validCustom.map((w) => w.id));
    const catalog = getAllWorldsWithDaily().filter((w) => !customIds.has(w.id));
    return [...validCustom, ...catalog];
  });
  const [currentWorld, setCurrentWorld] = useState<GameWorld>(() => worlds[0]);
  const [searchQuery, setSearchQuery] = useState('');
  const [recentWorldIds, setRecentWorldIds] = useState<string[]>(() => {
    const saved = safeJsonParse<string[]>(RECENT_WORLDS_STORAGE_KEY, []);
    return Array.isArray(saved) ? saved.filter((id): id is string => typeof id === 'string') : [];
  });

  // Persist custom/remixed Studio worlds automatically
  useEffect(() => {
    try {
      const customOnes = worlds.filter((w) => w.isCustom && !w.isDeleted);
      localStorage.setItem(CUSTOM_WORLDS_STORAGE_KEY, JSON.stringify(customOnes));
    } catch {
      // Ignore storage quota errors
    }
  }, [worlds]);

  // Unlocked Paid Access Worlds
  const [unlockedPaidWorlds, setUnlockedPaidWorlds] = useState<string[]>(() => {
    const saved = safeJsonParse<string[]>('novablox_unlocked_worlds', []);
    return Array.isArray(saved) ? saved : [];
  });

  // Skip Stage trigger counter
  const [skipStageCounter, setSkipStageCounter] = useState(0);

  // Background Theme
  const [activeTheme, setActiveTheme] = useState<CustomThemeType>(() => {
    const saved = localStorage.getItem('novablox_custom_theme');
    return (saved as CustomThemeType) || 'dark';
  });

  const isDarkMode = activeTheme !== 'light';

  const toggleTheme = () => {
    const next = isDarkMode ? 'light' : 'dark';
    setActiveTheme(next);
    localStorage.setItem('novablox_custom_theme', next);
  };

  const handleSelectTheme = (theme: CustomThemeType) => {
    setActiveTheme(theme);
    localStorage.setItem('novablox_custom_theme', theme);
    soundEngine.playBlockPlace();
  };

  // Membership Tiers: Standard, Premium (1000 B$, renews 500 B$/hr), Supreme (5000 B$, renews 3500 B$/hr)
  const [currentTier, setCurrentTier] = useState<MembershipTier>(() => {
    const saved = localStorage.getItem('novablox_tier');
    return (saved as MembershipTier) || 'standard';
  });

  const [nextBillingAt, setNextBillingAt] = useState<number>(() => {
    const saved = localStorage.getItem('novablox_next_billing');
    return saved ? parseInt(saved, 10) : Date.now() + 60 * 60 * 1000;
  });

  const [billingReminderToast, setBillingReminderToast] = useState<string | null>(null);
  const [respawnTrigger, setRespawnTrigger] = useState<number>(0);

  useEffect(() => {
    if (!billingReminderToast) return;
    const t = setTimeout(() => setBillingReminderToast(null), 5000);
    return () => clearTimeout(t);
  }, [billingReminderToast]);
  const [isPremiumModalOpen, setIsPremiumModalOpen] = useState(false);

  // Free UGC item IDs
  const premiumUgcIds = ['ugc_valkyrie_light', 'ugc_cosmic_halo'];
  const supremeUgcIds = ['ugc_golden_dominus_supreme', 'ugc_supreme_dragon_wings', 'ugc_celestial_crown', 'supreme_prismatic'];

  // Avatar Configuration (persisted with earned Profile Badges)
  const [avatarConfig, setAvatarConfig] = useState<AvatarConfig>(() => {
    const defaultProfileStyle: NonNullable<AvatarConfig['profileStyle']> = {
      pose: 'normal',
      frame: 'default',
      bgTheme: 'studio',
    };
    const fallback: AvatarConfig = {
      name: 'Player_1',
      bodyType: 'classic_blocky',
      skinColor: '#fed7aa',
      torsoColor: '#6366f1',
      leftArmColor: '#6366f1',
      rightArmColor: '#6366f1',
      leftLegColor: '#334155',
      rightLegColor: '#334155',
      face: 'smile',
      hat: 'none',
      backItem: 'none',
      aura: 'none',
      currentEmote: 'idle',
      profileStyle: defaultProfileStyle,
      badges: ['alpha_tester'],
    };
    try {
      const saved = localStorage.getItem('novablox_avatar_config');
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<AvatarConfig>;
        return {
          ...fallback,
          ...parsed,
          profileStyle: {
            ...defaultProfileStyle,
            ...(parsed.profileStyle || {}),
          },
          badges: parsed.badges && parsed.badges.length > 0 ? parsed.badges : ['alpha_tester'],
        };
      }
    } catch {
      // Ignore invalid stored avatar JSON
    }
    return fallback;
  });

  useEffect(() => {
    try {
      localStorage.setItem('novablox_avatar_config', JSON.stringify(avatarConfig));
    } catch {
      // Ignore storage quota errors
    }
  }, [avatarConfig]);

  // Owned Catalog Items
  const [ownedItemIds, setOwnedItemIds] = useState<string[]>(() => {
    const saved = safeJsonParse<string[]>('novablox_owned_items', ['none', 'smile']);
    return Array.isArray(saved) && saved.length > 0 ? Array.from(new Set(saved)) : ['none', 'smile'];
  });

  const handleAddOwnedItem = (id: string) => {
    setOwnedItemIds((prev) => {
      const updated = Array.from(new Set([...prev, id]));
      localStorage.setItem('novablox_owned_items', JSON.stringify(updated));
      return updated;
    });
  };

  const handleRemoveOwnedItem = (id: string) => {
    setOwnedItemIds((prev) => {
      const updated = prev.filter((i) => i !== id);
      localStorage.setItem('novablox_owned_items', JSON.stringify(updated));
      return updated;
    });
  };

  const removePremiumUgc = () => {
    setOwnedItemIds((prev) => {
      const filtered = prev.filter((id) => !premiumUgcIds.includes(id));
      localStorage.setItem('novablox_owned_items', JSON.stringify(filtered));
      return filtered;
    });
    setAvatarConfig((prev) => ({
      ...prev,
      hat: premiumUgcIds.includes(prev.hat) ? 'none' : prev.hat,
    }));
  };

  const removeSupremeUgc = () => {
    setOwnedItemIds((prev) => {
      const filtered = prev.filter((id) => !supremeUgcIds.includes(id));
      localStorage.setItem('novablox_owned_items', JSON.stringify(filtered));
      return filtered;
    });
    setAvatarConfig((prev) => ({
      ...prev,
      hat: supremeUgcIds.includes(prev.hat) ? 'none' : prev.hat,
      backItem: supremeUgcIds.includes(prev.backItem) ? 'none' : prev.backItem,
      aura: supremeUgcIds.includes(prev.aura) ? 'none' : prev.aura,
    }));
  };

  // Handle Tier Change (Upgrade or Downgrade)
  const handleSelectTier = (newTier: MembershipTier) => {
    if (newTier === currentTier) return;

    if (newTier === 'premium') {
      const cost = currentTier === 'standard' ? 1000 : 0;
      if (playerStats.bloxCoins < cost) return;

      setPlayerStats((prev) => ({ ...prev, bloxCoins: prev.bloxCoins - cost }));
      setCurrentTier('premium');
      localStorage.setItem('novablox_tier', 'premium');
      const nextTime = Date.now() + 60 * 60 * 1000;
      setNextBillingAt(nextTime);
      localStorage.setItem('novablox_next_billing', String(nextTime));

      setOwnedItemIds((prev) => {
        const updated = Array.from(new Set([...prev, ...premiumUgcIds]));
        localStorage.setItem('novablox_owned_items', JSON.stringify(updated));
        return updated;
      });
      if (currentTier === 'supreme') {
        removeSupremeUgc();
        // Supreme Music Pass ends when Supreme ends (unless user holds an active paid Music Pass)
        const hasPaidMusicSub = musicSubscription.isActive && musicSubscription.expiresAt > Date.now();
        if (!hasPaidMusicSub) {
          const isFreeTrack = musicSubscription.currentTrackId === 'blox_2012' || musicSubscription.currentTrackId === 'chill_lofi';
          if (!isFreeTrack) {
            soundEngine.stopBGM();
            soundEngine.setTrack('blox_2012');
            setMusicSubscription((prev) => ({ ...prev, currentTrackId: 'blox_2012' }));
          }
        }
        if (['rainbow', 'obsidian_gold', 'cyber_abyss', 'prismatic_supreme'].includes(activeTheme)) {
          setActiveTheme('nebula');
          localStorage.setItem('novablox_custom_theme', 'nebula');
        }
      }
    } else if (newTier === 'supreme') {
      const cost = 5000;
      if (playerStats.bloxCoins < cost) return;

      setPlayerStats((prev) => ({ ...prev, bloxCoins: prev.bloxCoins - cost }));
      setCurrentTier('supreme');
      localStorage.setItem('novablox_tier', 'supreme');
      const nextTime = Date.now() + 60 * 60 * 1000;
      setNextBillingAt(nextTime);
      localStorage.setItem('novablox_next_billing', String(nextTime));

      setOwnedItemIds((prev) => {
        const updated = Array.from(new Set([...prev, ...premiumUgcIds, ...supremeUgcIds]));
        localStorage.setItem('novablox_owned_items', JSON.stringify(updated));
        return updated;
      });
    } else {
      setCurrentTier('standard');
      localStorage.setItem('novablox_tier', 'standard');
      removePremiumUgc();
      removeSupremeUgc();
      const hasPaidMusicSub = musicSubscription.isActive && musicSubscription.expiresAt > Date.now();
      if (!hasPaidMusicSub) {
        const isFreeTrack = musicSubscription.currentTrackId === 'blox_2012' || musicSubscription.currentTrackId === 'chill_lofi';
        if (!isFreeTrack) {
          soundEngine.stopBGM();
          soundEngine.setTrack('blox_2012');
          setMusicSubscription((prev) => ({ ...prev, currentTrackId: 'blox_2012' }));
        }
      }
      if (activeTheme !== 'dark' && activeTheme !== 'light') {
        setActiveTheme('dark');
        localStorage.setItem('novablox_custom_theme', 'dark');
      }
    }

    setIsPremiumModalOpen(false);
  };

  // Hourly Billing Loop & 10-Minute Advance Warning Toast
  useEffect(() => {
    if (currentTier === 'standard') return;

    const interval = setInterval(() => {
      const now = Date.now();
      const diff = nextBillingAt - now;

      if (diff > 0 && diff <= 10 * 60 * 1000 && diff > 9 * 60 * 1000 && !billingReminderToast) {
        const renewalCost = currentTier === 'supreme' ? 3500 : 500;
        setBillingReminderToast(
          `Upcoming VIP Renewal in 10 minutes: ${renewalCost} B$ will be charged for your ${currentTier.toUpperCase()} membership.`
        );
      }

      if (now >= nextBillingAt) {
        const renewalCost = currentTier === 'supreme' ? 3500 : 500;

        if (playerStats.bloxCoins >= renewalCost) {
          setPlayerStats((prev) => ({ ...prev, bloxCoins: prev.bloxCoins - renewalCost }));
          const nextTime = now + 60 * 60 * 1000;
          setNextBillingAt(nextTime);
          localStorage.setItem('novablox_next_billing', String(nextTime));
          setBillingReminderToast(`Renewed ${currentTier.toUpperCase()} membership (-${renewalCost} B$) for another hour!`);
          setTimeout(() => setBillingReminderToast(null), 5000);
        } else {
          handleSelectTier('standard');
          setBillingReminderToast(
            `Insufficient B$ for renewal (${renewalCost} B$ required). Your membership was cancelled and Free UGC items removed.`
          );
          setTimeout(() => setBillingReminderToast(null), 8000);
        }
      }
    }, 10000);

    return () => clearInterval(interval);
  }, [currentTier, nextBillingAt, playerStats.bloxCoins]);

  // Ban & Moderation System (200 B$ fine, 10-min chat swear ban, 20% appeal chance)
  const [banState, setBanState] = useState<BanState>(() => {
    const parsed = safeJsonParse<BanState | null>('novablox_ban_state', null);
    if (parsed && parsed.isBanned && parsed.banExpiresAt > Date.now()) {
      return { ...parsed, fineAmount: 200 };
    }
    return {
      isBanned: false,
      reason: 'Rule Violation: Inappropriate avatar item combination in lobby.',
      bannedAt: 0,
      banExpiresAt: 0,
      fineAmount: 200,
      hasAppealed: false,
    };
  });

  const handlePayBanFine = (amount: number) => {
    if (playerStats.bloxCoins < amount) {
      soundEngine.playOof();
      return;
    }
    setPlayerStats((prev) => ({ ...prev, bloxCoins: prev.bloxCoins - amount }));
    const unbanned: BanState = {
      ...banState,
      isBanned: false,
    };
    setBanState(unbanned);
    localStorage.removeItem('novablox_ban_state');
    soundEngine.playCheckpoint();
    confetti({ particleCount: 80, spread: 70 });
  };

  const handleAppealBan = (): boolean => {
    if (banState.hasAppealed) return false;

    const passes = Math.random() < 0.20;
    if (passes) {
      soundEngine.playCheckpoint();
      const unbanned: BanState = {
        ...banState,
        isBanned: false,
        hasAppealed: true,
        appealResult: 'success',
      };
      setBanState(unbanned);
      localStorage.removeItem('novablox_ban_state');
      confetti({ particleCount: 100, spread: 80 });
      return true;
    } else {
      soundEngine.playOof();
      const updated: BanState = {
        ...banState,
        hasAppealed: true,
        appealResult: 'failed',
      };
      setBanState(updated);
      localStorage.setItem('novablox_ban_state', JSON.stringify(updated));
      return false;
    }
  };

  // Currency Gifting Modal (Max 50 B$, 15-min wait)
  const [isGiftModalOpen, setIsGiftModalOpen] = useState(false);
  const [lastGiftSentAt, setLastGiftSentAt] = useState<number>(0);

  // Music Subscription Player (200 B$/hr)
  const [isMusicModalOpen, setIsMusicModalOpen] = useState(false);
  const [musicSubscription, setMusicSubscription] = useState<MusicSubscriptionState>(() => {
    const parsed = safeJsonParse<MusicSubscriptionState | null>('novablox_music_sub', null);
    if (parsed && parsed.isActive && parsed.expiresAt > Date.now()) {
      return parsed;
    }
    return {
      isActive: false,
      expiresAt: 0,
      costPerHour: 200,
      currentTrackId: 'blox_2012',
    };
  });

  // Video Ads (20s commercials, NEVER IN A GAME, 0 ads for Premium/Supreme)
  const [isVideoAdOpen, setIsVideoAdOpen] = useState(false);
  const [selectedVideoAd, setSelectedVideoAd] = useState<BloxAd | null>(null);
  const [pendingPlayWorld, setPendingPlayWorld] = useState<GameWorld | null>(null);

  // News Modal + Automated Build, Daily Drop & Studio Update News Feed
  const [isNewsModalOpen, setIsNewsModalOpen] = useState(false);
  const [isTvModalOpen, setIsTvModalOpen] = useState(false);
  const [autoNewsItems, setAutoNewsItems] = useState<NovaNewsItem[]>(() => {
    const syncResult = syncAutoUpdateNews({
      todayKey: getTodayDateString(),
      dailyWorlds: getDailyUploadedWorlds(),
      totalWorldsCount: worlds.filter((w) => !w.isDeleted).length,
      totalGenresCount: GAME_CATEGORIES.length,
      totalStocksCount: 25,
    });
    return syncResult.autoItems;
  });
  const [seenNewsIds, setSeenNewsIds] = useState<string[]>(() => getSeenNewsIds());

  const combinedNewsForBadge = getCombinedBasicNewsFeed(autoNewsItems);
  const unreadNewsCount = combinedNewsForBadge.filter((item) => !seenNewsIds.includes(item.id)).length;
  const latestNewsHeadline = combinedNewsForBadge[0]?.title || null;

  const handleOpenNews = () => {
    setIsNewsModalOpen(true);
    const updatedSeen = markNewsItemsSeen(combinedNewsForBadge);
    setSeenNewsIds(updatedSeen);
  };

  // Additional Modals: 6 Daily Quests, Galactic Groups, BloxStock, Game Ads, Server Browser, Spin Wheel
  const [isQuestsModalOpen, setIsQuestsModalOpen] = useState(false);
  const [isGroupsModalOpen, setIsGroupsModalOpen] = useState(false);
  const [isCreateAdModalOpen, setIsCreateAdModalOpen] = useState(false);
  const [isStockModalOpen, setIsStockModalOpen] = useState(false);
  const [isSpinWheelOpen, setIsSpinWheelOpen] = useState(false);
  const [serverBrowserWorld, setServerBrowserWorld] = useState<GameWorld | null>(null);
  const [activeServerType, setActiveServerType] = useState<'standard' | 'premium_only' | 'supreme_only' | 'paid_vip'>('standard');

  // Custom Promoted Game Ads & Random Ads (200 B$/hr — strictly expires after 1 hour)
  const [customAds, setCustomAds] = useState<BloxAd[]>(() => {
    const saved = safeJsonParse<BloxAd[]>('novablox_custom_ads', []);
    if (!Array.isArray(saved)) return [];
    const { active, changed } = pruneExpiredCustomAds(saved);
    if (changed) {
      try {
        localStorage.setItem('novablox_custom_ads', JSON.stringify(active));
      } catch {
        // Ignore storage errors
      }
    }
    return active;
  });

  // Galactic Groups (100 B$ to create)
  const [galacticGroups, setGalacticGroups] = useState<GalacticGroup[]>(() => {
    const saved = safeJsonParse<GalacticGroup[] | null>('novablox_galactic_groups', null);
    if (Array.isArray(saved) && saved.length > 0) return saved;
    return [
      {
        id: 'grp_starlight',
        name: 'Starlight Obby Runners',
        emblem: '🚀',
        description: 'Speedrunners climbing the Cosmic Towers and beating daily drops!',
        ownerName: 'xX_SpeedRunner_Xx',
        bannerGradient: 'linear-gradient(135deg, #0284c7 0%, #06b6d4 100%)',
        memberCount: 1420,
        isJoined: false,
        isVerified: true,
        createdAt: Date.now() - 86400000 * 5,
        shout: 'Race to Stage 50 in Rainbow Obby today for a spot on the board!',
      },
      {
        id: 'grp_supreme_syndicate',
        name: 'Celestial Supreme Syndicate',
        emblem: '💎',
        description: 'VIP collectors, BloxStock traders, and Limited UGC enthusiasts.',
        ownerName: 'Cyber_Nova99',
        bannerGradient: 'linear-gradient(135deg, #4f46e5 0%, #9333ea 100%)',
        memberCount: 865,
        isJoined: true,
        isVerified: true,
        createdAt: Date.now() - 86400000 * 3,
        shout: 'Check Today’s 3 Daily Limited UGCs before midnight!',
      },
    ];
  });

  // 6 Daily Quests (10 - 150 B$ each, resetting each calendar day)
  const [dailyQuests, setDailyQuests] = useState<DailyQuest[]>(() => {
    const todayKey = `novablox_daily_quests_${getTodayDateString()}`;
    const saved = safeJsonParse<DailyQuest[] | null>(todayKey, null);
    if (Array.isArray(saved) && saved.length > 0) return saved;
    return createDailyQuestsForDate();
  });

  const handleQuestProgress = (category: DailyQuestCategory, amount: number) => {
    setDailyQuests((prev) => {
      const updated = prev.map((q) => {
        if (q.category !== category || q.isCompleted) return q;
        const nextCount = Math.min(q.targetCount, q.currentCount + amount);
        return {
          ...q,
          currentCount: nextCount,
          isCompleted: nextCount >= q.targetCount,
        };
      });
      localStorage.setItem(`novablox_daily_quests_${getTodayDateString()}`, JSON.stringify(updated));
      return updated;
    });
  };

  const handleClaimQuest = (questId: string) => {
    const target = dailyQuests.find((q) => q.id === questId);
    if (!target || !target.isCompleted || target.isClaimed) return;
    setDailyQuests((prev) => {
      const updated = prev.map((q) => (q.id === questId ? { ...q, isClaimed: true } : q));
      localStorage.setItem(`novablox_daily_quests_${getTodayDateString()}`, JSON.stringify(updated));
      return updated;
    });
    setPlayerStats((prev) => ({
      ...prev,
      bloxCoins: prev.bloxCoins + target.reward,
    }));
  };

  // Event Hub Schedule (10-min live window, actually expires, 150 B$ Early Access unlock)
  const [eventHubSchedule, setEventHubSchedule] = useState<{
    isLive: boolean;
    expiresAt: number;
    nextEventAt: number;
  }>(() => {
    const saved = safeJsonParse<{ isLive: boolean; expiresAt: number; nextEventAt: number } | null>(
      'novablox_event_hub_v2',
      null
    );
    if (saved && typeof saved.isLive === 'boolean') return saved;
    const now = Date.now();
    return {
      isLive: true,
      expiresAt: now + 10 * 60 * 1000,
      nextEventAt: now + 30 * 60 * 1000,
    };
  });

  useEffect(() => {
    localStorage.setItem('novablox_event_hub_v2', JSON.stringify(eventHubSchedule));
  }, [eventHubSchedule]);

  // Monitor Event Hub Expiration & Music Subscription Expiry
  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();

      // 1. Check Event Hub expiry
      if (eventHubSchedule.isLive && now >= eventHubSchedule.expiresAt) {
        setEventHubSchedule({
          isLive: false,
          expiresAt: 0,
          nextEventAt: now + 20 * 60 * 1000,
        });
        if (currentTab === 'play' && currentWorld.isEventHub) {
          setCurrentTab('discover');
          setBillingReminderToast('⏳ Event Hub Expired! The 10-min festival portal closed. Unlock 10-Min Early Access for 150 B$ or wait for the next drop.');
        }
      } else if (!eventHubSchedule.isLive && now >= eventHubSchedule.nextEventAt) {
        setEventHubSchedule({
          isLive: true,
          expiresAt: now + 10 * 60 * 1000,
          nextEventAt: now + 30 * 60 * 1000,
        });
        setBillingReminderToast('🌟 New Event Hub Uploaded! Live for the next 10 minutes!');
      }

      // 2. Check paid Music Pass expiry (stops VIP music if not Supreme)
      if (musicSubscription.isActive && now >= musicSubscription.expiresAt) {
        const updated = { ...musicSubscription, isActive: false };
        setMusicSubscription(updated);
        localStorage.setItem('novablox_music_sub', JSON.stringify(updated));
        if (currentTier !== 'supreme') {
          const isFreeTrack = updated.currentTrackId === 'blox_2012' || updated.currentTrackId === 'chill_lofi';
          if (!isFreeTrack) {
            soundEngine.stopBGM();
            soundEngine.setTrack('blox_2012');
          }
        }
      }

      // 3. Check 1-hour sponsored ad expiry and remove finished ads
      if (customAds.length > 0) {
        const { active, expired, changed } = pruneExpiredCustomAds(customAds, now);
        if (changed) {
          setCustomAds(active);
          try {
            localStorage.setItem('novablox_custom_ads', JSON.stringify(active));
          } catch {
            // Ignore storage errors
          }
          if (expired.length > 0) {
            const label = expired.length === 1 ? `"${expired[0].title}"` : `${expired.length} sponsored ads`;
            setBillingReminderToast(`📢 ${label} expired after 1 hour and was removed.`);
          }
        }
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [eventHubSchedule, currentTab, currentWorld.isEventHub, musicSubscription, currentTier, customAds]);

  // Friends System
  const [isFriendsModalOpen, setIsFriendsModalOpen] = useState(false);
  const [isBadgesModalOpen, setIsBadgesModalOpen] = useState(false);
  const [isExchangeModalOpen, setIsExchangeModalOpen] = useState(false);
  const [friends, setFriends] = useState<FriendUser[]>([
    {
      id: 'f1',
      name: 'xX_SpeedRunner_Xx',
      avatar: {
        name: 'xX_SpeedRunner_Xx',
        bodyType: 'classic_blocky',
        skinColor: '#fde047',
        torsoColor: '#ef4444',
        leftArmColor: '#ef4444',
        rightArmColor: '#ef4444',
        leftLegColor: '#1e293b',
        rightLegColor: '#1e293b',
        face: 'cool_shades',
        hat: 'ninja_headband',
        backItem: 'katana_scabbard',
        aura: 'none',
        currentEmote: 'idle',
        badges: ['alpha_tester', 'obby_king'],
      },
      isOnline: true,
      status: 'in_game',
      currentWorld: 'Rainbow Obby: 50 Stages of Parkour',
      tier: 'premium',
    },
    {
      id: 'f2',
      name: 'Cyber_Nova99',
      avatar: {
        name: 'Cyber_Nova99',
        bodyType: 'classic_blocky',
        skinColor: '#38bdf8',
        torsoColor: '#0f172a',
        leftArmColor: '#06b6d4',
        rightArmColor: '#06b6d4',
        leftLegColor: '#0f172a',
        rightLegColor: '#0f172a',
        face: 'gamer_visor',
        hat: 'neon_tophat',
        backItem: 'cyber_wings',
        aura: 'neon_matrix',
        currentEmote: 'idle',
        badges: ['alpha_tester', 'vip_legend', 'arena_champion'],
      },
      isOnline: true,
      status: 'in_game',
      currentWorld: 'Anime Cyber Battlegrounds [Early Access]',
      tier: 'supreme',
    },
    {
      id: 'f3',
      name: 'GoldenGamer_Pro',
      avatar: {
        name: 'GoldenGamer_Pro',
        bodyType: 'classic_blocky',
        skinColor: '#fef08a',
        torsoColor: '#facc15',
        leftArmColor: '#facc15',
        rightArmColor: '#facc15',
        leftLegColor: '#b45309',
        rightLegColor: '#b45309',
        face: 'giga_smile',
        hat: 'golden_crown',
        backItem: 'star_cape',
        aura: 'sparkles',
        currentEmote: 'idle',
        badges: ['alpha_tester', 'top_tycoon'],
      },
      isOnline: false,
      status: 'offline',
      tier: 'standard',
    },
  ]);

  // Global Engine Settings
  const [settings, setSettings] = useState<GameSettings>({
    shiftLock: false,
    cameraSensitivity: 1.0,
    fov: 65,
    sfxVolume: 0.7,
    bgmVolume: 0.35,
    graphicsQuality: 'high',
    weatherPreset: 'auto',
    showMinimap: true,
  });

  // Live 3D telemetry ref (zero React re-render overhead for Minimap Radar)
  const telemetryRef = useRef<{
    pos: [number, number, number];
    yaw: number;
    botPositions: [number, number, number][];
  }>({
    pos: [0, 0, 0],
    yaw: 0,
    botPositions: [],
  });

  // Community Marketplace Listings (New auctions & sales drop automatically every 6 mins)
  const initialMarketRef = useRef<{ listings: MarketListing[]; lastDropAt: number } | null>(null);
  if (!initialMarketRef.current) {
    const synced = syncCommunityMarket(avatarConfig.name);
    initialMarketRef.current = { listings: synced.listings, lastDropAt: synced.lastDropAt };
  }
  const [marketListings, setMarketListings] = useState<MarketListing[]>(() => initialMarketRef.current!.listings);
  const [marketLastDropAt, setMarketLastDropAt] = useState<number>(() => initialMarketRef.current!.lastDropAt);

  const marketStateRef = useRef({
    listings: marketListings,
    lastDropAt: marketLastDropAt,
    playerName: avatarConfig.name,
  });
  marketStateRef.current = {
    listings: marketListings,
    lastDropAt: marketLastDropAt,
    playerName: avatarConfig.name,
  };

  useEffect(() => {
    const checkMarketDrops = (preferStorage = false) => {
      const { listings, lastDropAt, playerName } = marketStateRef.current;
      const result = syncCommunityMarket(
        playerName,
        preferStorage ? undefined : listings,
        preferStorage ? undefined : lastDropAt,
        Date.now()
      );

      if (result.wonAuctions.length > 0) {
        result.wonAuctions.forEach((won) => {
          handleAddOwnedItem(won.itemId);
        });
        soundEngine.playCoin();
        confetti({ particleCount: 70, spread: 70, origin: { y: 0.6 } });
        const names = result.wonAuctions.map((w) => w.itemName).join(', ');
        setBillingReminderToast(`🏆 Auction Won! Claimed ${names} into your Avatar Inventory!`);
      }

      if (
        result.droppedNewListings ||
        result.wonAuctions.length > 0 ||
        result.listings.length !== listings.length ||
        result.lastDropAt !== lastDropAt
      ) {
        setMarketListings(result.listings);
        setMarketLastDropAt(result.lastDropAt);
      }
    };

    const timer = window.setInterval(() => checkMarketDrops(false), 1000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        checkMarketDrops(true);
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);

    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
    };
  }, []);

  const handleAddMarketListing = (listing: MarketListing) => {
    setMarketListings((prev) => {
      const next = [listing, ...prev];
      persistCommunityMarketListings(next, marketStateRef.current.lastDropAt);
      return next;
    });
  };

  const handleUpdateMarketListings = (nextListings: MarketListing[]) => {
    setMarketListings(nextListings);
    persistCommunityMarketListings(nextListings, marketStateRef.current.lastDropAt);
  };

  // Owned Game Passes
  const [ownedPasses, setOwnedPasses] = useState<string[]>(() => {
    const saved = safeJsonParse<string[]>('novablox_gamepasses', []);
    return Array.isArray(saved) ? Array.from(new Set(saved)) : [];
  });

  // Passive multipliers from passes and tier
  useEffect(() => {
    const hasDoubleJump = ownedPasses.some(
      (id) => id.includes('jump') || id.includes('boots') || id.includes('magnet') || id.includes('orb')
    );
    let speedMult = 1.0;
    if (ownedPasses.some((id) => id.includes('speed') || id.includes('sprint') || id.includes('hyper'))) {
      speedMult += 0.3;
    }
    if (currentTier === 'premium') speedMult += 0.25;
    if (currentTier === 'supreme') speedMult += 0.35;

    setPlayerStats((prev) => ({
      ...prev,
      hasDoubleJump,
      speedMultiplier: speedMult,
      ownedPasses,
    }));
  }, [ownedPasses, currentTier]);

  // Persist coins & PTS score
  // Save coins to localStorage + track total POSITIVE B$ earned today for the Global Daily Leaderboard
  const [dailyEarnedState, setDailyEarnedState] = useState(() => loadLocalDailyEarned());
  const prevCoinsForLeaderboardRef = useRef<number>(playerStats.bloxCoins);

  useEffect(() => {
    localStorage.setItem('novablox_coins', String(playerStats.bloxCoins));

    const prevCoins = prevCoinsForLeaderboardRef.current;
    prevCoinsForLeaderboardRef.current = playerStats.bloxCoins;
    const gained = playerStats.bloxCoins - prevCoins;
    const todayKey = getLeaderboardDateKey();

    if (gained > 0) {
      setDailyEarnedState((prev) => {
        const base = prev.dateKey === todayKey ? prev.earnedToday : 0;
        const next = {
          dateKey: todayKey,
          earnedToday: Math.round((base + gained) * 100) / 100,
        };
        saveLocalDailyEarned(next);
        return next;
      });
    } else if (dailyEarnedState.dateKey !== todayKey) {
      const reset = { dateKey: todayKey, earnedToday: 0 };
      saveLocalDailyEarned(reset);
      setDailyEarnedState(reset);
    }
  }, [playerStats.bloxCoins, dailyEarnedState.dateKey]);

  // Debounced cloud sync to Firestore when signed in with verified Google account
  useEffect(() => {
    if (!auth.currentUser || !auth.currentUser.emailVerified) return;
    const timer = window.setTimeout(() => {
      void syncMyDailyLeaderboardScore({
        dateKey: dailyEarnedState.dateKey,
        earnedToday: dailyEarnedState.earnedToday,
        avatarConfig,
        currentTier,
      }).catch(() => {
        // Sync errors are logged by handleFirestoreError; keep gameplay uninterrupted.
      });
    }, 2000);
    return () => window.clearTimeout(timer);
  }, [dailyEarnedState.dateKey, dailyEarnedState.earnedToday, avatarConfig.name, avatarConfig.skinColor, avatarConfig.torsoColor, currentTier]);

  useEffect(() => {
    localStorage.setItem('novablox_score', String(playerStats.score));
  }, [playerStats.score]);

  const handleExchangePtsToCoins = (ptsAmount: number) => {
    const amount = Math.floor(ptsAmount);
    if (amount < 2) return;
    setPlayerStats((prev) => {
      const safePts = Math.min(prev.score, amount);
      const bCoinsEarned = Math.floor(safePts * 0.5);
      if (bCoinsEarned <= 0) return prev;
      const ptsSpent = bCoinsEarned * 2;
      soundEngine.playCoin();
      confetti({ particleCount: 55, spread: 70, origin: { y: 0.35 } });
      return {
        ...prev,
        score: prev.score - ptsSpent,
        bloxCoins: prev.bloxCoins + bCoinsEarned,
      };
    });
  };

  // Global Session Timer (tracks total seconds/minutes played in NovaBlox across sessions)
  const [totalPlaySeconds, setTotalPlaySeconds] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem('novablox_total_play_seconds'));
      return Number.isFinite(saved) && saved >= 0 ? Math.floor(saved) : 0;
    } catch {
      return 0;
    }
  });
  const [sessionSeconds, setSessionSeconds] = useState<number>(0);

  useEffect(() => {
    let lastWallAt = Date.now();
    let totalSecondsSnapshot = totalPlaySeconds;

    const persistPlaytime = (val: number) => {
      try {
        localStorage.setItem('novablox_total_play_seconds', String(val));
      } catch {
        // Ignore storage quota or restricted context errors
      }
    };

    const tickTimer = window.setInterval(() => {
      const now = Date.now();
      if (document.visibilityState === 'visible') {
        const deltaSec = Math.max(0, Math.min(5, Math.round((now - lastWallAt) / 1000)));
        if (deltaSec > 0) {
          totalSecondsSnapshot += deltaSec;
          setTotalPlaySeconds(totalSecondsSnapshot);
          setSessionSeconds((prev) => prev + deltaSec);
          if (totalSecondsSnapshot % 5 === 0) {
            persistPlaytime(totalSecondsSnapshot);
          }
        }
      }
      lastWallAt = now;
    }, 1000);

    const flushPlaytime = () => {
      persistPlaytime(totalSecondsSnapshot);
    };

    window.addEventListener('beforeunload', flushPlaytime);
    document.addEventListener('visibilitychange', flushPlaytime);

    return () => {
      clearInterval(tickTimer);
      flushPlaytime();
      window.removeEventListener('beforeunload', flushPlaytime);
      document.removeEventListener('visibilitychange', flushPlaytime);
    };
  }, []);

  // Evaluate & award Profile Badges based on player achievements
  useEffect(() => {
    const customWorldsCount = worlds.filter((w) => w.isCustom).length;
    const { nextBadges, newlyUnlocked } = evaluateUnlockedBadges(avatarConfig.badges, {
      bloxCoins: playerStats.bloxCoins,
      score: playerStats.score,
      checkpointsPassed: playerStats.checkpointsPassed,
      kills: playerStats.kills,
      ownedItemsCount: ownedItemIds.length,
      friendsCount: friends.length,
      customWorldsCount,
      tier: currentTier,
      hasPlayedWorld: currentTab === 'play',
    });

    if (newlyUnlocked.length > 0) {
      setAvatarConfig((prev) => ({
        ...prev,
        badges: nextBadges,
      }));
      soundEngine.playCheckpoint();
      confetti({
        particleCount: 55,
        spread: 65,
        origin: { y: 0.25 },
      });
      const badgeNames = newlyUnlocked.map((b) => `${b.icon} ${b.name}`).join(', ');
      setBillingReminderToast(`🏅 Achievement Unlocked! Earned Profile Badge: ${badgeNames}`);
    }
  }, [
    playerStats.bloxCoins,
    playerStats.score,
    playerStats.checkpointsPassed,
    playerStats.kills,
    ownedItemIds.length,
    friends.length,
    worlds,
    currentTier,
    currentTab,
    avatarConfig.badges,
  ]);

  // Buy Game Pass Handler (zero B$-granting passes allowed)
  const handleBuyGamePass = (pass: GamePass) => {
    if (playerStats.bloxCoins < pass.price) {
      soundEngine.playOof();
      return;
    }

    setPlayerStats((prev) => ({
      ...prev,
      bloxCoins: prev.bloxCoins - pass.price,
    }));

    if (pass.isPermanent) {
      setOwnedPasses((prev) => {
        const next = Array.from(new Set([...prev, pass.id]));
        localStorage.setItem('novablox_gamepasses', JSON.stringify(next));
        return next;
      });
    }

    if (pass.effect === 'double_jump' || pass.effect === 'gravity_boots') {
      setPlayerStats((prev) => ({ ...prev, hasDoubleJump: true }));
    } else if (pass.effect === 'speed_boost') {
      setPlayerStats((prev) => ({ ...prev, speedMultiplier: (prev.speedMultiplier || 1.0) + 0.3 }));
    } else if (pass.effect === 'skip_stage') {
      setSkipStageCounter((c) => c + 1);
    } else if (pass.effect === 'vip_crown') {
      handleAddOwnedItem('golden_crown');
      setAvatarConfig((prev) => ({ ...prev, hat: 'golden_crown' }));
    }
  };

  // Unlock Paid Access Game
  const handleUnlockPaidWorld = (worldId: string, cost: number) => {
    if (playerStats.bloxCoins < cost) return;
    setPlayerStats((prev) => ({ ...prev, bloxCoins: prev.bloxCoins - cost }));
    setUnlockedPaidWorlds((prev) => {
      const next = [...prev, worldId];
      localStorage.setItem('novablox_unlocked_worlds', JSON.stringify(next));
      return next;
    });
  };

  // Delete / Takedown Game Option
  const handleDeleteWorld = (worldId: string) => {
    setWorlds((prev) => prev.map((w) => (w.id === worldId ? { ...w, isDeleted: true } : w)));
  };

  // Skip Stage Trigger Handler
  const handleSkipStage = () => {
    setSkipStageCounter((c) => c + 1);
  };

  // Daily Login Streak + Streak Milestone Rewards + Daily Login Bonus
  const [loginStreakData, setLoginStreakData] = useState<LoginStreakData>(() => syncDailyLoginStreak());
  const [claimedStreakDays, setClaimedStreakDays] = useState<number[]>(() => {
    const saved = safeJsonParse<number[]>(STREAK_CLAIMED_STORAGE_KEY, []);
    return Array.isArray(saved) ? saved.filter((n) => typeof n === 'number') : [];
  });
  const lastDayRef = useRef<string>(getTodayDateString());
  const [dailyBonusAvailable, setDailyBonusAvailable] = useState<boolean>(() => {
    const lastClaimDate = localStorage.getItem('novablox_last_daily_date');
    return lastClaimDate !== getTodayDateString();
  });

  useEffect(() => {
    const checkDayRollover = () => {
      const today = getTodayDateString();
      if (today !== lastDayRef.current) {
        lastDayRef.current = today;
        setLoginStreakData(syncDailyLoginStreak(today));
        setDailyBonusAvailable(localStorage.getItem('novablox_last_daily_date') !== today);
        setDailyQuests(createDailyQuestsForDate());
        setWorlds((prev) => {
          const customOnes = prev.filter((w) => w.isCustom && !w.isDeleted);
          const customIds = new Set(customOnes.map((w) => w.id));
          const merged = [...customOnes, ...getAllWorldsWithDaily().filter((w) => !customIds.has(w.id))];
          const newsSync = syncAutoUpdateNews({
            todayKey: today,
            dailyWorlds: getDailyUploadedWorlds(),
            totalWorldsCount: merged.filter((w) => !w.isDeleted).length,
            totalGenresCount: GAME_CATEGORIES.length,
            totalStocksCount: 25,
          });
          setAutoNewsItems(newsSync.autoItems);
          return merged;
        });
        setBillingReminderToast('🌟 Midnight Rollover! 2 New Daily Drops, Daily News Bulletin, 3 Daily Limited UGCs & 6 Daily Quests uploaded!');
      }
    };

    const handleVisibleOrFocus = () => {
      if (document.visibilityState === 'visible') {
        checkDayRollover();
      }
    };

    const dayWatcher = setInterval(checkDayRollover, 15000);
    window.addEventListener('focus', handleVisibleOrFocus);
    document.addEventListener('visibilitychange', handleVisibleOrFocus);
    return () => {
      clearInterval(dayWatcher);
      window.removeEventListener('focus', handleVisibleOrFocus);
      document.removeEventListener('visibilitychange', handleVisibleOrFocus);
    };
  }, []);

  const handleClaimStreakMilestone = (milestone: StreakRewardMilestone) => {
    if (loginStreakData.currentStreak < milestone.days || claimedStreakDays.includes(milestone.days)) {
      return;
    }
    const nextClaimed = Array.from(new Set([...claimedStreakDays, milestone.days]));
    setClaimedStreakDays(nextClaimed);
    try {
      localStorage.setItem(STREAK_CLAIMED_STORAGE_KEY, JSON.stringify(nextClaimed));
    } catch {
      // Ignore storage error
    }
    setPlayerStats((prev) => ({
      ...prev,
      bloxCoins: prev.bloxCoins + milestone.rewardCoins,
    }));
    soundEngine.playCheckpoint();
    confetti({ particleCount: 95, spread: 80, origin: { y: 0.25 } });
    setBillingReminderToast(`🔥 Streak Milestone Unlocked: ${milestone.title}! Claimed +${milestone.rewardCoins} B$!`);
  };

  const handleClaimDailyBonus = () => {
    if (!dailyBonusAvailable) return;
    const bonusAmount = currentTier === 'supreme' ? 500 : currentTier === 'premium' ? 250 : 50;
    soundEngine.playCoin();
    localStorage.setItem('novablox_last_daily_date', getTodayDateString());
    setDailyBonusAvailable(false);
    setPlayerStats((prev) => ({
      ...prev,
      bloxCoins: prev.bloxCoins + bonusAmount,
    }));
    confetti({
      particleCount: 85,
      spread: 75,
      origin: { y: 0.2 },
    });
  };

  // Studio Mode State
  const [isStudioMode, setIsStudioMode] = useState(false);
  const [selectedObjectId, setSelectedObjectId] = useState<string | null>(null);

  // Kill Feed State
  const [killFeed, setKillFeed] = useState<KillFeedItem[]>([]);

  // Chat State
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: 'sys_1',
      sender: 'NovaSystem',
      text: 'Welcome to NovaBlox 3D! 2 brand new games uploaded every day.',
      isSystem: true,
      timestamp: '12:00',
    },
    {
      id: 'bot_m1',
      sender: 'xX_SpeedRunner_Xx',
      text: 'Hey! Ask me any question in chat! Use /e dance to dance!',
      timestamp: '12:01',
    },
  ]);

  const isUserOwnedWorld = (w: GameWorld) =>
    Boolean(w.isCustom || w.author === avatarConfig.name || w.author === 'You');

  // Launch world with Ad Barrier & Event Hub Expiration Check
  const handlePlayWorld = (world: GameWorld, srvType: 'standard' | 'premium_only' | 'supreme_only' | 'paid_vip' = 'standard') => {
    if (banState.isBanned && banState.banExpiresAt > Date.now()) {
      soundEngine.playOof();
      return;
    }
    if (world.accessType === 'premium_only' && currentTier === 'standard') {
      soundEngine.playOof();
      setIsPremiumModalOpen(true);
      return;
    }
    if (world.accessType === 'supreme_only' && currentTier !== 'supreme') {
      soundEngine.playOof();
      setIsPremiumModalOpen(true);
      return;
    }
    if (world.accessType === 'paid' && !unlockedPaidWorlds.includes(world.id)) {
      const price = world.accessPrice || 100;
      if (playerStats.bloxCoins < price) {
        soundEngine.playOof();
        setBillingReminderToast(`🔒 "${world.title}" requires ${price} B$ Paid Access! Complete Daily Quests or claim Daily Bonus!`);
        return;
      }
      handleUnlockPaidWorld(world.id, price);
    }
    if (world.isEventHub && (!eventHubSchedule.isLive || Date.now() >= eventHubSchedule.expiresAt)) {
      soundEngine.playOof();
      setBillingReminderToast('⏳ Event Hub expired! Unlock 10-Min Early Access for 150 B$ on the Event Hub banner!');
      return;
    }

    setActiveServerType(srvType);
    if (currentTier === 'standard' && Math.random() < 0.6) {
      setSelectedVideoAd(null);
      setPendingPlayWorld(world);
      setIsVideoAdOpen(true);
      return;
    }

    launchWorldImmediately(world);
  };

  const [gameBadgeToast, setGameBadgeToast] = useState<GameBadge | null>(null);
  const gameBadgeSessionRef = useRef<{
    worldId: string;
    lastCoins: number;
    lastScore: number;
    earnedCoinsBase: number;
    scoreBase: number;
    checkpointsBase: number;
    killsBase: number;
    sessionCoinsDelta: number;
    sessionScoreDelta: number;
  } | null>(null);

  const showUnlockedGameBadges = (badges: GameBadge[]) => {
    if (badges.length === 0) return;
    soundEngine.playCheckpoint();
    confetti({ particleCount: 95, spread: 75, origin: { y: 0.72 } });
    setGameBadgeToast(badges[0]);
  };

  useEffect(() => {
    if (!gameBadgeToast) return;
    const t = setTimeout(() => setGameBadgeToast(null), 4800);
    return () => clearTimeout(t);
  }, [gameBadgeToast]);

  const launchWorldImmediately = (world: GameWorld) => {
    const existingStore = loadGameBadgesStore();
    const prevProg = getWorldProgress(existingStore, world.id);
    gameBadgeSessionRef.current = {
      worldId: world.id,
      lastCoins: playerStats.bloxCoins,
      lastScore: playerStats.score,
      earnedCoinsBase: prevProg.coinsEarned,
      scoreBase: prevProg.bestScore,
      checkpointsBase: prevProg.bestCheckpoints,
      killsBase: prevProg.bestKills,
      sessionCoinsDelta: 0,
      sessionScoreDelta: 0,
    };

    const { newlyEarned } = evaluateAndPersistGameBadges(world, {
      visits: prevProg.visits + 1,
    });
    if (newlyEarned.length > 0) {
      showUnlockedGameBadges(newlyEarned);
    }

    setCurrentWorld(world);
    setIsStudioMode(false);
    setSelectedObjectId(null);
    setCurrentTab('play');
    setRecentWorldIds((prev) => {
      const next = [world.id, ...prev.filter((id) => id !== world.id)].slice(0, 8);
      try {
        localStorage.setItem(RECENT_WORLDS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage error
      }
      return next;
    });
    setPlayerStats((prev) => ({
      ...prev,
      health: 100,
      checkpointsPassed: 0,
    }));
    handleQuestProgress('worlds_played', 1);
  };

  // Live per-game badge tracking (Get ??? B$, Get Up Here height, Checkpoints, Kills, PTS)
  useEffect(() => {
    if (currentTab !== 'play') return;
    const interval = setInterval(() => {
      const sess = gameBadgeSessionRef.current;
      if (!sess || sess.worldId !== currentWorld.id) return;

      const coinDiff = playerStats.bloxCoins - sess.lastCoins;
      if (coinDiff > 0) {
        sess.sessionCoinsDelta += coinDiff;
      }
      sess.lastCoins = playerStats.bloxCoins;

      const scoreDiff = playerStats.score - sess.lastScore;
      if (scoreDiff > 0) {
        sess.sessionScoreDelta += scoreDiff;
      }
      sess.lastScore = playerStats.score;

      const liveHeight = telemetryRef.current.pos?.[1] ?? 0;
      const { newlyEarned } = evaluateAndPersistGameBadges(currentWorld, {
        coinsEarned: sess.earnedCoinsBase + sess.sessionCoinsDelta,
        bestScore: Math.max(sess.scoreBase, sess.sessionScoreDelta),
        maxHeight: liveHeight,
        bestCheckpoints: Math.max(sess.checkpointsBase, playerStats.checkpointsPassed),
        bestKills: Math.max(sess.killsBase, playerStats.kills),
      });
      if (newlyEarned.length > 0) {
        showUnlockedGameBadges(newlyEarned);
      }
    }, 500);

    return () => clearInterval(interval);
  }, [currentTab, currentWorld, playerStats.bloxCoins, playerStats.score, playerStats.checkpointsPassed, playerStats.kills]);

  const handleUnlockEventEarlyAccess = () => {
    if (playerStats.bloxCoins < 150) {
      soundEngine.playOof();
      setBillingReminderToast('Need 150 B$ for 10-Min Event Hub Early Access!');
      return;
    }
    soundEngine.playCoin();
    confetti({ particleCount: 70, spread: 80 });
    setPlayerStats((prev) => ({ ...prev, bloxCoins: prev.bloxCoins - 150 }));
    const now = Date.now();
    setEventHubSchedule({
      isLive: true,
      expiresAt: now + 10 * 60 * 1000,
      nextEventAt: now + 30 * 60 * 1000,
    });
    const eventWorld = worlds.find((w) => w.isEventHub);
    if (eventWorld) {
      launchWorldImmediately(eventWorld);
    }
  };

  // Edit world in Studio (Strictly restricted to user-created worlds!)
  const handleEditInStudio = (world: GameWorld) => {
    if (!isUserOwnedWorld(world)) {
      soundEngine.playOof();
      setBillingReminderToast('🔒 Studio Edit is restricted to games you created! Click "+ Create Blank Map" or Remix in Studio.');
      return;
    }
    setCurrentWorld(world);
    setIsStudioMode(true);
    setCurrentTab('play');
  };

  // Update world objects (automatically logs a coalesced Studio Patch article in News)
  const handleUpdateWorld = (updated: GameWorld) => {
    setCurrentWorld(updated);
    setWorlds((prev) => prev.map((w) => (w.id === updated.id ? updated : w)));
    setAutoNewsItems(
      recordWorldUpdateNews({
        world: updated,
        action: 'updated',
        authorName: avatarConfig.name,
      })
    );
  };

  // Trigger Emotes
  const handleTriggerEmote = (emote: AvatarEmote) => {
    setAvatarConfig((prev) => ({
      ...prev,
      currentEmote: emote,
    }));
    if (emote !== 'idle') {
      handleQuestProgress('social', 1);
    }
  };

  // Add Friend
  const handleAddFriend = (username: string) => {
    const newFriend: FriendUser = {
      id: `friend_${Date.now()}`,
      name: username,
      avatar: {
        ...avatarConfig,
        name: username,
        skinColor: '#fed7aa',
        torsoColor: '#10b981',
        badges: ['alpha_tester', 'social_star'],
      },
      isOnline: true,
      status: 'online',
      tier: 'standard',
    };
    setFriends((prev) => [...prev, newFriend]);
  };

  // Join Friend's Game
  const handleJoinFriendGame = (worldTitle: string) => {
    const matched = worlds.find((w) => w.title.toLowerCase().includes(worldTitle.toLowerCase()));
    if (matched) {
      setIsFriendsModalOpen(false);
      handlePlayWorld(matched);
    }
  };

  // Add Kill Feed Item
  const handleAddKillFeed = (item: KillFeedItem) => {
    setKillFeed((prev) => [...prev.slice(-4), item]);
  };

  // Send Chat with AutoMod Profanity Ban & Smart, Responsible Bot Answers
  const handleSendMessage = (text: string) => {
    if (banState.isBanned && banState.banExpiresAt > Date.now()) {
      soundEngine.playOof();
      return;
    }

    const moderation = detectProfanity(text);
    if (moderation.isFlagged) {
      const now = Date.now();
      const swearBan: BanState = {
        isBanned: true,
        reason: `AutoMod Chat Violation: Swearing detected (${moderation.redactedWord}). You have been banned from NovaBlox for 10 minutes.`,
        bannedAt: now,
        banExpiresAt: now + CHAT_SWEAR_BAN_DURATION_MS,
        fineAmount: 200,
        hasAppealed: false,
      };
      setBanState(swearBan);
      localStorage.setItem('novablox_ban_state', JSON.stringify(swearBan));
      setChatMessages((prev) => [
        ...prev,
        {
          id: `mod_${now}`,
          sender: 'AutoMod',
          text: `${avatarConfig.name} was banned for 10 minutes for swearing in chat.`,
          isSystem: true,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
      setIsChatOpen(false);
      if (currentTab === 'play') {
        setCurrentTab('discover');
      }
      soundEngine.stopBGM();
      soundEngine.playOof();
      return;
    }

    const isDanceCommand = text.startsWith('/e dance') || text.startsWith('/e floss') || text.startsWith('/e wave') || text.startsWith('/e cheer') || text.startsWith('/e flip');
    if (isDanceCommand) {
      if (text.includes('floss')) handleTriggerEmote('dance_floss');
      else if (text.includes('wave')) handleTriggerEmote('wave');
      else if (text.includes('cheer')) handleTriggerEmote('cheer');
      else if (text.includes('flip')) handleTriggerEmote('backflip');
      else handleTriggerEmote('dance_default');
    }

    handleQuestProgress('social', 1);

    const newMsg: ChatMessage = {
      id: `msg_${Date.now()}`,
      sender: avatarConfig.name,
      text,
      isPremium: currentTier === 'premium',
      isSupreme: currentTier === 'supreme',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setChatMessages((prev) => [...prev, newMsg]);

    setTimeout(() => {
      const preferredTier: MembershipTier | undefined =
        activeServerType === 'supreme_only'
          ? 'supreme'
          : activeServerType === 'premium_only'
            ? 'premium'
            : undefined;
      const smartReply = getSmartBotReply(text, currentWorld, preferredTier);

      setChatMessages((prev) => [
        ...prev,
        {
          id: `bot_${Date.now()}`,
          sender: smartReply.sender,
          text: smartReply.text,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
      if (!isChatOpen) {
        setUnreadChatCount((c) => c + 1);
      }
    }, 1000);
  };

  // Respawn
  const handleRespawn = () => {
    setPlayerStats((prev) => ({
      ...prev,
      health: 100,
      deaths: prev.deaths + 1,
    }));
    setRespawnTrigger((c) => c + 1);
  };

  // Background style helper (includes Premium & Supreme exclusive menu themes)
  const getThemeBackground = () => {
    switch (activeTheme) {
      case 'nebula':
        return 'radial-gradient(circle at 20% 15%, rgba(99, 102, 241, 0.42) 0%, transparent 45%), radial-gradient(circle at 80% 75%, rgba(168, 85, 247, 0.32) 0%, transparent 50%), radial-gradient(circle at 50% 20%, #311068 0%, #1e1b4b 45%, #090d1f 100%)';
      case 'sunset':
        return 'radial-gradient(circle at 25% 15%, rgba(251, 146, 60, 0.35) 0%, transparent 48%), radial-gradient(circle at 80% 80%, rgba(236, 72, 153, 0.28) 0%, transparent 50%), radial-gradient(circle at 50% 20%, #9a3412 0%, #4c1d95 52%, #110c24 100%)';
      case 'matrix':
        return 'radial-gradient(circle at 20% 20%, rgba(16, 185, 129, 0.34) 0%, transparent 45%), radial-gradient(circle at 85% 75%, rgba(20, 184, 166, 0.25) 0%, transparent 50%), radial-gradient(circle at 50% 20%, #065f46 0%, #022c22 50%, #020b0a 100%)';
      case 'amethyst':
        return 'radial-gradient(circle at 20% 15%, rgba(192, 132, 252, 0.36) 0%, transparent 45%), radial-gradient(circle at 80% 80%, rgba(232, 121, 249, 0.26) 0%, transparent 50%), radial-gradient(circle at 50% 20%, #6b21a8 0%, #3b0764 52%, #0e0717 100%)';
      case 'rainbow':
        return 'linear-gradient(135deg, #701a75 0%, #4338ca 28%, #0f766e 58%, #be123c 85%, #312e81 100%)';
      case 'obsidian_gold':
        return 'radial-gradient(circle at 22% 15%, rgba(250, 204, 21, 0.32) 0%, transparent 45%), radial-gradient(circle at 80% 80%, rgba(217, 119, 6, 0.28) 0%, transparent 50%), radial-gradient(circle at 50% 15%, #92400e 0%, #292524 52%, #0c0a09 100%)';
      case 'cyber_abyss':
        return 'radial-gradient(circle at 20% 15%, rgba(34, 211, 238, 0.38) 0%, transparent 45%), radial-gradient(circle at 85% 75%, rgba(59, 130, 246, 0.34) 0%, transparent 50%), radial-gradient(circle at 50% 15%, #155e75 0%, #0c4a6e 50%, #030b1a 100%)';
      case 'prismatic_supreme':
        return 'linear-gradient(125deg, #581c87 0%, #9d174d 30%, #1d4ed8 65%, #7e22ce 100%)';
      case 'light':
        return '#f2f4f5';
      default:
        return '#111315';
    }
  };

  const isAnimatedSupremeTheme = activeTheme === 'rainbow' || activeTheme === 'prismatic_supreme';

  const readyQuestsCount = dailyQuests.filter((q) => q.isCompleted && !q.isClaimed).length;

  return (
    <div 
      data-theme={activeTheme}
      className={`fixed inset-0 w-full h-full flex flex-col overflow-hidden font-sans select-none transition-colors ${
        isDarkMode ? 'text-slate-100' : 'text-slate-900'
      } ${isAnimatedSupremeTheme ? 'theme-animated-bg' : ''}`}
      style={{ background: getThemeBackground() }}
    >
      {/* 10-Minute Advance Billing Reminder Notification Toast */}
      {billingReminderToast && (
        <div className="fixed top-20 right-6 z-50 p-4 rounded-3xl bg-amber-500/90 text-slate-950 font-bold text-xs shadow-2xl flex items-center gap-3 border border-amber-300 animate-bounce">
          <Clock className="w-5 h-5 shrink-0" />
          <span className="flex-1">{billingReminderToast}</span>
          <button
            onClick={() => setBillingReminderToast(null)}
            className="p-1 rounded-xl hover:bg-black/20 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Per-Game Badge Unlocked Toast */}
      {gameBadgeToast && (
        <div className="fixed bottom-6 right-6 z-50 max-w-sm p-4 rounded-3xl bg-slate-950/95 text-white border-2 border-emerald-400/70 shadow-2xl shadow-emerald-500/25 flex items-center gap-3 backdrop-blur-xl animate-bounce">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-400/50 flex items-center justify-center text-2xl shrink-0">
            {gameBadgeToast.icon}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[10px] font-black uppercase tracking-wider text-emerald-400">
              Game Badge Awarded!
            </div>
            <div className="text-sm font-black truncate">{gameBadgeToast.name}</div>
            <div className="text-[11px] text-slate-300 truncate">{gameBadgeToast.worldTitle}</div>
          </div>
          <button
            onClick={() => setGameBadgeToast(null)}
            className="p-1 rounded-xl text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Top Navbar */}
      <Navbar
        currentTab={currentTab}
        onSelectTab={(tab) => {
          soundEngine.playBlockPlace();
          setCurrentTab(tab);
        }}
        bloxCoins={playerStats.bloxCoins}
        score={playerStats.score}
        onOpenExchange={() => setIsExchangeModalOpen(true)}
        onClaimDailyBonus={handleClaimDailyBonus}
        dailyBonusAvailable={dailyBonusAvailable}
        isInGame={currentTab === 'play'}
        avatarConfig={avatarConfig}
        isDarkMode={isDarkMode}
        onToggleTheme={toggleTheme}
        currentTier={currentTier}
        onOpenPremium={() => setIsPremiumModalOpen(true)}
        onOpenFriends={() => setIsFriendsModalOpen(true)}
        friendsCount={friends.length}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onOpenNews={handleOpenNews}
        unreadNewsCount={unreadNewsCount}
        onOpenTv={() => {
          soundEngine.playClick();
          setIsTvModalOpen(true);
        }}
        onOpenGiftModal={() => setIsGiftModalOpen(true)}
        onOpenMusicModal={() => setIsMusicModalOpen(true)}
        onOpenStockMarket={() => setIsStockModalOpen(true)}
        onOpenQuests={() => setIsQuestsModalOpen(true)}
        readyQuestsCount={readyQuestsCount}
        onOpenGalacticGroups={() => setIsGroupsModalOpen(true)}
        groupsCount={galacticGroups.length}
        onOpenBadges={() => setIsBadgesModalOpen(true)}
        onOpenSpinWheel={() => setIsSpinWheelOpen(true)}
        activeTheme={activeTheme}
        onChangeTheme={handleSelectTheme}
      />

      {/* Main View Area */}
      <main className="flex-1 min-h-0 min-w-0 relative w-full overflow-hidden">
        {/* Discover View */}
        {currentTab === 'discover' && (
          <DiscoverView
            worlds={worlds}
            onPlayWorld={handlePlayWorld}
            onEditInStudio={handleEditInStudio}
            isDarkMode={isDarkMode}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            bloxCoins={playerStats.bloxCoins}
            ownedPasses={ownedPasses}
            onBuyPass={handleBuyGamePass}
            currentTier={currentTier}
            onOpenNews={handleOpenNews}
            unreadNewsCount={unreadNewsCount}
            latestNewsHeadline={latestNewsHeadline}
            onOpenPremium={() => setIsPremiumModalOpen(true)}
            unlockedPaidWorlds={unlockedPaidWorlds}
            onUnlockPaidWorld={handleUnlockPaidWorld}
            onDeleteWorld={handleDeleteWorld}
            onOpenServerBrowser={(w) => setServerBrowserWorld(w)}
            onOpenStockMarket={() => setIsStockModalOpen(true)}
            onOpenCreateAd={() => setIsCreateAdModalOpen(true)}
            onOpenVideoAd={(ad) => {
              setSelectedVideoAd(ad);
              setPendingPlayWorld(null);
              setIsVideoAdOpen(true);
            }}
            onOpenQuests={() => setIsQuestsModalOpen(true)}
            readyQuestsCount={readyQuestsCount}
            onOpenGalacticGroups={() => setIsGroupsModalOpen(true)}
            groupsCount={galacticGroups.length}
            eventHubActive={eventHubSchedule.isLive}
            eventExpiresAt={eventHubSchedule.expiresAt}
            nextEventAt={eventHubSchedule.nextEventAt}
            onUnlockEventEarlyAccess={handleUnlockEventEarlyAccess}
            customAds={customAds}
            loginStreak={loginStreakData.currentStreak}
            bestLoginStreak={loginStreakData.bestStreak}
            claimedStreakDays={claimedStreakDays}
            onClaimStreakMilestone={handleClaimStreakMilestone}
            onOpenSpinWheel={() => setIsSpinWheelOpen(true)}
            recentWorldIds={recentWorldIds}
          />
        )}

        {/* Avatar Shop & Marketplace View */}
        {currentTab === 'avatar' && (
          <AvatarShopView
            avatarConfig={avatarConfig}
            onUpdateAvatar={setAvatarConfig}
            bloxCoins={playerStats.bloxCoins}
            onDeductCoins={(amt) => setPlayerStats((s) => ({ ...s, bloxCoins: Math.max(0, s.bloxCoins - amt) }))}
            onAddCoins={(amt) => setPlayerStats((s) => ({ ...s, bloxCoins: s.bloxCoins + amt }))}
            ownedItemIds={ownedItemIds}
            onAddOwnedItem={handleAddOwnedItem}
            onRemoveOwnedItem={handleRemoveOwnedItem}
            ownedPasses={ownedPasses}
            isDarkMode={isDarkMode}
            currentTier={currentTier}
            marketListings={marketListings}
            marketLastDropAt={marketLastDropAt}
            onAddMarketListing={handleAddMarketListing}
            onUpdateMarketListings={handleUpdateMarketListings}
          />
        )}

        {/* Studio Management Tab */}
        {currentTab === 'studio' && (
          <div 
            className="w-full h-full flex flex-col items-center justify-center p-8 text-center space-y-6 bg-transparent"
          >
            <div className="w-20 h-20 rounded-3xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-4xl shadow-xl shadow-amber-500/10">
              🛠️
            </div>
            <div className="max-w-md space-y-2">
              <h2 className="text-2xl font-black">NovaBlox World Studio</h2>
              <p className="text-sm text-slate-400">
                Create your own obbies, arenas, forges, and sandboxes! Only your own worlds can be edited in Studio.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 justify-center">
              <button
                onClick={() => {
                  soundEngine.playBlockPlace();
                  const newCustomWorld: GameWorld = {
                    id: `world_${Date.now()}`,
                    title: 'My Custom Sandbox',
                    category: 'Sandbox',
                    description: 'A brand new custom world created in NovaBlox Studio!',
                    author: avatarConfig.name,
                    isCustom: true,
                    thumbnailBg: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
                    badge: 'Custom Map',
                    likes: 0,
                    rating: 100,
                    playingCount: 1,
                    tags: ['Custom', 'Sandbox', 'Creator'],
                    gravity: 24,
                    skyColor: '#0ea5e9',
                    horizonColor: '#bae6fd',
                    groundColor: '#0284c7',
                    spawnPoint: [0, 1.2, 0],
                    difficulty: 'Casual',
                    objects: [
                      {
                        id: 'spawn_platform',
                        type: 'block',
                        name: 'Spawn Platform',
                        position: [0, 0, 0],
                        size: [14, 1, 14],
                        color: '#3b82f6',
                        material: 'plastic',
                        isSolid: true,
                      },
                    ],
                  };
                  setWorlds((prev) => [newCustomWorld, ...prev]);
                  setAutoNewsItems(
                    recordWorldUpdateNews({
                      world: newCustomWorld,
                      action: 'created',
                      authorName: avatarConfig.name,
                    })
                  );
                  handleEditInStudio(newCustomWorld);
                }}
                className="px-6 py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm shadow-xl transition-all active:scale-95 cursor-pointer"
              >
                + Create Blank Map
              </button>

              {isUserOwnedWorld(currentWorld) ? (
                <button
                  onClick={() => handleEditInStudio(currentWorld)}
                  className={`px-6 py-3 rounded-2xl font-bold text-sm border transition-all active:scale-95 cursor-pointer ${
                    isDarkMode 
                      ? 'bg-slate-800 hover:bg-slate-700 text-white border-slate-700' 
                      : 'bg-white hover:bg-slate-200 text-slate-900 border-slate-300'
                  }`}
                >
                  Edit My World ({currentWorld.title})
                </button>
              ) : (
                <button
                  onClick={() => {
                    soundEngine.playBlockPlace();
                    const remix: GameWorld = {
                      ...currentWorld,
                      id: `remix_${Date.now()}`,
                      title: `${currentWorld.title} (My Remix)`,
                      author: avatarConfig.name,
                      isCustom: true,
                      badge: 'My Remix',
                      objects: currentWorld.objects.map((o) => ({ ...o })),
                    };
                    setWorlds((prev) => [remix, ...prev]);
                    setAutoNewsItems(
                      recordWorldUpdateNews({
                        world: remix,
                        action: 'remixed',
                        authorName: avatarConfig.name,
                      })
                    );
                    handleEditInStudio(remix);
                  }}
                  className={`px-6 py-3 rounded-2xl font-bold text-sm border transition-all active:scale-95 cursor-pointer ${
                    isDarkMode 
                      ? 'bg-slate-800 hover:bg-slate-700 text-cyan-300 border-cyan-500/40' 
                      : 'bg-white hover:bg-slate-200 text-blue-700 border-blue-300'
                  }`}
                >
                  + Remix &ldquo;{currentWorld.title}&rdquo; as My World
                </button>
              )}
            </div>
          </div>
        )}

        {/* In-Game 3D Play / Studio Workspace */}
        {currentTab === 'play' && (
          <div className="relative w-full h-full flex overflow-hidden">
            <div className="flex-1 min-w-0 min-h-0 relative w-full h-full">
              <GameScene
                world={currentWorld}
                avatarConfig={avatarConfig}
                playerStats={playerStats}
                onUpdateStats={(p) => setPlayerStats((s) => ({ ...s, ...p }))}
                isStudioMode={isStudioMode}
                selectedObjectId={selectedObjectId}
                onSelectObject={setSelectedObjectId}
                onWorldObjectsChange={(objs) => {
                  handleUpdateWorld({ ...currentWorld, objects: objs });
                }}
                settings={settings}
                onToggleShiftLock={() =>
                  setSettings((prev) => ({ ...prev, shiftLock: !prev.shiftLock }))
                }
                onAddKillFeed={handleAddKillFeed}
                virtualInputRef={virtualInputRef}
                isMobile={isMobile}
                skipStageTrigger={skipStageCounter}
                respawnTrigger={respawnTrigger}
                serverType={activeServerType}
                onQuestProgress={handleQuestProgress}
                onTelemetryUpdate={(pos, yaw, botPositions) => {
                  telemetryRef.current = { pos, yaw, botPositions };
                }}
              />

              {/* In-Game HUD */}
              <InGameHUD
                world={currentWorld}
                stats={playerStats}
                onUpdateStats={(p) => setPlayerStats((s) => ({ ...s, ...p }))}
                bots={friends.slice(0, 3).map((f, i) => ({
                  id: f.id,
                  name: f.name,
                  avatar: f.avatar,
                  position: [(i - 1) * 3, 1.2, -10 + i * 5] as [number, number, number],
                  velocity: [0, 0, 0] as [number, number, number],
                  targetPos: [(i - 1) * 3, 1.2, -20] as [number, number, number],
                  health: 100,
                  score: 350 + i * 100,
                  kills: i + 1,
                  tier: f.tier || 'standard',
                }))}
                onTriggerEmote={handleTriggerEmote}
                onRespawn={handleRespawn}
                isStudioMode={isStudioMode}
                onToggleStudioMode={() => {
                  if (!isUserOwnedWorld(currentWorld)) {
                    soundEngine.playOof();
                    setBillingReminderToast('🔒 Studio Edit is locked on official games! Create or Remix a map in Studio.');
                    return;
                  }
                  setIsStudioMode(!isStudioMode);
                }}
                onExitGame={() => setCurrentTab('discover')}
                onToggleChat={() => {
                  setIsChatOpen(!isChatOpen);
                  setUnreadChatCount(0);
                }}
                isChatOpen={isChatOpen}
                unreadChatCount={unreadChatCount}
                settings={settings}
                onUpdateSettings={(s) => setSettings((prev) => ({ ...prev, ...s }))}
                killFeed={killFeed}
                onSkipStage={handleSkipStage}
                avatarName={avatarConfig.name}
                avatarConfig={avatarConfig}
                currentTier={currentTier}
                onOpenQuests={() => setIsQuestsModalOpen(true)}
                activeQuestsCount={readyQuestsCount}
                onOpenExchange={() => setIsExchangeModalOpen(true)}
                isMobile={isMobile}
                virtualInputRef={virtualInputRef}
                telemetryRef={telemetryRef}
              />

              {/* Chat Overlay */}
              <ChatOverlay
                messages={chatMessages}
                onSendMessage={handleSendMessage}
                isOpen={isChatOpen}
                onClose={() => setIsChatOpen(false)}
                currentUserName={avatarConfig.name}
                currentUserAvatar={avatarConfig}
                currentTier={currentTier}
                friends={friends}
              />
            </div>

            {/* Studio Side Inspector */}
            {isStudioMode && isUserOwnedWorld(currentWorld) && (
              <StudioView
                world={currentWorld}
                onUpdateWorld={handleUpdateWorld}
                selectedObjectId={selectedObjectId}
                onSelectObject={setSelectedObjectId}
                onTestPlay={() => setIsStudioMode(false)}
              />
            )}
          </div>
        )}

        {/* Global Daily B$ Leaderboard Tab */}
        {currentTab === 'leaderboard' && (
          <LeaderboardView
            dailyEarnedB={
              dailyEarnedState.dateKey === getLeaderboardDateKey()
                ? dailyEarnedState.earnedToday
                : 0
            }
            avatarConfig={avatarConfig}
            currentTier={currentTier}
            isDarkMode={isDarkMode}
            onSyncEarnedFromCloud={(cloudEarned) => {
              const todayKey = getLeaderboardDateKey();
              const next = { dateKey: todayKey, earnedToday: cloudEarned };
              saveLocalDailyEarned(next);
              setDailyEarnedState(next);
            }}
          />
        )}
      </main>

      {/* Friends Modal */}
      <FriendsModal
        isOpen={isFriendsModalOpen}
        onClose={() => setIsFriendsModalOpen(false)}
        friends={friends}
        onAddFriend={handleAddFriend}
        onAcceptRequest={() => {}}
        onJoinGame={handleJoinFriendGame}
        isDarkMode={isDarkMode}
        reporterName={avatarConfig.name}
        currentAvatarConfig={avatarConfig}
        currentTier={currentTier}
        onOpenBadges={() => setIsBadgesModalOpen(true)}
      />

      {/* Profile Badges Trophy Case Modal */}
      <BadgesModal
        isOpen={isBadgesModalOpen}
        onClose={() => setIsBadgesModalOpen(false)}
        avatarConfig={avatarConfig}
        currentTier={currentTier}
        snapshot={{
          bloxCoins: playerStats.bloxCoins,
          score: playerStats.score,
          checkpointsPassed: playerStats.checkpointsPassed,
          kills: playerStats.kills,
          ownedItemsCount: ownedItemIds.length,
          friendsCount: friends.length,
          customWorldsCount: worlds.filter((w) => w.isCustom).length,
          tier: currentTier,
          hasPlayedWorld: currentTab === 'play',
        }}
        totalPlaySeconds={totalPlaySeconds}
        sessionSeconds={sessionSeconds}
        loginStreak={loginStreakData.currentStreak}
        bestLoginStreak={loginStreakData.bestStreak}
        isDarkMode={isDarkMode}
        onGoToAvatarShop={() => setCurrentTab('avatar')}
        onOpenExchange={() => setIsExchangeModalOpen(true)}
      />

      {/* PTS <-> B$ (1 PTS = 0.5 B$) Currency Exchange Modal */}
      <PointsExchangeModal
        isOpen={isExchangeModalOpen}
        onClose={() => setIsExchangeModalOpen(false)}
        score={playerStats.score}
        bloxCoins={playerStats.bloxCoins}
        onExchange={handleExchangePtsToCoins}
        isDarkMode={isDarkMode}
      />

      {/* NovaBlox Dual Tier VIP Modal (Premium & Supreme) */}
      <PremiumModal
        isOpen={isPremiumModalOpen}
        onClose={() => setIsPremiumModalOpen(false)}
        currentTier={currentTier}
        onSelectTier={handleSelectTier}
        bloxCoins={playerStats.bloxCoins}
        isDarkMode={isDarkMode}
        nextBillingAt={nextBillingAt}
      />

      {/* NovaBlox News Gazette Modal */}
      <NewsModal
        isOpen={isNewsModalOpen}
        onClose={() => setIsNewsModalOpen(false)}
        tier={currentTier}
        onOpenPremium={() => {
          setIsNewsModalOpen(false);
          setIsPremiumModalOpen(true);
        }}
        isDarkMode={isDarkMode}
        autoNewsItems={autoNewsItems}
      />

      {/* NovaBlox TV (Live Streams & Reaction Videos — Premium & Supreme Only, 1 new video every 5h) */}
      <NovaBloxTvModal
        isOpen={isTvModalOpen}
        onClose={() => setIsTvModalOpen(false)}
        currentTier={currentTier}
        worlds={worlds}
        avatarConfig={avatarConfig}
        isDarkMode={isDarkMode}
        onOpenPremium={() => {
          setIsTvModalOpen(false);
          setIsPremiumModalOpen(true);
        }}
        onPlayWorld={handlePlayWorld}
      />

      {/* Ban & Moderation Modal (10-min chat swear ban, 200 B$ fine, 20% appeal chance) */}
      <BanModal
        banState={banState}
        bloxCoins={playerStats.bloxCoins}
        onPayFine={handlePayBanFine}
        onAppeal={handleAppealBan}
        onUnban={() => {
          setBanState((prev) => ({ ...prev, isBanned: false }));
          localStorage.removeItem('novablox_ban_state');
        }}
        isDarkMode={isDarkMode}
      />

      {/* Currency Gifting Modal (max 50 B$, 15-min cooldown) */}
      <CurrencyGiftModal
        isOpen={isGiftModalOpen}
        onClose={() => setIsGiftModalOpen(false)}
        bloxCoins={playerStats.bloxCoins}
        lastSentAt={lastGiftSentAt}
        onSendCoins={(recipient, amount) => {
          setPlayerStats((prev) => ({ ...prev, bloxCoins: prev.bloxCoins - amount }));
          setLastGiftSentAt(Date.now());
        }}
        recipients={friends.map((f) => f.name)}
        isDarkMode={isDarkMode}
      />

      {/* NovaTunes Music Subscription Modal (200 B$/hr, Free for Supreme while active) */}
      <MusicSubscriptionModal
        isOpen={isMusicModalOpen}
        onClose={() => setIsMusicModalOpen(false)}
        subscription={musicSubscription}
        tier={currentTier}
        bloxCoins={playerStats.bloxCoins}
        onSubscribe={(cost, durationMs) => {
          setPlayerStats((prev) => ({ ...prev, bloxCoins: prev.bloxCoins - cost }));
          const newSub: MusicSubscriptionState = {
            isActive: true,
            expiresAt: Date.now() + durationMs,
            costPerHour: 200,
            currentTrackId: musicSubscription.currentTrackId || 'blox_2012',
          };
          setMusicSubscription(newSub);
          localStorage.setItem('novablox_music_sub', JSON.stringify(newSub));
          soundEngine.playTrack(newSub.currentTrackId);
          soundEngine.playCheckpoint();
          confetti({ particleCount: 60 });
        }}
        onSelectTrack={(trackId) => {
          setMusicSubscription((prev) => ({ ...prev, currentTrackId: trackId }));
          soundEngine.setTrack(trackId);
          soundEngine.playTrack(trackId);
        }}
        isDarkMode={isDarkMode}
      />

      {/* 6 Daily Quests Modal (10 - 150 B$ Rewards) */}
      <TimedQuestsModal
        isOpen={isQuestsModalOpen}
        onClose={() => setIsQuestsModalOpen(false)}
        quests={dailyQuests}
        onClaimQuest={handleClaimQuest}
        bloxCoins={playerStats.bloxCoins}
        isDarkMode={isDarkMode}
      />

      {/* Galactic Groups Modal (100 B$ to found) */}
      <GalacticGroupsModal
        isOpen={isGroupsModalOpen}
        onClose={() => setIsGroupsModalOpen(false)}
        groups={galacticGroups}
        bloxCoins={playerStats.bloxCoins}
        playerName={avatarConfig.name}
        onCreateGroup={(group, cost) => {
          setPlayerStats((prev) => ({ ...prev, bloxCoins: Math.max(0, prev.bloxCoins - cost) }));
          setGalacticGroups((prev) => {
            const next = [group, ...prev];
            localStorage.setItem('novablox_galactic_groups', JSON.stringify(next));
            return next;
          });
        }}
        onToggleJoinGroup={(groupId) => {
          soundEngine.playClick();
          setGalacticGroups((prev) => {
            const next = prev.map((g) =>
              g.id === groupId
                ? { ...g, isJoined: !g.isJoined, memberCount: g.isJoined ? Math.max(1, g.memberCount - 1) : g.memberCount + 1 }
                : g
            );
            localStorage.setItem('novablox_galactic_groups', JSON.stringify(next));
            return next;
          });
        }}
        onUpdateShout={(groupId, shout) => {
          soundEngine.playClick();
          setGalacticGroups((prev) => {
            const next = prev.map((g) => (g.id === groupId ? { ...g, shout } : g));
            localStorage.setItem('novablox_galactic_groups', JSON.stringify(next));
            return next;
          });
        }}
        isDarkMode={isDarkMode}
      />

      {/* Promote Game / Make Random Ad Modal (200 B$/hr) */}
      <CreateAdModal
        isOpen={isCreateAdModalOpen}
        onClose={() => setIsCreateAdModalOpen(false)}
        bloxCoins={playerStats.bloxCoins}
        onPublishAd={(ad) => {
          const now = Date.now();
          const timedAd: BloxAd = {
            ...ad,
            createdAt: ad.createdAt ?? now,
            expiresAt: ad.expiresAt ?? now + SPONSORED_AD_DURATION_MS,
          };
          setPlayerStats((prev) => ({ ...prev, bloxCoins: Math.max(0, prev.bloxCoins - 200) }));
          setCustomAds((prev) => {
            const { active } = pruneExpiredCustomAds(prev, now);
            const next = [timedAd, ...active];
            try {
              localStorage.setItem('novablox_custom_ads', JSON.stringify(next));
            } catch {
              // Ignore storage errors
            }
            return next;
          });
        }}
        isDarkMode={isDarkMode}
        worlds={worlds}
        playerName={avatarConfig.name}
      />

      {/* BloxStock Game Stock Market Modal */}
      <BloxStockModal
        isOpen={isStockModalOpen}
        onClose={() => setIsStockModalOpen(false)}
        bloxCoins={playerStats.bloxCoins}
        onUpdateCoins={(newCoins) => setPlayerStats((prev) => ({ ...prev, bloxCoins: newCoins }))}
        currentTier={currentTier}
        onOpenPremium={() => {
          setIsStockModalOpen(false);
          setIsPremiumModalOpen(true);
        }}
        isDarkMode={isDarkMode}
      />

      {/* Server Browser Modal */}
      <ServerBrowserModal
        isOpen={serverBrowserWorld !== null}
        onClose={() => setServerBrowserWorld(null)}
        world={serverBrowserWorld}
        currentTier={currentTier}
        bloxCoins={playerStats.bloxCoins}
        onJoinServer={(w, server: GameServer) => {
          if (server.entryCost > 0) {
            setPlayerStats((prev) => ({ ...prev, bloxCoins: Math.max(0, prev.bloxCoins - server.entryCost) }));
          }
          handlePlayWorld(w, server.serverType);
        }}
        onOpenPremium={() => {
          setServerBrowserWorld(null);
          setIsPremiumModalOpen(true);
        }}
        isDarkMode={isDarkMode}
      />

      {/* Daily Lucky Spin Wheel Modal */}
      <SpinWheelModal
        isOpen={isSpinWheelOpen}
        onClose={() => setIsSpinWheelOpen(false)}
        bloxCoins={playerStats.bloxCoins}
        onGrantReward={(coinsDelta, ptsDelta) => {
          setPlayerStats((prev) => ({
            ...prev,
            bloxCoins: Math.max(0, prev.bloxCoins + coinsDelta),
            score: Math.max(0, prev.score + ptsDelta),
          }));
        }}
        isDarkMode={isDarkMode}
      />

      {/* Skippable Video Ad Modal (20s commercial, NEVER IN A GAME, Non-Premium only) */}
      <VideoAdModal
        isOpen={isVideoAdOpen}
        onComplete={() => {
          setIsVideoAdOpen(false);
          setSelectedVideoAd(null);
          if (pendingPlayWorld) {
            launchWorldImmediately(pendingPlayWorld);
            setPendingPlayWorld(null);
          }
        }}
        onOpenPremium={() => {
          setIsVideoAdOpen(false);
          setSelectedVideoAd(null);
          setIsPremiumModalOpen(true);
        }}
        isDarkMode={isDarkMode}
        customAds={customAds}
        selectedAd={selectedVideoAd}
      />
    </div>
  );
}
