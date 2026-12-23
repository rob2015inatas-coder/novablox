/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { ArrowLeftRight, Coins, Trophy, X, CheckCircle2, Sparkles } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';

interface PointsExchangeModalProps {
  isOpen: boolean;
  onClose: () => void;
  score: number;
  bloxCoins: number;
  onExchange: (ptsAmount: number) => void;
  isDarkMode: boolean;
}

export const PointsExchangeModal: React.FC<PointsExchangeModalProps> = ({
  isOpen,
  onClose,
  score,
  bloxCoins,
  onExchange,
  isDarkMode,
}) => {
  const [amountInput, setAmountInput] = useState<string>(() => (score >= 2 ? String(score - (score % 2)) : '0'));
  const [lastExchanged, setLastExchanged] = useState<{ pts: number; coins: number } | null>(null);

  useEffect(() => {
    if (isOpen) {
      setAmountInput(score >= 2 ? String(score - (score % 2)) : '0');
      setLastExchanged(null);
    }
  }, [isOpen, score]);

  if (!isOpen) return null;

  const parsedAmount = Math.max(0, Math.floor(Number(amountInput) || 0));
  const clampedAmount = Math.min(score, parsedAmount);
  const coinsToReceive = Math.floor(clampedAmount * 0.5);
  const convertiblePts = coinsToReceive * 2;
  const maxConvertiblePts = score - (score % 2);
  const canExchange = score >= 2 && coinsToReceive > 0 && convertiblePts <= score;

  const handleConfirmExchange = (ptsToConvert: number) => {
    const safeAmount = Math.min(score, Math.max(0, Math.floor(ptsToConvert)));
    const coins = Math.floor(safeAmount * 0.5);
    const ptsSpent = coins * 2;
    if (coins <= 0 || ptsSpent <= 0) return;
    onExchange(ptsSpent);
    setLastExchanged({ pts: ptsSpent, coins });
    const remaining = Math.max(0, score - ptsSpent);
    const nextMax = remaining - (remaining % 2);
    setAmountInput(String(nextMax));
  };

  const quickPresets = [10, 50, 100, 500];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 animate-in fade-in duration-150">
      <div
        className={`w-full max-w-md rounded-3xl border shadow-2xl overflow-hidden ${
          isDarkMode
            ? 'bg-slate-900 border-slate-800 text-slate-100'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        {/* Header */}
        <div
          className={`p-5 border-b flex items-center justify-between gap-3 ${
            isDarkMode
              ? 'border-slate-800 bg-gradient-to-r from-cyan-950/60 via-slate-900 to-amber-950/40'
              : 'border-slate-200 bg-gradient-to-r from-cyan-50 via-white to-amber-50'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-cyan-500 to-amber-500 flex items-center justify-center text-slate-950 shadow-lg shrink-0">
              <ArrowLeftRight className="w-5 h-5 font-black" />
            </div>
            <div>
              <h2 className="font-black text-lg tracking-tight">PTS ⇄ B$ Exchange</h2>
              <p className="text-xs text-slate-400 font-semibold">
                Fixed Rate: <span className="text-amber-400 font-black">1 PTS = 0.5 B$</span>{' '}
                <span className="text-slate-500">(2 PTS = 1 B$)</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Close PTS exchange"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {/* Balances Row */}
          <div className="grid grid-cols-2 gap-3">
            <div
              className={`p-3.5 rounded-2xl border ${
                isDarkMode ? 'bg-slate-950/70 border-cyan-500/30' : 'bg-cyan-50 border-cyan-200'
              }`}
            >
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400">
                <Trophy className="w-3.5 h-3.5 text-cyan-400" />
                <span>Available PTS</span>
              </div>
              <div className="text-xl font-black font-mono text-cyan-400 mt-1">
                {score.toLocaleString()} <span className="text-xs font-sans">PTS</span>
              </div>
            </div>

            <div
              className={`p-3.5 rounded-2xl border ${
                isDarkMode ? 'bg-slate-950/70 border-amber-500/30' : 'bg-amber-50 border-amber-200'
              }`}
            >
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400">
                <Coins className="w-3.5 h-3.5 text-amber-400" />
                <span>BloxCoins Wallet</span>
              </div>
              <div className="text-xl font-black font-mono text-amber-400 mt-1">
                {bloxCoins.toLocaleString()} <span className="text-xs font-sans">B$</span>
              </div>
            </div>
          </div>

          {lastExchanged !== null && (
            <div className="p-3 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                Converted {lastExchanged.pts.toLocaleString()} PTS into +{lastExchanged.coins.toLocaleString()} B$!
              </span>
            </div>
          )}

          {/* Custom Amount Input */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-slate-400">PTS to Convert</span>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setAmountInput(String(maxConvertiblePts));
                }}
                disabled={maxConvertiblePts < 2}
                className="text-cyan-400 hover:text-cyan-300 disabled:text-slate-600 cursor-pointer disabled:cursor-not-allowed"
              >
                Max ({maxConvertiblePts.toLocaleString()} PTS)
              </button>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="number"
                min={0}
                max={score}
                step={2}
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                className={`flex-1 px-4 py-2.5 rounded-2xl border font-mono font-black text-base focus:outline-none focus:border-cyan-500 ${
                  isDarkMode
                    ? 'bg-slate-950 border-slate-800 text-white'
                    : 'bg-slate-50 border-slate-300 text-slate-900'
                }`}
                placeholder="Enter PTS..."
              />
              <div className="px-3.5 py-2.5 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-400 font-mono font-black text-sm shrink-0">
                = {coinsToReceive.toLocaleString()} B$
              </div>
            </div>

            {clampedAmount % 2 === 1 && clampedAmount > 0 && (
              <p className="text-[11px] text-amber-400/90 font-semibold">
                {convertiblePts.toLocaleString()} PTS will convert to {coinsToReceive.toLocaleString()} B$ (1 odd PTS stays in your balance).
              </p>
            )}

            {maxConvertiblePts >= 2 && (
              <input
                type="range"
                min={2}
                max={maxConvertiblePts}
                step={2}
                value={Math.max(2, Math.min(maxConvertiblePts, convertiblePts))}
                onChange={(e) => setAmountInput(e.target.value)}
                className="w-full accent-cyan-400 cursor-pointer"
              />
            )}
          </div>

          {/* Quick Preset Chips */}
          <div className="grid grid-cols-5 gap-1.5">
            {quickPresets.map((preset) => (
              <button
                key={preset}
                type="button"
                disabled={score < preset}
                onClick={() => {
                  soundEngine.playClick();
                  setAmountInput(String(preset));
                }}
                className={`py-2 rounded-xl text-xs font-black border transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                  isDarkMode
                    ? 'bg-slate-800/80 border-slate-700 hover:border-cyan-500/50 text-slate-200'
                    : 'bg-slate-100 border-slate-200 hover:border-cyan-400 text-slate-800'
                }`}
              >
                {preset}
              </button>
            ))}
            <button
              type="button"
              disabled={maxConvertiblePts < 2}
              onClick={() => {
                soundEngine.playClick();
                setAmountInput(String(maxConvertiblePts));
              }}
              className="py-2 rounded-xl text-xs font-black border bg-cyan-500/20 border-cyan-500/40 text-cyan-300 hover:bg-cyan-500/30 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              ALL
            </button>
          </div>

          {/* Action Button */}
          <button
            type="button"
            disabled={!canExchange}
            onClick={() => handleConfirmExchange(convertiblePts)}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-cyan-500 via-emerald-500 to-amber-500 hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 font-black text-sm shadow-xl flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-[0.98]"
          >
            <Sparkles className="w-4 h-4" />
            <span>
              {canExchange
                ? `Exchange ${convertiblePts.toLocaleString()} PTS → ${coinsToReceive.toLocaleString()} B$`
                : 'Need at least 2 PTS (= 1 B$)'}
            </span>
          </button>

          <p className="text-[11px] text-center text-slate-400 leading-relaxed">
            Earn <span className="text-cyan-400 font-bold">+1 PTS</span> per Star Orb, Obby stage, prop interaction, or elimination (and <span className="text-amber-400 font-bold">+1 B$</span> per Tycoon dropped diamond) — cash PTS in at <span className="text-amber-400 font-bold">1 PTS = 0.5 B$</span> anytime!
          </p>
        </div>
      </div>
    </div>
  );
};
