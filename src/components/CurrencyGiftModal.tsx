/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Coins, Send, X, Clock, AlertCircle, CheckCircle2 } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import confetti from 'canvas-confetti';

interface CurrencyGiftModalProps {
  isOpen: boolean;
  onClose: () => void;
  bloxCoins: number;
  lastSentAt: number;
  onSendCoins: (recipient: string, amount: number) => void;
  recipients: string[];
  isDarkMode: boolean;
}

export const CurrencyGiftModal: React.FC<CurrencyGiftModalProps> = ({
  isOpen,
  onClose,
  bloxCoins,
  lastSentAt,
  onSendCoins,
  recipients,
  isDarkMode,
}) => {
  const [selectedRecipient, setSelectedRecipient] = useState<string>(recipients[0] || 'xX_SpeedRunner_Xx');
  const [amount, setAmount] = useState<number>(25);
  const [confirmStep, setConfirmStep] = useState(false);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);

  if (!isOpen) return null;

  const COOLDOWN_MS = 15 * 60 * 1000; // 15 mins
  const timeSinceLast = Date.now() - lastSentAt;
  const isOnCooldown = timeSinceLast < COOLDOWN_MS;
  const remainingCooldownSec = Math.ceil((COOLDOWN_MS - timeSinceLast) / 1000);
  const cooldownMin = Math.floor(remainingCooldownSec / 60);
  const cooldownSec = remainingCooldownSec % 60;

  const handleInitialSend = () => {
    if (amount <= 0 || amount > 50 || amount > bloxCoins || isOnCooldown) return;
    setConfirmStep(true);
  };

  const handleConfirmSend = () => {
    soundEngine.playCoin();
    confetti({ particleCount: 60, spread: 60, origin: { y: 0.6 } });
    onSendCoins(selectedRecipient, amount);
    setSuccessNotice(`Successfully transferred ${amount} B$ to ${selectedRecipient}!`);
    setConfirmStep(false);
    setTimeout(() => {
      setSuccessNotice(null);
      onClose();
    }, 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md select-none animate-fadeIn">
      <div className={`w-full max-w-md rounded-3xl border shadow-2xl overflow-hidden flex flex-col ${
        isDarkMode ? 'bg-slate-900 border-amber-500/40 text-slate-100 shadow-amber-500/10' : 'bg-white border-amber-300 text-slate-800 shadow-2xl'
      }`}>
        {/* Header */}
        <div className="p-5 border-b flex items-center justify-between gap-3 bg-gradient-to-r from-amber-500/20 via-yellow-500/10 to-amber-500/20">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center text-xl">
              <Coins className="w-5 h-5 fill-amber-400" />
            </div>
            <div>
              <h3 className="font-black text-base">Send BloxCoins (B$)</h3>
              <p className="text-xs text-slate-400">Transfer currency to your friends</p>
            </div>
          </div>

          <button onClick={onClose} className="p-1.5 rounded-xl hover:bg-black/20 text-slate-400 hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          {isOnCooldown ? (
            <div className="p-4 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs space-y-1.5 text-center">
              <Clock className="w-6 h-6 mx-auto text-amber-400" />
              <h4 className="font-black text-sm">Transfer Cooldown Active</h4>
              <p className="text-slate-400">You must wait 15 minutes between B$ transfers.</p>
              <span className="font-mono font-bold text-amber-400 block pt-1">
                {cooldownMin}m {cooldownSec}s remaining
              </span>
            </div>
          ) : confirmStep ? (
            <div className="space-y-4 text-center py-2 animate-fadeIn">
              <div className="w-14 h-14 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center mx-auto text-2xl">
                🎁
              </div>
              <div className="space-y-1">
                <h4 className="text-base font-black">Confirm Transfer</h4>
                <p className="text-xs text-slate-400">
                  Send <span className="text-amber-400 font-bold">{amount} B$</span> to <span className="text-cyan-400 font-bold">{selectedRecipient}</span>?
                </p>
                <p className="text-[11px] text-slate-400">Max amount: 50 B$ • 15 min cooldown applies.</p>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  onClick={() => setConfirmStep(false)}
                  className="flex-1 py-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs cursor-pointer"
                >
                  Decline
                </button>
                <button
                  onClick={handleConfirmSend}
                  className="flex-1 py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs shadow-md cursor-pointer active:scale-95"
                >
                  Accept & Send
                </button>
              </div>
            </div>
          ) : successNotice ? (
            <div className="p-4 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center justify-center gap-2">
              <CheckCircle2 className="w-5 h-5" />
              <span>{successNotice}</span>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-400 block mb-1">Select Recipient</label>
                <select
                  value={selectedRecipient}
                  onChange={(e) => setSelectedRecipient(e.target.value)}
                  className={`w-full p-2.5 rounded-xl border text-xs font-bold outline-none cursor-pointer ${
                    isDarkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                  }`}
                >
                  {recipients.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-bold text-slate-400">Amount to Send</span>
                  <span className="font-bold text-amber-400 font-mono">Max 50 B$</span>
                </div>
                <input
                  type="range"
                  min="5"
                  max={Math.min(50, bloxCoins)}
                  step="5"
                  value={amount}
                  onChange={(e) => setAmount(parseInt(e.target.value, 10))}
                  className="w-full accent-amber-500 cursor-pointer"
                />
                <div className="flex items-center justify-between text-xs font-mono font-bold mt-1 text-slate-300">
                  <span>5 B$</span>
                  <span className="text-amber-400 font-black text-sm">{amount} B$</span>
                  <span>{Math.min(50, bloxCoins)} B$</span>
                </div>
              </div>

              <button
                onClick={handleInitialSend}
                disabled={amount <= 0 || amount > bloxCoins || bloxCoins < 5}
                className={`w-full py-3 rounded-2xl font-black text-xs flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer active:scale-95 ${
                  bloxCoins >= 5
                    ? 'bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 hover:brightness-110 shadow-amber-500/20'
                    : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                }`}
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send {amount} B$</span>
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className={`p-3.5 border-t text-center text-xs text-slate-400 ${
          isDarkMode ? 'border-slate-800 bg-slate-950/60' : 'border-slate-200 bg-slate-50'
        }`}>
          Your Balance: <span className="text-amber-400 font-bold font-mono">{bloxCoins} B$</span>
        </div>
      </div>
    </div>
  );
};
