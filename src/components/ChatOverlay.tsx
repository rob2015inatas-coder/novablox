/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { Send, MessageSquare, X, Crown, Flag, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { AvatarConfig, ChatMessage, FriendUser, MembershipTier, ReportReason, UserReport } from '../types/game';
import { soundEngine } from '../audio/soundEngine';
import {
  REPORT_REASONS,
  REPORTS_UPDATED_EVENT,
  loadUserReports,
  saveUserReport,
} from '../utils/userReports';
import { PlayerHoverCard } from './PlayerHoverCard';

interface ChatOverlayProps {
  messages: ChatMessage[];
  onSendMessage: (text: string) => void;
  isOpen: boolean;
  onClose: () => void;
  currentUserName?: string;
  currentUserAvatar?: AvatarConfig;
  currentTier?: MembershipTier;
  friends?: FriendUser[];
}

export const ChatOverlay: React.FC<ChatOverlayProps> = ({
  messages,
  onSendMessage,
  isOpen,
  onClose,
  currentUserName = 'Player',
  currentUserAvatar,
  currentTier = 'standard',
  friends = [],
}) => {
  const [inputText, setInputText] = useState('');
  const [reports, setReports] = useState<UserReport[]>(() => loadUserReports());
  const [reportingMessage, setReportingMessage] = useState<ChatMessage | null>(null);
  const [reportReason, setReportReason] = useState<ReportReason>('Inappropriate Language');
  const [reportDetails, setReportDetails] = useState('');
  const [reportConfirmation, setReportConfirmation] = useState<string | null>(null);
  const [hoveredSender, setHoveredSender] = useState<{
    name: string;
    avatar: AvatarConfig;
    tier: MembershipTier;
    top: number;
    left: number;
  } | null>(null);

  useEffect(() => {
    if (isOpen) {
      setReports(loadUserReports());
    }
  }, [isOpen]);

  useEffect(() => {
    const syncReports = () => setReports(loadUserReports());
    window.addEventListener(REPORTS_UPDATED_EVENT, syncReports);
    return () => window.removeEventListener(REPORTS_UPDATED_EVENT, syncReports);
  }, []);

  const quickMessages = [
    'How do I jump?',
    'Where is the checkpoint?',
    'How do I get B$?',
    'Friend me!',
    'Nice avatar!',
    'gg!',
    '/e dance',
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;
    soundEngine.playBlockPlace();
    onSendMessage(inputText.trim());
    setInputText('');
  };

  const handleQuickSend = (text: string) => {
    soundEngine.playBlockPlace();
    onSendMessage(text);
  };

  const handleOpenReport = (msg: ChatMessage) => {
    soundEngine.playClick();
    setReportingMessage(msg);
    setReportReason('Inappropriate Language');
    setReportDetails('');
  };

  const handleSubmitReport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportingMessage) return;
    soundEngine.playBlockPlace();
    saveUserReport({
      reportedUser: reportingMessage.sender,
      reporter: currentUserName,
      reason: reportReason,
      details: reportDetails,
      source: 'chat',
      messageId: reportingMessage.id,
      messageSnippet: reportingMessage.text,
    });
    const flaggedName = reportingMessage.sender;
    setReportingMessage(null);
    setReportDetails('');
    setReports(loadUserReports());
    setReportConfirmation(`Reported ${flaggedName} for moderation review.`);
    setTimeout(() => setReportConfirmation(null), 3500);
  };

  if (!isOpen) return null;

  return (
    <div className="pointer-events-auto absolute top-20 left-4 md:left-6 w-84 max-w-[calc(100vw-2rem)] bg-slate-900/95 border border-slate-800 rounded-2xl p-3 shadow-2xl backdrop-blur-xl flex flex-col gap-2.5 z-40 select-none">
      {/* Header */}
      <div className="flex items-center justify-between pb-2 border-b border-slate-800">
        <div className="flex items-center gap-1.5 text-xs font-black uppercase text-slate-300">
          <MessageSquare className="w-3.5 h-3.5 text-cyan-400" />
          <span>Server Chat (Live)</span>
        </div>
        <button
          onClick={onClose}
          aria-label="Close Chat"
          className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Report Confirmation Banner */}
      {reportConfirmation && (
        <div className="px-2.5 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-[11px] font-bold text-emerald-400 flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>{reportConfirmation}</span>
        </div>
      )}

      {/* Inline Report Form OR Message History */}
      {reportingMessage ? (
        <form
          onSubmit={handleSubmitReport}
          className="h-48 overflow-y-auto flex flex-col justify-between gap-2 p-2.5 rounded-xl bg-rose-950/30 border border-rose-800/50"
        >
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-black text-rose-400">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Report {reportingMessage.sender}</span>
              </div>
              <button
                type="button"
                onClick={() => setReportingMessage(null)}
                className="p-0.5 rounded hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="px-2 py-1 rounded-lg bg-slate-950/80 border border-slate-800 text-[11px] text-slate-300 italic truncate">
              "{reportingMessage.text}"
            </div>

            <select
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value as ReportReason)}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-[11px] text-white focus:outline-none focus:border-rose-500"
            >
              {REPORT_REASONS.map((reason) => (
                <option key={reason} value={reason}>
                  {reason}
                </option>
              ))}
            </select>

            <input
              type="text"
              value={reportDetails}
              onChange={(e) => setReportDetails(e.target.value)}
              placeholder="Optional note for moderators..."
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-[11px] text-white placeholder-slate-500 focus:outline-none focus:border-rose-500"
            />
          </div>

          <div className="flex items-center justify-end gap-1.5 pt-1">
            <button
              type="button"
              onClick={() => setReportingMessage(null)}
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-bold text-slate-300 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-[11px] font-extrabold text-white flex items-center gap-1 cursor-pointer"
            >
              <Flag className="w-3 h-3" />
              <span>Submit</span>
            </button>
          </div>
        </form>
      ) : (
        <div className="h-48 overflow-y-auto space-y-1.5 pr-1 text-xs">
          {messages.map((m) => {
            const isOwnMessage = currentUserName ? m.sender === currentUserName : false;
            const isReportable = !m.isSystem && !isOwnMessage;
            const isFlagged = reports.some((r) => r.messageId === m.id);

            return (
              <div
                key={m.id}
                className="group flex items-start justify-between gap-1.5 leading-relaxed rounded-lg px-1 py-0.5 hover:bg-slate-800/40"
              >
                <div className="min-w-0 flex-1 break-words">
                  {m.isSupreme && (
                    <span className="inline-flex items-center gap-0.5 px-1 py-0.2 rounded bg-fuchsia-500/20 text-fuchsia-300 border border-fuchsia-500/40 text-[9px] font-black mr-1 uppercase">
                      <Crown className="w-2.5 h-2.5 fill-fuchsia-400" />
                      SUPREME
                    </span>
                  )}
                  {!m.isSupreme && m.isPremium && (
                    <span className="inline-flex items-center gap-0.5 px-1 py-0.2 rounded bg-amber-500/20 text-amber-400 border border-amber-500/40 text-[9px] font-black mr-1 uppercase">
                      <Crown className="w-2.5 h-2.5 fill-amber-400" />
                      VIP
                    </span>
                  )}
                  <span
                    onMouseEnter={(e) => {
                      if (m.isSystem) return;
                      const matchedFriend = friends.find(
                        (f) => f.name.toLowerCase() === m.sender.toLowerCase()
                      );
                      const fallbackAvatar: AvatarConfig = currentUserAvatar
                        ? {
                            ...currentUserAvatar,
                            name: m.sender,
                            badges: m.isSupreme
                              ? ['alpha_tester', 'vip_legend', 'obby_king', 'arena_champion']
                              : m.isPremium
                                ? ['alpha_tester', 'vip_legend', 'top_tycoon']
                                : ['alpha_tester', 'social_star'],
                          }
                        : {
                            name: m.sender,
                            bodyType: 'classic_blocky',
                            skinColor: '#fde047',
                            torsoColor: '#3b82f6',
                            leftArmColor: '#3b82f6',
                            rightArmColor: '#3b82f6',
                            leftLegColor: '#0f172a',
                            rightLegColor: '#0f172a',
                            face: 'smile',
                            hat: 'none',
                            backItem: 'none',
                            aura: 'none',
                            currentEmote: 'idle',
                            badges: ['alpha_tester'],
                          };
                      const resolvedAvatar =
                        m.sender === currentUserName && currentUserAvatar
                          ? currentUserAvatar
                          : matchedFriend
                            ? matchedFriend.avatar
                            : fallbackAvatar;
                      const resolvedTier: MembershipTier =
                        m.sender === currentUserName
                          ? currentTier
                          : m.isSupreme
                            ? 'supreme'
                            : m.isPremium
                              ? 'premium'
                              : matchedFriend?.tier || 'standard';
                      const rect = e.currentTarget.getBoundingClientRect();
                      setHoveredSender({
                        name: m.sender,
                        avatar: resolvedAvatar,
                        tier: resolvedTier,
                        top: Math.max(12, Math.min(window.innerHeight - 280, rect.top - 20)),
                        left: rect.right + 12,
                      });
                    }}
                    onMouseLeave={() => setHoveredSender(null)}
                    className={`font-black ${
                      m.isSystem
                        ? 'text-amber-400'
                        : m.isSupreme
                          ? 'text-fuchsia-300 font-black cursor-pointer hover:underline'
                          : m.isPremium
                            ? 'text-amber-300 font-black cursor-pointer hover:underline'
                            : 'text-cyan-400 cursor-pointer hover:underline'
                    }`}
                  >
                    [{m.sender}]:{' '}
                  </span>
                  <span
                    className={`${
                      m.isSupreme || m.isPremium ? 'text-amber-100 font-semibold' : 'text-slate-200'
                    }`}
                  >
                    {m.text}
                  </span>
                </div>

                {isReportable && (
                  <button
                    type="button"
                    onClick={() => handleOpenReport(m)}
                    title={isFlagged ? 'Reported' : `Report ${m.sender}`}
                    aria-label={`Report message from ${m.sender}`}
                    className={`shrink-0 mt-0.5 p-1 rounded transition-colors cursor-pointer ${
                      isFlagged
                        ? 'text-rose-400 bg-rose-500/15'
                        : 'text-slate-500 opacity-60 group-hover:opacity-100 hover:text-rose-400 hover:bg-rose-500/10'
                    }`}
                  >
                    <Flag className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {hoveredSender && (
        <div
          className="fixed z-50 pointer-events-none"
          style={{ top: `${hoveredSender.top}px`, left: `${hoveredSender.left}px` }}
        >
          <PlayerHoverCard
            name={hoveredSender.name}
            avatar={hoveredSender.avatar}
            tier={hoveredSender.tier}
            statusLabel="Active in Server Chat"
            isOnline={true}
            isDarkMode={true}
          />
        </div>
      )}

      {/* Helpful Quick Chat Prompts */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {quickMessages.map((qm) => (
          <button
            key={qm}
            onClick={() => handleQuickSend(qm)}
            className="px-2 py-1 rounded-lg bg-slate-950/80 hover:bg-slate-800 border border-slate-800 text-[10px] font-bold text-slate-300 hover:text-white whitespace-nowrap transition-colors cursor-pointer"
          >
            {qm}
          </button>
        ))}
      </div>

      {/* Input Form */}
      <form onSubmit={handleSubmit} className="flex items-center gap-1.5">
        <input
          type="text"
          placeholder="Chat nicely or type /e dance..."
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          className="flex-1 bg-slate-950/90 border border-slate-800 focus:border-cyan-500 rounded-xl px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={!inputText.trim()}
          className="p-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white transition-all cursor-pointer"
        >
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>
      <p className="text-[10px] text-slate-500 text-center">
        AutoMod active • Swearing results in a 10-min NovaBlox ban
      </p>
    </div>
  );
};
