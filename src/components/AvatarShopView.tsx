/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import confetti from 'canvas-confetti';
import { 
  Sparkles, 
  RotateCw, 
  Check, 
  Palette, 
  Smile, 
  HardHat, 
  ShieldAlert, 
  Flame, 
  Music,
  Coins,
  Crown,
  AlertCircle,
  Pause,
  Play,
  ShoppingBag,
  Gavel,
  Trash2,
  Tag,
  Clock,
  User,
  Gem,
  Zap,
  Backpack,
  Hourglass,
  Ticket,
  Award,
  Lock
} from 'lucide-react';
import { 
  AvatarConfig, 
  AvatarFace, 
  AvatarHat, 
  AvatarBackItem, 
  AvatarAura, 
  AvatarEmote,
  MembershipTier,
  MarketListing,
  AvatarProfileStyle,
  LimitedUgcItem
} from '../types/game';
import { buildProceduralAvatar } from '../engine/avatarBuilder';
import { soundEngine } from '../audio/soundEngine';
import { generateAvatarPortraitUrl } from '../utils/avatarPortrait';
import {
  getTodaysLimitedUgc,
  getOwnedLimitedMeta,
  saveOwnedLimitedMeta,
  getMsUntilMidnight,
  formatCountdownMs,
  LIMITED_UGC_POOL,
  getTodayDateString,
} from '../utils/limitedUgc';
import { ALL_GAME_PASSES } from '../engine/worldPresets';
import { PROFILE_BADGES } from '../utils/profileBadges';
import { MARKET_DROP_INTERVAL_MS } from '../utils/communityMarket';

interface AvatarShopViewProps {
  avatarConfig: AvatarConfig;
  onUpdateAvatar: (config: AvatarConfig) => void;
  bloxCoins: number;
  onDeductCoins: (amount: number) => void;
  onAddCoins: (amount: number) => void;
  ownedItemIds: string[];
  ownedPasses?: string[];
  onAddOwnedItem: (id: string) => void;
  onRemoveOwnedItem: (id: string) => void;
  isDarkMode: boolean;
  currentTier: MembershipTier;
  marketListings: MarketListing[];
  marketLastDropAt?: number;
  onAddMarketListing: (listing: MarketListing) => void;
  onUpdateMarketListings?: (listings: MarketListing[]) => void;
}

export const AvatarShopView: React.FC<AvatarShopViewProps> = ({
  avatarConfig,
  onUpdateAvatar,
  bloxCoins,
  onDeductCoins,
  onAddCoins,
  ownedItemIds,
  ownedPasses = [],
  onAddOwnedItem,
  onRemoveOwnedItem,
  isDarkMode,
  currentTier,
  marketListings,
  marketLastDropAt = Date.now(),
  onAddMarketListing,
  onUpdateMarketListings,
}) => {
  const previewMountRef = useRef<HTMLDivElement>(null);
  const [activeTab, setActiveTab] = useState<'inventory' | 'limited' | 'hats' | 'back' | 'faces' | 'colors' | 'auras' | 'emotes' | 'market' | 'pfp'>('hats');
  const [inventoryFilter, setInventoryFilter] = useState<'all' | 'hat' | 'backItem' | 'face' | 'aura' | 'limited' | 'passes'>('all');
  const [notEnoughCoinsNotice, setNotEnoughCoinsNotice] = useState<string | null>(null);
  const [isAutoRotate, setIsAutoRotate] = useState<boolean>(true);
  const isAutoRotateRef = useRef<boolean>(true);
  isAutoRotateRef.current = isAutoRotate;

  // Daily Limited UGC live date & countdown to midnight rotation
  const [todayKey, setTodayKey] = useState<string>(() => getTodayDateString());
  const [limitedMsLeft, setLimitedMsLeft] = useState<number>(() => getMsUntilMidnight());
  const [ownedLimitedMeta, setOwnedLimitedMeta] = useState<Record<string, LimitedUgcItem>>(() => getOwnedLimitedMeta());
  const todaysLimitedUgc = getTodaysLimitedUgc(todayKey);

  // Flash Discount (Temporary timed discount on random items)
  const [flashDiscountItemIds, setFlashDiscountItemIds] = useState<string[]>(['valkyrie_helm', 'cyber_wings', 'gamer_visor']);
  const [flashTimeLeft, setFlashTimeLeft] = useState<number>(340); // 5m 40s remaining

  // Market Listing State
  const [marketActionType, setMarketActionType] = useState<'sale' | 'auction'>('sale');
  const [selectedItemToSell, setSelectedItemToSell] = useState<string>('');
  const [customAuctionStartPrice, setCustomAuctionStartPrice] = useState<number>(50);
  const [marketStatusNotice, setMarketStatusNotice] = useState<string | null>(null);
  const [lastSaleTime, setLastSaleTime] = useState<number>(0);
  const [lastAuctionTime, setLastAuctionTime] = useState<number>(0);
  const [marketNow, setMarketNow] = useState<number>(() => Date.now());

  const [trialConfig, setTrialConfig] = useState<Partial<AvatarConfig> | null>(null);
  const activeAvatar = trialConfig ? { ...avatarConfig, ...trialConfig } : avatarConfig;

  const liveConfigRef = useRef(activeAvatar);
  liveConfigRef.current = activeAvatar;

  // Flash discount + Limited UGC midnight rotation + 6-min Market Drop countdown
  useEffect(() => {
    const timer = setInterval(() => {
      setMarketNow(Date.now());
      setLimitedMsLeft(getMsUntilMidnight());
      const currentKey = getTodayDateString();
      if (currentKey !== todayKey) {
        setTodayKey(currentKey);
      }
      setFlashTimeLeft((prev) => {
        if (prev <= 1) {
          setFlashDiscountItemIds(['dominus_hood', 'star_cape', 'hacker_skull']);
          return 600;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [todayKey]);

  const formatFlashTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  // Preset Palettes
  const skinColors = [
    { label: 'Classic Yellow', hex: '#fde047' },
    { label: 'Peach', hex: '#fed7aa' },
    { label: 'Warm Tan', hex: '#d97706' },
    { label: 'Espresso', hex: '#78350f' },
    { label: 'Alien Cyan', hex: '#06b6d4' },
    { label: 'Ghost White', hex: '#f8fafc' },
    { label: 'Cyber Purple', hex: '#a855f7' },
  ];

  const clothingColors = [
    '#ef4444', '#f97316', '#f59e0b', '#10b981', '#06b6d4', 
    '#3b82f6', '#6366f1', '#a855f7', '#ec4899', '#0f172a', 
    '#475569', '#f8fafc'
  ];

  // Faces Catalog (Classic + Modern High-Tech + Supreme)
  const faces: { id: AvatarFace; name: string; tag: string; price: number; tierReq?: MembershipTier }[] = [
    { id: 'smile', name: 'Classic Blox Smile', tag: 'Default', price: 0 },
    { id: 'cool_shades', name: 'Neon 80s Shades', tag: 'Popular', price: 60 },
    { id: 'anime_eyes', name: 'Sparkle Anime Eyes', tag: 'Cute', price: 75 },
    { id: 'blush_joy', name: 'Joyful Anime Blush', tag: 'Cute', price: 90 },
    { id: 'giga_smile', name: 'Chiseled Chad Grin', tag: 'Legendary', price: 100 },
    { id: 'gamer_visor', name: 'Cyber HUD Visor', tag: 'Flash Sale', price: 110 },
    { id: 'vampire_fangs', name: 'Vampire Fangs & Crimson', tag: 'Edgy', price: 120 },
    { id: 'hacker_skull', name: 'Digital Matrix Skull', tag: 'Edgy', price: 130 },
    { id: 'cyborg_eye', name: 'Cyborg Laser Optic', tag: 'Sci-Fi', price: 140 },
    { id: 'supreme_glow', name: 'Supreme Golden Radiance', tag: 'VIP Glow', price: 150, tierReq: 'supreme' },
  ];

  // Hats Catalog including UGC & Free Membership items
  const hats: { id: AvatarHat; name: string; tag: string; price: number; tierReq?: MembershipTier; isEventUgc?: boolean }[] = [
    { id: 'none', name: 'No Hat', tag: 'Default', price: 0 },
    { id: 'ninja_headband', name: 'Red Shinobi Headband', tag: 'Action', price: 50 },
    { id: 'cat_ears', name: 'Neko Cat Ears', tag: 'Kawaii', price: 80 },
    { id: 'neon_tophat', name: 'Dapper Neon Tophat', tag: 'Cyber', price: 120 },
    { id: 'astro_helmet', name: 'Deep Space Helmet', tag: 'Epic', price: 150 },
    { id: 'golden_crown', name: 'Emperor Royal Crown', tag: 'VIP', price: 200 },
    { id: 'valkyrie_helm', name: 'Golden Valkyrie Helm', tag: 'Flash Sale', price: 350 },
    { id: 'dominus_hood', name: 'Void Dominus Hood', tag: 'Mythic', price: 450 },
    // Free UGC Perks
    { id: 'ugc_valkyrie_light', name: 'Silver-Gold Valkyrie [UGC]', tag: 'Free Premium', price: 0, tierReq: 'premium' },
    { id: 'ugc_cosmic_halo', name: 'Luminescent Cosmic Halo [UGC]', tag: 'Free Premium', price: 0, tierReq: 'premium' },
    { id: 'ugc_golden_dominus_supreme', name: 'Gold Dominus Supreme [UGC]', tag: 'Free Supreme', price: 0, tierReq: 'supreme' },
    { id: 'ugc_celestial_crown', name: 'Celestial Crown [UGC]', tag: 'Free Supreme', price: 0, tierReq: 'supreme' },
  ];

  // Back Items Catalog including UGC
  const backItems: { id: AvatarBackItem; name: string; tag: string; price: number; tierReq?: MembershipTier; isEventUgc?: boolean }[] = [
    { id: 'none', name: 'None', tag: 'Default', price: 0 },
    { id: 'star_cape', name: 'Royal Starlight Cape', tag: 'VIP', price: 90 },
    { id: 'neon_guitar', name: 'Heavy Metal Neon Axe', tag: 'Rockstar', price: 140 },
    { id: 'katana_scabbard', name: 'Dual Shadow Katana', tag: 'Ninja', price: 160 },
    { id: 'rocket_jetpack', name: 'Twin Turbofan Jetpack', tag: 'High-Tech', price: 220 },
    { id: 'cyber_wings', name: 'Holographic Cyber Wings', tag: 'Flash Sale', price: 300 },
    // Free UGC Perks
    { id: 'ugc_supreme_dragon_wings', name: 'Supreme Dragon Wings [UGC]', tag: 'Free Supreme', price: 0, tierReq: 'supreme' },
    // Event Quest UGC
    { id: 'ugc_galaxy_star_cape', name: 'Nova Galaxy Star Cape [UGC]', tag: 'Event Exclusive', price: 0, isEventUgc: true },
  ];

  // Auras Catalog
  const auras: { id: AvatarAura; name: string; tag: string; price: number; tierReq?: MembershipTier }[] = [
    { id: 'none', name: 'No Aura', tag: 'Default', price: 0 },
    { id: 'sparkles', name: 'Golden Fairy Sparkles', tag: 'Glow', price: 120 },
    { id: 'neon_matrix', name: 'Cyber Matrix Stream', tag: 'Hacker', price: 180 },
    { id: 'rainbow_trail', name: 'Rainbow Stardust', tag: 'Vibrant', price: 190 },
    { id: 'fire', name: 'Inferno Fire Embers', tag: 'Hot', price: 200 },
    { id: 'cosmic_void', name: 'Cosmic Dark Matter', tag: 'Mystic', price: 250 },
    { id: 'supreme_prismatic', name: 'Supreme Prismatic Aura', tag: 'Supreme VIP', price: 0, tierReq: 'supreme' },
  ];

  // Emotes (Free with game)
  const emotes: { id: AvatarEmote; name: string; icon: string }[] = [
    { id: 'idle', name: 'Idle Stance', icon: '🧍' },
    { id: 'dance_default', name: 'Blox Default Dance', icon: '🕺' },
    { id: 'dance_floss', name: 'The Floss', icon: '💃' },
    { id: 'wave', name: 'Friendly Wave', icon: '👋' },
    { id: 'cheer', name: 'Double Pump Cheer', icon: '🙌' },
    { id: 'backflip', name: 'Ninja Backflip', icon: '🤸' },
  ];

  // Price calculations with Flash Discounts and VIP discount
  const getEffectivePrice = (itemId: string, basePrice: number) => {
    if (basePrice === 0) return 0;
    let price = basePrice;

    // Temporary flash discount: 35% off
    if (flashDiscountItemIds.includes(itemId)) {
      price = Math.round(price * 0.65);
    }

    // Tier discounts
    if (currentTier === 'supreme') {
      price = Math.round(price * 0.70); // 30% off
    } else if (currentTier === 'premium') {
      price = Math.round(price * 0.75); // 25% off
    }

    return price;
  };

  // Check if item requires membership tier
  const isTierLocked = (tierReq?: MembershipTier) => {
    if (!tierReq) return false;
    if (tierReq === 'premium' && (currentTier === 'premium' || currentTier === 'supreme')) return false;
    if (tierReq === 'supreme' && currentTier === 'supreme') return false;
    return true;
  };

  // Buy or Equip Item
  const handleBuyOrEquip = (
    itemId: string, 
    category: 'hat' | 'backItem' | 'face' | 'aura', 
    price: number,
    tierReq?: MembershipTier,
    isEventUgc?: boolean
  ) => {
    // Check tier lock
    if (isTierLocked(tierReq)) {
      soundEngine.playOof();
      setNotEnoughCoinsNotice(`Requires active ${tierReq?.toUpperCase() || 'VIP'} membership! Upgrade in the VIP menu.`);
      setTimeout(() => setNotEnoughCoinsNotice(null), 4000);
      return;
    }

    // Check event UGC lock
    if (isEventUgc && !ownedItemIds.includes(itemId)) {
      soundEngine.playOof();
      setNotEnoughCoinsNotice('This is an Event UGC item! Complete quests in the 10-Minute Event Hub to unlock it.');
      setTimeout(() => setNotEnoughCoinsNotice(null), 4000);
      return;
    }

    const finalPrice = getEffectivePrice(itemId, price);
    const isOwned = finalPrice === 0 || ownedItemIds.includes(itemId);

    if (isOwned) {
      soundEngine.playBlockPlace();
      onUpdateAvatar({
        ...avatarConfig,
        [category]: itemId,
      });
      return;
    }

    // Need to purchase
    if (bloxCoins < finalPrice) {
      soundEngine.playOof();
      setNotEnoughCoinsNotice(
        `Not enough B$! You need ${finalPrice} B$ (You have ${bloxCoins} B$). Claim your Daily Login Bonus or complete Daily Quests!`
      );
      setTimeout(() => setNotEnoughCoinsNotice(null), 4000);
      return;
    }

    // Deduct coins & unlock
    soundEngine.playCoin();
    onDeductCoins(finalPrice);
    onAddOwnedItem(itemId);
    onUpdateAvatar({
      ...avatarConfig,
      [category]: itemId,
    });

    confetti({
      particleCount: 70,
      spread: 60,
      origin: { y: 0.6 },
    });
  };

  const handleBuyOrEquipLimited = (item: LimitedUgcItem) => {
    const isOwned = ownedItemIds.includes(item.id) || Boolean(ownedLimitedMeta[item.id]);
    const finalPrice = getEffectivePrice(item.id, item.price);

    if (isOwned) {
      soundEngine.playBlockPlace();
      setTrialConfig((prev) => (prev ? { ...prev, [item.category]: undefined } : null));
      onUpdateAvatar({
        ...avatarConfig,
        [item.category]: item.id,
      });
      return;
    }

    if (bloxCoins < finalPrice) {
      soundEngine.playOof();
      setNotEnoughCoinsNotice(
        `Not enough B$ for Limited UGC! Need ${finalPrice} B$ (You have ${bloxCoins} B$). Complete Daily Quests or claim your Daily Bonus!`
      );
      setTimeout(() => setNotEnoughCoinsNotice(null), 4000);
      return;
    }

    soundEngine.playCoin();
    onDeductCoins(finalPrice);
    onAddOwnedItem(item.id);
    saveOwnedLimitedMeta(item);
    setOwnedLimitedMeta(getOwnedLimitedMeta());
    setTrialConfig((prev) => (prev ? { ...prev, [item.category]: undefined } : null));
    onUpdateAvatar({
      ...avatarConfig,
      [item.category]: item.id,
    });
    confetti({ particleCount: 90, spread: 75, origin: { y: 0.6 } });
  };

  const handleTryOn = (category: 'hat' | 'backItem' | 'face' | 'aura', itemId: string) => {
    soundEngine.playBlockPlace();
    setTrialConfig((prev) => ({
      ...(prev || {}),
      [category]: itemId,
    }));
  };

  // Find item details (including Limited UGC)
  const getItemMetadata = (itemId: string) => {
    const limitedMatch = LIMITED_UGC_POOL.find((l) => l.id === itemId);
    if (limitedMatch) {
      return {
        id: limitedMatch.id,
        name: limitedMatch.name,
        tag: limitedMatch.rarity,
        price: limitedMatch.price,
        isEventUgc: false,
        type: (limitedMatch.category === 'backItem' ? 'back' : limitedMatch.category) as 'hat' | 'back' | 'face' | 'aura',
      };
    }

    const allItems: { 
      id: string; 
      name: string; 
      tag: string; 
      price: number; 
      tierReq?: MembershipTier; 
      isEventUgc?: boolean; 
      type: 'hat' | 'back' | 'face' | 'aura';
    }[] = [
      ...hats.map(h => ({ ...h, type: 'hat' as const })),
      ...backItems.map(b => ({ ...b, type: 'back' as const })),
      ...faces.map(f => ({ ...f, type: 'face' as const, isEventUgc: false })),
      ...auras.map(a => ({ ...a, type: 'aura' as const, isEventUgc: false })),
    ];
    return allItems.find(i => i.id === itemId);
  };

  // Marketplace: Check active listing constraint
  const activeUserListing = marketListings.find(
    l => l.sellerName === avatarConfig.name && l.status === 'active' && l.expiresAt > Date.now()
  );

  // Marketplace: Cooldown checks
  // Sale wait: Standard 25m, Premium/Supreme 10m
  // Auction wait: Standard 30m, Premium/Supreme 20m
  const isPremiumOrSupreme = currentTier === 'premium' || currentTier === 'supreme';
  const saleCooldownMs = isPremiumOrSupreme ? 10 * 60 * 1000 : 25 * 60 * 1000;
  const auctionCooldownMs = isPremiumOrSupreme ? 20 * 60 * 1000 : 30 * 60 * 1000;

  const now = Date.now();
  const saleCooldownRemaining = Math.max(0, (lastSaleTime + saleCooldownMs) - now);
  const auctionCooldownRemaining = Math.max(0, (lastAuctionTime + auctionCooldownMs) - now);

  // Handle Create Market Listing
  const handleCreateListing = () => {
    if (!selectedItemToSell) {
      setMarketStatusNotice('Please choose an item to list.');
      setTimeout(() => setMarketStatusNotice(null), 3000);
      return;
    }

    // Rule: One active listing at a time
    if (activeUserListing) {
      setMarketStatusNotice('You already have an active listing! You must wait until it expires or is sold.');
      setTimeout(() => setMarketStatusNotice(null), 4000);
      return;
    }

    const itemMeta = getItemMetadata(selectedItemToSell);
    if (!itemMeta) return;

    // Rule: Event UGC cannot be sold or auctioned!
    if (itemMeta.isEventUgc) {
      setMarketStatusNotice('EVENT UGC cannot be sold or auctioned! You can only Bin (discard) it.');
      setTimeout(() => setMarketStatusNotice(null), 4000);
      return;
    }

    if (itemMeta.tierReq) {
      setMarketStatusNotice('Membership Free UGC items cannot be resold.');
      setTimeout(() => setMarketStatusNotice(null), 4000);
      return;
    }

    if (marketActionType === 'sale') {
      if (saleCooldownRemaining > 0) {
        const mins = Math.ceil(saleCooldownRemaining / 60000);
        setMarketStatusNotice(`Sale cooldown active! Please wait ${mins} minutes before listing again.`);
        setTimeout(() => setMarketStatusNotice(null), 4000);
        return;
      }

      // Auto-priced at 20% less than its original price
      const originalPrice = itemMeta.price || 100;
      const salePrice = Math.max(10, Math.round(originalPrice * 0.8));

      const newListing: MarketListing = {
        id: `listing-${Date.now()}`,
        type: 'sale',
        itemId: itemMeta.id,
        itemName: itemMeta.name,
        itemType: itemMeta.type,
        sellerName: avatarConfig.name,
        originalPrice,
        price: salePrice,
        currentBid: 0,
        bidsCount: 0,
        createdAt: Date.now(),
        expiresAt: Date.now() + 10 * 60 * 1000, // 10 minutes duration
        status: 'active',
      };

      onAddMarketListing(newListing);
      setLastSaleTime(Date.now());
      soundEngine.playCoin();
      confetti({ particleCount: 50, spread: 60 });
      setMarketStatusNotice(`Listed ${itemMeta.name} for ${salePrice} B$ (-20% auto-discount)! Listing lasts 10 mins.`);
      setTimeout(() => setMarketStatusNotice(null), 4000);
      setSelectedItemToSell('');
    } else {
      // Auction
      if (auctionCooldownRemaining > 0) {
        const mins = Math.ceil(auctionCooldownRemaining / 60000);
        setMarketStatusNotice(`Auction cooldown active! Please wait ${mins} minutes before auctioning again.`);
        setTimeout(() => setMarketStatusNotice(null), 4000);
        return;
      }

      const originalPrice = itemMeta.price || 100;
      const startBid = Math.max(10, customAuctionStartPrice);

      const newListing: MarketListing = {
        id: `listing-${Date.now()}`,
        type: 'auction',
        itemId: itemMeta.id,
        itemName: itemMeta.name,
        itemType: itemMeta.type,
        sellerName: avatarConfig.name,
        originalPrice,
        price: startBid,
        currentBid: startBid,
        bidsCount: 0,
        createdAt: Date.now(),
        expiresAt: Date.now() + 5 * 60 * 1000, // 5 minutes duration
        status: 'active',
      };

      onAddMarketListing(newListing);
      setLastAuctionTime(Date.now());
      soundEngine.playCoin();
      confetti({ particleCount: 50, spread: 60 });
      setMarketStatusNotice(`Auction opened for ${itemMeta.name} starting at ${startBid} B$! Lasts 5 mins.`);
      setTimeout(() => setMarketStatusNotice(null), 4000);
      setSelectedItemToSell('');
    }
  };

  // Bin (Discard) an Event UGC item
  const handleBinItem = (itemId: string) => {
    soundEngine.playDamage();
    onRemoveOwnedItem(itemId);
    // Un-equip if currently wearing
    if (avatarConfig.hat === itemId) onUpdateAvatar({ ...avatarConfig, hat: 'none' });
    if (avatarConfig.backItem === itemId) onUpdateAvatar({ ...avatarConfig, backItem: 'none' });
    if (avatarConfig.face === itemId) onUpdateAvatar({ ...avatarConfig, face: 'smile' });
    if (avatarConfig.aura === itemId) onUpdateAvatar({ ...avatarConfig, aura: 'none' });

    setMarketStatusNotice(`Binned (discarded) Event UGC item.`);
    setTimeout(() => setMarketStatusNotice(null), 3000);
    setSelectedItemToSell('');
  };

  // Profile Picture Customizer
  const currentPfp: AvatarProfileStyle = avatarConfig.profileStyle || {
    pose: 'normal',
    frame: 'default',
    bgTheme: 'studio',
  };

  const updateProfileStyle = (partial: Partial<AvatarProfileStyle>) => {
    soundEngine.playBlockPlace();
    onUpdateAvatar({
      ...avatarConfig,
      profileStyle: {
        ...currentPfp,
        ...partial,
      },
    });
  };

  // 3D Turntable Preview
  useEffect(() => {
    const container = previewMountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = null;

    const initW = Math.max(1, container.clientWidth);
    const initH = Math.max(1, container.clientHeight);
    const camera = new THREE.PerspectiveCamera(45, initW / initH, 0.1, 100);
    camera.position.set(0, 1.8, 6.0);
    camera.lookAt(0, 1.3, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(initW, initH, false);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.shadowMap.enabled = true;
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const keyLight = new THREE.DirectionalLight(0xfff5e6, 2.0);
    keyLight.position.set(5, 10, 5);
    keyLight.castShadow = true;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x38bdf8, 0.8);
    fillLight.position.set(-5, 6, -3);
    scene.add(fillLight);

    const ambient = new THREE.HemisphereLight(0xffffff, 0x1e293b, 0.7);
    scene.add(ambient);

    // Pedestal
    const pedGeom = new THREE.CylinderGeometry(2.2, 2.4, 0.4, 32);
    const pedMat = new THREE.MeshStandardMaterial({
      color: isDarkMode ? 0x1e293b : 0x94a3b8,
      metalness: 0.6,
      roughness: 0.2,
    });
    const pedestal = new THREE.Mesh(pedGeom, pedMat);
    pedestal.position.y = -0.2;
    pedestal.receiveShadow = true;
    scene.add(pedestal);

    const rimGeom = new THREE.TorusGeometry(2.2, 0.06, 16, 64);
    const rimMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 1.5,
    });
    const rim = new THREE.Mesh(rimGeom, rimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.01;
    scene.add(rim);

    // Avatar
    const avatar = buildProceduralAvatar(liveConfigRef.current);
    avatar.group.position.y = 0;
    scene.add(avatar.group);

    let isDragging = false;
    let prevMouseX = 0;
    let avatarRotY = 0;

    const onMouseDown = (e: MouseEvent) => {
      isDragging = true;
      prevMouseX = e.clientX;
    };

    const onMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - prevMouseX;
      prevMouseX = e.clientX;
      avatarRotY += dx * 0.012;
    };

    const onMouseUp = () => {
      isDragging = false;
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      isDragging = true;
      prevMouseX = e.touches[0].clientX;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!isDragging || e.touches.length !== 1) return;
      e.preventDefault();
      const dx = e.touches[0].clientX - prevMouseX;
      prevMouseX = e.touches[0].clientX;
      avatarRotY += dx * 0.015;
    };

    const onTouchEnd = () => {
      isDragging = false;
    };

    container.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    container.addEventListener('touchstart', onTouchStart, { passive: true });
    container.addEventListener('touchmove', onTouchMove, { passive: false });
    container.addEventListener('touchend', onTouchEnd);
    container.addEventListener('touchcancel', onTouchEnd);

    let frameId = 0;
    const clock = new THREE.Clock();
    let lastRenderedConfig: AvatarConfig | null = null;

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const delta = clock.getDelta();

      if (!isDragging && isAutoRotateRef.current) {
        avatarRotY += delta * 0.35;
      }
      avatar.group.rotation.y = avatarRotY;

      // Crucial fix: Only re-build avatar meshes when config actually changes!
      if (lastRenderedConfig !== liveConfigRef.current) {
        lastRenderedConfig = liveConfigRef.current;
        avatar.updateConfig(liveConfigRef.current);
      }
      avatar.animate(delta, 0, true, liveConfigRef.current.currentEmote);

      if (container.clientWidth > 0 && container.clientHeight > 0) {
        renderer.render(scene, camera);
      }
    };

    animate();

    const onResize = () => {
      if (!container || container.clientWidth === 0 || container.clientHeight === 0) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(container.clientWidth, container.clientHeight, false);
    };
    window.addEventListener('resize', onResize);
    const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    resizeObserver?.observe(container);

    return () => {
      cancelAnimationFrame(frameId);
      container.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      container.removeEventListener('touchstart', onTouchStart);
      container.removeEventListener('touchmove', onTouchMove);
      container.removeEventListener('touchend', onTouchEnd);
      container.removeEventListener('touchcancel', onTouchEnd);
      window.removeEventListener('resize', onResize);
      resizeObserver?.disconnect();
      avatar.cleanup();
      renderer.dispose();
      while (container.firstChild) {
        container.removeChild(container.firstChild);
      }
    };
  }, [isDarkMode]);

  return (
    <div 
      className={`w-full h-full flex flex-col lg:flex-row overflow-hidden transition-colors bg-transparent ${
        isDarkMode ? 'text-slate-100' : 'text-slate-800'
      }`}
    >
      {/* Left: 3D Turntable Fitting Room */}
      <div 
        className={`w-full lg:w-5/12 h-[240px] sm:h-[320px] lg:h-full relative border-b lg:border-b-0 lg:border-r flex flex-col shrink-0 touch-none backdrop-blur-xs ${
          isDarkMode ? 'bg-slate-950/35 border-slate-800/70' : 'bg-white/40 border-slate-300'
        }`}
      >
        <div 
          className={`absolute top-4 left-4 z-10 px-3 py-1.5 rounded-2xl border flex items-center gap-2 backdrop-blur-md shadow-md ${
            isDarkMode ? 'bg-slate-950/80 border-slate-800' : 'bg-white/90 border-slate-300'
          }`}
        >
          <Sparkles className="w-4 h-4 text-purple-400" />
          <span className="text-xs font-black">Live 3D Dressing Room</span>
        </div>

        {/* Auto Rotate Toggle Option */}
        <div className="absolute top-4 right-4 z-10">
          <button
            onClick={() => {
              soundEngine.playBlockPlace();
              setIsAutoRotate(!isAutoRotate);
            }}
            className={`px-3 py-1.5 rounded-2xl border text-xs font-black flex items-center gap-1.5 backdrop-blur-md shadow-md transition-all cursor-pointer active:scale-95 ${
              isAutoRotate 
                ? 'bg-cyan-500/20 border-cyan-500/40 text-cyan-300 hover:bg-cyan-500/30' 
                : 'bg-slate-800/80 border-slate-700 text-slate-400 hover:text-slate-200'
            }`}
          >
            {isAutoRotate ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>Auto-Rotate: {isAutoRotate ? 'ON' : 'OFF'}</span>
          </button>
        </div>

        {/* Free Trial Active Banner */}
        {trialConfig && (
          <div className="absolute top-16 left-4 right-4 z-20 p-2.5 rounded-2xl bg-gradient-to-r from-purple-600/90 via-indigo-600/90 to-cyan-600/90 border border-purple-300 text-white shadow-xl backdrop-blur-md flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-black">
              <Sparkles className="w-4 h-4 text-amber-300 animate-spin" />
              <span>👔 Free Trial Mode Active (Preview Only)</span>
            </div>
            <button
              onClick={() => {
                soundEngine.playBlockPlace();
                setTrialConfig(null);
              }}
              className="px-2.5 py-1 rounded-xl bg-slate-950/80 hover:bg-slate-900 text-purple-200 text-xs font-black transition-all cursor-pointer shadow-sm active:scale-95"
            >
              Reset Preview
            </button>
          </div>
        )}

        <div 
          className={`absolute bottom-4 left-4 z-10 text-[11px] px-3 py-1 rounded-xl border flex items-center gap-1.5 pointer-events-none ${
            isDarkMode ? 'bg-slate-950/80 border-slate-800 text-slate-400' : 'bg-white/90 border-slate-300 text-slate-600 shadow-sm'
          }`}
        >
          <RotateCw className="w-3.5 h-3.5 text-cyan-400" />
          <span>Click & Drag to Rotate 360°</span>
        </div>

        {/* 3D Canvas Mount */}
        <div ref={previewMountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
      </div>

      {/* Right: Catalog Customization Panel with visible scrollbar */}
      <div className="flex-1 min-h-0 h-full p-6 md:p-8 overflow-y-auto custom-scrollbar space-y-6">
        
        {/* Header with Balance & Membership Notice */}
        <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b ${
          isDarkMode ? 'border-slate-800' : 'border-slate-200'
        }`}>
          <div>
            <h1 className="text-2xl md:text-3xl font-black flex items-center gap-2.5">
              <span>Avatar Shop & Marketplace</span>
              {currentTier === 'supreme' ? (
                <span className="text-xs font-black uppercase px-2 py-0.5 rounded-xl bg-purple-500/20 text-purple-400 border border-purple-500/40 flex items-center gap-1">
                  <Gem className="w-3 h-3 fill-purple-400" />
                  SUPREME 30% OFF
                </span>
              ) : currentTier === 'premium' ? (
                <span className="text-xs font-black uppercase px-2 py-0.5 rounded-xl bg-amber-500/20 text-amber-500 border border-amber-500/30 flex items-center gap-1">
                  <Crown className="w-3 h-3 fill-amber-500" />
                  VIP 25% OFF
                </span>
              ) : null}
            </h1>
            <p className="text-xs md:text-sm text-slate-400 mt-1">
              Customize your unique look. Buy legendary UGC, trade in player auctions, or upgrade your profile picture!
            </p>
          </div>

          <div 
            className={`flex items-center gap-2 px-4 py-2 rounded-2xl border shadow-inner ${
              isDarkMode ? 'bg-slate-950 border-amber-500/30' : 'bg-amber-50 border-amber-300 text-amber-900'
            }`}
          >
            <Coins className="w-4 h-4 text-amber-500 fill-amber-500" />
            <span className="text-xs font-medium text-slate-400">Balance:</span>
            <span className="text-sm font-black">{bloxCoins.toLocaleString()} B$</span>
          </div>
        </div>

        {/* Flash Discount Alert Bar */}
        <div className="p-3 rounded-2xl bg-gradient-to-r from-amber-500/20 via-orange-500/20 to-purple-500/20 border border-amber-500/40 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-amber-300 font-extrabold">
            <Zap className="w-4 h-4 fill-amber-400 text-amber-400 animate-bounce" />
            <span>⚡ TEMPORARY FLASH DISCOUNT: 35% OFF Featured UGC!</span>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-950 text-amber-400 font-mono font-black text-xs shrink-0">
            <Clock className="w-3.5 h-3.5" />
            <span>Ends in {formatFlashTime(flashTimeLeft)}</span>
          </div>
        </div>

        {/* Not Enough Coins Alert Banner */}
        {notEnoughCoinsNotice && (
          <div className="p-3.5 rounded-2xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs font-bold flex items-center gap-2 animate-bounce">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{notEnoughCoinsNotice}</span>
          </div>
        )}

        {/* Category Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 custom-scrollbar">
          {[
            { id: 'inventory', label: 'My Inventory', icon: Backpack },
            { id: 'limited', label: 'Daily Limited UGC (3/Day)', icon: Hourglass },
            { id: 'hats', label: 'Hats & UGC', icon: HardHat },
            { id: 'back', label: 'Back & Wings', icon: ShieldAlert },
            { id: 'faces', label: 'Faces', icon: Smile },
            { id: 'auras', label: 'Auras & FX', icon: Flame },
            { id: 'colors', label: 'Outfits & Colors', icon: Palette },
            { id: 'emotes', label: 'Emotes & Dances', icon: Music },
            { id: 'market', label: 'Auction & Sale Market', icon: ShoppingBag },
            { id: 'pfp', label: 'Profile Pic Upgrades', icon: User },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-4 py-2 rounded-2xl text-xs font-extrabold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                  isActive
                    ? tab.id === 'limited'
                      ? 'bg-gradient-to-r from-amber-500 to-rose-500 text-slate-950 shadow-lg shadow-amber-500/30'
                      : tab.id === 'inventory'
                        ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/30'
                        : 'bg-purple-600 text-white shadow-lg shadow-purple-600/30 ring-2 ring-purple-400/30'
                    : isDarkMode 
                      ? 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800' 
                      : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Content: MY INVENTORY */}
        {activeTab === 'inventory' && (() => {
          const allCatalogEntries: {
            id: string;
            name: string;
            tag: string;
            category: 'hat' | 'backItem' | 'face' | 'aura';
            isLimited?: boolean;
          }[] = [
            ...hats.filter((h) => h.id !== 'none').map((h) => ({ id: h.id, name: h.name, tag: h.tag, category: 'hat' as const })),
            ...backItems.filter((b) => b.id !== 'none').map((b) => ({ id: b.id, name: b.name, tag: b.tag, category: 'backItem' as const })),
            ...faces.map((f) => ({ id: f.id, name: f.name, tag: f.tag, category: 'face' as const })),
            ...auras.filter((a) => a.id !== 'none').map((a) => ({ id: a.id, name: a.name, tag: a.tag, category: 'aura' as const })),
            ...LIMITED_UGC_POOL.map((l) => ({ id: l.id, name: l.name, tag: `${l.rarity} UGC`, category: l.category, isLimited: true })),
          ];

          const ownedAvatarEntries = allCatalogEntries.filter(
            (entry) =>
              entry.id === 'smile' ||
              ownedItemIds.includes(entry.id) ||
              Boolean(ownedLimitedMeta[entry.id])
          );

          const ownedPassEntries = ALL_GAME_PASSES.filter((p) => ownedPasses.includes(p.id));

          const filteredAvatarEntries = ownedAvatarEntries.filter((entry) => {
            if (inventoryFilter === 'all') return true;
            if (inventoryFilter === 'limited') return Boolean(entry.isLimited);
            if (inventoryFilter === 'passes') return false;
            return entry.category === inventoryFilter;
          });

          const showPasses = inventoryFilter === 'all' || inventoryFilter === 'passes';

          return (
            <div className="space-y-5 pb-8">
              <div className={`p-4 rounded-3xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                isDarkMode ? 'bg-slate-900/90 border-emerald-500/30' : 'bg-white border-emerald-200'
              }`}>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                    <Backpack className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-black text-sm">Your Owned Locker ({ownedAvatarEntries.length} Items • {ownedPassEntries.length} Passes)</h3>
                    <p className="text-xs text-slate-400">
                      Equip or unequip any item you own — including past-day Limited UGC & Event UGC!
                    </p>
                  </div>
                </div>
              </div>

              {/* Filter Pills */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {[
                  { id: 'all', label: 'All Owned' },
                  { id: 'hat', label: 'Hats' },
                  { id: 'backItem', label: 'Back & Wings' },
                  { id: 'face', label: 'Faces' },
                  { id: 'aura', label: 'Auras' },
                  { id: 'limited', label: 'Limited UGC' },
                  { id: 'passes', label: 'GamePasses' },
                ].map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setInventoryFilter(f.id as any)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer transition-all whitespace-nowrap ${
                      inventoryFilter === f.id
                        ? 'bg-emerald-500 text-slate-950'
                        : isDarkMode
                          ? 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-white'
                          : 'bg-white text-slate-600 border border-slate-200'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {filteredAvatarEntries.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                  {filteredAvatarEntries.map((item) => {
                    const isEquipped = avatarConfig[item.category] === item.id;
                    return (
                      <div
                        key={item.id}
                        className={`p-4 rounded-3xl border flex flex-col justify-between space-y-3 transition-all ${
                          isEquipped
                            ? 'bg-emerald-950/30 border-emerald-500 shadow-md'
                            : isDarkMode ? 'bg-slate-900/80 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className={`text-[10px] uppercase font-black px-2 py-0.5 rounded-xl ${
                            item.isLimited ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' : 'bg-slate-800 text-cyan-300'
                          }`}>
                            {item.tag}
                          </span>
                          <span className="text-[10px] uppercase font-bold text-slate-400">{item.category}</span>
                        </div>

                        <h4 className="font-extrabold text-sm leading-snug">{item.name}</h4>

                        <button
                          onClick={() => {
                            soundEngine.playBlockPlace();
                            if (isEquipped) {
                              const fallback = item.category === 'face' ? 'smile' : 'none';
                              onUpdateAvatar({ ...avatarConfig, [item.category]: fallback });
                            } else {
                              onUpdateAvatar({ ...avatarConfig, [item.category]: item.id });
                            }
                          }}
                          className={`w-full py-2 rounded-2xl text-xs font-black cursor-pointer transition-all ${
                            isEquipped
                              ? 'bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40'
                              : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-md'
                          }`}
                        >
                          {isEquipped ? 'Unequip' : 'Equip'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {showPasses && ownedPassEntries.length > 0 && (
                <div className="space-y-3 pt-2">
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Ticket className="w-4 h-4 text-amber-400" />
                    <span>Owned Permanent GamePasses ({ownedPassEntries.length})</span>
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {ownedPassEntries.map((gp) => (
                      <div
                        key={gp.id}
                        className={`p-3.5 rounded-2xl border flex items-center gap-3 ${
                          isDarkMode ? 'bg-slate-900/90 border-amber-500/30' : 'bg-amber-50 border-amber-200'
                        }`}
                      >
                        <div className="w-10 h-10 rounded-xl bg-amber-500/20 flex items-center justify-center text-xl shrink-0">
                          {gp.icon}
                        </div>
                        <div className="min-w-0">
                          <h5 className="font-extrabold text-xs truncate">{gp.name}</h5>
                          <p className="text-[11px] text-slate-400 line-clamp-1">{gp.description}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {filteredAvatarEntries.length === 0 && (!showPasses || ownedPassEntries.length === 0) && (
                <div className="text-center py-12 text-xs text-slate-400">
                  No owned items match this filter yet! Check out Today&apos;s Limited UGC or the Hats &amp; Wings tabs.
                </div>
              )}
            </div>
          );
        })()}

        {/* Tab Content: DAILY LIMITED UGC (3 items per calendar day, unowned vanish at midnight) */}
        {activeTab === 'limited' && (
          <div className="space-y-5 pb-8">
            <div className="p-4 rounded-3xl bg-gradient-to-r from-amber-500/20 via-rose-500/20 to-purple-500/20 border border-amber-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-black text-base text-amber-300">Daily Limited UGC Drops (3/Day)</h3>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-rose-600 text-white animate-pulse">
                    TODAY ONLY
                  </span>
                </div>
                <p className="text-xs text-slate-300 mt-0.5">
                  3 Limited Collector items release every day! Unowned past-day Limiteds are deleted from the shop at midnight — owned Limiteds stay in your Inventory forever!
                </p>
              </div>
              <div className="flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-slate-950/90 border border-rose-500/40 text-rose-300 font-mono font-black text-xs shrink-0">
                <Clock className="w-4 h-4 text-rose-400" />
                <span>Deletes in {formatCountdownMs(limitedMsLeft)}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              {todaysLimitedUgc.map((item) => {
                const isEquipped = avatarConfig[item.category] === item.id;
                const effectivePrice = getEffectivePrice(item.id, item.price);
                const isOwned = ownedItemIds.includes(item.id) || Boolean(ownedLimitedMeta[item.id]);

                return (
                  <div
                    key={item.id}
                    className={`rounded-3xl border overflow-hidden flex flex-col justify-between transition-all ${
                      isEquipped
                        ? 'border-amber-400 shadow-lg shadow-amber-500/20'
                        : isDarkMode
                          ? 'bg-slate-900/90 border-slate-800 hover:border-amber-500/50'
                          : 'bg-white border-slate-200 shadow-sm'
                    }`}
                  >
                    <div className="p-4 text-white space-y-2" style={{ background: item.accentGradient }}>
                      <div className="flex items-center justify-between text-[10px] font-black uppercase">
                        <span className="px-2 py-0.5 rounded-full bg-black/50 border border-white/20">
                          {item.rarity} • {item.category}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-black/50">
                          Stock: {item.stockTotal}
                        </span>
                      </div>
                      <h4 className="font-black text-base leading-tight pt-1">{item.name}</h4>
                    </div>

                    <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                      <p className="text-xs text-slate-400 leading-relaxed">{item.description}</p>

                      <div className="flex items-center justify-between text-xs font-bold">
                        {isOwned ? (
                          <span className="text-emerald-400 font-black">Owned Forever ✓</span>
                        ) : (
                          <div className="flex items-center gap-1 text-amber-400">
                            <Coins className="w-4 h-4 fill-amber-400" />
                            <span className="text-sm font-black">{effectivePrice} B$</span>
                            {item.price > effectivePrice && (
                              <span className="line-through text-slate-500 text-[10px]">{item.price} B$</span>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        {!isOwned && (
                          <button
                            onClick={() => handleTryOn(item.category, item.id)}
                            className={`py-2 px-3 rounded-2xl text-xs font-bold border transition-all cursor-pointer ${
                              trialConfig?.[item.category] === item.id
                                ? 'bg-purple-600 text-white border-purple-400'
                                : 'bg-slate-800 hover:bg-slate-700 text-purple-300 border-purple-500/30'
                            }`}
                          >
                            {trialConfig?.[item.category] === item.id ? 'Previewing' : 'Try On'}
                          </button>
                        )}
                        <button
                          onClick={() => handleBuyOrEquipLimited(item)}
                          className={`flex-1 py-2.5 rounded-2xl text-xs font-black transition-all cursor-pointer ${
                            isEquipped
                              ? 'bg-slate-800 text-emerald-400 cursor-default'
                              : isOwned
                                ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                                : 'bg-gradient-to-r from-amber-500 to-orange-500 hover:brightness-110 text-slate-950 shadow-md active:scale-95'
                          }`}
                        >
                          {isEquipped ? 'Equipped' : isOwned ? 'Equip' : `Buy ${effectivePrice} B$`}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Tab Content: Hats */}
        {activeTab === 'hats' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {hats.map((hat) => {
              const isEquipped = avatarConfig.hat === hat.id;
              const effectivePrice = getEffectivePrice(hat.id, hat.price);
              const isOwned = effectivePrice === 0 || ownedItemIds.includes(hat.id);
              const locked = isTierLocked(hat.tierReq);

              return (
                <div
                  key={hat.id}
                  className={`p-4 rounded-3xl border text-left flex flex-col justify-between space-y-3 transition-all ${
                    isEquipped
                      ? isDarkMode ? 'bg-purple-950/40 border-purple-500 shadow-md shadow-purple-500/20' : 'bg-purple-50 border-purple-500 shadow-sm'
                      : isDarkMode ? 'bg-slate-900/80 border-slate-800 hover:border-slate-700' : 'bg-white border-slate-200 hover:border-slate-300 shadow-sm'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`text-[10px] uppercase font-black px-2 py-0.5 rounded-xl ${
                      hat.tierReq === 'supreme' 
                        ? 'bg-purple-950 text-purple-300 border border-purple-500/40' 
                        : hat.tierReq === 'premium'
                          ? 'bg-amber-950 text-amber-300 border border-amber-500/40'
                          : 'bg-slate-800 text-purple-300'
                    }`}>
                      {hat.tag}
                    </span>
                    {isEquipped && (
                      <span className="w-5 h-5 rounded-full bg-purple-500 flex items-center justify-center text-white">
                        <Check className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </div>

                  <div>
                    <h4 className="font-extrabold text-sm">{hat.name}</h4>
                    <div className="flex items-center gap-1.5 mt-1 font-bold">
                      {locked ? (
                        <span className="text-xs text-amber-400 font-extrabold">Requires {hat.tierReq?.toUpperCase()}</span>
                      ) : isOwned ? (
                        <span className="text-xs text-emerald-500">Owned</span>
                      ) : (
                        <div className="flex items-center gap-1 text-xs text-amber-500">
                          <Coins className="w-3.5 h-3.5 fill-amber-500" />
                          <span>{effectivePrice} B$</span>
                          {hat.price > effectivePrice && (
                            <span className="line-through text-slate-500 text-[10px] ml-1">{hat.price} B$</span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 w-full">
                    {!isOwned && !locked && (
                      <button
                        onClick={() => handleTryOn('hat', hat.id)}
                        className={`py-2 px-3 rounded-2xl text-xs font-bold border transition-all cursor-pointer ${
                          trialConfig?.hat === hat.id
                            ? 'bg-purple-600 text-white border-purple-400 ring-2 ring-purple-400'
                            : 'bg-slate-800/80 hover:bg-slate-700 text-purple-300 border-purple-500/30'
                        }`}
                        title="Free trial preview on your 3D avatar"
                      >
                        {trialConfig?.hat === hat.id ? 'Previewing' : 'Try On'}
                      </button>
                    )}
                    <button
                      onClick={() => {
                        if (trialConfig?.hat === hat.id) setTrialConfig((prev) => prev ? { ...prev, hat: undefined } : null);
                        handleBuyOrEquip(hat.id, 'hat', hat.price, hat.tierReq, hat.isEventUgc);
                      }}
                      className={`flex-1 py-2 rounded-2xl text-xs font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        isEquipped
                          ? 'bg-slate-800 text-purple-400 cursor-default'
                          : locked
                            ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40 hover:bg-amber-500/30'
                            : isOwned
                              ? 'bg-purple-600 hover:bg-purple-500 text-white shadow-md'
                              : 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-md shadow-amber-500/20 active:scale-95'
                      }`}
                    >
                      {isEquipped ? 'Equipped' : locked ? `Join ${hat.tierReq?.toUpperCase()}` : isOwned ? 'Equip' : `Buy for ${effectivePrice} B$`}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Tab Content: Back Items */}
        {activeTab === 'back' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {backItems.map((item) => {
              const isEquipped = avatarConfig.backItem === item.id;
              const effectivePrice = getEffectivePrice(item.id, item.price);
              const isOwned = effectivePrice === 0 || ownedItemIds.includes(item.id);
              const locked = isTierLocked(item.tierReq);

              return (
                <div
                  key={item.id}
                  className={`p-4 rounded-3xl border text-left flex flex-col justify-between space-y-3 transition-all ${
                    isEquipped
                      ? isDarkMode ? 'bg-purple-950/40 border-purple-500 shadow-md shadow-purple-500/20' : 'bg-purple-50 border-purple-500 shadow-sm'
                      : isDarkMode ? 'bg-slate-900/80 border-slate-800 hover:border-slate-700' : 'bg-white border-slate-200 hover:border-slate-300 shadow-sm'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`text-[10px] uppercase font-black px-2 py-0.5 rounded-xl ${
                      item.isEventUgc 
                        ? 'bg-pink-950 text-pink-300 border border-pink-500/40' 
                        : item.tierReq === 'supreme'
                          ? 'bg-purple-950 text-purple-300 border border-purple-500/40'
                          : 'bg-slate-800 text-cyan-300'
                    }`}>
                      {item.tag}
                    </span>
                    {isEquipped && (
                      <span className="w-5 h-5 rounded-full bg-purple-500 flex items-center justify-center text-white">
                        <Check className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </div>

                  <div>
                    <h4 className="font-extrabold text-sm">{item.name}</h4>
                    <div className="flex items-center gap-1.5 mt-1 font-bold">
                      {locked ? (
                        <span className="text-xs text-amber-400 font-extrabold">Requires {item.tierReq?.toUpperCase()}</span>
                      ) : item.isEventUgc && !isOwned ? (
                        <span className="text-xs text-pink-400 font-extrabold">Event Hub Quest</span>
                      ) : isOwned ? (
                        <span className="text-xs text-emerald-500">Owned</span>
                      ) : (
                        <div className="flex items-center gap-1 text-xs text-amber-500">
                          <Coins className="w-3.5 h-3.5 fill-amber-500" />
                          <span>{effectivePrice} B$</span>
                          {item.price > effectivePrice && (
                            <span className="line-through text-slate-500 text-[10px] ml-1">{item.price} B$</span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 w-full">
                    {!isOwned && !locked && !item.isEventUgc && (
                      <button
                        onClick={() => handleTryOn('backItem', item.id)}
                        className={`py-2 px-3 rounded-2xl text-xs font-bold border transition-all cursor-pointer ${
                          trialConfig?.backItem === item.id
                            ? 'bg-purple-600 text-white border-purple-400 ring-2 ring-purple-400'
                            : 'bg-slate-800/80 hover:bg-slate-700 text-purple-300 border-purple-500/30'
                        }`}
                        title="Free trial preview on your 3D avatar"
                      >
                        {trialConfig?.backItem === item.id ? 'Previewing' : 'Try On'}
                      </button>
                    )}
                    <button
                      onClick={() => {
                        if (trialConfig?.backItem === item.id) setTrialConfig((prev) => prev ? { ...prev, backItem: undefined } : null);
                        handleBuyOrEquip(item.id, 'backItem', item.price, item.tierReq, item.isEventUgc);
                      }}
                      className={`flex-1 py-2 rounded-2xl text-xs font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        isEquipped
                          ? 'bg-slate-800 text-purple-400 cursor-default'
                          : locked
                            ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40 hover:bg-amber-500/30'
                            : isOwned
                              ? 'bg-purple-600 hover:bg-purple-500 text-white shadow-md'
                              : item.isEventUgc
                                ? 'bg-pink-600 text-white'
                                : 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-md shadow-amber-500/20 active:scale-95'
                      }`}
                    >
                      {isEquipped ? 'Equipped' : locked ? `Join ${item.tierReq?.toUpperCase()}` : isOwned ? 'Equip' : item.isEventUgc ? 'Play Event Hub' : `Buy for ${effectivePrice} B$`}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Tab Content: Faces */}
        {activeTab === 'faces' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {faces.map((f) => {
              const isEquipped = avatarConfig.face === f.id;
              const effectivePrice = getEffectivePrice(f.id, f.price);
              const isOwned = effectivePrice === 0 || ownedItemIds.includes(f.id);

              return (
                <div
                  key={f.id}
                  className={`p-4 rounded-3xl border text-left flex flex-col justify-between space-y-3 transition-all ${
                    isEquipped
                      ? isDarkMode ? 'bg-purple-950/40 border-purple-500 shadow-md shadow-purple-500/20' : 'bg-purple-50 border-purple-500 shadow-sm'
                      : isDarkMode ? 'bg-slate-900/80 border-slate-800 hover:border-slate-700' : 'bg-white border-slate-200 hover:border-slate-300 shadow-sm'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase font-black px-2 py-0.5 rounded-xl bg-slate-800 text-yellow-300">
                      {f.tag}
                    </span>
                    {isEquipped && (
                      <span className="w-5 h-5 rounded-full bg-purple-500 flex items-center justify-center text-white">
                        <Check className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </div>

                  <div>
                    <h4 className="font-extrabold text-sm">{f.name}</h4>
                    <div className="flex items-center gap-1.5 mt-1 font-bold">
                      {isOwned ? (
                        <span className="text-xs text-emerald-500">Owned</span>
                      ) : (
                        <div className="flex items-center gap-1 text-xs text-amber-500">
                          <Coins className="w-3.5 h-3.5 fill-amber-500" />
                          <span>{effectivePrice} B$</span>
                          {f.price > effectivePrice && (
                            <span className="line-through text-slate-500 text-[10px] ml-1">{f.price} B$</span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 w-full">
                    {!isOwned && (
                      <button
                        onClick={() => handleTryOn('face', f.id)}
                        className={`py-2 px-3 rounded-2xl text-xs font-bold border transition-all cursor-pointer ${
                          trialConfig?.face === f.id
                            ? 'bg-purple-600 text-white border-purple-400 ring-2 ring-purple-400'
                            : 'bg-slate-800/80 hover:bg-slate-700 text-purple-300 border-purple-500/30'
                        }`}
                        title="Free trial preview on your 3D avatar"
                      >
                        {trialConfig?.face === f.id ? 'Previewing' : 'Try On'}
                      </button>
                    )}
                    <button
                      onClick={() => {
                        if (trialConfig?.face === f.id) setTrialConfig((prev) => prev ? { ...prev, face: undefined } : null);
                        handleBuyOrEquip(f.id, 'face', f.price);
                      }}
                      className={`flex-1 py-2 rounded-2xl text-xs font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        isEquipped
                          ? 'bg-slate-800 text-purple-400 cursor-default'
                          : isOwned
                            ? 'bg-purple-600 hover:bg-purple-500 text-white shadow-md'
                            : 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-md shadow-amber-500/20 active:scale-95'
                      }`}
                    >
                      {isEquipped ? 'Equipped' : isOwned ? 'Equip' : `Buy for ${effectivePrice} B$`}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Tab Content: Auras */}
        {activeTab === 'auras' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {auras.map((a) => {
              const isEquipped = avatarConfig.aura === a.id;
              const effectivePrice = getEffectivePrice(a.id, a.price);
              const isOwned = effectivePrice === 0 || ownedItemIds.includes(a.id);
              const locked = isTierLocked(a.tierReq);

              return (
                <div
                  key={a.id}
                  className={`p-4 rounded-3xl border text-left flex flex-col justify-between space-y-3 transition-all ${
                    isEquipped
                      ? isDarkMode ? 'bg-purple-950/40 border-purple-500 shadow-md shadow-purple-500/20' : 'bg-purple-50 border-purple-500 shadow-sm'
                      : isDarkMode ? 'bg-slate-900/80 border-slate-800 hover:border-slate-700' : 'bg-white border-slate-200 hover:border-slate-300 shadow-sm'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`text-[10px] uppercase font-black px-2 py-0.5 rounded-xl ${
                      a.tierReq === 'supreme'
                        ? 'bg-purple-950 text-purple-300 border border-purple-500/40'
                        : 'bg-slate-800 text-rose-300'
                    }`}>
                      {a.tag}
                    </span>
                    {isEquipped && (
                      <span className="w-5 h-5 rounded-full bg-purple-500 flex items-center justify-center text-white">
                        <Check className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </div>

                  <div>
                    <h4 className="font-extrabold text-sm">{a.name}</h4>
                    <div className="flex items-center gap-1.5 mt-1 font-bold">
                      {locked ? (
                        <span className="text-xs text-purple-400 font-extrabold">Requires SUPREME Tier</span>
                      ) : isOwned ? (
                        <span className="text-xs text-emerald-500">Owned</span>
                      ) : (
                        <div className="flex items-center gap-1 text-xs text-amber-500">
                          <Coins className="w-3.5 h-3.5 fill-amber-500" />
                          <span>{effectivePrice} B$</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 w-full">
                    {!isOwned && !locked && (
                      <button
                        onClick={() => handleTryOn('aura', a.id)}
                        className={`py-2 px-3 rounded-2xl text-xs font-bold border transition-all cursor-pointer ${
                          trialConfig?.aura === a.id
                            ? 'bg-purple-600 text-white border-purple-400 ring-2 ring-purple-400'
                            : 'bg-slate-800/80 hover:bg-slate-700 text-purple-300 border-purple-500/30'
                        }`}
                        title="Free trial preview on your 3D avatar"
                      >
                        {trialConfig?.aura === a.id ? 'Previewing' : 'Try On'}
                      </button>
                    )}
                    <button
                      onClick={() => {
                        if (trialConfig?.aura === a.id) setTrialConfig((prev) => prev ? { ...prev, aura: undefined } : null);
                        handleBuyOrEquip(a.id, 'aura', a.price, a.tierReq);
                      }}
                      className={`flex-1 py-2 rounded-2xl text-xs font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        isEquipped
                          ? 'bg-slate-800 text-purple-400 cursor-default'
                          : locked
                            ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40'
                            : isOwned
                              ? 'bg-purple-600 hover:bg-purple-500 text-white shadow-md'
                              : 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-md shadow-amber-500/20 active:scale-95'
                      }`}
                    >
                      {isEquipped ? 'Equipped' : locked ? 'Join Supreme' : isOwned ? 'Equip' : `Buy for ${effectivePrice} B$`}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Tab Content: Outfits & Colors */}
        {activeTab === 'colors' && (
          <div className="space-y-6">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">Skin Tone (Free)</h3>
              <div className="flex flex-wrap gap-2.5">
                {skinColors.map((sc) => (
                  <button
                    key={sc.hex}
                    onClick={() => {
                      soundEngine.playBlockPlace();
                      onUpdateAvatar({ ...avatarConfig, skinColor: sc.hex });
                    }}
                    className={`flex items-center gap-2 px-3 py-2 rounded-2xl border transition-all cursor-pointer ${
                      avatarConfig.skinColor === sc.hex
                        ? 'border-cyan-500 ring-2 ring-cyan-500/30'
                        : isDarkMode ? 'bg-slate-900 border-slate-800 hover:border-slate-700' : 'bg-white border-slate-200'
                    }`}
                  >
                    <div 
                      className="w-5 h-5 rounded-full border border-black/40 shadow-sm"
                      style={{ backgroundColor: sc.hex }}
                    />
                    <span className="text-xs font-semibold">{sc.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">Torso / Shirt Color</h3>
              <div className="flex flex-wrap gap-2">
                {clothingColors.map((c) => (
                  <button
                    key={c}
                    onClick={() => {
                      soundEngine.playBlockPlace();
                      onUpdateAvatar({ ...avatarConfig, torsoColor: c });
                    }}
                    className="w-9 h-9 rounded-2xl border border-black/40 transition-transform hover:scale-110 active:scale-95 cursor-pointer shadow-sm"
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">Pants / Legs Color</h3>
              <div className="flex flex-wrap gap-2">
                {clothingColors.map((c) => (
                  <button
                    key={c}
                    onClick={() => {
                      soundEngine.playBlockPlace();
                      onUpdateAvatar({ ...avatarConfig, leftLegColor: c, rightLegColor: c });
                    }}
                    className="w-9 h-9 rounded-2xl border border-black/40 transition-transform hover:scale-110 active:scale-95 cursor-pointer shadow-sm"
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Tab Content: Emotes */}
        {activeTab === 'emotes' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {emotes.map((em) => {
              const isPlaying = avatarConfig.currentEmote === em.id;
              return (
                <button
                  key={em.id}
                  onClick={() => {
                    soundEngine.playBlockPlace();
                    onUpdateAvatar({ ...avatarConfig, currentEmote: em.id });
                  }}
                  className={`p-4 rounded-3xl border text-left flex items-center gap-3 transition-all cursor-pointer ${
                    isPlaying
                      ? 'bg-cyan-950/40 border-cyan-500 shadow-md shadow-cyan-500/20 ring-2 ring-cyan-500/30'
                      : isDarkMode ? 'bg-slate-900/80 border-slate-800 hover:border-slate-700' : 'bg-white border-slate-200 hover:border-slate-300 shadow-sm'
                  }`}
                >
                  <span className="text-2xl">{em.icon}</span>
                  <div>
                    <h4 className="font-bold text-sm">{em.name}</h4>
                    <p className="text-xs text-slate-400 mt-0.5">Test dance in 3D</p>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Tab Content: Marketplace (Sale & Auction) */}
        {activeTab === 'market' && (
          <div className="space-y-6">
            {/* Rules Banner */}
            <div className={`p-4 rounded-3xl border ${
              isDarkMode ? 'bg-slate-950/60 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
            }`}>
              <div className="flex items-center gap-2 mb-2">
                <Gavel className="w-5 h-5 text-purple-400" />
                <h3 className="font-black text-sm">Community Marketplace Rules & Limits</h3>
              </div>
              <ul className="text-xs text-slate-400 space-y-1.5 list-disc pl-5">
                <li><strong>One Active Listing:</strong> You can only have 1 active sale or auction at a time.</li>
                <li><strong>Auto-Pricing on Sale:</strong> Items listed for sale automatically price at <strong>20% less</strong> than original cost.</li>
                <li><strong>Listing Durations:</strong> Sales last <strong>10 minutes</strong>; Auctions last <strong>5 minutes</strong>.</li>
                <li><strong>Cooldowns:</strong> Standard users wait 25m (sale) / 30m (auction). VIP/Supreme members wait only 10m (sale) / 20m (auction).</li>
                <li><strong>Event UGC:</strong> Cannot be auctioned or sold. You can <strong>Bin (discard)</strong> it instead.</li>
              </ul>
            </div>

            {/* Status notice */}
            {marketStatusNotice && (
              <div className="p-3.5 rounded-2xl bg-purple-500/20 border border-purple-500/40 text-purple-300 text-xs font-bold flex items-center gap-2">
                <Sparkles className="w-4 h-4 shrink-0 text-purple-400" />
                <span>{marketStatusNotice}</span>
              </div>
            )}

            {/* List an Item Section */}
            <div className={`p-5 rounded-3xl border space-y-4 ${
              isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-slate-50 border-slate-200'
            }`}>
              <h3 className="font-black text-sm flex items-center gap-2">
                <Tag className="w-4 h-4 text-amber-400" />
                <span>Create New Listing</span>
              </h3>

              {activeUserListing ? (
                <div className="p-3.5 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4" />
                    <span>
                      Active {activeUserListing.type.toUpperCase()}: <strong>{activeUserListing.itemName}</strong> ({activeUserListing.price} B$)
                    </span>
                  </div>
                  <span className="font-bold">Expires in {Math.max(0, Math.ceil((activeUserListing.expiresAt - Date.now()) / 60000))} mins</span>
                </div>
              ) : (
                <div className="space-y-3">
                  {/* Mode Selector */}
                  <div className="flex gap-2">
                    <button
                      onClick={() => setMarketActionType('sale')}
                      className={`px-4 py-2 rounded-2xl text-xs font-black transition-all cursor-pointer ${
                        marketActionType === 'sale'
                          ? 'bg-purple-600 text-white shadow-md'
                          : 'bg-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      Instant Sale (10m - Auto -20%)
                    </button>
                    <button
                      onClick={() => setMarketActionType('auction')}
                      className={`px-4 py-2 rounded-2xl text-xs font-black transition-all cursor-pointer ${
                        marketActionType === 'auction'
                          ? 'bg-purple-600 text-white shadow-md'
                          : 'bg-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      Timed Auction (5m - Custom Start Bid)
                    </button>
                  </div>

                  {/* Item to sell dropdown */}
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1">Select an Owned Item</label>
                    <select
                      value={selectedItemToSell}
                      onChange={(e) => setSelectedItemToSell(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-2xl border text-xs font-bold bg-slate-950 border-slate-700 text-slate-200 outline-none"
                    >
                      <option value="">-- Choose Item from Inventory --</option>
                      {ownedItemIds.map((id) => {
                        const item = getItemMetadata(id);
                        if (!item) return null;
                        return (
                          <option key={id} value={id}>
                            {item.name} ({item.isEventUgc ? 'Event UGC - Can only Bin' : `${item.price} B$`})
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  {/* If Event UGC, show Bin Button instead */}
                  {selectedItemToSell && getItemMetadata(selectedItemToSell)?.isEventUgc ? (
                    <div className="p-3 rounded-2xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs flex items-center justify-between">
                      <span>Event UGC cannot be sold. You may Bin (discard) it.</span>
                      <button
                        onClick={() => handleBinItem(selectedItemToSell)}
                        className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Bin It</span>
                      </button>
                    </div>
                  ) : (
                    <>
                      {marketActionType === 'sale' && selectedItemToSell && (
                        <div className="p-3 rounded-2xl bg-purple-500/10 border border-purple-500/20 text-xs text-purple-300 flex items-center justify-between">
                          <span>Auto-discount applied (-20%):</span>
                          <span className="font-black text-amber-400">
                            {Math.round((getItemMetadata(selectedItemToSell)?.price || 100) * 0.8)} B$
                          </span>
                        </div>
                      )}

                      {marketActionType === 'auction' && (
                        <div>
                          <label className="block text-xs font-bold text-slate-400 mb-1">Starting Bid (B$)</label>
                          <input
                            type="number"
                            min={10}
                            max={1000}
                            value={customAuctionStartPrice}
                            onChange={(e) => setCustomAuctionStartPrice(Number(e.target.value))}
                            className="w-full px-4 py-2 rounded-2xl border text-xs font-bold bg-slate-950 border-slate-700 text-slate-200 outline-none"
                          />
                        </div>
                      )}

                      <button
                        onClick={handleCreateListing}
                        className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-black text-xs shadow-lg hover:brightness-110 cursor-pointer active:scale-95"
                      >
                        Publish Listing Now
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Active Market Listings Grid */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-black text-sm flex items-center gap-2">
                  <ShoppingBag className="w-4 h-4 text-cyan-400" />
                  <span>Live Community Market Listings ({marketListings.length})</span>
                </h3>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                    New Drops Every 6m
                  </span>
                  <span className="text-[11px] font-mono font-bold px-2.5 py-1 rounded-full bg-slate-900 border border-slate-700 text-cyan-300 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    Next Drop: {formatFlashTime(Math.max(1, Math.ceil((marketLastDropAt + MARKET_DROP_INTERVAL_MS - marketNow) / 1000)))}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {marketListings.map((listing) => {
                  const isUserSeller = listing.sellerName === avatarConfig.name;
                  const isHighestBidder = listing.highestBidder === avatarConfig.name;
                  const remainingSec = Math.max(0, Math.ceil((listing.expiresAt - marketNow) / 1000));
                  const isExpired = remainingSec <= 0;
                  const nextBidAmount = (listing.currentBid || listing.price) + 10;

                  return (
                    <div
                      key={listing.id}
                      className={`p-4 rounded-3xl border flex flex-col justify-between space-y-2 ${
                        isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className={`text-[10px] uppercase font-black px-2 py-0.5 rounded-xl ${
                          listing.type === 'sale'
                            ? 'bg-cyan-500/20 text-cyan-300'
                            : 'bg-purple-500/20 text-purple-300'
                        }`}>
                          {listing.type === 'sale' ? 'Flash Sale' : `Live Auction (${listing.bidsCount} bids)`}
                        </span>
                        <span className="text-[11px] font-mono font-bold text-slate-400 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {isExpired ? 'Expired' : `${formatFlashTime(remainingSec)} left`}
                        </span>
                      </div>

                      <div>
                        <h4 className="font-extrabold text-sm">{listing.itemName}</h4>
                        <p className="text-[11px] text-slate-400">Seller: {listing.sellerName}</p>
                        <div className="flex items-center gap-1 text-xs font-black text-amber-400 mt-1">
                          <Coins className="w-3.5 h-3.5 fill-amber-400" />
                          <span>{listing.price} B$</span>
                          {listing.type === 'sale' ? (
                            <span className="text-[10px] text-emerald-400 ml-1">(-20% Off)</span>
                          ) : isHighestBidder ? (
                            <span className="text-[10px] text-emerald-400 ml-1">• Top Bid!</span>
                          ) : null}
                        </div>
                      </div>

                      {isUserSeller ? (
                        <div className="py-1.5 px-3 rounded-xl bg-slate-800 text-slate-400 text-center text-xs font-bold">
                          Your Active Listing
                        </div>
                      ) : listing.type === 'auction' && isHighestBidder ? (
                        <div className="py-2 px-3 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-center text-xs font-black">
                          Highest Bidder (Claims on end)
                        </div>
                      ) : (
                        <button
                          disabled={isExpired}
                          onClick={() => {
                            if (isExpired) return;
                            const cost = listing.type === 'sale' ? listing.price : nextBidAmount;
                            if (bloxCoins < cost) {
                              setNotEnoughCoinsNotice(`Need ${cost} B$ to ${listing.type === 'sale' ? 'buy' : 'bid'}!`);
                              setTimeout(() => setNotEnoughCoinsNotice(null), 3000);
                              return;
                            }
                            soundEngine.playCoin();
                            onDeductCoins(cost);

                            if (listing.type === 'sale') {
                              onAddOwnedItem(listing.itemId);
                              onUpdateMarketListings?.(marketListings.filter((m) => m.id !== listing.id));
                              confetti({ particleCount: 60 });
                              setMarketStatusNotice(`Purchased ${listing.itemName} from ${listing.sellerName}!`);
                              setTimeout(() => setMarketStatusNotice(null), 3000);
                            } else {
                              const updated = marketListings.map((m) =>
                                m.id === listing.id
                                  ? {
                                      ...m,
                                      price: nextBidAmount,
                                      currentBid: nextBidAmount,
                                      bidsCount: m.bidsCount + 1,
                                      highestBidder: avatarConfig.name,
                                    }
                                  : m
                              );
                              onUpdateMarketListings?.(updated);
                              confetti({ particleCount: 35, spread: 50 });
                              setMarketStatusNotice(`Placed ${nextBidAmount} B$ bid on ${listing.itemName}! Auto-claims if top bid when timer ends.`);
                              setTimeout(() => setMarketStatusNotice(null), 4000);
                            }
                          }}
                          className={`w-full py-2 rounded-2xl font-black text-xs shadow-md transition-all ${
                            isExpired
                              ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                              : 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer active:scale-95'
                          }`}
                        >
                          {listing.type === 'sale' ? `Buy for ${listing.price} B$` : `Place Bid (${nextBidAmount} B$)`}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Tab Content: Profile Pic Upgrades */}
        {activeTab === 'pfp' && (
          <div className="space-y-6">
            <div className={`p-5 rounded-3xl border flex flex-col sm:flex-row items-center gap-6 ${
              isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
            }`}>
              {/* Profile Pic Preview Card */}
              <div className="relative shrink-0 flex flex-col items-center">
                <div className={`w-28 h-28 rounded-3xl border-4 overflow-hidden flex items-center justify-center shadow-xl transition-all ${
                  currentPfp.frame === 'golden_sparkle' 
                    ? 'border-amber-400 shadow-amber-500/30' 
                    : currentPfp.frame === 'diamond_crest'
                      ? 'border-cyan-400 shadow-cyan-500/30'
                      : currentPfp.frame === 'neon_matrix'
                        ? 'border-emerald-400 shadow-emerald-500/30'
                        : currentPfp.frame === 'rainbow_pulse'
                          ? 'border-purple-400 shadow-purple-500/30'
                          : 'border-slate-700'
                } ${
                  currentPfp.bgTheme === 'cyberpunk'
                    ? 'bg-gradient-to-tr from-purple-900 via-pink-900 to-indigo-900'
                    : currentPfp.bgTheme === 'sunset'
                      ? 'bg-gradient-to-tr from-orange-600 via-pink-600 to-amber-500'
                      : currentPfp.bgTheme === 'void'
                        ? 'bg-gradient-to-tr from-black via-slate-950 to-purple-950'
                        : currentPfp.bgTheme === 'golden_vault'
                          ? 'bg-gradient-to-tr from-amber-600 via-yellow-500 to-amber-700'
                          : 'bg-slate-800'
                }`}>
                  <img
                    src={generateAvatarPortraitUrl(avatarConfig, 160)}
                    alt="Avatar Profile Picture"
                    className="w-full h-full object-cover"
                  />
                </div>
                <span className="text-[11px] font-bold text-slate-400 mt-2">Preview Avatar PFP</span>
              </div>

              {/* Options */}
              <div className="space-y-4 flex-1">
                {/* Poses */}
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Avatar Pose</h4>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { id: 'normal', label: '🧍 Classic' },
                      { id: 'thumbs_up', label: '👍 Thumbs Up' },
                      { id: 'salute', label: '🫡 Hero Salute' },
                      { id: 'cool', label: '😎 Chill Shades' },
                      { id: 'warrior', label: '⚔️ Battle Stance' },
                    ].map((p) => (
                      <button
                        key={p.id}
                        onClick={() => updateProfileStyle({ pose: p.id as any })}
                        className={`px-3 py-1.5 rounded-2xl text-xs font-extrabold border transition-all cursor-pointer ${
                          currentPfp.pose === p.id 
                            ? 'bg-purple-600 text-white border-purple-400' 
                            : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Frames */}
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Prestige Frame</h4>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { id: 'default', label: 'Default Gray' },
                      { id: 'golden_sparkle', label: '✨ Golden Sparkle' },
                      { id: 'diamond_crest', label: '💎 Diamond Crest' },
                      { id: 'neon_matrix', label: '🟢 Neon Matrix' },
                      { id: 'rainbow_pulse', label: '🌈 Rainbow Pulse' },
                    ].map((f) => (
                      <button
                        key={f.id}
                        onClick={() => updateProfileStyle({ frame: f.id as any })}
                        className={`px-3 py-1.5 rounded-2xl text-xs font-extrabold border transition-all cursor-pointer ${
                          currentPfp.frame === f.id 
                            ? 'bg-purple-600 text-white border-purple-400' 
                            : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Background Themes */}
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Profile Background</h4>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { id: 'studio', label: 'Studio Neutral' },
                      { id: 'cyberpunk', label: 'Cyber Neon' },
                      { id: 'sunset', label: 'Sunset Horizon' },
                      { id: 'void', label: 'Cosmic Void' },
                      { id: 'golden_vault', label: 'Golden Vault' },
                    ].map((b) => (
                      <button
                        key={b.id}
                        onClick={() => updateProfileStyle({ bgTheme: b.id as any })}
                        className={`px-3 py-1.5 rounded-2xl text-xs font-extrabold border transition-all cursor-pointer ${
                          currentPfp.bgTheme === b.id 
                            ? 'bg-purple-600 text-white border-purple-400' 
                            : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
                        }`}
                      >
                        {b.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Achievement & Profile Badges Showcase */}
            <div
              className={`p-5 rounded-3xl border space-y-4 ${
                isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Award className="w-5 h-5 text-amber-400" />
                  <div>
                    <h4 className="text-sm font-black">Achievement Profile Badges</h4>
                    <p className="text-xs text-slate-400">
                      Stored on your profile and visible on hover cards and Friends Hub
                    </p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-xl bg-amber-500/15 border border-amber-500/30 text-xs font-black text-amber-400">
                  {(avatarConfig.badges || []).length} / {PROFILE_BADGES.length} Earned
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {PROFILE_BADGES.map((badge) => {
                  const unlocked = (avatarConfig.badges || []).includes(badge.id);
                  return (
                    <div
                      key={badge.id}
                      className={`p-3 rounded-2xl border transition-all flex flex-col justify-between gap-2 ${
                        unlocked
                          ? `bg-gradient-to-br ${badge.gradient} ${badge.borderColor} shadow-md`
                          : isDarkMode
                            ? 'bg-slate-950/60 border-slate-800/80 opacity-65'
                            : 'bg-slate-100 border-slate-200 opacity-70'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-2xl">{badge.icon}</span>
                        <span
                          className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded ${
                            unlocked
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                              : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {unlocked ? 'Earned' : badge.rarity}
                        </span>
                      </div>

                      <div>
                        <h5 className={`text-xs font-black ${unlocked ? (isDarkMode ? badge.textColor : 'text-slate-900') : ''}`}>
                          {badge.name}
                        </h5>
                        <p className="text-[11px] text-slate-400 leading-snug mt-0.5">
                          {badge.description}
                        </p>
                      </div>

                      <div className="pt-1 border-t border-slate-800/40 text-[10px] font-bold flex items-center gap-1 text-slate-400">
                        {unlocked ? (
                          <span className="text-emerald-400 flex items-center gap-1">
                            <Check className="w-3 h-3" /> Active on Profile
                          </span>
                        ) : (
                          <span className="flex items-center gap-1">
                            <Lock className="w-3 h-3" /> {badge.requirementText}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
