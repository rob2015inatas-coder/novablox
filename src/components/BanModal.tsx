/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { ShieldAlert, AlertTriangle, Coins, RefreshCw, XCircle, CheckCircle2, Clock } from 'lucide-react';
import { BanState } from '../types/game';
import { soundEngine } from '../audio/soundEngine';
import confetti from 'canvas-confetti';

interface BanModalProps {
  banState: BanState;
  bloxCoins: number;
  onPayFine: (amount: number) => void;
  onAppeal: () => boolean; // returns true if appeal succeeded (20% chance)
  onUnban: () => void;
  isDarkMode: boolean;
}

export const BanModal: React.FC<BanModalProps> = ({
  banState,
  bloxCoins,
  onPayFine,
  onAppeal,
  onUnban,
  isDarkMode,
}) => {
  const [timeLeftMs, setTimeLeftMs] = useState<number>(0);
  const [appealMessage, setAppealMessage] = useState<string | null>(null);

  useEffect(() => {
    setAppealMessage(null);
  }, [banState.bannedAt]);

  useEffect(() => {
    if (!banState.isBanned) return;

    const updateRemaining = () => {
      const remaining = Math.max(0, banState.banExpiresAt - Date.now());
      setTimeLeftMs(remaining);
      if (remaining <= 0) {
        onUnban();
      }
    };

    updateRemaining();
    const interval = setInterval(updateRemaining, 1000);

    return () => clearInterval(interval);
  }, [banState.isBanned, banState.banExpiresAt, onUnban]);

  if (!banState.isBanned) return null;

  const totalBanMins = Math.max(
    1,
    Math.round((banState.banExpiresAt - banState.bannedAt) / 60000) || 10
  );

  const minutes = Math.floor(timeLeftMs / 60000);
  const seconds = Math.floor((timeLeftMs % 60000) / 1000);

  const handlePay = () => {
    if (bloxCoins < banState.fineAmount) {
      soundEngine.playOof();
      return;
    }
    soundEngine.playCoin();
    confetti({ particleCount: 70, spread: 70, origin: { y: 0.5 } });
    onPayFine(banState.fineAmount);
  };

  const handleAppealClick = () => {
    if (banState.hasAppealed) return;
    soundEngine.playBlockPlace();
    const passed = onAppeal();
    if (passed) {
      soundEngine.playCheckpoint();
      setAppealMessage('Appeal Approved by Administrator! Your suspension has been lifted. 🎉');
      confetti({ particleCount: 100, spread: 80, origin: { y: 0.5 } });
    } else {
      soundEngine.playOof();
      setAppealMessage(`Appeal Denied by Administrator (80% rejection rate). Pay the ${banState.fineAmount} B$ fine or wait out the timer.`);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/90 backdrop-blur-md select-none animate-fadeIn">
      <div className={`w-full max-w-lg rounded-3xl border shadow-2xl overflow-hidden flex flex-col ${
        isDarkMode ? 'bg-[#181111] border-rose-500/50 text-slate-100 shadow-rose-500/20' : 'bg-white border-rose-300 text-slate-900 shadow-2xl'
      }`}>
        {/* Header */}
        <div className="p-6 bg-gradient-to-r from-rose-700 via-rose-600 to-red-700 text-white flex items-center gap-3.5 shadow-md">
          <div className="w-12 h-12 rounded-2xl bg-black/30 flex items-center justify-center text-white shrink-0 shadow-inner">
            <ShieldAlert className="w-7 h-7 text-rose-200" />
          </div>
          <div>
            <h2 className="text-xl font-black tracking-tight">Account Suspended (AutoMod)</h2>
            <p className="text-xs text-rose-100 font-semibold mt-0.5">
              TOS Moderation Enforcement System
            </p>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          <div className={`p-4 rounded-2xl border flex items-start gap-3 ${
            isDarkMode ? 'bg-rose-950/20 border-rose-500/30 text-rose-200' : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}>
            <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
            <div className="text-xs space-y-1">
              <span className="font-black block uppercase text-[11px]">Suspension Reason:</span>
              <p className="font-medium leading-relaxed">{banState.reason}</p>
            </div>
          </div>

          {/* Timer */}
          <div className={`p-4 rounded-2xl border text-center space-y-1 ${
            isDarkMode ? 'bg-slate-900/60 border-slate-800' : 'bg-slate-50 border-slate-200'
          }`}>
            <span className="text-[10px] uppercase font-bold text-slate-400 block flex items-center justify-center gap-1">
              <Clock className="w-3.5 h-3.5 text-cyan-400" />
              Remaining Suspension Time ({totalBanMins} Mins)
            </span>
            <div className="text-3xl font-mono font-black text-rose-400 tracking-wider">
              {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
            </div>
          </div>

          {/* Appeal Notice Feedback */}
          {appealMessage && (
            <div className={`p-3 rounded-2xl border text-xs font-bold flex items-center gap-2 ${
              appealMessage.includes('Approved') 
                ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300' 
                : 'bg-rose-500/20 border-rose-500/40 text-rose-300'
            }`}>
              {appealMessage.includes('Approved') ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <XCircle className="w-4 h-4 shrink-0" />}
              <span>{appealMessage}</span>
            </div>
          )}

          {/* Action Grid */}
          <div className="space-y-3 pt-2">
            {/* Pay 200 B$ Fine Button */}
            <button
              onClick={handlePay}
              disabled={bloxCoins < banState.fineAmount}
              className={`w-full py-3.5 px-4 rounded-2xl font-black text-sm flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer active:scale-95 ${
                bloxCoins >= banState.fineAmount
                  ? 'bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 text-slate-950 hover:brightness-110 shadow-amber-500/25 ring-2 ring-amber-400/40'
                  : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
              }`}
            >
              <Coins className="w-4 h-4 fill-slate-950 text-slate-950" />
              <span>Pay {banState.fineAmount} B$ Fine to Unban Instantly</span>
            </button>

            {/* Appeal Button (20% Success Chance) */}
            <button
              onClick={handleAppealClick}
              disabled={banState.hasAppealed}
              className={`w-full py-2.5 px-4 rounded-2xl font-bold text-xs flex items-center justify-center gap-2 border transition-all cursor-pointer ${
                banState.hasAppealed
                  ? 'bg-slate-800 text-slate-500 border-slate-700/50 cursor-not-allowed'
                  : isDarkMode
                    ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300'
              }`}
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{banState.hasAppealed ? 'Appeal Already Submitted' : 'Submit Ban Appeal (20% Chance of Approval)'}</span>
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className={`p-4 border-t text-center text-[11px] text-slate-400 ${
          isDarkMode ? 'border-slate-800 bg-slate-950/80' : 'border-slate-200 bg-slate-50'
        }`}>
          Your Balance: <span className="text-amber-400 font-bold font-mono">{bloxCoins} B$</span> • Bans expire automatically after {totalBanMins} minutes.
        </div>
      </div>
    </div>
  );
};
