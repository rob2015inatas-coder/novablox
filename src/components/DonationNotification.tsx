/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Gift, Coins, Check, X } from 'lucide-react';
import { DonationOffer } from '../types/game';
import { soundEngine } from '../audio/soundEngine';
import confetti from 'canvas-confetti';

interface DonationNotificationProps {
  offer: DonationOffer | null;
  onAccept: (offer: DonationOffer) => void;
  onDecline: (offer: DonationOffer) => void;
  isDarkMode: boolean;
}

export const DonationNotification: React.FC<DonationNotificationProps> = ({
  offer,
  onAccept,
  onDecline,
  isDarkMode,
}) => {
  if (!offer) return null;

  const handleAccept = () => {
    soundEngine.playCoin();
    confetti({ particleCount: 75, spread: 70, origin: { y: 0.2 } });
    onAccept(offer);
  };

  const handleDecline = () => {
    soundEngine.playBlockPlace();
    onDecline(offer);
  };

  return (
    <div className="fixed top-20 right-4 sm:right-8 z-50 max-w-sm w-full animate-bounce drop-shadow-2xl">
      <div className={`p-4 rounded-3xl border shadow-2xl flex flex-col gap-3 ${
        isDarkMode 
          ? 'bg-slate-900/95 border-amber-500/50 text-slate-100 shadow-amber-500/20' 
          : 'bg-white border-amber-400 text-slate-900 shadow-amber-500/30'
      }`}>
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
            <Gift className="w-5 h-5 fill-amber-400 text-amber-400" />
          </div>

          <div className="flex-1">
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500 text-slate-950">
                Incoming Offer
              </span>
            </div>
            <h4 className="font-extrabold text-sm mt-1">
              Someone offered you some B$!
            </h4>
            <p className="text-xs text-slate-400 mt-0.5">
              <span className="font-bold text-amber-400">{offer.fromName}</span> wants to donate{' '}
              <span className="font-bold text-amber-400 font-mono">+{offer.amount} B$</span> to you. Accept?
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 pt-1">
          <button
            onClick={handleAccept}
            className="flex-1 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 shadow-md active:scale-95 transition-all cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            Accept (+{offer.amount} B$)
          </button>

          <button
            onClick={handleDecline}
            className={`px-4 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer active:scale-95 ${
              isDarkMode ? 'bg-slate-800 text-slate-300 hover:text-white border-slate-700' : 'bg-slate-100 text-slate-600 hover:bg-slate-200 border-slate-200'
            }`}
          >
            Decline
          </button>
        </div>
      </div>
    </div>
  );
};
