/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef } from 'react';
import { BloxAd } from '../types/game';
import { AdPresenterProfile, CommercialScene } from '../utils/adCommercials';

interface SponsoredVideoCanvasProps {
  ad: BloxAd;
  presenter: AdPresenterProfile;
  scenes: CommercialScene[];
  elapsedSec: number;
  durationSec: number;
  isPlaying: boolean;
  isMuted: boolean;
  speechResetToken?: number;
  onSpeechBusySceneChange?: (sceneId: string | null) => void;
}

const CANVAS_W = 960;
const CANVAS_H = 540;

interface ConfettiDot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rot: number;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawProp(
  ctx: CanvasRenderingContext2D,
  propType: AdPresenterProfile['propType'],
  x: number,
  y: number,
  t: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(t * 5) * 0.08);

  if (propType === 'energy_can') {
    // Glowing Bloxy Energy Can
    const glow = ctx.createRadialGradient(0, 0, 6, 0, 0, 48);
    glow.addColorStop(0, 'rgba(250, 204, 21, 0.7)');
    glow.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 48, 0, Math.PI * 2);
    ctx.fill();

    drawRoundedRect(ctx, -18, -32, 36, 62, 6);
    const canGrad = ctx.createLinearGradient(-18, 0, 18, 0);
    canGrad.addColorStop(0, '#c2410c');
    canGrad.addColorStop(0.45, '#facc15');
    canGrad.addColorStop(1, '#ea580c');
    ctx.fillStyle = canGrad;
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Aluminum rim
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(-16, -34, 32, 6);
    ctx.fillRect(-15, 28, 30, 4);

    // Lightning bolt
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(4, -18);
    ctx.lineTo(-9, 2);
    ctx.lineTo(0, 2);
    ctx.lineTo(-4, 18);
    ctx.lineTo(10, -2);
    ctx.lineTo(1, -2);
    ctx.closePath();
    ctx.fill();
  } else if (propType === 'blaster') {
    // Cyber Laser Blaster
    const glow = ctx.createRadialGradient(26, -6, 4, 26, -6, 40);
    glow.addColorStop(0, 'rgba(56, 189, 248, 0.85)');
    glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(26, -6, 40, 0, Math.PI * 2);
    ctx.fill();

    drawRoundedRect(ctx, -28, -14, 56, 22, 6);
    ctx.fillStyle = '#1e293b';
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Barrel glow strip
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(-16, -7, 36, 6);
    // Handle
    drawRoundedRect(ctx, -18, 6, 14, 24, 4);
    ctx.fillStyle = '#dc2626';
    ctx.fill();
    // Muzzle spark
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.arc(32, -3, 6 + Math.sin(t * 18) * 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (propType === 'crown_pillow') {
    // Royal velvet cushion + gold crown
    drawRoundedRect(ctx, -32, -6, 64, 26, 10);
    ctx.fillStyle = '#991b1b';
    ctx.fill();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(-22, -6);
    ctx.lineTo(-26, -30);
    ctx.lineTo(-10, -18);
    ctx.lineTo(0, -38);
    ctx.lineTo(10, -18);
    ctx.lineTo(26, -30);
    ctx.lineTo(22, -6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Crown jewels
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(0, -14, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(-13, -12, 3, 0, Math.PI * 2);
    ctx.arc(13, -12, 3, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Hype Megaphone with pulsing sound rings
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(-24, -8);
    ctx.lineTo(24, -26);
    ctx.lineTo(24, 18);
    ctx.lineTo(-24, 6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = '#ec4899';
    ctx.fillRect(16, -24, 8, 40);
    ctx.fillStyle = '#06b6d4';
    ctx.fillRect(-20, 6, 12, 22);

    // Sound waves
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3;
    for (let i = 0; i < 2; i++) {
      const wave = ((t * 4 + i * 0.5) % 1) * 28;
      ctx.globalAlpha = 1 - wave / 28;
      ctx.beginPath();
      ctx.arc(26, -4, 12 + wave, -0.7, 0.7);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}

interface DrawGuyOptions {
  x: number;
  y: number;
  scale: number;
  skin: string;
  hair: string;
  outfitPrimary: string;
  outfitSecondary: string;
  t: number;
  talking: boolean;
  gesture: CommercialScene['gesture'];
  hasSunglasses?: boolean;
  hasHeadset?: boolean;
  hasBeard?: boolean;
  hasTie?: boolean;
  propType?: AdPresenterProfile['propType'];
  flip?: boolean;
  excited?: boolean;
  nameTag?: string;
}

function drawSpokesperson(ctx: CanvasRenderingContext2D, opts: DrawGuyOptions) {
  const {
    x,
    y,
    scale,
    skin,
    hair,
    outfitPrimary,
    outfitSecondary,
    t,
    talking,
    gesture,
    hasSunglasses,
    hasHeadset,
    hasBeard,
    hasTie,
    propType,
    flip,
    excited,
  } = opts;

  const bob = Math.sin(t * (excited ? 10 : 5.5)) * (excited ? 8 : 4);
  const headTilt = Math.sin(t * 3.8) * (excited ? 0.08 : 0.045);
  const blink = (t % 3.6) > 3.45;
  const mouthOpen = talking ? Math.abs(Math.sin(t * 17)) * 12 + Math.abs(Math.cos(t * 23)) * 5 : 2;

  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(flip ? -scale : scale, scale);

  // Soft studio rim shadow behind character
  ctx.save();
  ctx.globalAlpha = 0.25;
  ctx.fillStyle = '#000';
  ctx.beginPath();
  ctx.ellipse(0, 175, 92, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Back/left arm
  ctx.save();
  const leftSwing = gesture === 'celebrate' ? -1.15 + Math.sin(t * 11) * 0.22 : -0.35 + Math.sin(t * 4) * 0.12;
  ctx.translate(-56, 36);
  ctx.rotate(leftSwing);
  drawRoundedRect(ctx, -20, -10, 40, 96, 18);
  ctx.fillStyle = outfitPrimary;
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 3;
  ctx.stroke();
  // Hand
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(0, 88, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.28)';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  if (gesture === 'thumbs_up' || gesture === 'celebrate') {
    // Raised thumb
    drawRoundedRect(ctx, 8, 66, 11, 22, 5);
    ctx.fillStyle = skin;
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // Torso / Jacket / Suit
  const torsoGrad = ctx.createLinearGradient(-68, 0, 68, 150);
  torsoGrad.addColorStop(0, outfitPrimary);
  torsoGrad.addColorStop(1, '#0f172a');
  drawRoundedRect(ctx, -68, 18, 136, 152, 34);
  ctx.fillStyle = torsoGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Inner shirt V / accent
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.moveTo(-24, 18);
  ctx.lineTo(0, 74);
  ctx.lineTo(24, 18);
  ctx.closePath();
  ctx.fill();

  if (hasTie) {
    // Royal silk tie + gold lapels
    ctx.fillStyle = outfitSecondary;
    ctx.beginPath();
    ctx.moveTo(0, 26);
    ctx.lineTo(-9, 44);
    ctx.lineTo(-6, 108);
    ctx.lineTo(0, 122);
    ctx.lineTo(6, 108);
    ctx.lineTo(9, 44);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = outfitSecondary;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-36, 20);
    ctx.lineTo(-6, 86);
    ctx.moveTo(36, 20);
    ctx.lineTo(6, 86);
    ctx.stroke();
  } else {
    // Zipper / hoodie trim stripe
    ctx.strokeStyle = outfitSecondary;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, 66);
    ctx.lineTo(0, 162);
    ctx.stroke();

    // Collar trim
    ctx.strokeStyle = outfitSecondary;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 20, 32, 0.15, Math.PI - 0.15);
    ctx.stroke();
  }

  // Front/right gesturing arm (with prop or pointing!)
  ctx.save();
  ctx.translate(58, 36);
  let rightAngle = 0.25;
  if (gesture === 'point') {
    rightAngle = -1.45 + Math.sin(t * 9) * 0.12;
  } else if (gesture === 'hold_prop') {
    rightAngle = -1.05 + Math.sin(t * 5) * 0.08;
  } else if (gesture === 'celebrate') {
    rightAngle = -2.0 + Math.sin(t * 11) * 0.25;
  } else if (gesture === 'thumbs_up') {
    rightAngle = -1.25 + Math.sin(t * 6) * 0.1;
  }
  ctx.rotate(rightAngle);
  drawRoundedRect(ctx, -20, -10, 40, 96, 18);
  ctx.fillStyle = outfitPrimary;
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Right Hand
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(0, 88, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.28)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  if (gesture === 'point') {
    // Pointing finger
    drawRoundedRect(ctx, -6, 94, 12, 26, 5);
    ctx.fillStyle = skin;
    ctx.fill();
    ctx.stroke();
  } else if (gesture === 'thumbs_up') {
    drawRoundedRect(ctx, -18, 66, 11, 22, 5);
    ctx.fillStyle = skin;
    ctx.fill();
    ctx.stroke();
  }

  // Held commercial prop
  if (propType && (gesture === 'hold_prop' || gesture === 'celebrate')) {
    ctx.save();
    ctx.translate(0, 102);
    ctx.rotate(-rightAngle);
    if (flip) ctx.scale(-1, 1);
    drawProp(ctx, propType, 0, 0, t);
    ctx.restore();
  }
  ctx.restore();

  // Neck
  ctx.fillStyle = skin;
  drawRoundedRect(ctx, -18, -14, 36, 40, 10);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.fillRect(-18, -10, 36, 10);

  // Head
  ctx.save();
  ctx.translate(0, -62);
  ctx.rotate(headTilt * 0.7);

  // Ears
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(-52, 4, 11, 0, Math.PI * 2);
  ctx.arc(52, 4, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(15,23,42,0.16)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Clean, even friendly head silhouette (no muddy uncanny shading)
  ctx.fillStyle = skin;
  drawRoundedRect(ctx, -52, -56, 104, 108, 42);
  ctx.fill();
  // Subtle soft bottom chin rim
  ctx.save();
  drawRoundedRect(ctx, -52, -56, 104, 108, 42);
  ctx.clip();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.06)';
  ctx.fillRect(-52, 34, 104, 24);
  // Warm rosy cheeks for a friendly, cheerful look
  ctx.fillStyle = 'rgba(251, 113, 133, 0.22)';
  ctx.beginPath();
  ctx.ellipse(-30, 14, 11, 6, 0, 0, Math.PI * 2);
  ctx.ellipse(30, 14, 11, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = 'rgba(15,23,42,0.18)';
  ctx.lineWidth = 2.5;
  drawRoundedRect(ctx, -52, -56, 104, 108, 42);
  ctx.stroke();

  // Soft, neat stylized hair cap
  ctx.fillStyle = hair;
  ctx.beginPath();
  ctx.moveTo(-53, -10);
  ctx.quadraticCurveTo(-56, -66, -12, -68);
  ctx.quadraticCurveTo(28, -74, 52, -38);
  ctx.quadraticCurveTo(58, -18, 52, -8);
  ctx.quadraticCurveTo(36, -34, 4, -36);
  ctx.quadraticCurveTo(-24, -38, -53, -10);
  ctx.closePath();
  ctx.fill();
  // Gentle soft hair highlight
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-24, -50);
  ctx.quadraticCurveTo(2, -58, 24, -44);
  ctx.stroke();

  // Neat rounded beard (softer alpha, friendly shape)
  if (hasBeard) {
    ctx.save();
    ctx.fillStyle = hair;
    ctx.globalAlpha = 0.72;
    ctx.beginPath();
    ctx.moveTo(-40, 20);
    ctx.quadraticCurveTo(-36, 52, 0, 52);
    ctx.quadraticCurveTo(36, 52, 40, 20);
    ctx.quadraticCurveTo(28, 36, 0, 38);
    ctx.quadraticCurveTo(-28, 36, -40, 20);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Friendly Eyes / Clean Sunglasses
  if (hasSunglasses) {
    ctx.fillStyle = '#0f172a';
    drawRoundedRect(ctx, -40, -16, 34, 21, 8);
    ctx.fill();
    drawRoundedRect(ctx, 6, -16, 34, 21, 8);
    ctx.fill();
    ctx.fillRect(-7, -10, 14, 5);
    ctx.strokeStyle = outfitSecondary;
    ctx.lineWidth = 2.5;
    drawRoundedRect(ctx, -40, -16, 34, 21, 8);
    ctx.stroke();
    drawRoundedRect(ctx, 6, -16, 34, 21, 8);
    ctx.stroke();
    // Subtle angled sheen
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    drawRoundedRect(ctx, -33, -12, 8, 12, 3);
    ctx.fill();
    drawRoundedRect(ctx, 13, -12, 8, 12, 3);
    ctx.fill();
  } else {
    // Classic warm cartoon eyes (no bulging stare!)
    if (blink) {
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(-20, -4, 7, 0.2, Math.PI - 0.2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(20, -4, 7, 0.2, Math.PI - 0.2);
      ctx.stroke();
    } else {
      const lookX = Math.sin(t * 1.4) * 1.5;
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.ellipse(-20 + lookX, -5, 6.2, excited ? 8.2 : 7.2, 0, 0, Math.PI * 2);
      ctx.ellipse(20 + lookX, -5, 6.2, excited ? 8.2 : 7.2, 0, 0, Math.PI * 2);
      ctx.fill();
      // Cute catchlight sparkles
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-18 + lookX, -8, 2.3, 0, Math.PI * 2);
      ctx.arc(22 + lookX, -8, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Soft curved friendly eyebrows
  const browLift = talking || excited ? -3 - Math.abs(Math.sin(t * 6)) * 1.8 : 0;
  ctx.strokeStyle = hair;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-31, -22 + browLift);
  ctx.quadraticCurveTo(-20, -27 + browLift, -10, -23 + browLift);
  ctx.moveTo(10, -23 + browLift);
  ctx.quadraticCurveTo(20, -27 + browLift, 31, -22 + browLift);
  ctx.stroke();

  // Gentle minimal button nose
  ctx.strokeStyle = 'rgba(15,23,42,0.18)';
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 8, 3.8, 0.15, Math.PI - 0.15);
  ctx.stroke();

  // Warm, friendly lip-synced smile (no creepy giant dark hole or tooth slab)
  const safeMouth = Math.min(8.5, Math.max(2.5, mouthOpen * 0.52));
  if (talking && safeMouth > 4.2) {
    ctx.fillStyle = '#7c2d12';
    ctx.beginPath();
    ctx.moveTo(-14, 21);
    ctx.quadraticCurveTo(0, 21 + safeMouth * 2.1, 14, 21);
    ctx.quadraticCurveTo(0, 22, -14, 21);
    ctx.closePath();
    ctx.fill();
    // Subtle smile outline
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Soft tiny tongue hint
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.ellipse(0, 21 + safeMouth * 1.25, 6.5, safeMouth * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Simple friendly curved smile
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 17, 13, 0.28, Math.PI - 0.28);
    ctx.stroke();
  }

  // Optional Gaming Headset
  if (hasHeadset) {
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(0, -8, 62, Math.PI + 0.15, -0.15);
    ctx.stroke();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Earcups
    drawRoundedRect(ctx, -70, -18, 18, 42, 8);
    ctx.fillStyle = '#1e293b';
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    drawRoundedRect(ctx, 52, -18, 18, 42, 8);
    ctx.fillStyle = '#1e293b';
    ctx.fill();
    ctx.stroke();

    // Boom mic
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-60, 14);
    ctx.quadraticCurveTo(-40, 38, -14, 34);
    ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(-14, 34, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore(); // head
  ctx.restore(); // character
}

function drawSpeechBubble(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  accent: string,
  t: number
) {
  const pulse = 1 + Math.sin(t * 10) * 0.05;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(pulse, pulse);
  ctx.rotate(Math.sin(t * 6) * 0.04);

  ctx.font = '900 18px system-ui, -apple-system, sans-serif';
  const w = Math.max(96, ctx.measureText(text).width + 30);
  const h = 42;

  ctx.fillStyle = '#ffffff';
  drawRoundedRect(ctx, -w / 2, -h / 2, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3.5;
  ctx.stroke();

  // Pointer tail
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(-8, h / 2 - 2);
  ctx.lineTo(0, h / 2 + 12);
  ctx.lineTo(10, h / 2 - 2);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#0f172a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 0, 1);

  ctx.restore();
}

function drawStudioBackground(
  ctx: CanvasRenderingContext2D,
  presenter: AdPresenterProfile,
  t: number,
  sceneStyle: CommercialScene['cameraStyle']
) {
  // Base studio gradient
  const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  grad.addColorStop(0, presenter.studioTop);
  grad.addColorStop(1, presenter.studioBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Sweeping studio spotlights
  for (let i = 0; i < 3; i++) {
    const baseX = 200 + i * 280;
    const sway = Math.sin(t * (1.2 + i * 0.35) + i * 2) * 140;
    const cone = ctx.createLinearGradient(baseX, 0, baseX + sway, CANVAS_H);
    cone.addColorStop(0, presenter.spotlightColor);
    cone.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(baseX - 30, -20);
    ctx.lineTo(baseX + 30, -20);
    ctx.lineTo(baseX + sway + 170, CANVAS_H);
    ctx.lineTo(baseX + sway - 170, CANVAS_H);
    ctx.closePath();
    ctx.fill();
  }

  // Unique TV set props per persona
  if (presenter.id === 'marcus') {
    // Cyber streamer LED wall stripes
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 7; i++) {
      const y = 70 + i * 60;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(CANVAS_W, y);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.3)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(60, 0);
    ctx.lineTo(180, CANVAS_H);
    ctx.moveTo(CANVAS_W - 60, 0);
    ctx.lineTo(CANVAS_W - 180, CANVAS_H);
    ctx.stroke();
    ctx.restore();
  } else if (presenter.id === 'arthur') {
    // Luxury golden showroom columns
    ctx.save();
    for (const cx of [70, 890]) {
      const pGrad = ctx.createLinearGradient(cx - 28, 0, cx + 28, 0);
      pGrad.addColorStop(0, 'rgba(250, 204, 21, 0.14)');
      pGrad.addColorStop(0.5, 'rgba(250, 204, 21, 0.34)');
      pGrad.addColorStop(1, 'rgba(250, 204, 21, 0.1)');
      ctx.fillStyle = pGrad;
      ctx.fillRect(cx - 26, 0, 52, CANVAS_H);
    }
    ctx.restore();
  } else if (presenter.id === 'chad') {
    // Equalizer bars pulsing in studio background
    ctx.save();
    ctx.fillStyle = 'rgba(251, 191, 36, 0.18)';
    for (let i = 0; i < 18; i++) {
      const barH = 40 + Math.abs(Math.sin(t * 7 + i * 0.7)) * 120;
      ctx.fillRect(i * 54 + 10, CANVAS_H - 120 - barH, 32, barH);
    }
    ctx.restore();
  } else {
    // Floating colorful blocks for Devon & Sam rooftop stage
    ctx.save();
    for (let i = 0; i < 8; i++) {
      const bx = ((i * 135 + t * 22) % (CANVAS_W + 80)) - 40;
      const by = 110 + Math.sin(t * 2 + i) * 45 + (i % 2) * 140;
      ctx.save();
      ctx.fillStyle = i % 2 === 0 ? 'rgba(34,211,238,0.2)' : 'rgba(236,72,153,0.2)';
      ctx.translate(bx, by);
      ctx.rotate(t * 0.5 + i);
      ctx.fillRect(-18, -18, 36, 36);
      ctx.restore();
    }
    ctx.restore();
  }

  // Rotating starburst for hook / CTA excitement
  if (sceneStyle === 'cta_starburst' || sceneStyle === 'hook_zoom') {
    ctx.save();
    ctx.translate(CANVAS_W / 2, CANVAS_H / 2 - 20);
    ctx.rotate(t * 0.35);
    ctx.fillStyle = sceneStyle === 'cta_starburst' ? 'rgba(255,255,255,0.09)' : 'rgba(255,255,255,0.05)';
    const rays = 14;
    for (let i = 0; i < rays; i++) {
      ctx.rotate((Math.PI * 2) / rays);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-28, -620);
      ctx.lineTo(28, -620);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Studio floor plane
  const floorGrad = ctx.createLinearGradient(0, CANVAS_H - 135, 0, CANVAS_H);
  floorGrad.addColorStop(0, 'rgba(0,0,0,0.45)');
  floorGrad.addColorStop(1, 'rgba(0,0,0,0.85)');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, CANVAS_H - 135, CANVAS_W, 135);

  ctx.strokeStyle = presenter.accentColor;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, CANVAS_H - 135);
  ctx.lineTo(CANVAS_W, CANVAS_H - 135);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function drawBroadcastOverlay(
  ctx: CanvasRenderingContext2D,
  ad: BloxAd,
  presenter: AdPresenterProfile,
  scene: CommercialScene,
  elapsedSec: number,
  durationSec: number,
  sceneProgress: number
) {
  // Top-left TV Channel Bug + ON AIR
  drawRoundedRect(ctx, 22, 18, 228, 34, 10);
  ctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const blink = Math.floor(elapsedSec * 2.5) % 2 === 0;
  ctx.fillStyle = blink ? '#ef4444' : '#991b1b';
  ctx.beginPath();
  ctx.arc(40, 35, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 12px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('ON AIR • NOVABLOX TV', 54, 35);

  // Top-right Callout + Timecode
  drawRoundedRect(ctx, CANVAS_W - 220, 18, 198, 34, 10);
  ctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
  ctx.fill();
  ctx.strokeStyle = presenter.accentColor;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = presenter.accentColor;
  ctx.font = '800 11px ui-monospace, monospace';
  ctx.textAlign = 'center';
  const curS = String(Math.floor(Math.min(elapsedSec, durationSec))).padStart(2, '0');
  const totS = String(Math.floor(durationSec)).padStart(2, '0');
  ctx.fillText(`00:${curS} / 00:${totS} • 1080p HD`, CANVAS_W - 121, 35);

  // Lower-third host badge during hook & product scenes
  if (scene.cameraStyle === 'hook_zoom' || scene.cameraStyle === 'product_pedestal') {
    const slide = Math.min(1, sceneProgress * 4);
    const lx = -260 + slide * 282;
    ctx.save();
    drawRoundedRect(ctx, lx, CANVAS_H - 148, 310, 50, 12);
    ctx.fillStyle = 'rgba(2, 6, 23, 0.88)';
    ctx.fill();
    ctx.fillStyle = presenter.accentColor;
    ctx.fillRect(lx, CANVAS_H - 148, 7, 50);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 15px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(presenter.name, lx + 18, CANVAS_H - 130);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '700 11px system-ui, -apple-system, sans-serif';
    ctx.fillText(`${presenter.role} • Sponsor: ${ad.sponsor}`, lx + 18, CANVAS_H - 111);
    ctx.restore();
  }

  // Karaoke-style live subtitle caption bar
  const words = scene.speechText.split(' ');
  const activeIdx = Math.min(words.length - 1, Math.floor(sceneProgress * words.length * 1.05));
  const chunkSize = 8;
  const chunkStart = Math.floor(activeIdx / chunkSize) * chunkSize;
  const visibleWords = words.slice(chunkStart, chunkStart + chunkSize);

  drawRoundedRect(ctx, 72, CANVAS_H - 82, CANVAS_W - 144, 60, 16);
  ctx.fillStyle = 'rgba(2, 6, 23, 0.88)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Measure line for centered word-by-word highlight
  ctx.font = '800 20px system-ui, -apple-system, sans-serif';
  const spaceW = ctx.measureText(' ').width;
  const widths = visibleWords.map((w) => ctx.measureText(w).width);
  const totalW = widths.reduce((sum, w) => sum + w, 0) + spaceW * Math.max(0, visibleWords.length - 1);
  let cursorX = (CANVAS_W - totalW) / 2;

  visibleWords.forEach((word, i) => {
    const globalIdx = chunkStart + i;
    const isCurrent = globalIdx === activeIdx;
    const isPast = globalIdx < activeIdx;
    ctx.fillStyle = isCurrent ? presenter.accentColor : isPast ? '#ffffff' : 'rgba(255,255,255,0.52)';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(word, cursorX, CANVAS_H - 52);
    cursorX += widths[i] + spaceW;
  });
}

export const SponsoredVideoCanvas: React.FC<SponsoredVideoCanvasProps> = ({
  ad,
  presenter,
  scenes,
  elapsedSec,
  durationSec,
  isPlaying,
  isMuted,
  speechResetToken = 0,
  onSpeechBusySceneChange,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const confettiRef = useRef<ConfettiDot[]>([]);
  const lastSpokenSceneRef = useRef<string | null>(null);
  const activeUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const isSpeakingRef = useRef<boolean>(false);
  const speechDoneKeyRef = useRef<string | null>(null);
  const speechSafetyTimerRef = useRef<number | null>(null);
  const onSpeechBusyRef = useRef(onSpeechBusySceneChange);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const jingleTimerRef = useRef<number | null>(null);

  useEffect(() => {
    onSpeechBusyRef.current = onSpeechBusySceneChange;
  }, [onSpeechBusySceneChange]);

  const clearSpeechSafetyTimer = () => {
    if (speechSafetyTimerRef.current !== null) {
      window.clearTimeout(speechSafetyTimerRef.current);
      speechSafetyTimerRef.current = null;
    }
  };

  // Initialize deterministic confetti particles once per ad
  useEffect(() => {
    const palette = ['#facc15', '#38bdf8', '#ec4899', '#4ade80', '#f97316', '#ffffff'];
    confettiRef.current = Array.from({ length: 36 }, (_, i) => ({
      x: (i * 73) % CANVAS_W,
      y: (i * 41) % CANVAS_H,
      vx: ((i % 5) - 2) * 18,
      vy: 45 + (i % 4) * 24,
      size: 5 + (i % 4) * 2,
      color: palette[i % palette.length],
      rot: i * 0.6,
    }));
    lastSpokenSceneRef.current = null;
    speechDoneKeyRef.current = null;
  }, [ad.id, speechResetToken]);

  // Determine current scene
  const clampedElapsed = Math.max(0, Math.min(elapsedSec, durationSec));
  const activeScene =
    scenes.find((s) => clampedElapsed >= s.startSec && clampedElapsed < s.endSec) ||
    scenes[scenes.length - 1];
  const sceneDur = Math.max(0.1, activeScene.endSec - activeScene.startSec);
  const sceneProgress = Math.max(0, Math.min(1, (clampedElapsed - activeScene.startSec) / sceneDur));

  // Web Speech API voiceover: speaks every full line without cutting off mid-sentence
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      onSpeechBusyRef.current?.(null);
      return;
    }

    const synth = window.speechSynthesis;
    const sceneKey = `${ad.id}_${activeScene.id}_${speechResetToken}`;

    if (isMuted) {
      clearSpeechSafetyTimer();
      isSpeakingRef.current = false;
      activeUtteranceRef.current = null;
      lastSpokenSceneRef.current = null;
      synth.cancel();
      onSpeechBusyRef.current?.(null);
      return;
    }

    if (!isPlaying) {
      clearSpeechSafetyTimer();
      // Pause in-place instead of cancelling so dialogue resumes seamlessly!
      if (synth.speaking && !synth.paused) {
        try {
          synth.pause();
        } catch {
          // Ignore pause errors
        }
      }
      return;
    }

    // Resume a paused utterance for this exact scene if still alive
    if (lastSpokenSceneRef.current === sceneKey) {
      if (synth.paused) {
        try {
          synth.resume();
        } catch {
          // Ignore resume errors
        }
        clearSpeechSafetyTimer();
        speechSafetyTimerRef.current = window.setTimeout(() => {
          if (activeUtteranceRef.current) {
            isSpeakingRef.current = false;
            activeUtteranceRef.current = null;
            speechDoneKeyRef.current = sceneKey;
            onSpeechBusyRef.current?.(null);
          }
        }, Math.max(5500, sceneDur * 1000 + 6500));
        return;
      }
      if (isSpeakingRef.current || speechDoneKeyRef.current === sceneKey) {
        return;
      }
    }

    // Never cancel mid-utterance if the speaker is still finishing the previous line on this ad
    if (
      activeUtteranceRef.current &&
      isSpeakingRef.current &&
      lastSpokenSceneRef.current &&
      lastSpokenSceneRef.current.startsWith(`${ad.id}_`) &&
      lastSpokenSceneRef.current.endsWith(`_${speechResetToken}`) &&
      lastSpokenSceneRef.current !== sceneKey
    ) {
      return;
    }

    clearSpeechSafetyTimer();
    lastSpokenSceneRef.current = sceneKey;
    speechDoneKeyRef.current = null;

    try {
      synth.cancel();
      const utter = new SpeechSynthesisUtterance(activeScene.speechText);
      utter.rate = presenter.voiceRate;
      utter.pitch = presenter.voicePitch;
      utter.volume = 0.9;

      const finishUtterance = () => {
        if (activeUtteranceRef.current !== utter) return;
        clearSpeechSafetyTimer();
        isSpeakingRef.current = false;
        activeUtteranceRef.current = null;
        speechDoneKeyRef.current = sceneKey;
        onSpeechBusyRef.current?.(null);
      };

      utter.onstart = () => {
        if (activeUtteranceRef.current !== utter) return;
        isSpeakingRef.current = true;
        onSpeechBusyRef.current?.(activeScene.id);
      };
      utter.onend = finishUtterance;
      utter.onerror = finishUtterance;

      activeUtteranceRef.current = utter;
      isSpeakingRef.current = true;
      onSpeechBusyRef.current?.(activeScene.id);

      // Safety fallback in case a browser never fires onend for this utterance
      const maxWaitMs = Math.max(5500, sceneDur * 1000 + 6500);
      speechSafetyTimerRef.current = window.setTimeout(finishUtterance, maxWaitMs);

      synth.speak(utter);
    } catch {
      isSpeakingRef.current = false;
      activeUtteranceRef.current = null;
      speechDoneKeyRef.current = sceneKey;
      onSpeechBusyRef.current?.(null);
    }
  }, [ad.id, activeScene.id, activeScene.speechText, sceneDur, isPlaying, isMuted, presenter.voicePitch, presenter.voiceRate, speechResetToken]);

  // Keep Chromium Web Speech API awake so long commercials never silently drop mid-dialogue
  useEffect(() => {
    if (!isPlaying || isMuted) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    const keepAlive = window.setInterval(() => {
      const synth = window.speechSynthesis;
      if (synth.speaking && !synth.paused && isSpeakingRef.current) {
        try {
          synth.resume();
        } catch {
          // Ignore resume errors
        }
      }
    }, 4000);

    return () => window.clearInterval(keepAlive);
  }, [isPlaying, isMuted]);

  // Cancel speech on unmount
  useEffect(() => {
    return () => {
      clearSpeechSafetyTimer();
      isSpeakingRef.current = false;
      activeUtteranceRef.current = null;
      onSpeechBusyRef.current?.(null);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Upbeat subtle Web Audio commercial jingle loop
  useEffect(() => {
    const stopJingle = () => {
      if (jingleTimerRef.current !== null) {
        window.clearInterval(jingleTimerRef.current);
        jingleTimerRef.current = null;
      }
    };

    if (!isPlaying || isMuted) {
      stopJingle();
      return;
    }

    try {
      const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtor();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }

      const chordRatios = [
        [1, 1.25, 1.5], // I
        [0.75, 1, 1.25], // IV
        [0.89, 1.12, 1.33], // V
        [1, 1.25, 1.5], // I
      ];
      let beat = 0;

      const playBeat = () => {
        if (!audioCtxRef.current) return;
        const now = ctx.currentTime;
        const chord = chordRatios[Math.floor(beat / 2) % chordRatios.length];
        const isAccent = beat % 2 === 0;
        const noteHz = presenter.jingleRootHz * chord[beat % chord.length] * (isAccent ? 1 : 2);

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = isAccent ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(noteHz, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(isAccent ? 0.035 : 0.022, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.26);
        beat++;
      };

      playBeat();
      jingleTimerRef.current = window.setInterval(playBeat, 290);
    } catch {
      // Ignore audio errors
    }

    return stopJingle;
  }, [isPlaying, isMuted, presenter.jingleRootHz]);

  useEffect(() => {
    return () => {
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, []);

  // Render 60fps commercial frame
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const t = clampedElapsed;
    const talkActive = isPlaying && (isSpeakingRef.current || sceneProgress < 0.96);

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

    // Subtle cinematic camera punch-zoom
    const camZoom =
      activeScene.cameraStyle === 'hook_zoom'
        ? 1.04 + Math.max(0, 0.14 - sceneProgress * 0.45)
        : activeScene.cameraStyle === 'cta_starburst'
          ? 1.02 + Math.sin(t * 2.5) * 0.015
          : 1.0;
    ctx.translate(CANVAS_W / 2, CANVAS_H / 2);
    ctx.scale(camZoom, camZoom);
    ctx.translate(-CANVAS_W / 2, -CANVAS_H / 2);

    // 1. Studio Stage
    drawStudioBackground(ctx, presenter, t, activeScene.cameraStyle);

    // 2. Scene-Specific Composition with Guys Sponsoring the Thing!
    if (activeScene.cameraStyle === 'hook_zoom') {
      // Big energetic headline banner top
      drawRoundedRect(ctx, 290, 72, 380, 32, 10);
      ctx.fillStyle = presenter.accentColor;
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.font = '900 13px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(activeScene.badge, CANVAS_W / 2, 88);

      ctx.fillStyle = '#ffffff';
      ctx.font = '900 50px system-ui, -apple-system, sans-serif';
      ctx.shadowColor = 'rgba(0,0,0,0.5)';
      ctx.shadowBlur = 16;
      ctx.fillText(activeScene.headline, CANVAS_W / 2, 145);
      ctx.shadowBlur = 0;

      // Co-host peeking in excitedly from right
      drawSpokesperson(ctx, {
        x: 785,
        y: 350,
        scale: 0.78,
        skin: presenter.coHostSkin,
        hair: presenter.coHostHair,
        outfitPrimary: presenter.coHostOutfit,
        outfitSecondary: '#f8fafc',
        t,
        talking: false,
        gesture: 'celebrate',
        excited: true,
        flip: true,
      });
      drawSpeechBubble(ctx, activeScene.coHostLine, 755, 195, presenter.accentColor, t);

      // Lead guy front-and-center pointing right at viewer!
      drawSpokesperson(ctx, {
        x: 445,
        y: 325,
        scale: 1.05,
        skin: presenter.skinColor,
        hair: presenter.hairColor,
        outfitPrimary: presenter.outfitPrimary,
        outfitSecondary: presenter.outfitSecondary,
        t,
        talking: talkActive,
        gesture: presenter.isDuo ? 'celebrate' : 'point',
        hasSunglasses: presenter.hasSunglasses,
        hasHeadset: presenter.hasHeadset,
        hasBeard: presenter.hasBeard,
        hasTie: presenter.hasTie,
        propType: presenter.propType,
        excited: true,
      });
    } else if (activeScene.cameraStyle === 'product_pedestal') {
      // Main presenter left gesturing proudly toward the sponsored pedestal
      drawSpokesperson(ctx, {
        x: 245,
        y: 328,
        scale: 0.96,
        skin: presenter.skinColor,
        hair: presenter.hairColor,
        outfitPrimary: presenter.outfitPrimary,
        outfitSecondary: presenter.outfitSecondary,
        t,
        talking: talkActive,
        gesture: 'hold_prop',
        hasSunglasses: presenter.hasSunglasses,
        hasHeadset: presenter.hasHeadset,
        hasBeard: presenter.hasBeard,
        hasTie: presenter.hasTie,
        propType: presenter.propType,
      });

      // Glowing 3D showcase pedestal on right
      const px = 640;
      const py = 250;

      // Spotlight beam onto pedestal
      const pBeam = ctx.createLinearGradient(px, 0, px, 390);
      pBeam.addColorStop(0, 'rgba(255,255,255,0.22)');
      pBeam.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = pBeam;
      ctx.beginPath();
      ctx.moveTo(px - 60, 0);
      ctx.lineTo(px + 60, 0);
      ctx.lineTo(px + 185, 395);
      ctx.lineTo(px - 185, 395);
      ctx.closePath();
      ctx.fill();

      // Pedestal disc
      ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
      ctx.beginPath();
      ctx.ellipse(px, 388, 130, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = presenter.accentColor;
      ctx.lineWidth = 4;
      ctx.stroke();

      // Floating sponsored product card
      const floatY = Math.sin(t * 4) * 10;
      drawRoundedRect(ctx, px - 185, py - 115 + floatY, 370, 210, 24);
      const cardGrad = ctx.createLinearGradient(px - 185, py - 115, px + 185, py + 95);
      cardGrad.addColorStop(0, 'rgba(15, 23, 42, 0.92)');
      cardGrad.addColorStop(1, 'rgba(30, 41, 59, 0.95)');
      ctx.fillStyle = cardGrad;
      ctx.fill();
      ctx.strokeStyle = presenter.accentColor;
      ctx.lineWidth = 3.5;
      ctx.stroke();

      ctx.font = '72px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ad.icon || '🎮', px, py - 52 + floatY);

      ctx.fillStyle = '#ffffff';
      ctx.font = '900 22px system-ui, -apple-system, sans-serif';
      const shortTitle = ad.title.length > 28 ? `${ad.title.slice(0, 28)}…` : ad.title;
      ctx.fillText(shortTitle, px, py + 12 + floatY);

      ctx.fillStyle = '#cbd5e1';
      ctx.font = '600 13px system-ui, -apple-system, sans-serif';
      const shortTag = ad.tagline.length > 44 ? `${ad.tagline.slice(0, 44)}…` : ad.tagline;
      ctx.fillText(shortTag, px, py + 44 + floatY);

      drawRoundedRect(ctx, px - 86, py + 64 + floatY, 172, 24, 999);
      ctx.fillStyle = presenter.accentColor;
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.font = '900 11px system-ui, -apple-system, sans-serif';
      ctx.fillText(activeScene.calloutBadge, px, py + 76 + floatY);
    } else if (activeScene.cameraStyle === 'twin_reaction') {
      // Top hype callout
      drawRoundedRect(ctx, 325, 62, 310, 32, 10);
      ctx.fillStyle = '#f43f5e';
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 13px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(activeScene.calloutBadge, CANVAS_W / 2, 78);

      // Animated rising hype meter card between the two guys
      drawRoundedRect(ctx, 385, 118, 190, 145, 18);
      ctx.fillStyle = 'rgba(2, 6, 23, 0.85)';
      ctx.fill();
      ctx.strokeStyle = presenter.accentColor;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.fillStyle = '#facc15';
      ctx.font = '900 18px system-ui, -apple-system, sans-serif';
      ctx.fillText('★★★★★', CANVAS_W / 2, 144);
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 12px system-ui, -apple-system, sans-serif';
      ctx.fillText('HYPE METER', CANVAS_W / 2, 168);

      const barColors = ['#38bdf8', '#4ade80', '#facc15', '#fb7185'];
      for (let i = 0; i < 4; i++) {
        const bh = 18 + Math.min(1, sceneProgress * 2.2) * (20 + i * 11 + Math.sin(t * 9 + i) * 6);
        ctx.fillStyle = barColors[i];
        drawRoundedRect(ctx, 412 + i * 38, 245 - bh, 26, bh, 5);
        ctx.fill();
      }

      // Main host left
      drawSpokesperson(ctx, {
        x: 240,
        y: 332,
        scale: 0.96,
        skin: presenter.skinColor,
        hair: presenter.hairColor,
        outfitPrimary: presenter.outfitPrimary,
        outfitSecondary: presenter.outfitSecondary,
        t,
        talking: talkActive,
        gesture: 'celebrate',
        hasSunglasses: presenter.hasSunglasses,
        hasHeadset: presenter.hasHeadset,
        hasBeard: presenter.hasBeard,
        hasTie: presenter.hasTie,
        excited: true,
      });

      // Co-host guy right freaking out!
      drawSpokesperson(ctx, {
        x: 720,
        y: 332,
        scale: 0.94,
        skin: presenter.coHostSkin,
        hair: presenter.coHostHair,
        outfitPrimary: presenter.coHostOutfit,
        outfitSecondary: '#facc15',
        t: t + 0.5,
        talking: false,
        gesture: 'thumbs_up',
        excited: true,
        flip: true,
      });

      drawSpeechBubble(ctx, activeScene.coHostLine, 720, 152, '#f43f5e', t);
    } else {
      // Scene 4: Big Commercial End-Card with both guys + CTA + confetti!
      drawSpokesperson(ctx, {
        x: 195,
        y: 338,
        scale: 0.88,
        skin: presenter.skinColor,
        hair: presenter.hairColor,
        outfitPrimary: presenter.outfitPrimary,
        outfitSecondary: presenter.outfitSecondary,
        t,
        talking: talkActive,
        gesture: 'thumbs_up',
        hasSunglasses: presenter.hasSunglasses,
        hasHeadset: presenter.hasHeadset,
        hasBeard: presenter.hasBeard,
        hasTie: presenter.hasTie,
        excited: true,
      });

      drawSpokesperson(ctx, {
        x: 765,
        y: 338,
        scale: 0.88,
        skin: presenter.coHostSkin,
        hair: presenter.coHostHair,
        outfitPrimary: presenter.coHostOutfit,
        outfitSecondary: '#ffffff',
        t: t + 0.35,
        talking: false,
        gesture: 'celebrate',
        excited: true,
        flip: true,
      });

      // Center End-Card
      drawRoundedRect(ctx, 290, 92, 380, 290, 26);
      ctx.fillStyle = 'rgba(2, 6, 23, 0.9)';
      ctx.fill();
      ctx.strokeStyle = presenter.accentColor;
      ctx.lineWidth = 4;
      ctx.stroke();

      ctx.font = '60px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ad.icon || '🚀', CANVAS_W / 2, 150);

      ctx.fillStyle = presenter.accentColor;
      ctx.font = '900 12px system-ui, -apple-system, sans-serif';
      ctx.fillText(activeScene.badge, CANVAS_W / 2, 198);

      ctx.fillStyle = '#ffffff';
      ctx.font = '900 24px system-ui, -apple-system, sans-serif';
      const shortEnd = ad.title.length > 26 ? `${ad.title.slice(0, 26)}…` : ad.title;
      ctx.fillText(shortEnd, CANVAS_W / 2, 232);

      // Animated pulsing CTA pill
      const ctaScale = 1 + Math.sin(t * 7) * 0.05;
      ctx.save();
      ctx.translate(CANVAS_W / 2, 305);
      ctx.scale(ctaScale, ctaScale);
      drawRoundedRect(ctx, -135, -28, 270, 56, 16);
      ctx.fillStyle = presenter.accentColor;
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.font = '900 20px system-ui, -apple-system, sans-serif';
      ctx.fillText(`${ad.actionLabel.toUpperCase()}  ▶`, 0, 1);
      ctx.restore();

      ctx.fillStyle = '#94a3b8';
      ctx.font = '700 12px system-ui, -apple-system, sans-serif';
      ctx.fillText(`Paid Sponsorship by ${ad.sponsor}`, CANVAS_W / 2, 355);

      // Animated confetti celebration
      for (const dot of confettiRef.current) {
        const cx = (dot.x + dot.vx * sceneProgress * 4 + CANVAS_W) % CANVAS_W;
        const cy = (dot.y + dot.vy * sceneProgress * 3.5) % CANVAS_H;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(dot.rot + t * 4);
        ctx.fillStyle = dot.color;
        ctx.fillRect(-dot.size / 2, -dot.size / 2, dot.size, dot.size * 0.6);
        ctx.restore();
      }
    }

    ctx.restore();

    // 3. Broadcast Lower-Third + Subtitles (unzoomed crisp overlay)
    drawBroadcastOverlay(ctx, ad, presenter, activeScene, clampedElapsed, durationSec, sceneProgress);

    // 4. Whip-pan white flash on scene cut
    const timeSinceCut = clampedElapsed - activeScene.startSec;
    if (clampedElapsed > 0.2 && timeSinceCut < 0.16) {
      ctx.fillStyle = `rgba(255,255,255,${(1 - timeSinceCut / 0.16) * 0.55})`;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    }

    // 5. Paused indicator overlay
    if (!isPlaying) {
      ctx.fillStyle = 'rgba(2, 6, 23, 0.45)';
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.beginPath();
      ctx.arc(CANVAS_W / 2, CANVAS_H / 2 - 20, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.moveTo(CANVAS_W / 2 - 12, CANVAS_H / 2 - 38);
      ctx.lineTo(CANVAS_W / 2 + 20, CANVAS_H / 2 - 20);
      ctx.lineTo(CANVAS_W / 2 - 12, CANVAS_H / 2 - 2);
      ctx.closePath();
      ctx.fill();
    }
  }, [ad, presenter, activeScene, clampedElapsed, durationSec, sceneProgress, isPlaying]);

  return (
    <canvas
      ref={canvasRef}
      width={CANVAS_W}
      height={CANVAS_H}
      className="w-full h-full block bg-slate-950"
    />
  );
};
