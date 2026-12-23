/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BloxAd } from '../types/game';

export const BLOX_ADS: BloxAd[] = [
  {
    id: 'ad_video_bloxy_energy',
    title: 'Bloxy Energy Drink: Max Hyperdrive',
    tagline: 'Check out the latest cyber gear and Limited UGC drops in the Avatar Shop — 3 new Limiteds daily!',
    sponsor: 'Bloxy Energy Corp',
    actionLabel: 'Watch 20s Video Ad',
    icon: '⚡',
    bgGradient: 'linear-gradient(135deg, #f59e0b 0%, #ea580c 50%, #e11d48 100%)',
    target: 'shop',
    isVideo: true,
    videoDuration: 20,
    isBigBanner: true,
  },
  {
    id: 'ad_rainbow_obby_stage15',
    title: 'Play Rainbow Obby: 50 Stages of Parkour!',
    tagline: 'Forgiving sky platforms, speed runways, disappearing neon tiles, and the golden summit trophy!',
    sponsor: 'NovaStudio_Official',
    actionLabel: 'Play Game Now',
    icon: '🌈',
    bgGradient: 'linear-gradient(135deg, #06b6d4 0%, #3b82f6 50%, #8b5cf6 100%)',
    target: 'game',
    targetWorldId: 'rainbow_obby',
    isBigBanner: true,
  },
  {
    id: 'ad_supreme_pass',
    title: 'Upgrade to NovaBlox Supreme (5,000 B$)',
    tagline: 'Unlock Free NovaTunes Music Pass, Supreme-Only Servers, Royal Menu Themes, and Celestial Crown UGC!',
    sponsor: 'NovaBlox Supreme Guild',
    actionLabel: 'View Supreme Tier',
    icon: '👑',
    bgGradient: 'linear-gradient(135deg, #eab308 0%, #ca8a04 50%, #713f12 100%)',
    target: 'supreme',
    isBigBanner: true,
  },
  {
    id: 'ad_avatar_fashion',
    title: 'Daily Limited UGC: 3 New Drops Today!',
    tagline: 'Snag today’s rotating Limited Hats, Seraph Wings & Auras before midnight wipes unowned stock!',
    sponsor: 'BloxStreet High Fashion',
    actionLabel: 'Browse Avatar Shop',
    icon: '💎',
    bgGradient: 'linear-gradient(135deg, #7c3aed 0%, #9333ea 50%, #c026d3 100%)',
    target: 'shop',
  },
  {
    id: 'ad_video_laser_arena',
    title: 'Cyber Laser Tag: Neon Showdown Trailer',
    tagline: 'Watch the high-octane cyber arena preview and jump straight into the sniper tower!',
    sponsor: 'CyberBlaster Interactive',
    actionLabel: 'Watch 20s Video Ad',
    icon: '🔫',
    bgGradient: 'linear-gradient(135deg, #ef4444 0%, #dc2626 50%, #7f1d1d 100%)',
    target: 'game',
    targetWorldId: 'laser_arena',
    isVideo: true,
    videoDuration: 20,
  },
];
