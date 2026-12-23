/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';

/**
 * Accurately detects whether the app is running on a mobile phone or tablet,
 * while strictly staying in desktop/computer mode on PCs, Macs, and touchscreen laptops
 * (or narrow desktop browser windows).
 */
export function detectIsMobileDevice(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return false;
  }

  const nav = navigator as Navigator & {
    userAgentData?: { mobile?: boolean; platform?: string };
  };
  const ua = nav.userAgent || '';

  // 1. User-Agent Client Hints (Chromium / Edge / Android)
  if (nav.userAgentData && typeof nav.userAgentData.mobile === 'boolean') {
    if (nav.userAgentData.mobile) return true;

    const chPlatform = (nav.userAgentData.platform || '').toLowerCase();
    if (
      chPlatform === 'windows' ||
      chPlatform === 'macos' ||
      chPlatform === 'linux' ||
      chPlatform === 'chrome os'
    ) {
      // Only treat a desktop UA as mobile when primary & all pointers are strictly touch-only (e.g. emulator)
      const isTouchOnlyEmulator =
        Boolean(window.matchMedia?.('(pointer: coarse)')?.matches) &&
        Boolean(window.matchMedia?.('(hover: none)')?.matches) &&
        !Boolean(window.matchMedia?.('(any-pointer: fine)')?.matches);
      return isTouchOnlyEmulator;
    }
  }

  // 2. Mobile / Tablet User-Agent signatures
  if (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua)) {
    return true;
  }

  // 3. iPadOS Safari reports "MacIntel" with multi-touch and no fine mouse pointer
  if (nav.platform === 'MacIntel' && (nav.maxTouchPoints || 0) > 1) {
    const hasFinePointer = window.matchMedia?.('(pointer: fine)')?.matches ?? false;
    if (!hasFinePointer) return true;
  }

  // 4. Touch-only device fallback (excludes touchscreen laptops, which have fine pointer & hover)
  const hasCoarsePrimary = window.matchMedia?.('(pointer: coarse)')?.matches ?? false;
  const hasNoHover = window.matchMedia?.('(hover: none)')?.matches ?? false;
  const hasAnyFinePointer = window.matchMedia?.('(any-pointer: fine)')?.matches ?? false;

  if (hasCoarsePrimary && hasNoHover && !hasAnyFinePointer && (nav.maxTouchPoints || 0) > 0) {
    return true;
  }

  return false;
}

export function useIsMobileDevice(): boolean {
  const [isMobile, setIsMobile] = useState<boolean>(() => detectIsMobileDevice());

  useEffect(() => {
    const evaluate = () => {
      setIsMobile(detectIsMobileDevice());
    };

    evaluate();

    const coarseMq = window.matchMedia?.('(pointer: coarse)');
    const hoverMq = window.matchMedia?.('(hover: none)');
    const fineMq = window.matchMedia?.('(any-pointer: fine)');

    coarseMq?.addEventListener?.('change', evaluate);
    hoverMq?.addEventListener?.('change', evaluate);
    fineMq?.addEventListener?.('change', evaluate);
    window.addEventListener('orientationchange', evaluate);
    window.addEventListener('resize', evaluate);

    return () => {
      coarseMq?.removeEventListener?.('change', evaluate);
      hoverMq?.removeEventListener?.('change', evaluate);
      fineMq?.removeEventListener?.('change', evaluate);
      window.removeEventListener('orientationchange', evaluate);
      window.removeEventListener('resize', evaluate);
    };
  }, []);

  return isMobile;
}
