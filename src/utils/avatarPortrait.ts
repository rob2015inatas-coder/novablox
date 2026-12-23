/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AvatarConfig } from '../types/game';

const portraitCache = new Map<string, string>();

/**
 * Generates a crisp, clean, stylized Roblox/NovaBlox cel-shaded vector avatar portrait
 * (flat crisp cel shading — zero muddy/Mona-Lisa brown gradients!).
 */
export function generateAvatarPortraitUrl(config?: AvatarConfig | null, size = 128): string {
  if (!config) {
    return 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><circle cx="32" cy="32" r="32" fill="%231e293b"/></svg>';
  }

  const pose = config.profileStyle?.pose || 'normal';
  const bgTheme = config.profileStyle?.bgTheme || 'studio';
  const frame = config.profileStyle?.frame || 'default';

  const cacheKey = `v2_${config.skinColor}_${config.torsoColor}_${config.leftArmColor}_${config.rightArmColor}_${config.face}_${config.hat}_${config.backItem}_${config.aura}_${pose}_${bgTheme}_${frame}_${size}`;
  if (portraitCache.has(cacheKey)) {
    return portraitCache.get(cacheKey)!;
  }

  try {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    const s = size;

    // 1. Crisp Circular / Studio Background
    ctx.save();
    ctx.beginPath();
    ctx.arc(s / 2, s / 2, s / 2, 0, Math.PI * 2);
    ctx.clip();

    const bgGrad = ctx.createLinearGradient(0, 0, s, s);
    if (bgTheme === 'cyberpunk') {
      bgGrad.addColorStop(0, '#06b6d4');
      bgGrad.addColorStop(0.55, '#4f46e5');
      bgGrad.addColorStop(1, '#1e1b4b');
    } else if (bgTheme === 'sunset') {
      bgGrad.addColorStop(0, '#fb923c');
      bgGrad.addColorStop(0.55, '#ec4899');
      bgGrad.addColorStop(1, '#581c87');
    } else if (bgTheme === 'void') {
      bgGrad.addColorStop(0, '#4c1d95');
      bgGrad.addColorStop(0.6, '#1e1b4b');
      bgGrad.addColorStop(1, '#020617');
    } else if (bgTheme === 'golden_vault') {
      bgGrad.addColorStop(0, '#fde047');
      bgGrad.addColorStop(0.55, '#f59e0b');
      bgGrad.addColorStop(1, '#451a03');
    } else {
      bgGrad.addColorStop(0, '#38bdf8');
      bgGrad.addColorStop(0.6, '#1d4ed8');
      bgGrad.addColorStop(1, '#0f172a');
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, s, s);

    // Graphic soft halo
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.beginPath();
    ctx.arc(s * 0.5, s * 0.52, s * 0.36, 0, Math.PI * 2);
    ctx.fill();

    // 2. Aura Glow Halo Behind Avatar
    if (config.aura && config.aura !== 'none') {
      ctx.strokeStyle =
        config.aura === 'fire' || config.aura === 'lim_phoenix_aura'
          ? '#f97316'
          : config.aura === 'neon_matrix'
            ? '#10b981'
            : config.aura === 'supreme_prismatic' || config.aura === 'rainbow_trail'
              ? '#ec4899'
              : '#38bdf8';
      ctx.lineWidth = Math.max(2, s * 0.025);
      ctx.setLineDash([s * 0.06, s * 0.04]);
      ctx.beginPath();
      ctx.arc(s * 0.5, s * 0.52, s * 0.4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 3. Back Item (Wings, Cape, Katanas)
    if (
      config.backItem === 'cyber_wings' ||
      config.backItem === 'ugc_supreme_dragon_wings' ||
      config.backItem === 'lim_angel_wings'
    ) {
      const wingColor =
        config.backItem === 'ugc_supreme_dragon_wings'
          ? '#f59e0b'
          : config.backItem === 'lim_angel_wings'
            ? '#fef08a'
            : '#38bdf8';
      ctx.fillStyle = wingColor;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = Math.max(1.5, s * 0.015);
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(s * 0.5 + dir * s * 0.16, s * 0.65);
        ctx.lineTo(s * 0.5 + dir * s * 0.44, s * 0.36);
        ctx.lineTo(s * 0.5 + dir * s * 0.39, s * 0.62);
        ctx.lineTo(s * 0.5 + dir * s * 0.18, s * 0.78);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    } else if (
      config.backItem === 'star_cape' ||
      config.backItem === 'ugc_galaxy_star_cape' ||
      config.backItem === 'lim_prism_cape'
    ) {
      ctx.fillStyle =
        config.backItem === 'lim_prism_cape'
          ? '#10b981'
          : config.backItem === 'ugc_galaxy_star_cape'
            ? '#581c87'
            : '#312e81';
      ctx.beginPath();
      ctx.moveTo(s * 0.22, s * 0.68);
      ctx.lineTo(s * 0.78, s * 0.68);
      ctx.lineTo(s * 0.86, s * 1.0);
      ctx.lineTo(s * 0.14, s * 1.0);
      ctx.closePath();
      ctx.fill();
    } else if (config.backItem === 'katana_scabbard' || config.backItem === 'lim_cyber_katana') {
      ctx.strokeStyle = config.backItem === 'lim_cyber_katana' ? '#ec4899' : '#e2e8f0';
      ctx.lineWidth = Math.max(3, s * 0.035);
      ctx.beginPath();
      ctx.moveTo(s * 0.24, s * 0.26);
      ctx.lineTo(s * 0.72, s * 0.82);
      ctx.stroke();
    }

    // 4. Stylized Game Character Torso, Collar, Arms & Hands
    const torsoColor = config.torsoColor || '#3b82f6';
    const skinColor = config.skinColor || '#fed7aa';

    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = Math.max(1.5, s * 0.018);

    // Left Arm + Hand
    ctx.fillStyle = config.leftArmColor || torsoColor;
    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(s * 0.16, s * 0.7, s * 0.13, s * 0.26, 6);
    } else {
      ctx.rect(s * 0.16, s * 0.7, s * 0.13, s * 0.26);
    }
    ctx.fill();
    ctx.stroke();

    // Right Arm (raised if salute/thumbs_up) + Hand
    const rightArmY = pose === 'salute' || pose === 'thumbs_up' ? s * 0.56 : s * 0.7;
    ctx.fillStyle = config.rightArmColor || torsoColor;
    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(s * 0.71, rightArmY, s * 0.13, s * 0.26, 6);
    } else {
      ctx.rect(s * 0.71, rightArmY, s * 0.13, s * 0.26);
    }
    ctx.fill();
    ctx.stroke();

    if (pose === 'salute' || pose === 'thumbs_up') {
      ctx.fillStyle = skinColor;
      ctx.beginPath();
      ctx.arc(s * 0.775, rightArmY, s * 0.055, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Torso Jacket
    ctx.fillStyle = torsoColor;
    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(s * 0.27, s * 0.67, s * 0.46, s * 0.38, 12);
    } else {
      ctx.rect(s * 0.27, s * 0.67, s * 0.46, s * 0.38);
    }
    ctx.fill();
    ctx.stroke();

    // Streetwear Hoodie Collar, Drawstrings & Athletic Chest Stripe
    ctx.fillStyle = torsoColor;
    ctx.beginPath();
    ctx.ellipse(s * 0.5, s * 0.68, s * 0.12, s * 0.048, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Crisp horizontal sporty stripe across hoodie
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(s * 0.28, s * 0.83, s * 0.44, s * 0.055);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(s * 0.28, s * 0.885, s * 0.44, s * 0.025);

    // Hoodie drawstrings
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = Math.max(2, s * 0.018);
    ctx.beginPath();
    ctx.moveTo(s * 0.46, s * 0.71);
    ctx.lineTo(s * 0.45, s * 0.84);
    ctx.moveTo(s * 0.54, s * 0.71);
    ctx.lineTo(s * 0.55, s * 0.84);
    ctx.stroke();

    // Neck connecting torso & head
    ctx.fillStyle = skinColor;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = Math.max(1.5, s * 0.018);
    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(s * 0.44, s * 0.61, s * 0.12, s * 0.09, 4);
    } else {
      ctx.rect(s * 0.44, s * 0.61, s * 0.12, s * 0.09);
    }
    ctx.fill();
    ctx.stroke();

    // 5. Crisp Cel-Shaded Sculpted Game Head & Ears
    const headTilt = pose === 'cool' ? -0.06 : 0;
    ctx.save();
    ctx.translate(s * 0.5, s * 0.46);
    ctx.rotate(headTilt);
    ctx.translate(-s * 0.5, -s * 0.46);

    // Side Ears
    ctx.fillStyle = skinColor;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = Math.max(1.5, s * 0.018);
    for (const ex of [s * 0.295, s * 0.705]) {
      ctx.beginPath();
      ctx.ellipse(ex, s * 0.46, s * 0.032, s * 0.052, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Rounded Character Head
    ctx.fillStyle = skinColor;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = Math.max(2, s * 0.02);
    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(s * 0.305, s * 0.255, s * 0.39, s * 0.385, s * 0.145);
    } else {
      ctx.rect(s * 0.305, s * 0.255, s * 0.39, s * 0.385);
    }
    ctx.fill();
    ctx.stroke();

    // Crisp cel highlight along upper forehead
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(s * 0.36, s * 0.275, s * 0.28, s * 0.042, 4);
    } else {
      ctx.rect(s * 0.36, s * 0.275, s * 0.28, s * 0.042);
    }
    ctx.fill();

    // 6. Crisp Stylized Game Character Face (all 12 faces rendered cleanly!)
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const faceId = pose === 'cool' && config.face === 'smile' ? 'cool_shades' : config.face;

    const drawPortraitEye = (cx: number, cy: number, iris: string, rx = s * 0.042, ry = s * 0.052) => {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();

      const ir = Math.min(rx, ry) * 0.76;
      ctx.fillStyle = iris;
      ctx.beginPath();
      ctx.arc(cx, cy + s * 0.002, ir, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#090d16';
      ctx.beginPath();
      ctx.arc(cx, cy + s * 0.002, ir * 0.55, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx - ir * 0.35, cy - ir * 0.32, ir * 0.3, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = Math.max(1.5, s * 0.016);
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, Math.PI * 1.05, Math.PI * 1.95);
      ctx.stroke();
    };

    const lx = s * 0.415;
    const rx = s * 0.585;
    const ey = s * 0.425;

    // Subtle nose arc
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.25)';
    ctx.lineWidth = Math.max(1.2, s * 0.012);
    ctx.beginPath();
    ctx.arc(s * 0.5, s * 0.485, s * 0.014, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();

    if (faceId === 'cool_shades') {
      ctx.fillStyle = '#09090b';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = Math.max(1.2, s * 0.012);
      ctx.beginPath();
      if (ctx.roundRect) {
        ctx.roundRect(s * 0.33, s * 0.37, s * 0.145, s * 0.095, 4);
        ctx.roundRect(s * 0.525, s * 0.37, s * 0.145, s * 0.095, 4);
      } else {
        ctx.rect(s * 0.33, s * 0.37, s * 0.145, s * 0.095);
        ctx.rect(s * 0.525, s * 0.37, s * 0.145, s * 0.095);
      }
      ctx.fill();
      ctx.stroke();
      ctx.fillRect(s * 0.47, s * 0.39, s * 0.06, s * 0.025);

      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = Math.max(1.4, s * 0.014);
      ctx.beginPath();
      ctx.moveTo(s * 0.355, s * 0.44);
      ctx.lineTo(s * 0.415, s * 0.39);
      ctx.moveTo(s * 0.55, s * 0.44);
      ctx.lineTo(s * 0.61, s * 0.39);
      ctx.stroke();

      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = Math.max(1.8, s * 0.02);
      ctx.beginPath();
      ctx.moveTo(s * 0.45, s * 0.545);
      ctx.quadraticCurveTo(s * 0.51, s * 0.57, s * 0.56, s * 0.53);
      ctx.stroke();
    } else if (faceId === 'gamer_visor' || faceId === 'lim_crystal_visor') {
      ctx.fillStyle = faceId === 'lim_crystal_visor' ? '#38bdf8' : '#0ea5e9';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(s * 0.325, s * 0.368, s * 0.35, s * 0.105, 6);
      else ctx.rect(s * 0.325, s * 0.368, s * 0.35, s * 0.105);
      ctx.fill();
      ctx.strokeStyle = faceId === 'lim_crystal_visor' ? '#ffffff' : '#7dd3fc';
      ctx.lineWidth = Math.max(1.5, s * 0.016);
      ctx.stroke();

      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = Math.max(1.8, s * 0.02);
      ctx.beginPath();
      ctx.moveTo(s * 0.44, s * 0.54);
      ctx.quadraticCurveTo(s * 0.5, s * 0.575, s * 0.56, s * 0.54);
      ctx.stroke();
    } else if (faceId === 'hacker_skull') {
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(s * 0.325, s * 0.365, s * 0.35, s * 0.11, 6);
      else ctx.rect(s * 0.325, s * 0.365, s * 0.35, s * 0.11);
      ctx.fill();
      ctx.fillStyle = '#10b981';
      ctx.beginPath();
      if (ctx.roundRect) {
        ctx.roundRect(s * 0.365, s * 0.398, s * 0.085, s * 0.042, 3);
        ctx.roundRect(s * 0.55, s * 0.398, s * 0.085, s * 0.042, 3);
      } else {
        ctx.rect(s * 0.365, s * 0.398, s * 0.085, s * 0.042);
        ctx.rect(s * 0.55, s * 0.398, s * 0.085, s * 0.042);
      }
      ctx.fill();

      ctx.strokeStyle = '#059669';
      ctx.lineWidth = Math.max(1.8, s * 0.02);
      ctx.beginPath();
      ctx.moveTo(s * 0.44, s * 0.54);
      ctx.quadraticCurveTo(s * 0.5, s * 0.57, s * 0.56, s * 0.54);
      ctx.stroke();
    } else if (faceId === 'blush_joy') {
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = Math.max(2, s * 0.022);
      ctx.beginPath();
      ctx.arc(lx, ey + s * 0.01, s * 0.035, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(rx, ey + s * 0.01, s * 0.035, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();

      ctx.fillStyle = 'rgba(244, 63, 94, 0.38)';
      ctx.beginPath();
      ctx.ellipse(lx - s * 0.04, ey + s * 0.055, s * 0.03, s * 0.016, 0, 0, Math.PI * 2);
      ctx.ellipse(rx + s * 0.04, ey + s * 0.055, s * 0.03, s * 0.016, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#be123c';
      ctx.beginPath();
      ctx.arc(s * 0.5, s * 0.53, s * 0.055, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
    } else if (faceId === 'cyborg_eye') {
      drawPortraitEye(lx, ey, '#0284c7');
      ctx.fillStyle = '#475569';
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = Math.max(1.5, s * 0.014);
      ctx.beginPath();
      ctx.arc(rx, ey, s * 0.044, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(rx, ey, s * 0.026, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = Math.max(1.8, s * 0.02);
      ctx.beginPath();
      ctx.moveTo(s * 0.45, s * 0.545);
      ctx.quadraticCurveTo(s * 0.51, s * 0.568, s * 0.56, s * 0.53);
      ctx.stroke();
    } else {
      const irisColor =
        faceId === 'supreme_glow'
          ? '#eab308'
          : faceId === 'vampire_fangs'
            ? '#dc2626'
            : faceId === 'lim_star_eyes'
              ? '#7c3aed'
              : faceId === 'anime_eyes'
                ? '#6366f1'
                : faceId === 'giga_smile'
                  ? '#0ea5e9'
                  : '#2563eb';
      drawPortraitEye(
        lx,
        ey,
        irisColor,
        faceId === 'anime_eyes' ? s * 0.048 : s * 0.04,
        faceId === 'anime_eyes' ? s * 0.06 : s * 0.048
      );
      drawPortraitEye(
        rx,
        ey,
        irisColor,
        faceId === 'anime_eyes' ? s * 0.048 : s * 0.04,
        faceId === 'anime_eyes' ? s * 0.06 : s * 0.048
      );

      // Eyebrows
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = Math.max(1.4, s * 0.015);
      ctx.beginPath();
      ctx.moveTo(lx - s * 0.032, ey - s * 0.068);
      ctx.quadraticCurveTo(lx, ey - s * 0.082, lx + s * 0.032, ey - s * 0.068);
      ctx.moveTo(rx - s * 0.032, ey - s * 0.068);
      ctx.quadraticCurveTo(rx, ey - s * 0.082, rx + s * 0.032, ey - s * 0.068);
      ctx.stroke();

      if (faceId === 'giga_smile' || faceId === 'supreme_glow') {
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = Math.max(1.5, s * 0.015);
        ctx.beginPath();
        ctx.arc(s * 0.5, s * 0.525, s * 0.065, 0.08 * Math.PI, 0.92 * Math.PI);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = Math.max(1.8, s * 0.02);
        ctx.beginPath();
        ctx.moveTo(s * 0.435, s * 0.535);
        ctx.quadraticCurveTo(s * 0.5, s * 0.575, s * 0.565, s * 0.535);
        ctx.stroke();

        if (faceId === 'vampire_fangs') {
          ctx.fillStyle = '#ffffff';
          for (const fx of [s * 0.455, s * 0.545]) {
            ctx.beginPath();
            ctx.moveTo(fx - s * 0.012, s * 0.548);
            ctx.lineTo(fx, s * 0.576);
            ctx.lineTo(fx + s * 0.012, s * 0.548);
            ctx.closePath();
            ctx.fill();
          }
        }
      }
    }

    // 7. Crisp Headwear & Limited UGC Hats
    if (
      config.hat === 'dominus_hood' ||
      config.hat === 'ugc_golden_dominus_supreme' ||
      config.hat === 'lim_emerald_hood'
    ) {
      ctx.fillStyle =
        config.hat === 'ugc_golden_dominus_supreme'
          ? '#eab308'
          : config.hat === 'lim_emerald_hood'
            ? '#059669'
            : '#18181b';
      ctx.beginPath();
      ctx.arc(s * 0.5, s * 0.36, s * 0.25, Math.PI, 0);
      ctx.lineTo(s * 0.74, s * 0.62);
      ctx.lineTo(s * 0.26, s * 0.62);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.stroke();
    } else if (
      config.hat === 'golden_crown' ||
      config.hat === 'ugc_celestial_crown' ||
      config.hat === 'lim_void_crown'
    ) {
      ctx.fillStyle =
        config.hat === 'lim_void_crown'
          ? '#7e22ce'
          : config.hat === 'ugc_celestial_crown'
            ? '#38bdf8'
            : '#facc15';
      ctx.beginPath();
      ctx.moveTo(s * 0.28, s * 0.27);
      ctx.lineTo(s * 0.32, s * 0.14);
      ctx.lineTo(s * 0.41, s * 0.22);
      ctx.lineTo(s * 0.5, s * 0.1);
      ctx.lineTo(s * 0.59, s * 0.22);
      ctx.lineTo(s * 0.68, s * 0.14);
      ctx.lineTo(s * 0.72, s * 0.27);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.stroke();
    } else if (config.hat === 'lim_neon_fedora' || config.hat === 'neon_tophat') {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(s * 0.22, s * 0.24, s * 0.56, s * 0.05);
      ctx.fillRect(s * 0.33, s * 0.11, s * 0.34, s * 0.14);
      ctx.fillStyle = '#06b6d4';
      ctx.fillRect(s * 0.33, s * 0.21, s * 0.34, s * 0.03);
    } else if (config.hat === 'valkyrie_helm' || config.hat === 'ugc_valkyrie_light' || config.hat === 'lim_cyber_samurai') {
      ctx.fillStyle = config.hat === 'ugc_valkyrie_light' ? '#e2e8f0' : '#facc15';
      ctx.beginPath();
      ctx.arc(s * 0.5, s * 0.28, s * 0.22, Math.PI, 0);
      ctx.fill();
    } else if (config.hat === 'ugc_cosmic_halo' || config.hat === 'lim_star_halo') {
      ctx.strokeStyle = config.hat === 'lim_star_halo' ? '#fbbf24' : '#c084fc';
      ctx.lineWidth = Math.max(3, s * 0.035);
      ctx.beginPath();
      ctx.ellipse(s * 0.5, s * 0.15, s * 0.22, s * 0.06, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (config.hat === 'cat_ears' || config.hat === 'lim_plasma_horns') {
      ctx.fillStyle = config.hat === 'lim_plasma_horns' ? '#ef4444' : '#1e293b';
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(s * 0.5 + dir * s * 0.2, s * 0.28);
        ctx.lineTo(s * 0.5 + dir * s * 0.16, s * 0.11);
        ctx.lineTo(s * 0.5 + dir * s * 0.06, s * 0.26);
        ctx.closePath();
        ctx.fill();
      }
    } else if (config.hat === 'ninja_headband') {
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(s * 0.29, s * 0.27, s * 0.42, s * 0.06);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(s * 0.43, s * 0.28, s * 0.14, s * 0.04);
    }

    ctx.restore(); // head tilt
    ctx.restore(); // clip

    // 8. Prestige Outer Frame Ring
    ctx.save();
    if (frame === 'golden_sparkle') {
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = s * 0.055;
      ctx.beginPath();
      ctx.arc(s / 2, s / 2, s / 2 - s * 0.028, 0, Math.PI * 2);
      ctx.stroke();
    } else if (frame === 'diamond_crest') {
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = s * 0.055;
      ctx.beginPath();
      ctx.arc(s / 2, s / 2, s / 2 - s * 0.028, 0, Math.PI * 2);
      ctx.stroke();
    } else if (frame === 'neon_matrix') {
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = s * 0.055;
      ctx.beginPath();
      ctx.arc(s / 2, s / 2, s / 2 - s * 0.028, 0, Math.PI * 2);
      ctx.stroke();
    } else if (frame === 'rainbow_pulse') {
      const rbGrad = ctx.createLinearGradient(0, 0, s, s);
      rbGrad.addColorStop(0, '#f43f5e');
      rbGrad.addColorStop(0.33, '#eab308');
      rbGrad.addColorStop(0.66, '#10b981');
      rbGrad.addColorStop(1, '#3b82f6');
      ctx.strokeStyle = rbGrad;
      ctx.lineWidth = s * 0.06;
      ctx.beginPath();
      ctx.arc(s / 2, s / 2, s / 2 - s * 0.03, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    const dataUrl = canvas.toDataURL('image/png');
    portraitCache.set(cacheKey, dataUrl);
    return dataUrl;
  } catch {
    return 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><circle cx="32" cy="32" r="32" fill="%233b82f6"/></svg>';
  }
}
