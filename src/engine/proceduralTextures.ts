/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as THREE from 'three';
import { AvatarFace } from '../types/game';

// Procedural Canvas Textures with correct SRGBColorSpace and zero 404s
const textureCache = new Map<string, THREE.CanvasTexture>();

/**
 * Creates classic iconic studs texture for block tops
 */
export function createStudTexture(): THREE.CanvasTexture {
  const cacheKey = 'stud_texture';
  if (textureCache.has(cacheKey)) return textureCache.get(cacheKey)!;

  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  // Base background
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 128, 128);

  // Draw 2x2 grid of circular raised studs with 3D bevel shading
  const centers = [
    [32, 32],
    [96, 32],
    [32, 96],
    [96, 96],
  ];

  centers.forEach(([cx, cy]) => {
    // Outer drop shadow
    ctx.beginPath();
    ctx.arc(cx + 1, cy + 2, 20, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
    ctx.fill();

    // Stud main circle
    const grad = ctx.createLinearGradient(cx - 16, cy - 16, cx + 16, cy + 16);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.5, '#e2e8f0');
    grad.addColorStop(1, '#cbd5e1');

    ctx.beginPath();
    ctx.arc(cx, cy, 18, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();

    // Inner embossed "NOVA" ring or highlight
    ctx.beginPath();
    ctx.arc(cx, cy, 12, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, 6, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(148, 163, 184, 0.4)';
    ctx.fill();
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(cacheKey, texture);
  return texture;
}

/**
 * Creates procedural normal map for studs to provide authentic 3D depth under lighting
 */
export function createStudNormalTexture(): THREE.CanvasTexture {
  const cacheKey = 'stud_normal_texture';
  if (textureCache.has(cacheKey)) return textureCache.get(cacheKey)!;

  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  // Neutral normal is (128, 128, 255)
  ctx.fillStyle = 'rgb(128, 128, 255)';
  ctx.fillRect(0, 0, 128, 128);

  const centers = [
    [32, 32],
    [96, 32],
    [32, 96],
    [96, 96],
  ];

  centers.forEach(([cx, cy]) => {
    // Top highlight normal / bottom shadow normal
    const grad = ctx.createLinearGradient(cx, cy - 18, cx, cy + 18);
    grad.addColorStop(0, 'rgb(128, 200, 255)');
    grad.addColorStop(0.5, 'rgb(128, 128, 255)');
    grad.addColorStop(1, 'rgb(128, 60, 255)');

    ctx.beginPath();
    ctx.arc(cx, cy, 18, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  textureCache.set(cacheKey, texture);
  return texture;
}

/**
 * Helper: draws a clean stylized game-character eye (sclera, colored iris, pupil, upper lash, catchlights)
 */
function drawStylizedEye(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  irisColor: string,
  options?: { pupilScale?: number; lashThickness?: number; sparkle?: boolean }
) {
  const pupilScale = options?.pupilScale ?? 0.56;
  const lashThickness = options?.lashThickness ?? 7;

  // White sclera with subtle top shadow
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.clip();

  // Upper eyelid ambient occlusion band
  ctx.fillStyle = 'rgba(15, 23, 42, 0.12)';
  ctx.fillRect(cx - rx, cy - ry, rx * 2, ry * 0.34);

  // Colored Iris
  const irisR = Math.min(rx, ry) * 0.78;
  ctx.fillStyle = irisColor;
  ctx.beginPath();
  ctx.arc(cx, cy + 2, irisR, 0, Math.PI * 2);
  ctx.fill();

  // Dark Pupil
  ctx.fillStyle = '#090d16';
  ctx.beginPath();
  ctx.arc(cx, cy + 2, irisR * pupilScale, 0, Math.PI * 2);
  ctx.fill();

  // Dual Catchlights (gives life & polish)
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx - irisR * 0.36, cy - irisR * 0.32, irisR * 0.28, 0, Math.PI * 2);
  ctx.fill();

  if (options?.sparkle !== false) {
    ctx.beginPath();
    ctx.arc(cx + irisR * 0.3, cy + irisR * 0.34, irisR * 0.13, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Crisp upper lash / eye contour
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = lashThickness;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, Math.PI * 1.05, Math.PI * 1.95);
  ctx.stroke();

  // Subtle lower rim
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
  ctx.lineWidth = Math.max(2, lashThickness * 0.38);
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  color: string
) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / 4 - Math.PI / 2;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

function drawSubtleNose(ctx: CanvasRenderingContext2D, cx = 256, cy = 282) {
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.24)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, cy, 10, 0.2 * Math.PI, 0.8 * Math.PI);
  ctx.stroke();
}

/**
 * Creates crisp 512x512 procedural face decal texture (mapped cleanly onto front curved face plate)
 */
export function createFaceTexture(face: AvatarFace): THREE.CanvasTexture {
  const cacheKey = `face_v2_${face}`;
  if (textureCache.has(cacheKey)) return textureCache.get(cacheKey)!;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 512, 512);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const lx = 186;
  const rx = 326;
  const ey = 218;

  switch (face) {
    case 'smile': {
      // Friendly arched brows
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(lx - 26, ey - 50);
      ctx.quadraticCurveTo(lx, ey - 62, lx + 26, ey - 52);
      ctx.moveTo(rx - 26, ey - 52);
      ctx.quadraticCurveTo(rx, ey - 62, rx + 26, ey - 50);
      ctx.stroke();

      drawStylizedEye(ctx, lx, ey, 26, 33, '#2563eb');
      drawStylizedEye(ctx, rx, ey, 26, 33, '#2563eb');

      // Soft cheek warmth
      ctx.fillStyle = 'rgba(244, 114, 182, 0.22)';
      ctx.beginPath();
      ctx.ellipse(lx - 34, ey + 52, 22, 12, 0, 0, Math.PI * 2);
      ctx.ellipse(rx + 34, ey + 52, 22, 12, 0, 0, Math.PI * 2);
      ctx.fill();

      drawSubtleNose(ctx);

      // Warm confident smile
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(206, 332);
      ctx.quadraticCurveTo(256, 374, 306, 332);
      ctx.stroke();
      break;
    }

    case 'cool_shades': {
      // Confident cocked eyebrow
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(lx - 24, ey - 52);
      ctx.quadraticCurveTo(lx, ey - 64, lx + 24, ey - 54);
      ctx.moveTo(rx - 24, ey - 48);
      ctx.quadraticCurveTo(rx, ey - 54, rx + 24, ey - 48);
      ctx.stroke();

      // Sleek dark aviator sunglasses
      ctx.fillStyle = '#09090b';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(116, ey - 32, 124, 72, [14, 14, 28, 28]);
      ctx.roundRect(272, ey - 32, 124, 72, [14, 14, 28, 28]);
      ctx.fill();
      ctx.stroke();

      // Nose bridge
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(236, ey - 20, 40, 12);

      // Glossy cyan lens sheen
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(136, ey + 20);
      ctx.lineTo(186, ey - 18);
      ctx.moveTo(292, ey + 20);
      ctx.lineTo(342, ey - 18);
      ctx.stroke();

      drawSubtleNose(ctx, 256, 288);

      // Cool smirk
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(222, 342);
      ctx.quadraticCurveTo(266, 358, 304, 326);
      ctx.stroke();
      break;
    }

    case 'giga_smile': {
      // Bold hero eyebrows
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(lx - 30, ey - 46);
      ctx.quadraticCurveTo(lx + 4, ey - 60, lx + 28, ey - 42);
      ctx.moveTo(rx - 28, ey - 42);
      ctx.quadraticCurveTo(rx - 4, ey - 60, rx + 30, ey - 46);
      ctx.stroke();

      drawStylizedEye(ctx, lx, ey, 25, 27, '#0ea5e9', { lashThickness: 8 });
      drawStylizedEye(ctx, rx, ey, 25, 27, '#0ea5e9', { lashThickness: 8 });

      drawSubtleNose(ctx, 256, 284);

      // Clean bright open grin (no weird grid lines)
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(194, 328);
      ctx.quadraticCurveTo(256, 336, 318, 328);
      ctx.quadraticCurveTo(306, 382, 256, 382);
      ctx.quadraticCurveTo(206, 382, 194, 328);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'anime_eyes': {
      // Delicate arched brows
      ctx.strokeStyle = '#1e1b4b';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(lx - 24, ey - 58);
      ctx.quadraticCurveTo(lx, ey - 68, lx + 24, ey - 58);
      ctx.moveTo(rx - 24, ey - 58);
      ctx.quadraticCurveTo(rx, ey - 68, rx + 24, ey - 58);
      ctx.stroke();

      drawStylizedEye(ctx, lx, ey, 32, 42, '#6366f1', { lashThickness: 9, pupilScale: 0.5 });
      drawStylizedEye(ctx, rx, ey, 32, 42, '#6366f1', { lashThickness: 9, pupilScale: 0.5 });

      // Soft blush
      ctx.fillStyle = 'rgba(244, 114, 182, 0.34)';
      ctx.beginPath();
      ctx.ellipse(lx - 38, ey + 52, 24, 13, 0, 0, Math.PI * 2);
      ctx.ellipse(rx + 38, ey + 52, 24, 13, 0, 0, Math.PI * 2);
      ctx.fill();

      drawSubtleNose(ctx, 256, 286);

      // Cute cat-smile mouth
      ctx.strokeStyle = '#1e1b4b';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(240, 334, 16, 0.08 * Math.PI, 0.92 * Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(272, 334, 16, 0.08 * Math.PI, 0.92 * Math.PI);
      ctx.stroke();
      break;
    }

    case 'gamer_visor': {
      // Wraparound glowing cyber HUD visor
      const grad = ctx.createLinearGradient(104, ey - 42, 408, ey + 42);
      grad.addColorStop(0, '#06b6d4');
      grad.addColorStop(0.5, '#2563eb');
      grad.addColorStop(1, '#7c3aed');

      ctx.fillStyle = '#090d16';
      ctx.beginPath();
      ctx.roundRect(102, ey - 40, 308, 86, 28);
      ctx.fill();

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(112, ey - 32, 288, 70, 22);
      ctx.fill();

      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 6;
      ctx.stroke();

      // Crisp HUD lens accents & highlight
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(136, ey + 22);
      ctx.lineTo(182, ey - 18);
      ctx.moveTo(192, ey + 22);
      ctx.lineTo(220, ey - 2);
      ctx.stroke();

      drawSubtleNose(ctx, 256, 290);

      // Confident smile
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(212, 338);
      ctx.quadraticCurveTo(256, 366, 300, 336);
      ctx.stroke();
      break;
    }

    case 'hacker_skull': {
      // Sleek cyber-ninja mask goggles + glowing green eyes
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(112, ey - 42, 288, 92, 26);
      ctx.fill();
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 5;
      ctx.stroke();

      // Glowing neon eyes inside tech visor
      ctx.fillStyle = '#10b981';
      ctx.beginPath();
      ctx.roundRect(142, ey - 14, 72, 34, 14);
      ctx.roundRect(298, ey - 14, 72, 34, 14);
      ctx.fill();

      ctx.fillStyle = '#d1fae5';
      ctx.beginPath();
      ctx.arc(166, ey + 2, 7, 0, Math.PI * 2);
      ctx.arc(322, ey + 2, 7, 0, Math.PI * 2);
      ctx.fill();

      drawSubtleNose(ctx, 256, 290);

      // Neon cyber smirk
      ctx.strokeStyle = '#059669';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(214, 340);
      ctx.quadraticCurveTo(256, 364, 298, 334);
      ctx.stroke();
      break;
    }

    case 'supreme_glow': {
      // Regal hero brows
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(lx - 26, ey - 50);
      ctx.quadraticCurveTo(lx, ey - 64, lx + 26, ey - 48);
      ctx.moveTo(rx - 26, ey - 48);
      ctx.quadraticCurveTo(rx, ey - 64, rx + 26, ey - 50);
      ctx.stroke();

      drawStylizedEye(ctx, lx, ey, 28, 35, '#eab308', { lashThickness: 8 });
      drawStylizedEye(ctx, rx, ey, 28, 35, '#eab308', { lashThickness: 8 });

      // Golden star catchlight
      drawFourPointStar(ctx, lx, ey + 2, 10, 4, '#fef08a');
      drawFourPointStar(ctx, rx, ey + 2, 10, 4, '#fef08a');

      drawSubtleNose(ctx, 256, 286);

      // Radiant confident grin
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(202, 330);
      ctx.quadraticCurveTo(256, 338, 310, 330);
      ctx.quadraticCurveTo(298, 374, 256, 374);
      ctx.quadraticCurveTo(214, 374, 202, 330);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'vampire_fangs': {
      // Sharp brows
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(lx - 26, ey - 48);
      ctx.lineTo(lx + 24, ey - 40);
      ctx.moveTo(rx + 26, ey - 48);
      ctx.lineTo(rx - 24, ey - 40);
      ctx.stroke();

      drawStylizedEye(ctx, lx, ey, 26, 31, '#dc2626', { lashThickness: 8 });
      drawStylizedEye(ctx, rx, ey, 26, 31, '#dc2626', { lashThickness: 8 });

      drawSubtleNose(ctx, 256, 284);

      // Smirk with neat white fangs
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(206, 334);
      ctx.quadraticCurveTo(256, 362, 306, 334);
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3;
      for (const fx of [226, 286]) {
        ctx.beginPath();
        ctx.moveTo(fx - 8, 344);
        ctx.lineTo(fx, 365);
        ctx.lineTo(fx + 8, 344);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      break;
    }

    case 'blush_joy': {
      // Brows
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(lx - 24, ey - 46);
      ctx.quadraticCurveTo(lx, ey - 58, lx + 24, ey - 46);
      ctx.moveTo(rx - 24, ey - 46);
      ctx.quadraticCurveTo(rx, ey - 58, rx + 24, ey - 46);
      ctx.stroke();

      // Happy curved laughing eyes
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.arc(lx, ey + 12, 26, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(rx, ey + 12, 26, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();

      // Soft warm pink cheeks
      ctx.fillStyle = 'rgba(244, 63, 94, 0.36)';
      ctx.beginPath();
      ctx.ellipse(lx - 32, ey + 44, 24, 13, 0, 0, Math.PI * 2);
      ctx.ellipse(rx + 32, ey + 44, 24, 13, 0, 0, Math.PI * 2);
      ctx.fill();

      drawSubtleNose(ctx, 256, 282);

      // Cute cheerful open smile with tongue
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(212, 326);
      ctx.lineTo(300, 326);
      ctx.quadraticCurveTo(298, 378, 256, 378);
      ctx.quadraticCurveTo(214, 378, 212, 326);
      ctx.closePath();
      ctx.fillStyle = '#991b1b';
      ctx.fill();
      ctx.clip();

      ctx.fillStyle = '#fb7185';
      ctx.beginPath();
      ctx.ellipse(256, 372, 32, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(212, 326);
      ctx.lineTo(300, 326);
      ctx.quadraticCurveTo(298, 378, 256, 378);
      ctx.quadraticCurveTo(214, 378, 212, 326);
      ctx.stroke();
      break;
    }

    case 'cyborg_eye': {
      // Natural left brow + eye
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(lx - 24, ey - 50);
      ctx.quadraticCurveTo(lx, ey - 60, lx + 24, ey - 50);
      ctx.stroke();
      drawStylizedEye(ctx, lx, ey, 26, 32, '#0284c7');

      // Right eye sleek metallic cyber optic
      ctx.fillStyle = '#475569';
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(rx, ey, 33, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(rx, ey, 21, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fecaca';
      ctx.beginPath();
      ctx.arc(rx - 6, ey - 6, 7, 0, Math.PI * 2);
      ctx.fill();

      drawSubtleNose(ctx, 256, 286);

      // Cool smirk
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(218, 340);
      ctx.quadraticCurveTo(262, 356, 300, 328);
      ctx.stroke();
      break;
    }

    case 'lim_crystal_visor': {
      const grad = ctx.createLinearGradient(108, ey - 38, 404, ey + 38);
      grad.addColorStop(0, '#67e8f9');
      grad.addColorStop(0.5, '#38bdf8');
      grad.addColorStop(1, '#a5b4fc');

      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(104, ey - 40, 304, 82, 24);
      ctx.fill();

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(112, ey - 32, 288, 66, 18);
      ctx.fill();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 5;
      ctx.stroke();

      // Crystal facet shine
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(140, ey + 18);
      ctx.lineTo(192, ey - 20);
      ctx.moveTo(310, ey + 18);
      ctx.lineTo(360, ey - 20);
      ctx.stroke();

      drawSubtleNose(ctx, 256, 288);

      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(214, 336);
      ctx.quadraticCurveTo(256, 366, 298, 336);
      ctx.stroke();
      break;
    }

    case 'lim_star_eyes': {
      ctx.strokeStyle = '#3b0764';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(lx - 24, ey - 54);
      ctx.quadraticCurveTo(lx, ey - 66, lx + 24, ey - 54);
      ctx.moveTo(rx - 24, ey - 54);
      ctx.quadraticCurveTo(rx, ey - 66, rx + 24, ey - 54);
      ctx.stroke();

      drawStylizedEye(ctx, lx, ey, 30, 38, '#7c3aed', { lashThickness: 9 });
      drawStylizedEye(ctx, rx, ey, 30, 38, '#7c3aed', { lashThickness: 9 });

      drawFourPointStar(ctx, lx, ey + 2, 13, 5, '#fde047');
      drawFourPointStar(ctx, rx, ey + 2, 13, 5, '#fde047');

      drawSubtleNose(ctx, 256, 286);

      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(208, 334);
      ctx.quadraticCurveTo(256, 372, 304, 334);
      ctx.stroke();
      break;
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  textureCache.set(cacheKey, texture);
  return texture;
}

/**
 * Creates animated lava texture
 */
export function createLavaTexture(): THREE.CanvasTexture {
  const cacheKey = 'lava_texture';
  if (textureCache.has(cacheKey)) return textureCache.get(cacheKey)!;

  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#dc2626';
  ctx.fillRect(0, 0, 128, 128);

  // Fiery magma veins
  for (let i = 0; i < 8; i++) {
    ctx.strokeStyle = i % 2 === 0 ? '#f59e0b' : '#facc15';
    ctx.lineWidth = 8 + (i % 4) * 3;
    ctx.beginPath();
    ctx.moveTo(Math.random() * 128, Math.random() * 128);
    ctx.bezierCurveTo(
      Math.random() * 128, Math.random() * 128,
      Math.random() * 128, Math.random() * 128,
      Math.random() * 128, Math.random() * 128
    );
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(cacheKey, texture);
  return texture;
}

/**
 * Creates high-tech grid / floor texture
 */
export function createGridTexture(bgColor = '#0f172a', lineColor = '#38bdf8'): THREE.CanvasTexture {
  const cacheKey = `grid_${bgColor}_${lineColor}`;
  if (textureCache.has(cacheKey)) return textureCache.get(cacheKey)!;

  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 128, 128);

  ctx.strokeStyle = lineColor;
  ctx.lineWidth = 3;
  ctx.strokeRect(0, 0, 128, 128);

  // Sub-cross
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(64, 0);
  ctx.lineTo(64, 128);
  ctx.moveTo(0, 64);
  ctx.lineTo(128, 64);
  ctx.stroke();

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  textureCache.set(cacheKey, texture);
  return texture;
}

/**
 * Clean beveled architectural panel texture (replaces blocky Lego studs with smooth modern tilework)
 */
export function createArchitecturalPanelTexture(): THREE.CanvasTexture {
  const cacheKey = 'arch_panel_v1';
  if (textureCache.has(cacheKey)) return textureCache.get(cacheKey)!;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#f8fafc');
  grad.addColorStop(0.5, '#f1f5f9');
  grad.addColorStop(1, '#e2e8f0');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle ceramic/composite noise specks
  for (let i = 0; i < 420; i++) {
    const x = (i * 73) % 256;
    const y = (i * 137) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(15,23,42,0.035)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Clean architectural quadrant seams & inner bevel highlight
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.09)';
  ctx.lineWidth = 3;
  ctx.strokeRect(2, 2, 252, 252);
  ctx.beginPath();
  ctx.moveTo(128, 0);
  ctx.lineTo(128, 256);
  ctx.moveTo(0, 128);
  ctx.lineTo(256, 128);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(6, 6, 116, 116);
  ctx.strokeRect(134, 6, 116, 116);
  ctx.strokeRect(6, 134, 116, 116);
  ctx.strokeRect(134, 134, 116, 116);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  textureCache.set(cacheKey, texture);
  return texture;
}

/**
 * Subtle beveled tile normal map (gives clean specular edge catches without toy studs)
 */
export function createArchitecturalNormalTexture(): THREE.CanvasTexture {
  const cacheKey = 'arch_normal_v1';
  if (textureCache.has(cacheKey)) return textureCache.get(cacheKey)!;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = 'rgb(128, 128, 255)';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgb(128, 92, 255)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 252, 252);
  ctx.beginPath();
  ctx.moveTo(128, 0);
  ctx.lineTo(128, 256);
  ctx.moveTo(0, 128);
  ctx.lineTo(256, 128);
  ctx.stroke();

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  textureCache.set(cacheKey, texture);
  return texture;
}

/**
 * Veined luxury marble / terrazzo floor texture for lounges & fountains
 */
export function createMarbleTexture(): THREE.CanvasTexture {
  const cacheKey = 'marble_terrazzo_v1';
  if (textureCache.has(cacheKey)) return textureCache.get(cacheKey)!;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#f8fafc');
  grad.addColorStop(0.5, '#e2e8f0');
  grad.addColorStop(1, '#f1f5f9');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle organic marble veins
  ctx.strokeStyle = 'rgba(100, 116, 139, 0.22)';
  for (let i = 0; i < 6; i++) {
    ctx.lineWidth = 1.5 + (i % 3);
    ctx.beginPath();
    ctx.moveTo(0, (i * 46) % 256);
    ctx.bezierCurveTo(85, ((i * 63 + 40) % 256), 170, ((i * 29 + 120) % 256), 256, ((i * 51 + 190) % 256));
    ctx.stroke();
  }

  // Polished gold-fleck accents
  for (let i = 0; i < 60; i++) {
    const x = (i * 97 + 17) % 256;
    const y = (i * 53 + 29) % 256;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(217, 119, 6, 0.16)' : 'rgba(148, 163, 184, 0.18)';
    ctx.beginPath();
    ctx.arc(x, y, 1.5 + (i % 3) * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Large tile grout lines
  ctx.strokeStyle = 'rgba(51, 65, 85, 0.14)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 254, 254);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  textureCache.set(cacheKey, texture);
  return texture;
}

/**
 * Rich oak / mahogany wood plank grain texture
 */
export function createWoodPlankTexture(): THREE.CanvasTexture {
  const cacheKey = 'wood_plank_v1';
  if (textureCache.has(cacheKey)) return textureCache.get(cacheKey)!;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#e7d3b8';
  ctx.fillRect(0, 0, 256, 256);

  const plankHeight = 64;
  for (let p = 0; p < 4; p++) {
    const y0 = p * plankHeight;
    ctx.fillStyle = p % 2 === 0 ? 'rgba(180, 130, 80, 0.12)' : 'rgba(120, 75, 40, 0.08)';
    ctx.fillRect(0, y0, 256, plankHeight);

    // Fine longitudinal wood grain lines
    ctx.strokeStyle = 'rgba(100, 62, 30, 0.18)';
    for (let g = 0; g < 9; g++) {
      ctx.lineWidth = 1 + (g % 2) * 0.7;
      const gy = y0 + 6 + g * 6.5;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(80, gy + ((g % 3) - 1) * 3, 175, gy - ((g % 2) - 0.5) * 3, 256, gy);
      ctx.stroke();
    }

    // Plank seam
    ctx.strokeStyle = 'rgba(55, 32, 14, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, y0);
    ctx.lineTo(256, y0);
    ctx.stroke();

    // Vertical end joint staggered
    const jointX = p % 2 === 0 ? 128 : 64;
    ctx.beginPath();
    ctx.moveTo(jointX, y0);
    ctx.lineTo(jointX, y0 + plankHeight);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  textureCache.set(cacheKey, texture);
  return texture;
}

/**
 * Brushed alloy metal texture with architectural rivets & micro-streaks
 */
export function createBrushedMetalTexture(): THREE.CanvasTexture {
  const cacheKey = 'brushed_metal_v1';
  if (textureCache.has(cacheKey)) return textureCache.get(cacheKey)!;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#e2e8f0');
  grad.addColorStop(0.5, '#cbd5e1');
  grad.addColorStop(1, '#dbeafe');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Horizontal brushed hairline streaks
  for (let y = 0; y < 256; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.06)';
    ctx.fillRect(0, y, 256, 1.5);
  }

  // Industrial seam & corner rivets
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.25)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(3, 3, 250, 250);
  const corners = [[14, 14], [242, 14], [14, 242], [242, 242]];
  corners.forEach(([cx, cy]) => {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
    ctx.beginPath();
    ctx.arc(cx, cy, 3.5, 0, Math.PI * 2);
    ctx.fill();
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  textureCache.set(cacheKey, texture);
  return texture;
}

/**
 * Soft woven plush upholstery / fabric texture for sofas & rugs
 */
export function createPlushFabricTexture(): THREE.CanvasTexture {
  const cacheKey = 'plush_fabric_v1';
  if (textureCache.has(cacheKey)) return textureCache.get(cacheKey)!;

  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(0, 0, 128, 128);

  for (let y = 0; y < 128; y += 4) {
    for (let x = 0; x < 128; x += 4) {
      const checker = ((x + y) / 4) % 2 === 0;
      ctx.fillStyle = checker ? 'rgba(255,255,255,0.14)' : 'rgba(15,23,42,0.08)';
      ctx.fillRect(x, y, 3, 3);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  textureCache.set(cacheKey, texture);
  return texture;
}

/**
 * Shimmering water caustics texture for fountains & infinity pools
 */
export function createWaterRippleTexture(): THREE.CanvasTexture {
  const cacheKey = 'water_ripple_v1';
  if (textureCache.has(cacheKey)) return textureCache.get(cacheKey)!;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(128, 128, 16, 128, 128, 150);
  grad.addColorStop(0, '#7dd3fc');
  grad.addColorStop(0.6, '#38bdf8');
  grad.addColorStop(1, '#0284c7');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
  ctx.lineWidth = 3;
  for (let r = 18; r < 140; r += 26) {
    ctx.beginPath();
    ctx.arc(128 + Math.sin(r) * 14, 128 + Math.cos(r) * 14, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  textureCache.set(cacheKey, texture);
  return texture;
}

/**
 * Directional illuminated chevron track texture for speedpads & conveyors
 */
export function createChevronTrackTexture(accent = '#38bdf8'): THREE.CanvasTexture {
  const cacheKey = `chevron_track_${accent}`;
  if (textureCache.has(cacheKey)) return textureCache.get(cacheKey)!;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 256, 256);

  // Glowing side guide rails
  ctx.fillStyle = accent;
  ctx.fillRect(6, 0, 12, 256);
  ctx.fillRect(238, 0, 12, 256);

  // Double forward chevrons
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  [70, 190].forEach((cy) => {
    ctx.beginPath();
    ctx.moveTo(54, cy + 36);
    ctx.lineTo(128, cy - 28);
    ctx.lineTo(202, cy + 36);
    ctx.stroke();
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  textureCache.set(cacheKey, texture);
  return texture;
}

/**
 * Illuminated multi-color lounge dance floor grid texture
 */
export function createDanceFloorTexture(): THREE.CanvasTexture {
  const cacheKey = 'dance_floor_v1';
  if (textureCache.has(cacheKey)) return textureCache.get(cacheKey)!;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 0, 256, 256);

  const palette = ['#ec4899', '#38bdf8', '#a855f7', '#22d3ee', '#facc15', '#34d399'];
  const tileSize = 64;
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const color = palette[(row * 3 + col) % palette.length];
      const x = col * tileSize + 5;
      const y = row * tileSize + 5;
      const w = tileSize - 10;
      const tileGrad = ctx.createRadialGradient(x + w / 2, y + w / 2, 2, x + w / 2, y + w / 2, w * 0.75);
      tileGrad.addColorStop(0, '#ffffff');
      tileGrad.addColorStop(0.35, color);
      tileGrad.addColorStop(1, '#1e1b4b');
      ctx.fillStyle = tileGrad;
      ctx.fillRect(x, y, w, w);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  textureCache.set(cacheKey, texture);
  return texture;
}

/**
 * Retro-synth glowing arcade monitor screen texture
 */
export function createArcadeScreenTexture(accent = '#38bdf8'): THREE.CanvasTexture {
  const cacheKey = `arcade_screen_${accent}`;
  if (textureCache.has(cacheKey)) return textureCache.get(cacheKey)!;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#090d16');
  grad.addColorStop(0.55, '#3b0764');
  grad.addColorStop(1, '#020617');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Retro synth sun
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(128, 108, 42, 0, Math.PI * 2);
  ctx.fill();

  // Perspective neon horizon grid
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let i = -3; i <= 3; i++) {
    ctx.moveTo(128 + i * 16, 148);
    ctx.lineTo(128 + i * 54, 256);
  }
  for (let y = 152; y < 256; y += 22) {
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
  }
  ctx.stroke();

  // Starfighter silhouette & HUD bar
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(128, 174);
  ctx.lineTo(148, 206);
  ctx.lineTo(108, 206);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#10b981';
  ctx.fillRect(18, 16, 86, 12);
  ctx.fillStyle = '#ec4899';
  ctx.fillRect(156, 16, 82, 12);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  textureCache.set(cacheKey, texture);
  return texture;
}

/**
 * Soft radial ground contact shadow texture
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const cacheKey = 'contact_shadow_v1';
  if (textureCache.has(cacheKey)) return textureCache.get(cacheKey)!;

  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
  grad.addColorStop(0, 'rgba(2, 6, 23, 0.72)');
  grad.addColorStop(0.55, 'rgba(2, 6, 23, 0.3)');
  grad.addColorStop(1, 'rgba(2, 6, 23, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(cacheKey, texture);
  return texture;
}
