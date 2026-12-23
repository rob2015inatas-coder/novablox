/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  Users,
  UserPlus,
  X,
  Gamepad2,
  Search,
  UserCheck,
  Flag,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  Trash2,
  Award,
} from 'lucide-react';
import { AvatarConfig, FriendUser, MembershipTier, ReportReason, UserReport } from '../types/game';
import { generateAvatarPortraitUrl } from '../utils/avatarPortrait';
import { soundEngine } from '../audio/soundEngine';
import {
  REPORT_REASONS,
  REPORTS_UPDATED_EVENT,
  clearUserReports,
  loadUserReports,
  saveUserReport,
} from '../utils/userReports';
import { PlayerHoverCard, ProfileBadgeChips } from './PlayerHoverCard';

interface FriendsModalProps {
  isOpen: boolean;
  onClose: () => void;
  friends: FriendUser[];
  onAddFriend: (username: string) => void;
  onAcceptRequest: (id: string) => void;
  onJoinGame: (worldTitle: string) => void;
  isDarkMode: boolean;
  reporterName?: string;
  currentAvatarConfig?: AvatarConfig;
  currentTier?: MembershipTier;
  onOpenBadges?: () => void;
}

export const FriendsModal: React.FC<FriendsModalProps> = ({
  isOpen,
  onClose,
  friends,
  onAddFriend,
  onJoinGame,
  isDarkMode,
  reporterName = 'Player',
  currentAvatarConfig,
  currentTier = 'standard',
  onOpenBadges,
}) => {
  const [activeTab, setActiveTab] = useState<'friends' | 'reports'>('friends');
  const [searchQuery, setSearchQuery] = useState('');
  const [newFriendName, setNewFriendName] = useState('');
  const [requestSentNotice, setRequestSentNotice] = useState<string | null>(null);

  const [reports, setReports] = useState<UserReport[]>(() => loadUserReports());
  const [reportingFriend, setReportingFriend] = useState<FriendUser | null>(null);
  const [reportReason, setReportReason] = useState<ReportReason>('Inappropriate Language');
  const [reportDetails, setReportDetails] = useState('');
  const [reportNotice, setReportNotice] = useState<string | null>(null);
  const [hoveredFriend, setHoveredFriend] = useState<{
    friend: FriendUser;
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

  if (!isOpen) return null;

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFriendName.trim()) return;
    soundEngine.playBlockPlace();
    onAddFriend(newFriendName.trim());
    setRequestSentNotice(`Friend request sent to ${newFriendName.trim()}!`);
    setNewFriendName('');
    setTimeout(() => setRequestSentNotice(null), 3000);
  };

  const handleOpenReport = (friend: FriendUser) => {
    soundEngine.playClick();
    setReportingFriend(friend);
    setReportReason('Inappropriate Language');
    setReportDetails('');
  };

  const handleSubmitReport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportingFriend) return;
    soundEngine.playBlockPlace();
    saveUserReport({
      reportedUser: reportingFriend.name,
      reporter: reporterName,
      reason: reportReason,
      details: reportDetails,
      source: 'friends',
    });
    const targetName = reportingFriend.name;
    setReportingFriend(null);
    setReportDetails('');
    setReports(loadUserReports());
    setReportNotice(`Report submitted for ${targetName} and saved for moderation analysis.`);
    setTimeout(() => setReportNotice(null), 4000);
  };

  const handleClearReports = () => {
    soundEngine.playClick();
    clearUserReports();
    setReports([]);
  };

  const filteredFriends = friends.filter((f) =>
    f.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm select-none animate-fadeIn">
      <div
        className={`w-full max-w-lg rounded-3xl border shadow-2xl overflow-hidden flex flex-col max-h-[85vh] ${
          isDarkMode
            ? 'bg-slate-900 border-slate-800 text-slate-100'
            : 'bg-white border-slate-200 text-slate-800'
        }`}
      >
        {/* Header */}
        <div
          className={`p-5 flex items-center justify-between border-b ${
            isDarkMode ? 'border-slate-800 bg-slate-950/60' : 'border-slate-100 bg-slate-50'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-600/20 text-blue-500 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-black text-lg">Friends Hub</h2>
              <p className="text-xs text-slate-400">Connect, play, and report misconduct</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close Friends Hub"
            className={`p-2 rounded-xl transition-colors cursor-pointer ${
              isDarkMode
                ? 'hover:bg-slate-800 text-slate-400 hover:text-white'
                : 'hover:bg-slate-200 text-slate-500'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sub-navigation Tabs */}
        <div
          className={`px-4 pt-3 pb-2 flex items-center gap-2 border-b ${
            isDarkMode ? 'border-slate-800 bg-slate-950/30' : 'border-slate-100 bg-slate-50/70'
          }`}
        >
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setActiveTab('friends');
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'friends'
                ? 'bg-blue-600 text-white shadow-sm'
                : isDarkMode
                  ? 'text-slate-400 hover:bg-slate-800 hover:text-white'
                  : 'text-slate-600 hover:bg-slate-200'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Friends ({friends.length})</span>
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setActiveTab('reports');
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'reports'
                ? 'bg-rose-600 text-white shadow-sm'
                : isDarkMode
                  ? 'text-slate-400 hover:bg-slate-800 hover:text-white'
                  : 'text-slate-600 hover:bg-slate-200'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Reports Log ({reports.length})</span>
          </button>
        </div>

        {activeTab === 'friends' ? (
          <>
            {/* Send Friend Request Bar */}
            <div
              className={`p-4 border-b space-y-2.5 ${
                isDarkMode ? 'border-slate-800 bg-slate-950/30' : 'border-slate-100 bg-slate-50/50'
              }`}
            >
              <form onSubmit={handleSend} className="flex items-center gap-2">
                <div className="relative flex-1">
                  <UserPlus className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Enter username to add..."
                    value={newFriendName}
                    onChange={(e) => setNewFriendName(e.target.value)}
                    className={`w-full pl-9 pr-3 py-2 rounded-xl text-xs font-medium border focus:outline-none focus:border-cyan-500 transition-colors ${
                      isDarkMode
                        ? 'bg-slate-950 border-slate-800 text-white placeholder-slate-500'
                        : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400'
                    }`}
                  />
                </div>
                <button
                  type="submit"
                  disabled={!newFriendName.trim()}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-md shadow-blue-600/20 active:scale-95 cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Add Friend</span>
                </button>
              </form>

              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Filter friends..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className={`w-full pl-8 pr-3 py-1.5 rounded-xl text-xs font-medium border focus:outline-none focus:border-cyan-500 transition-colors ${
                    isDarkMode
                      ? 'bg-slate-950/70 border-slate-800 text-white placeholder-slate-500'
                      : 'bg-white border-slate-200 text-slate-900 placeholder-slate-400'
                  }`}
                />
              </div>

              {requestSentNotice && (
                <div className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>{requestSentNotice}</span>
                </div>
              )}

              {reportNotice && (
                <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-xs font-bold text-emerald-400 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{reportNotice}</span>
                </div>
              )}
            </div>

            {/* Inline Report User Form */}
            {reportingFriend && (
              <form
                onSubmit={handleSubmitReport}
                className={`p-4 border-b space-y-3 ${
                  isDarkMode
                    ? 'bg-rose-950/25 border-rose-900/60'
                    : 'bg-rose-50 border-rose-200'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-500" />
                    <span className="text-xs font-black uppercase tracking-wide text-rose-400">
                      Report {reportingFriend.name}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setReportingFriend(null)}
                    className={`p-1 rounded-lg text-xs cursor-pointer ${
                      isDarkMode
                        ? 'hover:bg-slate-800 text-slate-400'
                        : 'hover:bg-rose-100 text-slate-600'
                    }`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  {REPORT_REASONS.map((reason) => (
                    <button
                      key={reason}
                      type="button"
                      onClick={() => setReportReason(reason)}
                      className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold text-left border transition-all cursor-pointer ${
                        reportReason === reason
                          ? 'bg-rose-600 border-rose-500 text-white shadow-sm'
                          : isDarkMode
                            ? 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-700'
                            : 'bg-white border-slate-200 text-slate-700 hover:border-rose-300'
                      }`}
                    >
                      {reason}
                    </button>
                  ))}
                </div>

                <textarea
                  rows={2}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Describe the inappropriate behavior (optional)..."
                  className={`w-full px-3 py-2 rounded-xl text-xs border focus:outline-none focus:border-rose-500 resize-none ${
                    isDarkMode
                      ? 'bg-slate-950 border-slate-800 text-white placeholder-slate-500'
                      : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400'
                  }`}
                />

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setReportingFriend(null)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                      isDarkMode
                        ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                    }`}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-md shadow-rose-600/20 cursor-pointer"
                  >
                    <Flag className="w-3.5 h-3.5" />
                    <span>Submit Report</span>
                  </button>
                </div>
              </form>
            )}

            {/* Friends List */}
            <div className="p-4 flex-1 overflow-y-auto space-y-3">
              {/* Your Earned Profile Badges Strip */}
              {currentAvatarConfig && (
                <div
                  className={`p-3 rounded-2xl border space-y-2 ${
                    isDarkMode
                      ? 'bg-slate-950/70 border-slate-800'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] font-black uppercase tracking-wider text-slate-400">
                    <span className="flex items-center gap-1.5">
                      <Award className="w-3.5 h-3.5 text-amber-400" />
                      Your Profile Badges ({currentAvatarConfig.name})
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-cyan-400">
                        {currentAvatarConfig.badges?.length || 0} Unlocked
                      </span>
                      {onOpenBadges && (
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            onClose();
                            onOpenBadges();
                          }}
                          className="px-2 py-0.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-[10px] font-black normal-case cursor-pointer"
                        >
                          View All
                        </button>
                      )}
                    </div>
                  </div>
                  {(currentAvatarConfig.badges?.length || 0) > 0 ? (
                    <ProfileBadgeChips
                      badgeIds={currentAvatarConfig.badges}
                      maxVisible={8}
                      isDarkMode={isDarkMode}
                    />
                  ) : (
                    <p className="text-[11px] text-slate-400">
                      Play games, reach Obby checkpoints, or build in Studio to unlock badges!
                    </p>
                  )}
                </div>
              )}

              <div className="flex items-center justify-between pb-1">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Online Friends ({friends.filter((f) => f.isOnline).length}) • Hover a friend for card
                </span>
              </div>

              <div className="space-y-2">
                {filteredFriends.map((friend) => {
                  const portraitUrl = generateAvatarPortraitUrl(friend.avatar, 64);
                  const friendReportCount = reports.filter(
                    (r) => r.reportedUser.toLowerCase() === friend.name.toLowerCase()
                  ).length;

                  return (
                    <div
                      key={friend.id}
                      onMouseEnter={(e) => {
                        const rect = e.currentTarget.getBoundingClientRect();
                        setHoveredFriend({
                          friend,
                          top: Math.max(12, Math.min(window.innerHeight - 280, rect.top)),
                          left:
                            rect.right + 300 < window.innerWidth
                              ? rect.right + 12
                              : Math.max(12, rect.left - 300),
                        });
                      }}
                      onMouseLeave={() => setHoveredFriend(null)}
                      className={`p-3 rounded-2xl border flex items-center justify-between gap-2 transition-all ${
                        isDarkMode
                          ? 'bg-slate-950/60 border-slate-800 hover:border-cyan-500/40'
                          : 'bg-white border-slate-200 hover:border-cyan-400 shadow-sm'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="relative shrink-0">
                          <img
                            src={portraitUrl}
                            alt={friend.name}
                            className="w-11 h-11 rounded-2xl object-cover border border-black/20"
                          />
                          <span
                            className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 ${
                              isDarkMode ? 'border-slate-900' : 'border-white'
                            } ${friend.isOnline ? 'bg-emerald-500' : 'bg-slate-500'}`}
                          />
                        </div>

                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <h4 className="font-extrabold text-sm truncate">{friend.name}</h4>
                            {friend.tier === 'supreme' && (
                              <span className="badge-shimmer-supreme px-1.5 py-0.5 rounded border text-[9px] font-black uppercase">
                                Supreme
                              </span>
                            )}
                            {friend.tier === 'premium' && (
                              <span className="badge-shimmer-premium px-1.5 py-0.5 rounded border text-[9px] font-black uppercase">
                                VIP
                              </span>
                            )}
                            {friendReportCount > 0 && (
                              <span className="px-1.5 py-0.5 rounded-md bg-rose-500/15 border border-rose-500/30 text-[10px] font-bold text-rose-400">
                                Flagged ({friendReportCount})
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-400 flex items-center gap-1 truncate">
                            {friend.isOnline ? (
                              friend.currentWorld ? (
                                <span className="text-cyan-400 font-semibold truncate">
                                  Playing {friend.currentWorld}
                                </span>
                              ) : (
                                <span className="text-emerald-400">Online in Menu</span>
                              )
                            ) : (
                              <span>Offline</span>
                            )}
                          </p>
                          {(friend.avatar.badges?.length || 0) > 0 && (
                            <ProfileBadgeChips
                              badgeIds={friend.avatar.badges}
                              maxVisible={3}
                              compact
                              isDarkMode={isDarkMode}
                            />
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {friend.isOnline && friend.currentWorld && (
                          <button
                            onClick={() => onJoinGame(friend.currentWorld!)}
                            className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-emerald-600/20 active:scale-95 transition-all cursor-pointer"
                          >
                            <Gamepad2 className="w-3.5 h-3.5" />
                            <span>Join</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleOpenReport(friend)}
                          title={`Report ${friend.name}`}
                          aria-label={`Report ${friend.name}`}
                          className={`p-2 rounded-xl border text-xs font-bold flex items-center gap-1 transition-all active:scale-95 cursor-pointer ${
                            reportingFriend?.id === friend.id
                              ? 'bg-rose-600 border-rose-500 text-white'
                              : isDarkMode
                                ? 'bg-slate-900 border-slate-800 text-slate-400 hover:text-rose-400 hover:border-rose-500/40'
                                : 'bg-slate-50 border-slate-200 text-slate-500 hover:text-rose-600 hover:border-rose-300'
                          }`}
                        >
                          <Flag className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}

                {filteredFriends.length === 0 && (
                  <p className="text-center text-xs text-slate-400 py-6">
                    No matching friends found.
                  </p>
                )}
              </div>

              {/* Friend Hover Card */}
              {hoveredFriend && (
                <div
                  className="fixed z-[60] pointer-events-none"
                  style={{ top: `${hoveredFriend.top}px`, left: `${hoveredFriend.left}px` }}
                >
                  <PlayerHoverCard
                    name={hoveredFriend.friend.name}
                    avatar={hoveredFriend.friend.avatar}
                    tier={hoveredFriend.friend.tier || 'standard'}
                    isOnline={hoveredFriend.friend.isOnline}
                    currentWorld={hoveredFriend.friend.currentWorld}
                    statusLabel={
                      hoveredFriend.friend.isOnline ? 'Online in Menu' : 'Offline'
                    }
                    isDarkMode={isDarkMode}
                  />
                </div>
              )}
            </div>
          </>
        ) : (
          /* Stored Reports Log for Moderation Analysis */
          <div className="p-4 flex-1 overflow-y-auto space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Stored Moderation Reports ({reports.length})
              </span>
              {reports.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearReports}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-rose-400 hover:bg-rose-500/10 flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Clear Log</span>
                </button>
              )}
            </div>

            {reports.length === 0 ? (
              <div
                className={`p-6 rounded-2xl border text-center space-y-1.5 ${
                  isDarkMode ? 'bg-slate-950/50 border-slate-800' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <ShieldAlert className="w-7 h-7 text-slate-400 mx-auto" />
                <p className="text-xs font-bold">No reports logged yet</p>
                <p className="text-[11px] text-slate-400">
                  Flagged users from Friends Hub or Server Chat appear here for moderation review.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {reports.map((rep) => (
                  <div
                    key={rep.id}
                    className={`p-3 rounded-2xl border space-y-1.5 ${
                      isDarkMode
                        ? 'bg-slate-950/60 border-slate-800'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-extrabold text-xs text-rose-400 truncate">
                          {rep.reportedUser}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-400 text-[10px] font-bold">
                          {rep.reason}
                        </span>
                      </div>
                      <span className="text-[10px] font-semibold uppercase text-slate-400 shrink-0">
                        {rep.source}
                      </span>
                    </div>

                    {rep.messageSnippet && (
                      <p
                        className={`text-[11px] italic px-2 py-1 rounded-lg border ${
                          isDarkMode
                            ? 'bg-slate-900 border-slate-800 text-slate-300'
                            : 'bg-white border-slate-200 text-slate-600'
                        }`}
                      >
                        "{rep.messageSnippet}"
                      </p>
                    )}

                    {rep.details && (
                      <p className="text-[11px] text-slate-300">{rep.details}</p>
                    )}

                    <div className="flex items-center justify-between text-[10px] text-slate-400 pt-0.5">
                      <span>By {rep.reporter}</span>
                      <span>{new Date(rep.createdAt).toLocaleString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
