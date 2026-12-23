/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Gift, Coins, Clock, X, Check, AlertCircle, HeartHandshake, Crown, Sparkles } from 'lucide-react';
import { MembershipTier, FriendUser, BotPlayer } from '../types/game';
import { soundEngine } from '../audio/soundEngine';

interface DonationModalProps {
  isOpen: boolean;
  onClose: () => void;
  bloxCoins: number;
  tier: MembershipTier;
  friends: FriendUser[];
  bots: BotPlayer[];
  lastDonatedAt: number;
  onSendDonation: (targetName: string, amount: number) => void;
  isDarkMode: boolean;
}

export const DonationModal: React.FC<DonationModalProps> = ({
  isOpen,
  onClose,
  bloxCoins,
  tier,
  friends,
  bots,
  lastDonatedAt,
  onSendDonation,
  isDarkMode,
}) => {
  const [selectedRecipient, setSelectedRecipient] = useState<string>('');
  const [amount, setAmount] = useState<number>(10);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  if (!isOpen) return null;

  // Limits based on membership tier
  const maxAmount = tier === 'supreme' ? 250 : tier === 'premium' ? 100 : 50;
  const cooldownMinutes = tier === 'supreme' ? 10 : tier === 'premium' ? 15 : 20;
  const cooldownMs = cooldownMinutes * 60 * 1000;

  const now = Date.now();
  const timeSinceLast = now - lastDonatedAt;
  const onCooldown = timeSinceLast < cooldownMs;
  const remainingCooldownSecs = onCooldown ? Math.ceil((cooldownMs - timeSinceLast) / 1000) : 0;

  const formatRemaining = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}m ${s}s`;
  };

  const recipientOptions = [
    ...friends.map((f) => ({ id: f.id, name: f.name, isFriend: true })),
    ...bots.map((b) => ({ id: b.id, name: b.name, isFriend: false })),
  ];

  const handleSend = () => {
    if (!selectedRecipient) {
      setStatusNotice('Please select a player to donate to.');
      return;
    }
    if (onCooldown) {
      setStatusNotice(`Cooldown active! Wait ${formatRemaining(remainingCooldownSecs)} before donating again.`);
      return;
    }
    if (amount <= 0 || amount > maxAmount) {
      setStatusNotice(`Amount must be between 1 and ${maxAmount} B$.`);
      return;
    }
    if (bloxCoins < amount) {
      setStatusNotice(`Not enough B$! You only have ${bloxCoins} B$.`);
      return;
    }

    soundEngine.playCoin();
    onSendDonation(selectedRecipient, amount);
    setStatusNotice(`Offer sent to ${selectedRecipient}! They must accept to receive it.`);
    setTimeout(() => {
      onClose();
    }, 1800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md select-none animate-fadeIn">
      <div 
        className={`w-full max-w-md rounded-3xl border shadow-2xl overflow-hidden flex flex-col p-6 sm:p-7 space-y-5 ${
          isDarkMode 
            ? 'bg-slate-900 border-slate-800 text-slate-100' 
            : 'bg-white border-slate-300 text-slate-800'
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-2 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
              <HeartHandshake className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black tracking-tight">Donate BloxCoins (B$)</h2>
              <p className="text-xs text-slate-400">Send coins to a friend or lobby member</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tier Limits Overview */}
        <div className={`p-3.5 rounded-2xl border text-xs space-y-1.5 ${
          tier === 'supreme' 
            ? 'bg-amber-950/20 border-amber-500/40 text-amber-300'
            : tier === 'premium'
              ? 'bg-blue-950/20 border-blue-500/40 text-blue-300'
              : isDarkMode ? 'bg-slate-950/60 border-slate-800 text-slate-300' : 'bg-slate-100 border-slate-200'
        }`}>
          <div className="flex items-center justify-between font-black">
            <span className="flex items-center gap-1.5">
              {tier === 'supreme' ? '👑 Premium Supreme Limit' : tier === 'premium' ? '★ Premium Limit' : 'Standard Limit'}
            </span>
            <span className="font-mono">Max {maxAmount} B$ / send</span>
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>Cooldown wait time:</span>
            <span className="font-mono font-bold text-slate-300">{cooldownMinutes} minutes</span>
          </div>
        </div>

        {/* Cooldown Warning if active */}
        {onCooldown && (
          <div className="p-3 rounded-2xl bg-amber-500/20 border border-amber-500/30 text-amber-300 text-xs font-bold flex items-center gap-2">
            <Clock className="w-4 h-4 shrink-0 animate-spin" />
            <span>Donation cooldown active! Wait {formatRemaining(remainingCooldownSecs)} before sending again.</span>
          </div>
        )}

        {/* Target Recipient Selector */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-400 block">Select Recipient Player</label>
          <select
            value={selectedRecipient}
            onChange={(e) => setSelectedRecipient(e.target.value)}
            className={`w-full p-3 rounded-2xl text-xs font-bold border focus:outline-none transition-colors ${
              isDarkMode 
                ? 'bg-slate-950 border-slate-800 text-white' 
                : 'bg-slate-100 border-slate-300 text-slate-900'
            }`}
          >
            <option value="">-- Choose recipient --</option>
            {recipientOptions.map((opt) => (
              <option key={opt.id} value={opt.name}>
                {opt.isFriend ? '⭐ Friend: ' : '🤖 Lobby Bot: '}{opt.name}
              </option>
            ))}
          </select>
        </div>

        {/* Amount Slider / Input */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-slate-400">Donation Amount</span>
            <span className="text-amber-400 font-mono font-black text-sm">{amount} B$</span>
          </div>

          <input
            type="range"
            min="5"
            max={maxAmount}
            step="5"
            value={amount}
            onChange={(e) => setAmount(parseInt(e.target.value, 10))}
            className="w-full accent-amber-500 cursor-pointer"
          />

          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>Min: 5 B$</span>
            <span>Your Balance: {bloxCoins} B$</span>
            <span>Max: {maxAmount} B$</span>
          </div>
        </div>

        {/* Notice Message */}
        {statusNotice && (
          <div className="p-3 rounded-2xl bg-blue-500/20 border border-blue-500/40 text-blue-300 text-xs font-bold">
            {statusNotice}
          </div>
        )}

        {/* Action Button */}
        <button
          onClick={handleSend}
          disabled={onCooldown || bloxCoins < amount || !selectedRecipient}
          className={`w-full py-3.5 rounded-2xl font-black text-sm flex items-center justify-center gap-2 shadow-xl transition-all cursor-pointer active:scale-95 ${
            onCooldown || bloxCoins < amount || !selectedRecipient
              ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
              : 'bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 hover:brightness-110 shadow-amber-500/20'
          }`}
        >
          <Gift className="w-4 h-4 fill-slate-950" />
          <span>Send Donation Offer ({amount} B$)</span>
        </button>

        <p className="text-[10px] text-slate-500 text-center font-medium">
          Note: Coins are not transferred immediately. The recipient will receive an interactive offer prompt to Accept or Decline.
        </p>
      </div>
    </div>
  );
};
