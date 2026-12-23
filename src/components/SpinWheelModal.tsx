/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { X, Sparkles, Coins, Trophy, RotateCw, Gift, Clock } from 'lucide-react';
import confetti from 'canvas-confetti';
import { soundEngine } from '../audio/soundEngine';
import { formatCountdownMs, getMsUntilMidnight, getTodayDateString } from '../utils/limitedUgc';

interface SpinWheelModalProps {
  isOpen: boolean;
  onClose: () => void;
  bloxCoins: number;
  onGrantReward: (coinsDelta: number, ptsDelta: number) => void;
  isDarkMode: boolean;
}

interface WheelSegment {
  id: string;
  label: string;
  coins: number;
  pts: number;
  color: string;
  weight: number;
}

const SEGMENTS: WheelSegment[] = [
  { id: 'w1', label: '+20 B$', coins: 20, pts: 0, color: '#0ea5e9', weight: 25 },
  { id: 'w2', label: '+50 B$', coins: 50, pts: 0, color: '#10b981', weight: 20 },
  { id: 'w3', label: '+15 PTS', coins: 0, pts: 15, color: '#6366f1', weight: 20 },
  { id: 'w4', label: '+100 B$', coins: 100, pts: 0, color: '#f59e0b', weight: 15 },
  { id: 'w5', label: '+40 PTS', coins: 0, pts: 40, color: '#8b5cf6', weight: 10 },
  { id: 'w6', label: '+250 B$', coins: 250, pts: 0, color: '#ec4899', weight: 7 },
  { id: 'w7', label: '+500 B$ JACKPOT', coins: 500, pts: 50, color: '#eab308', weight: 3 },
];

const SPIN_DATE_STORAGE_KEY = 'novablox_lucky_spin_date_v1';

export const SpinWheelModal: React.FC<SpinWheelModalProps> = ({
  isOpen,
  onClose,
  bloxCoins,
  onGrantReward,
  isDarkMode,
}) => {
  const [freeSpinAvailable, setFreeSpinAvailable] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SPIN_DATE_STORAGE_KEY) !== getTodayDateString();
    } catch {
      return true;
    }
  });
  const [isSpinning, setIsSpinning] = useState(false);
  const [rotationDeg, setRotationDeg] = useState(0);
  const [lastResult, setLastResult] = useState<WheelSegment | null>(null);
  const [midnightMs, setMidnightMs] = useState<number>(() => getMsUntilMidnight());

  useEffect(() => {
    if (!isOpen) return;
    const syncAvailability = () => {
      try {
        setFreeSpinAvailable(localStorage.getItem(SPIN_DATE_STORAGE_KEY) !== getTodayDateString());
      } catch {
        setFreeSpinAvailable(true);
      }
      setMidnightMs(getMsUntilMidnight());
    };

    syncAvailability();
    const timer = window.setInterval(syncAvailability, 1000);
    return () => clearInterval(timer);
  }, [isOpen]);

  if (!isOpen) return null;

  const pickWeightedIndex = () => {
    const total = SEGMENTS.reduce((sum, s) => sum + s.weight, 0);
    let r = Math.random() * total;
    for (let i = 0; i < SEGMENTS.length; i++) {
      r -= SEGMENTS[i].weight;
      if (r <= 0) return i;
    }
    return 0;
  };

  const handleDailySpin = () => {
    if (isSpinning || !freeSpinAvailable) return;

    try {
      localStorage.setItem(SPIN_DATE_STORAGE_KEY, getTodayDateString());
    } catch {
      // Ignore storage error
    }
    setFreeSpinAvailable(false);
    setLastResult(null);
    setIsSpinning(true);
    soundEngine.playBouncePad();

    const winnerIdx = pickWeightedIndex();
    const sliceDeg = 360 / SEGMENTS.length;
    const targetSliceCenter = winnerIdx * sliceDeg + sliceDeg / 2;
    const spins = 5 * 360;
    const nextRot = rotationDeg + spins + (360 - (rotationDeg % 360)) + (360 - targetSliceCenter);
    setRotationDeg(nextRot);

    window.setTimeout(() => {
      const prize = SEGMENTS[winnerIdx];
      setIsSpinning(false);
      setLastResult(prize);
      onGrantReward(prize.coins, prize.pts);
      soundEngine.playCheckpoint();
      confetti({
        particleCount: prize.coins >= 250 ? 110 : 60,
        spread: 75,
        origin: { y: 0.55 },
      });
    }, 3100);
  };

  const sliceAngle = 360 / SEGMENTS.length;
  const wheelGradient = `conic-gradient(${SEGMENTS.map(
    (seg, idx) => `${seg.color} ${idx * sliceAngle}deg ${(idx + 1) * sliceAngle}deg`
  ).join(', ')})`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
      <div
        className={`relative w-full max-w-lg rounded-3xl border shadow-2xl overflow-hidden p-6 space-y-5 ${
          isDarkMode
            ? 'bg-slate-900 border-slate-800 text-slate-100'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-800/40 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black tracking-tight">NovaBlox Lucky Wheel</h2>
              <p className="text-xs text-slate-400">
                1 free spin per day · Resets at midnight
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-slate-800/60 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Wheel Visual */}
        <div className="flex flex-col items-center justify-center py-2 relative">
          <div className="w-0 h-0 border-l-[10px] border-l-transparent border-r-[10px] border-r-transparent border-t-[18px] border-t-amber-400 drop-shadow mb-1 z-20" />
          <div className="relative w-64 h-64 rounded-full p-2 bg-slate-950 border-4 border-amber-400/70 shadow-2xl">
            <div
              className="w-full h-full rounded-full relative transition-transform ease-out"
              style={{
                background: wheelGradient,
                transform: `rotate(${rotationDeg}deg)`,
                transitionDuration: isSpinning ? '3000ms' : '0ms',
              }}
            >
              {SEGMENTS.map((seg, idx) => {
                const angle = idx * sliceAngle + sliceAngle / 2;
                return (
                  <div
                    key={seg.id}
                    className="absolute inset-0 flex items-start justify-center pt-4 pointer-events-none"
                    style={{ transform: `rotate(${angle}deg)` }}
                  >
                    <span className="text-[10px] font-black text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] uppercase tracking-tight">
                      {seg.label}
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-12 h-12 rounded-full bg-slate-900 border-2 border-amber-400 flex items-center justify-center text-amber-400 shadow-lg">
                <Gift className="w-5 h-5" />
              </div>
            </div>
          </div>
        </div>

        {/* Result */}
        {lastResult && (
          <div className="p-3 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-center text-sm font-black text-emerald-400">
            Won {lastResult.label}! Rewards added to your balance.
          </div>
        )}

        {/* Prize Odds Legend */}
        <div className="grid grid-cols-4 gap-1.5 text-[10px] font-bold">
          {SEGMENTS.slice(0, 4).map((s) => (
            <div
              key={s.id}
              className={`px-2 py-1 rounded-xl border text-center ${
                isDarkMode ? 'bg-slate-950/70 border-slate-800 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-700'
              }`}
            >
              {s.label}
            </div>
          ))}
        </div>

        {/* Actions (Strictly 1 spin per day) */}
        <div className="flex items-center gap-3 pt-1">
          {freeSpinAvailable || isSpinning ? (
            <button
              type="button"
              disabled={isSpinning || !freeSpinAvailable}
              onClick={handleDailySpin}
              className="flex-1 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-lg cursor-pointer active:scale-95 transition-all"
            >
              <RotateCw className={`w-4 h-4 ${isSpinning ? 'animate-spin' : ''}`} />
              <span>{isSpinning ? 'Spinning...' : 'Spin Free Daily Wheel'}</span>
            </button>
          ) : (
            <button
              type="button"
              disabled
              className={`flex-1 py-3 rounded-2xl border font-black text-sm flex items-center justify-center gap-2 cursor-not-allowed ${
                isDarkMode
                  ? 'bg-slate-800/80 border-slate-700 text-slate-400'
                  : 'bg-slate-100 border-slate-200 text-slate-500'
              }`}
            >
              <Clock className="w-4 h-4 text-amber-400" />
              <span>Next Daily Spin in {formatCountdownMs(midnightMs)}</span>
            </button>
          )}
        </div>

        <div className="flex items-center justify-between text-xs text-slate-400 pt-1 border-t border-slate-800/40">
          <span className="inline-flex items-center gap-1">
            <Coins className="w-3.5 h-3.5 text-amber-400" />
            Balance: <strong className="text-amber-400 tabular-nums">{bloxCoins.toLocaleString()} B$</strong>
          </span>
          <span className="inline-flex items-center gap-1">
            <Trophy className="w-3.5 h-3.5 text-cyan-400" />
            PTS exchange available anytime
          </span>
        </div>
      </div>
    </div>
  );
};
