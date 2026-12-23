/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BloxAd } from '../types/game';

export type AdPresenterId = 'chad' | 'marcus' | 'arthur' | 'devon_sam';

export interface AdPresenterProfile {
  id: AdPresenterId;
  name: string;
  role: string;
  shortLabel: string;
  skinColor: string;
  hairColor: string;
  outfitPrimary: string;
  outfitSecondary: string;
  accentColor: string;
  studioTop: string;
  studioBottom: string;
  spotlightColor: string;
  voicePitch: number;
  voiceRate: number;
  propType: 'energy_can' | 'blaster' | 'crown_pillow' | 'megaphone';
  coHostName: string;
  coHostOutfit: string;
  coHostSkin: string;
  coHostHair: string;
  hasSunglasses?: boolean;
  hasHeadset?: boolean;
  hasBeard?: boolean;
  hasTie?: boolean;
  isDuo?: boolean;
  jingleRootHz: number;
}

export interface CommercialScene {
  id: string;
  label: string;
  startSec: number;
  endSec: number;
  badge: string;
  headline: string;
  speechText: string;
  cameraStyle: 'hook_zoom' | 'product_pedestal' | 'twin_reaction' | 'cta_starburst';
  gesture: 'point' | 'hold_prop' | 'celebrate' | 'thumbs_up';
  coHostLine: string;
  calloutBadge: string;
}

export const AD_PRESENTERS: Record<AdPresenterId, AdPresenterProfile> = {
  chad: {
    id: 'chad',
    name: 'Chad "HypeMax" Miller',
    role: 'Official Energy Spokesperson',
    shortLabel: 'Chad (Hype Host)',
    skinColor: '#f1c27d',
    hairColor: '#451a03',
    outfitPrimary: '#ea580c',
    outfitSecondary: '#fbbf24',
    accentColor: '#facc15',
    studioTop: '#431407',
    studioBottom: '#7c2d12',
    spotlightColor: 'rgba(251, 191, 36, 0.28)',
    voicePitch: 1.08,
    voiceRate: 1.08,
    propType: 'energy_can',
    coHostName: 'Kyle',
    coHostOutfit: '#0284c7',
    coHostSkin: '#e0ac69',
    coHostHair: '#1e293b',
    hasSunglasses: true,
    jingleRootHz: 261.63, // C4 upbeat
  },
  marcus: {
    id: 'marcus',
    name: 'Marcus "Clutch" Vance',
    role: 'Pro Arena Reviewer & Streamer',
    shortLabel: 'Marcus (Pro Gamer)',
    skinColor: '#c68642',
    hairColor: '#0f172a',
    outfitPrimary: '#dc2626',
    outfitSecondary: '#1e293b',
    accentColor: '#38bdf8',
    studioTop: '#0f172a',
    studioBottom: '#450a0a',
    spotlightColor: 'rgba(56, 189, 248, 0.26)',
    voicePitch: 0.94,
    voiceRate: 1.06,
    propType: 'blaster',
    coHostName: 'Tariq',
    coHostOutfit: '#7c3aed',
    coHostSkin: '#8d5524',
    coHostHair: '#09090b',
    hasHeadset: true,
    hasBeard: true,
    jingleRootHz: 220.0, // A3 cyber
  },
  arthur: {
    id: 'arthur',
    name: 'Arthur Pendelton III',
    role: 'VIP Brand Ambassador',
    shortLabel: 'Arthur (VIP Suit)',
    skinColor: '#f5d0b5',
    hairColor: '#64748b',
    outfitPrimary: '#1e293b',
    outfitSecondary: '#eab308',
    accentColor: '#fde047',
    studioTop: '#1c1917',
    studioBottom: '#422006',
    spotlightColor: 'rgba(250, 204, 21, 0.25)',
    voicePitch: 0.86,
    voiceRate: 0.98,
    propType: 'crown_pillow',
    coHostName: 'Reggie',
    coHostOutfit: '#334155',
    coHostSkin: '#d29b72',
    coHostHair: '#334155',
    hasTie: true,
    hasBeard: true,
    jingleRootHz: 293.66, // D4 classy
  },
  devon_sam: {
    id: 'devon_sam',
    name: 'Devon & Sam',
    role: 'Community Showcase Duo',
    shortLabel: 'Devon & Sam (Duo)',
    skinColor: '#e0ac69',
    hairColor: '#1f2937',
    outfitPrimary: '#0891b2',
    outfitSecondary: '#ec4899',
    accentColor: '#22d3ee',
    studioTop: '#1e1b4b',
    studioBottom: '#0e7490',
    spotlightColor: 'rgba(236, 72, 153, 0.26)',
    voicePitch: 1.12,
    voiceRate: 1.1,
    propType: 'megaphone',
    coHostName: 'Sam',
    coHostOutfit: '#9333ea',
    coHostSkin: '#f1c27d',
    coHostHair: '#78350f',
    isDuo: true,
    jingleRootHz: 329.63, // E4 party
  },
};

export const AD_PRESENTER_LIST: AdPresenterProfile[] = [
  AD_PRESENTERS.chad,
  AD_PRESENTERS.marcus,
  AD_PRESENTERS.arthur,
  AD_PRESENTERS.devon_sam,
];

export function pickPresenterForAd(ad: BloxAd): AdPresenterProfile {
  if (ad.presenterId && AD_PRESENTERS[ad.presenterId]) {
    return AD_PRESENTERS[ad.presenterId];
  }

  const key = `${ad.id} ${ad.title} ${ad.sponsor}`.toLowerCase();
  if (key.includes('laser') || key.includes('cyber') || key.includes('arena') || key.includes('shoot') || key.includes('blaster')) {
    return AD_PRESENTERS.marcus;
  }
  if (key.includes('supreme') || key.includes('vip') || key.includes('crown') || key.includes('fashion') || key.includes('ugc') || key.includes('luxury')) {
    return AD_PRESENTERS.arthur;
  }
  if (key.includes('obby') || key.includes('parkour') || key.includes('pizza') || key.includes('rainbow') || key.includes('party') || key.includes('duo')) {
    return AD_PRESENTERS.devon_sam;
  }
  if (key.includes('bloxy') || key.includes('energy')) {
    return AD_PRESENTERS.chad;
  }

  // Deterministic fallback hash so each custom ad always keeps the same guy
  let hash = 0;
  for (let i = 0; i < ad.id.length; i++) {
    hash = (hash * 31 + ad.id.charCodeAt(i)) >>> 0;
  }
  return AD_PRESENTER_LIST[hash % AD_PRESENTER_LIST.length];
}

function cleanSpeech(text: string): string {
  return text
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function estimateSceneSpeechSec(text: string, voiceRate = 1.0): number {
  const words = cleanSpeech(text).split(/\s+/).filter(Boolean).length;
  // Average Web Speech API pace is ~2.35 words/sec at rate 1.0; add slight breathing room for punctuation & scene beat.
  const punctuationPauses = (text.match(/[.!?]/g) || []).length * 0.28 + (text.match(/[,;:]/g) || []).length * 0.12;
  const safeRate = Math.max(0.75, Math.min(1.5, voiceRate));
  return Math.max(3.8, words / (2.35 * safeRate) + punctuationPauses + 0.55);
}

function finalizeSceneTimings(
  scenes: Omit<CommercialScene, 'startSec' | 'endSec'>[],
  voiceRate: number,
  minTotalDurationSec?: number
): CommercialScene[] {
  const rawDurations = scenes.map((sc) => estimateSceneSpeechSec(sc.speechText, voiceRate));
  const rawTotal = rawDurations.reduce((sum, d) => sum + d, 0);
  const scale = minTotalDurationSec && minTotalDurationSec > rawTotal ? minTotalDurationSec / rawTotal : 1;

  let cursor = 0;
  return scenes.map((sc, idx) => {
    const dur = Math.round(rawDurations[idx] * scale * 10) / 10;
    const startSec = cursor;
    const endSec = cursor + dur;
    cursor = endSec;
    return { ...sc, startSec, endSec };
  });
}

export function buildCommercialScenes(
  ad: BloxAd,
  presenter: AdPresenterProfile,
  minDurationSec = 20
): CommercialScene[] {
  const cleanTitle = cleanSpeech(ad.title) || 'NovaBlox Featured Pick';
  const cleanSponsor = cleanSpeech(ad.sponsor) || 'NovaBlox Sponsor';
  const cleanTagline = cleanSpeech(ad.tagline) || 'Check it out right now on NovaBlox!';
  const cleanAction = cleanSpeech(ad.actionLabel) || 'Check It Out';

  // Custom hilarious scripts for built-in flagship commercials
  if (ad.id === 'ad_video_bloxy_energy') {
    return finalizeSceneTimings(
      [
        {
          id: 'hook',
          label: 'Hook',
          badge: 'LIVE STUDIO SPOT',
          headline: 'HOLD EVERYTHING!',
          speechText: 'Hold everything, gamers! Stop scrolling! I am Chad Miller, and Bloxy Energy just broke the speed limit!',
          cameraStyle: 'hook_zoom',
          gesture: 'point',
          coHostLine: 'WHOA!!',
          calloutBadge: '⚡ MAX HYPERDRIVE',
        },
        {
          id: 'product',
          label: 'Showcase',
          badge: 'OFFICIAL SPONSOR',
          headline: 'Bloxy Energy + Daily UGC',
          speechText: 'One sip of Bloxy Energy and you are rocking fresh cyber gear and three brand new Limited drops every single day!',
          cameraStyle: 'product_pedestal',
          gesture: 'hold_prop',
          coHostLine: 'SO SHINY!',
          calloutBadge: '💎 3 DROPS DAILY',
        },
        {
          id: 'reaction',
          label: 'Reaction',
          badge: 'LIVE TESTIMONIAL',
          headline: 'Even Kyle lost his mind!',
          speechText: 'Look at my guy Kyle right here! He tried it once and instantly beat forty obby stages without blinking! One hundred percent real!',
          cameraStyle: 'twin_reaction',
          gesture: 'celebrate',
          coHostLine: '100% REAL!',
          calloutBadge: '⭐ 5.0 / 5 RATED',
        },
        {
          id: 'cta',
          label: 'Offer',
          badge: 'SPONSORED BY BLOXY ENERGY',
          headline: 'Hit the Shop Right Now!',
          speechText: 'Do not wait! Sponsored by Bloxy Energy Corp. Smash that button and check out the Avatar Shop before midnight!',
          cameraStyle: 'cta_starburst',
          gesture: 'thumbs_up',
          coHostLine: 'GO GO GO!',
          calloutBadge: '🔥 LIMITED TIME',
        },
      ],
      presenter.voiceRate,
      minDurationSec
    );
  }

  if (ad.id === 'ad_video_laser_arena') {
    return finalizeSceneTimings(
      [
        {
          id: 'hook',
          label: 'Hook',
          badge: 'BREAKING ARENA DROP',
          headline: 'EYES ON THE SCREEN!',
          speechText: 'Yo squad, Marcus Vance here! Put down your snacks because Cyber Laser Tag just dropped a crazy update!',
          cameraStyle: 'hook_zoom',
          gesture: 'point',
          coHostLine: 'NO WAY!',
          calloutBadge: '🔫 CYBER SHOWDOWN',
        },
        {
          id: 'product',
          label: 'Showcase',
          badge: 'WEAPON SHOWCASE',
          headline: 'Neon Sniper Tower!',
          speechText: 'Grab the turbo laser blaster, rocket off the neon jump pads, and take over the sniper tower right now!',
          cameraStyle: 'product_pedestal',
          gesture: 'hold_prop',
          coHostLine: 'SO CLEAN!',
          calloutBadge: '🎯 PRO APPROVED',
        },
        {
          id: 'reaction',
          label: 'Reaction',
          badge: 'SQUAD REACTION',
          headline: 'Chat is going WILD!',
          speechText: 'Tariq jumped in thinking he was unstoppable and got zapped three times in ten seconds! This arena is pure hype!',
          cameraStyle: 'twin_reaction',
          gesture: 'celebrate',
          coHostLine: 'GOT ME!',
          calloutBadge: '🔥 #1 TRENDING',
        },
        {
          id: 'cta',
          label: 'Offer',
          badge: `SPONSORED BY ${cleanSponsor.toUpperCase()}`,
          headline: 'Drop Into the Arena!',
          speechText: 'Sponsored by CyberBlaster Interactive. Click continue, squad up, and prove you own the neon arena!',
          cameraStyle: 'cta_starburst',
          gesture: 'thumbs_up',
          coHostLine: 'SEE YOU IN!',
          calloutBadge: '⚡ PLAY NOW',
        },
      ],
      presenter.voiceRate,
      minDurationSec
    );
  }

  // Dynamic spokesperson script tailored to ANY built-in or user-created sponsored ad
  return finalizeSceneTimings(
    [
      {
        id: 'hook',
        label: 'Hook',
        badge: 'SPONSORED BROADCAST',
        headline: `BIG NEWS FROM ${cleanSponsor.toUpperCase()}!`,
        speechText: `Hey NovaBlox! ${presenter.name} here with a huge sponsored shoutout from ${cleanSponsor}!`,
        cameraStyle: 'hook_zoom',
        gesture: 'point',
        coHostLine: 'CHECK IT!',
        calloutBadge: '📢 PAID SPONSOR',
      },
      {
        id: 'product',
        label: 'Showcase',
        badge: 'FEATURED SPOTLIGHT',
        headline: cleanTitle,
        speechText: `Everybody is talking about ${cleanTitle}! ${cleanTagline}`,
        cameraStyle: 'product_pedestal',
        gesture: 'hold_prop',
        coHostLine: 'WAIT WHAT?!',
        calloutBadge: '✨ FEATURED AD',
      },
      {
        id: 'reaction',
        label: 'Reaction',
        badge: 'LIVE STUDIO REACTION',
        headline: `${presenter.coHostName} Approves!`,
        speechText: `I showed this to ${presenter.coHostName} backstage and we could not believe how awesome it is! You definitely need to try this today!`,
        cameraStyle: 'twin_reaction',
        gesture: 'celebrate',
        coHostLine: 'SO GOOD!',
        calloutBadge: '⭐ 5.0 / 5 HYPE',
      },
      {
        id: 'cta',
        label: 'Offer',
        badge: `SPONSORED BY ${cleanSponsor.toUpperCase()}`,
        headline: cleanAction,
        speechText: `Huge thanks to ${cleanSponsor} for sponsoring this broadcast. Hit ${cleanAction} right now and tell them ${presenter.name} sent you!`,
        cameraStyle: 'cta_starburst',
        gesture: 'thumbs_up',
        coHostLine: 'DO IT NOW!',
        calloutBadge: '🏆 SPONSORED',
      },
    ],
    presenter.voiceRate,
    minDurationSec
  );
}
