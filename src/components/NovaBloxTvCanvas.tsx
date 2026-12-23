/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef } from 'react';
import {
  TvReactionBeat,
  TvSceneTheme,
  TvStreamerProfile,
  TvVideoEntry,
} from '../utils/novabloxTvData';

export interface TvReactionBurst {
  id: number;
  emoji: string;
  xRatio: number;
  createdAt: number;
}

interface NovaBloxTvCanvasProps {
  entry: TvVideoEntry;
  streamer: TvStreamerProfile;
  elapsedSec: number;
  isPlaying: boolean;
  isMuted: boolean;
  resetToken: number;
  reactionBursts: TvReactionBurst[];
  onSpeechBusyBeatChange?: (beatId: string | null) => void;
}

const W = 960;
const H = 540;

function roundRectPath(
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

function drawBlockyPlayer(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  shirtColor: string,
  t: number,
  jumping: boolean,
  scale = 1
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  const swing = jumping ? 0.55 : Math.sin(t * 11) * 0.45;
  // Legs
  ctx.fillStyle = '#1e3a8a';
  ctx.save();
  ctx.translate(-8, 12);
  ctx.rotate(swing);
  roundRectPath(ctx, -6, 0, 12, 24, 3);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(8, 12);
  ctx.rotate(-swing);
  roundRectPath(ctx, -6, 0, 12, 24, 3);
  ctx.fill();
  ctx.restore();

  // Torso
  ctx.fillStyle = shirtColor;
  roundRectPath(ctx, -16, -20, 32, 34, 5);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Arms
  ctx.fillStyle = '#facc15';
  ctx.save();
  ctx.translate(-21, -14);
  ctx.rotate(jumping ? -2.2 : -swing * 0.8);
  roundRectPath(ctx, -5, 0, 10, 22, 3);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(21, -14);
  ctx.rotate(jumping ? -2.0 : swing * 0.8);
  roundRectPath(ctx, -5, 0, 10, 22, 3);
  ctx.fill();
  ctx.restore();

  // Head
  ctx.fillStyle = '#fde047';
  roundRectPath(ctx, -13, -44, 26, 24, 6);
  ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-6, -35, 3.5, 4);
  ctx.fillRect(3, -35, 3.5, 4);
  ctx.fillRect(-5, -27, 10, 2.5);

  ctx.restore();
}

function drawGameWorldBackdrop(
  ctx: CanvasRenderingContext2D,
  theme: TvSceneTheme,
  t: number,
  beat: TvReactionBeat,
  streamer: TvStreamerProfile
) {
  if (theme === 'obby') {
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#0c4a6e');
    sky.addColorStop(0.55, '#0284c7');
    sky.addColorStop(1, '#38bdf8');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Drifting clouds
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    for (let i = 0; i < 6; i++) {
      const cx = ((i * 210 - t * 28) % (W + 240) + W + 240) % (W + 240) - 120;
      const cy = 65 + (i % 3) * 70;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 56, 22, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 30, cy - 8, 36, 20, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Scrolling sky obby blocks
    const palette = ['#22d3ee', '#a855f7', '#f472b6', '#4ade80', '#facc15', '#fb923c'];
    const scroll = (t * 145) % 150;
    for (let i = -1; i < 8; i++) {
      const bx = i * 150 - scroll;
      const by = 325 - Math.sin(i * 0.9) * 52;
      const col = palette[((i % palette.length) + palette.length) % palette.length];
      ctx.fillStyle = 'rgba(15,23,42,0.25)';
      roundRectPath(ctx, bx + 4, by + 10, 108, 28, 6);
      ctx.fill();

      ctx.fillStyle = col;
      roundRectPath(ctx, bx, by, 108, 26, 6);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Checkpoint beacon every 4th block
      if (i % 4 === 0) {
        ctx.fillStyle = '#10b981';
        roundRectPath(ctx, bx + 18, by - 8, 72, 10, 4);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.fillRect(bx + 76, by - 58, 4, 50);
        ctx.fillStyle = '#10b981';
        ctx.fillRect(bx + 80, by - 56, 26, 16);
      }
    }

    // Player hopping dynamically across platforms
    const jumpPhase = (t * 1.9) % 1;
    const arcY = Math.sin(jumpPhase * Math.PI) * 95;
    drawBlockyPlayer(ctx, 290, 290 - arcY, streamer.shirt, t, arcY > 18, 1.25);

    // Mini in-game HUD chip
    roundRectPath(ctx, 24, 68, 215, 36, 10);
    ctx.fillStyle = 'rgba(2,6,23,0.72)';
    ctx.fill();
    ctx.fillStyle = '#38bdf8';
    ctx.font = '800 13px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const stage = Math.min(20, Math.floor(t * 0.45) + 4);
    ctx.fillText(`Stage ${stage} / 20 · Timer ${Math.floor(t)}s`, 38, 86);
  } else if (theme === 'shooter') {
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#09090b');
    bg.addColorStop(1, '#1e1b4b');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Perspective neon grid floor
    ctx.strokeStyle = 'rgba(56,189,248,0.28)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 12; i++) {
      const gx = (i / 11) * W;
      ctx.beginPath();
      ctx.moveTo(W / 2 + (gx - W / 2) * 0.15, 220);
      ctx.lineTo(gx, H);
      ctx.stroke();
    }
    for (let j = 0; j < 7; j++) {
      const gy = 220 + ((j * 45 + t * 80) % 320);
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(W, gy);
      ctx.stroke();
    }

    // Moving cyber targets
    for (let i = 0; i < 3; i++) {
      const tx = 180 + i * 240 + Math.sin(t * 2.2 + i) * 65;
      const ty = 215 + (i % 2) * 45;
      drawBlockyPlayer(ctx, tx, ty, i === 1 ? '#ef4444' : '#f43f5e', t + i, false, 1.05);
      // Target crosshair glow
      if (Math.sin(t * 6 + i * 2.1) > 0.65) {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(tx, ty - 14, 28, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Laser beams firing from bottom-left player blaster
    const beamCycle = (t * 3.2) % 1;
    if (beamCycle < 0.45) {
      const targetX = 420 + Math.sin(t * 2.2) * 80;
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 6;
      ctx.shadowColor = '#22d3ee';
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.moveTo(180, 440);
      ctx.lineTo(targetX, 220);
      ctx.stroke();
      ctx.shadowBlur = 0;

      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(targetX, 220, 12 * (1 - beamCycle * 2), 0, Math.PI * 2);
      ctx.fill();
    }

    // Blaster silhouette
    roundRectPath(ctx, 130, 420, 88, 28, 6);
    ctx.fillStyle = '#1e293b';
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Score overlay
    roundRectPath(ctx, 24, 68, 220, 36, 10);
    ctx.fillStyle = 'rgba(2,6,23,0.78)';
    ctx.fill();
    ctx.fillStyle = '#34d399';
    ctx.font = '800 13px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const ko = Math.floor(t * 0.5) + 7;
    ctx.fillText(`KO Streak: ${ko} · Accuracy 84%`, 38, 86);
  } else if (theme === 'tycoon') {
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#0f172a');
    bg.addColorStop(1, '#1e293b');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Conveyor belt
    roundRectPath(ctx, 70, 325, 580, 44, 10);
    ctx.fillStyle = '#334155';
    ctx.fill();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Belt chevrons
    ctx.fillStyle = '#64748b';
    for (let i = 0; i < 12; i++) {
      const cx = 85 + ((i * 52 + t * 110) % 545);
      ctx.fillRect(cx, 336, 16, 22);
    }

    // Dropper machine
    roundRectPath(ctx, 110, 145, 96, 120, 12);
    ctx.fillStyle = '#475569';
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Shiny diamonds dropping onto belt
    for (let i = 0; i < 7; i++) {
      const p = ((t * 0.45 + i / 7) % 1);
      const dx = p < 0.16 ? 158 : 158 + ((p - 0.16) / 0.84) * 440;
      const dy = p < 0.16 ? 265 + (p / 0.16) * 46 : 311;
      ctx.save();
      ctx.translate(dx, dy);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = i % 2 === 0 ? '#38bdf8' : '#facc15';
      ctx.fillRect(-10, -10, 20, 20);
      ctx.restore();
    }

    // Collector vault
    roundRectPath(ctx, 565, 275, 110, 110, 14);
    ctx.fillStyle = '#059669';
    ctx.fill();
    ctx.strokeStyle = '#6ee7b7';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 18px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BANK', 620, 332);

    // Owner cheering beside factory
    drawBlockyPlayer(ctx, 360, 286, streamer.shirt, t, beat.mood === 'hype' || beat.mood === 'win', 1.2);

    // Cash counter
    roundRectPath(ctx, 24, 68, 225, 36, 10);
    ctx.fillStyle = 'rgba(2,6,23,0.8)';
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.font = '800 13px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const bCash = 1200 + Math.floor(t * 48);
    ctx.fillText(`Factory Bank: ${bCash.toLocaleString()} B$`, 38, 86);
  } else if (theme === 'volcano') {
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#450a0a');
    bg.addColorStop(0.55, '#7c2d12');
    bg.addColorStop(1, '#ea580c');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Rising lava wave bottom
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 40) {
      const y = 415 + Math.sin(x * 0.025 + t * 5) * 14;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();

    // Stepping rocks
    for (let i = 0; i < 5; i++) {
      const rx = 120 + i * 165 - ((t * 60) % 165);
      const ry = 355 - (i % 2) * 38;
      ctx.fillStyle = '#292524';
      roundRectPath(ctx, rx, ry, 108, 32, 8);
      ctx.fill();
      ctx.strokeStyle = '#fb923c';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    const hop = beat.eventTrigger === 'fail' ? Math.sin(t * 10) * 18 : Math.abs(Math.sin(t * 4.2)) * 78;
    drawBlockyPlayer(ctx, 290, 305 - hop, streamer.shirt, t, hop > 18, 1.2);

    roundRectPath(ctx, 24, 68, 225, 36, 10);
    ctx.fillStyle = 'rgba(2,6,23,0.78)';
    ctx.fill();
    ctx.fillStyle = '#fb923c';
    ctx.font = '800 13px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`Lava Danger: HIGH · Climb ${Math.min(48, Math.floor(t * 1.4) + 12)}m`, 38, 86);
  } else {
    // Showcase / Rating studio background
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#1e1b4b');
    bg.addColorStop(1, '#312e81');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Floating stars
    for (let i = 0; i < 14; i++) {
      const sx = ((i * 97 + t * 18) % W);
      const sy = 80 + ((i * 59) % 340);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(250,204,21,0.35)' : 'rgba(56,189,248,0.35)';
      ctx.beginPath();
      ctx.arc(sx, sy, 4 + (i % 3) * 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Center featured game showcase pedestal
    const floatY = Math.sin(t * 3.5) * 8;
    roundRectPath(ctx, 180, 145 + floatY, 390, 215, 22);
    ctx.fillStyle = 'rgba(15,23,42,0.86)';
    ctx.fill();
    ctx.strokeStyle = streamer.accent;
    ctx.lineWidth = 3.5;
    ctx.stroke();

    ctx.fillStyle = '#facc15';
    ctx.font = '900 28px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('★★★★★', 375, 200 + floatY);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 26px system-ui, -apple-system, sans-serif';
    ctx.fillText('Featured Review', 375, 245 + floatY);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 15px system-ui, -apple-system, sans-serif';
    ctx.fillText('Testing hidden badges & top physics', 375, 282 + floatY);

    drawBlockyPlayer(ctx, 375, 325 + floatY, streamer.shirt, t, true, 0.85);
  }
}

function drawStreamerFacecam(
  ctx: CanvasRenderingContext2D,
  streamer: TvStreamerProfile,
  beat: TvReactionBeat,
  t: number,
  talking: boolean
) {
  const camW = 248;
  const camH = 166;
  const camX = W - camW - 22;
  const camY = H - camH - 88;

  ctx.save();
  // Drop shadow
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 18;
  roundRectPath(ctx, camX, camY, camW, camH, 18);
  const roomGrad = ctx.createLinearGradient(camX, camY, camX, camY + camH);
  roomGrad.addColorStop(0, streamer.roomTop);
  roomGrad.addColorStop(1, streamer.roomBottom);
  ctx.fillStyle = roomGrad;
  ctx.fill();
  ctx.shadowBlur = 0;

  // Clip facecam frame
  ctx.save();
  roundRectPath(ctx, camX, camY, camW, camH, 18);
  ctx.clip();

  // Room LED light strip
  ctx.fillStyle = streamer.accent;
  ctx.globalAlpha = 0.55;
  ctx.fillRect(camX, camY + 26, camW, 4);
  ctx.globalAlpha = 1;

  // Expressive animated streamer head & shoulders
  const lean = beat.mood === 'shock' ? -8 + Math.sin(t * 14) * 3 : Math.sin(t * 4) * 3;
  const bounce = beat.mood === 'laugh' || beat.mood === 'hype' ? Math.abs(Math.sin(t * 9)) * 7 : Math.sin(t * 3) * 2;
  const cx = camX + camW / 2;
  const cy = camY + 98 + lean * 0.4 - bounce * 0.6;

  // Shoulders
  ctx.fillStyle = streamer.shirt;
  roundRectPath(ctx, cx - 58, cy + 32, 116, 70, 26);
  ctx.fill();

  // Neck
  ctx.fillStyle = streamer.skin;
  ctx.fillRect(cx - 12, cy + 16, 24, 24);

  // Head
  roundRectPath(ctx, cx - 36, cy - 42, 72, 68, 26);
  ctx.fillStyle = streamer.skin;
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.22)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Hair or cap
  ctx.fillStyle = streamer.hair;
  ctx.beginPath();
  ctx.arc(cx, cy - 22, 37, Math.PI, 0);
  ctx.fill();
  if (streamer.hasCap) {
    ctx.fillStyle = streamer.accent;
    roundRectPath(ctx, cx - 38, cy - 46, 76, 20, 8);
    ctx.fill();
    ctx.fillRect(cx - 42, cy - 30, 88, 6);
  }

  // Eyes reacting to mood
  const blink = (t % 3.8) > 3.65;
  if (blink && beat.mood !== 'shock') {
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 21, cy - 8);
    ctx.lineTo(cx - 9, cy - 8);
    ctx.moveTo(cx + 9, cy - 8);
    ctx.lineTo(cx + 21, cy - 8);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#ffffff';
    const eyeR = beat.mood === 'shock' ? 9 : 7;
    ctx.beginPath();
    ctx.arc(cx - 15, cy - 9, eyeR, 0, Math.PI * 2);
    ctx.arc(cx + 15, cy - 9, eyeR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    const pR = beat.mood === 'shock' ? 3 : 3.8;
    ctx.beginPath();
    ctx.arc(cx - 15, cy - 9, pR, 0, Math.PI * 2);
    ctx.arc(cx + 15, cy - 9, pR, 0, Math.PI * 2);
    ctx.fill();
  }

  if (streamer.hasGlasses) {
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;
    roundRectPath(ctx, cx - 27, cy - 19, 24, 18, 4);
    ctx.stroke();
    roundRectPath(ctx, cx + 3, cy - 19, 24, 18, 4);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 3, cy - 10);
    ctx.lineTo(cx + 3, cy - 10);
    ctx.stroke();
  }

  // Eyebrows
  const browLift = beat.mood === 'shock' ? -6 : beat.mood === 'hype' ? -4 : 0;
  ctx.strokeStyle = streamer.hair;
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 24, cy - 22 + browLift);
  ctx.lineTo(cx - 7, cy - 23 + browLift);
  ctx.moveTo(cx + 7, cy - 23 + browLift);
  ctx.lineTo(cx + 24, cy - 22 + browLift);
  ctx.stroke();

  // Talking / reacting mouth
  const mouthH = talking ? Math.abs(Math.sin(t * 18)) * 9 + 4 : beat.mood === 'shock' ? 11 : 4;
  ctx.fillStyle = '#7f1d1d';
  if (talking || beat.mood === 'shock') {
    ctx.beginPath();
    ctx.ellipse(cx, cy + 12, beat.mood === 'shock' ? 10 : 12, mouthH, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - 7, cy + 12 - mouthH + 1, 14, Math.min(4, mouthH));
  } else {
    ctx.beginPath();
    ctx.arc(cx, cy + 8, 10, 0.15, Math.PI - 0.15);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  if (streamer.hasHeadset) {
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(cx, cy - 10, 40, Math.PI + 0.1, -0.1);
    ctx.stroke();
    ctx.fillStyle = streamer.accent;
    roundRectPath(ctx, cx - 44, cy - 15, 11, 24, 5);
    ctx.fill();
    roundRectPath(ctx, cx + 33, cy - 15, 11, 24, 5);
    ctx.fill();
  }

  // Bottom streamer name label inside facecam
  ctx.fillStyle = 'rgba(2,6,23,0.72)';
  ctx.fillRect(camX, camY + camH - 24, camW, 24);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 11px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(streamer.name, camX + 10, camY + camH - 12);

  ctx.restore();

  // Crisp glowing facecam border
  roundRectPath(ctx, camX, camY, camW, camH, 18);
  ctx.strokeStyle = streamer.accent;
  ctx.lineWidth = 3;
  ctx.stroke();

  // Comic reaction callout popping out of facecam corner
  const pulse = 1 + Math.sin(t * 10) * 0.05;
  ctx.save();
  ctx.translate(camX + 20, camY - 6);
  ctx.scale(pulse, pulse);
  ctx.font = '900 13px system-ui, -apple-system, sans-serif';
  const labelW = Math.max(82, ctx.measureText(beat.reactionText).width + 20);
  roundRectPath(ctx, -10, -16, labelW, 30, 10);
  ctx.fillStyle = streamer.accent;
  ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(beat.reactionText, labelW / 2 - 10, -1);
  ctx.restore();

  ctx.restore();
}

export const NovaBloxTvCanvas: React.FC<NovaBloxTvCanvasProps> = ({
  entry,
  streamer,
  elapsedSec,
  isPlaying,
  isMuted,
  resetToken,
  reactionBursts,
  onSpeechBusyBeatChange,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const lastBeatKeyRef = useRef<string | null>(null);
  const doneBeatKeyRef = useRef<string | null>(null);
  const isSpeakingRef = useRef<boolean>(false);
  const safetyTimerRef = useRef<number | null>(null);
  const busyCbRef = useRef(onSpeechBusyBeatChange);

  useEffect(() => {
    busyCbRef.current = onSpeechBusyBeatChange;
  }, [onSpeechBusyBeatChange]);

  const clearSafety = () => {
    if (safetyTimerRef.current !== null) {
      window.clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
  };

  const clampedElapsed = Math.max(0, Math.min(elapsedSec, entry.durationSec));
  const activeBeat =
    entry.beats.find((b) => clampedElapsed >= b.startSec && clampedElapsed < b.endSec) ||
    entry.beats[entry.beats.length - 1];
  const beatDur = Math.max(0.1, activeBeat.endSec - activeBeat.startSec);
  const beatProgress = Math.max(0, Math.min(1, (clampedElapsed - activeBeat.startSec) / beatDur));

  // Reset tracking when switching videos or replaying
  useEffect(() => {
    lastBeatKeyRef.current = null;
    doneBeatKeyRef.current = null;
  }, [entry.id, resetToken]);

  // Spoken streamer reaction commentary with pause/resume and full-line protection
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      busyCbRef.current?.(null);
      return;
    }
    const synth = window.speechSynthesis;
    const beatKey = `${entry.id}_${activeBeat.id}_${resetToken}`;

    if (isMuted) {
      clearSafety();
      isSpeakingRef.current = false;
      activeUtteranceRef.current = null;
      lastBeatKeyRef.current = null;
      synth.cancel();
      busyCbRef.current?.(null);
      return;
    }

    if (!isPlaying) {
      clearSafety();
      if (synth.speaking && !synth.paused) {
        try {
          synth.pause();
        } catch {
          // Ignore pause errors
        }
      }
      return;
    }

    if (lastBeatKeyRef.current === beatKey) {
      if (synth.paused) {
        try {
          synth.resume();
        } catch {
          // Ignore resume errors
        }
        return;
      }
      if (isSpeakingRef.current || doneBeatKeyRef.current === beatKey) {
        return;
      }
    }

    if (
      activeUtteranceRef.current &&
      isSpeakingRef.current &&
      lastBeatKeyRef.current &&
      lastBeatKeyRef.current.startsWith(`${entry.id}_`) &&
      lastBeatKeyRef.current.endsWith(`_${resetToken}`) &&
      lastBeatKeyRef.current !== beatKey
    ) {
      return;
    }

    clearSafety();
    lastBeatKeyRef.current = beatKey;
    doneBeatKeyRef.current = null;

    try {
      synth.cancel();
      const utter = new SpeechSynthesisUtterance(activeBeat.commentary);
      utter.pitch = streamer.voicePitch;
      utter.rate = streamer.voiceRate;
      utter.volume = 0.88;

      const finish = () => {
        if (activeUtteranceRef.current !== utter) return;
        clearSafety();
        isSpeakingRef.current = false;
        activeUtteranceRef.current = null;
        doneBeatKeyRef.current = beatKey;
        busyCbRef.current?.(null);
      };

      utter.onstart = () => {
        if (activeUtteranceRef.current !== utter) return;
        isSpeakingRef.current = true;
        busyCbRef.current?.(activeBeat.id);
      };
      utter.onend = finish;
      utter.onerror = finish;

      activeUtteranceRef.current = utter;
      isSpeakingRef.current = true;
      busyCbRef.current?.(activeBeat.id);

      safetyTimerRef.current = window.setTimeout(finish, Math.max(5500, beatDur * 1000 + 6000));
      synth.speak(utter);
    } catch {
      isSpeakingRef.current = false;
      activeUtteranceRef.current = null;
      doneBeatKeyRef.current = beatKey;
      busyCbRef.current?.(null);
    }
  }, [entry.id, activeBeat.id, activeBeat.commentary, beatDur, isPlaying, isMuted, resetToken, streamer.voicePitch, streamer.voiceRate]);

  // Keep Chromium speech synthesis alive
  useEffect(() => {
    if (!isPlaying || isMuted) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const keepAlive = window.setInterval(() => {
      const synth = window.speechSynthesis;
      if (synth.speaking && !synth.paused && isSpeakingRef.current) {
        try {
          synth.resume();
        } catch {
          // Ignore errors
        }
      }
    }, 4000);
    return () => window.clearInterval(keepAlive);
  }, [isPlaying, isMuted]);

  useEffect(() => {
    return () => {
      clearSafety();
      isSpeakingRef.current = false;
      activeUtteranceRef.current = null;
      busyCbRef.current?.(null);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Render 60fps broadcast frame
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const t = clampedElapsed;
    const talking = isPlaying && (isSpeakingRef.current || beatProgress < 0.94);

    ctx.clearRect(0, 0, W, H);
    drawGameWorldBackdrop(ctx, entry.sceneTheme, t, activeBeat, streamer);
    drawStreamerFacecam(ctx, streamer, activeBeat, t, talking);

    // Top-left live / video indicator
    roundRectPath(ctx, 22, 18, entry.kind === 'live' ? 172 : 196, 34, 10);
    ctx.fillStyle = 'rgba(2,6,23,0.82)';
    ctx.fill();
    if (entry.kind === 'live') {
      ctx.fillStyle = Math.floor(t * 2.5) % 2 === 0 ? '#ef4444' : '#991b1b';
      ctx.beginPath();
      ctx.arc(38, 35, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 12px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`LIVE · ${entry.viewerCount.toLocaleString()}`, 52, 35);
    } else {
      ctx.fillStyle = '#38bdf8';
      ctx.font = '800 12px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`NOVABLOX TV · ${entry.gameTitle.slice(0, 14)}`, 36, 35);
    }

    // Floating reaction bursts fired by viewer
    const nowMs = Date.now();
    for (const burst of reactionBursts) {
      const ageSec = (nowMs - burst.createdAt) / 1000;
      if (ageSec < 0 || ageSec > 2.2) continue;
      const p = ageSec / 2.2;
      const bx = burst.xRatio * W + Math.sin(ageSec * 8) * 14;
      const by = H - 100 - p * 300;
      ctx.save();
      ctx.globalAlpha = 1 - p;
      ctx.font = '34px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(burst.emoji, bx, by);
      ctx.restore();
    }

    // Bottom subtitle caption bar
    const words = activeBeat.commentary.split(' ');
    const activeIdx = Math.min(words.length - 1, Math.floor(beatProgress * words.length * 1.03));
    const chunkSize = 10;
    const chunkStart = Math.floor(activeIdx / chunkSize) * chunkSize;
    const slice = words.slice(chunkStart, chunkStart + chunkSize);

    roundRectPath(ctx, 28, H - 72, W - 56, 52, 14);
    ctx.fillStyle = 'rgba(2,6,23,0.88)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.font = '700 17px system-ui, -apple-system, sans-serif';
    const spaceW = ctx.measureText(' ').width;
    const widths = slice.map((w) => ctx.measureText(w).width);
    const totalW = widths.reduce((sum, w) => sum + w, 0) + spaceW * Math.max(0, slice.length - 1);
    let cursorX = (W - totalW) / 2;
    slice.forEach((word, i) => {
      const globalIdx = chunkStart + i;
      ctx.fillStyle = globalIdx === activeIdx ? streamer.accent : globalIdx < activeIdx ? '#ffffff' : 'rgba(255,255,255,0.55)';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(word, cursorX, H - 46);
      cursorX += widths[i] + spaceW;
    });

    if (!isPlaying) {
      ctx.fillStyle = 'rgba(2,6,23,0.45)';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.beginPath();
      ctx.arc(W / 2, H / 2 - 10, 38, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.moveTo(W / 2 - 10, H / 2 - 26);
      ctx.lineTo(W / 2 + 18, H / 2 - 10);
      ctx.lineTo(W / 2 - 10, H / 2 + 6);
      ctx.closePath();
      ctx.fill();
    }
  }, [entry, streamer, activeBeat, clampedElapsed, beatProgress, isPlaying, reactionBursts]);

  return (
    <canvas
      ref={canvasRef}
      width={W}
      height={H}
      className="w-full h-full block bg-slate-950"
    />
  );
};
