/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Crown, Gem, Gamepad2, Award } from 'lucide-react';
import { AvatarConfig, MembershipTier, ProfileBadgeId } from '../types/game';
import { generateAvatarPortraitUrl } from '../utils/avatarPortrait';
import { getProfileBadges } from '../utils/profileBadges';

interface BadgeChipsProps {
  badgeIds?: ProfileBadgeId[];
  maxVisible?: number;
  compact?: boolean;
  isDarkMode?: boolean;
}

export const ProfileBadgeChips: React.FC<BadgeChipsProps> = ({
  badgeIds,
  maxVisible = 4,
  compact = false,
  isDarkMode = true,
}) => {
  const badges = getProfileBadges(badgeIds);
  if (badges.length === 0) return null;

  const visible = badges.slice(0, maxVisible);
  const remaining = badges.length - visible.length;

  return (
    <div className="flex items-center flex-wrap gap-1">
      {visible.map((badge) => (
        <span
          key={badge.id}
          title={`${badge.name} (${badge.rarity}) — ${badge.description}`}
          className={`inline-flex items-center gap-1 rounded-lg border font-bold bg-gradient-to-r ${
            badge.gradient
          } ${badge.borderColor} ${
            isDarkMode ? badge.textColor : 'text-slate-800'
          } ${compact ? 'px-1.5 py-0.5 text-[9px]' : 'px-2 py-0.5 text-[10px]'}`}
        >
          <span>{badge.icon}</span>
          <span>{badge.name}</span>
        </span>
      ))}
      {remaining > 0 && (
        <span
          className={`inline-flex items-center rounded-lg border font-extrabold ${
            compact ? 'px-1.5 py-0.5 text-[9px]' : 'px-2 py-0.5 text-[10px]'
          } ${
            isDarkMode
              ? 'bg-slate-800 border-slate-700 text-slate-300'
              : 'bg-slate-100 border-slate-300 text-slate-700'
          }`}
        >
          +{remaining}
        </span>
      )}
    </div>
  );
};

interface PlayerHoverCardProps {
  name: string;
  avatar: AvatarConfig;
  tier?: MembershipTier;
  statusLabel?: string;
  isOnline?: boolean;
  currentWorld?: string;
  score?: number;
  kills?: number;
  isDarkMode?: boolean;
  className?: string;
}

export const PlayerHoverCard: React.FC<PlayerHoverCardProps> = ({
  name,
  avatar,
  tier = 'standard',
  statusLabel,
  isOnline = true,
  currentWorld,
  score,
  kills,
  isDarkMode = true,
  className = '',
}) => {
  const portraitUrl = generateAvatarPortraitUrl(avatar, 72);
  const badges = getProfileBadges(avatar.badges);

  return (
    <div
      className={`w-72 rounded-2xl border p-3.5 shadow-2xl pointer-events-none select-none ${
        isDarkMode
          ? 'bg-slate-900 border-slate-700/90 text-slate-100'
          : 'bg-white border-slate-200 text-slate-800'
      } ${className}`}
    >
      {/* Top Profile Header */}
      <div className="flex items-center gap-3 pb-2.5 border-b border-slate-800/40">
        <div className="relative shrink-0">
          <img
            src={portraitUrl}
            alt={name}
            className={`w-12 h-12 rounded-2xl object-cover border-2 ${
              tier === 'supreme'
                ? 'border-purple-400'
                : tier === 'premium'
                  ? 'border-amber-400'
                  : 'border-slate-600'
            }`}
          />
          <span
            className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 ${
              isDarkMode ? 'border-slate-900' : 'border-white'
            } ${isOnline ? 'bg-emerald-500' : 'bg-slate-500'}`}
          />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <h4 className="font-black text-sm truncate">{name}</h4>
            {tier === 'supreme' && (
              <span className="badge-shimmer-supreme inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded border text-[9px] font-black uppercase shrink-0">
                <Gem className="w-2.5 h-2.5" />
                Supreme
              </span>
            )}
            {tier === 'premium' && (
              <span className="badge-shimmer-premium inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded border text-[9px] font-black uppercase shrink-0">
                <Crown className="w-2.5 h-2.5" />
                VIP
              </span>
            )}
          </div>

          <p className="text-[11px] text-slate-400 mt-0.5 truncate flex items-center gap-1">
            {currentWorld ? (
              <>
                <Gamepad2 className="w-3 h-3 text-cyan-400 shrink-0" />
                <span className="text-cyan-400 font-semibold truncate">{currentWorld}</span>
              </>
            ) : (
              <span>{statusLabel || (isOnline ? 'Online in NovaBlox' : 'Offline')}</span>
            )}
          </p>

          {(score !== undefined || kills !== undefined) && (
            <div className="flex items-center gap-2 mt-1 text-[10px] font-mono font-bold text-slate-400">
              {score !== undefined && <span className="text-amber-300">{score.toLocaleString()} PTS</span>}
              {kills !== undefined && <span className="text-rose-400">{kills} KO</span>}
            </div>
          )}
        </div>
      </div>

      {/* Profile Badges Section */}
      <div className="pt-2.5 space-y-1.5">
        <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-slate-400">
          <span className="flex items-center gap-1">
            <Award className="w-3 h-3 text-amber-400" />
            Profile Badges
          </span>
          <span className="text-cyan-400">{badges.length} Earned</span>
        </div>

        {badges.length > 0 ? (
          <div className="grid grid-cols-1 gap-1.5">
            {badges.slice(0, 4).map((b) => (
              <div
                key={b.id}
                className={`px-2 py-1.5 rounded-xl border bg-gradient-to-r ${b.gradient} ${b.borderColor} flex items-center justify-between gap-2`}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-sm shrink-0">{b.icon}</span>
                  <div className="min-w-0">
                    <div className={`text-[11px] font-extrabold leading-tight ${isDarkMode ? b.textColor : 'text-slate-900'}`}>
                      {b.name}
                    </div>
                    <div className="text-[9px] text-slate-400 truncate">{b.description}</div>
                  </div>
                </div>
                <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-black/25 text-slate-300 shrink-0">
                  {b.rarity}
                </span>
              </div>
            ))}
            {badges.length > 4 && (
              <div className="text-[10px] font-bold text-center text-slate-400">
                +{badges.length - 4} more badges unlocked
              </div>
            )}
          </div>
        ) : (
          <div className="text-[11px] text-slate-400 py-1">No badges unlocked yet.</div>
        )}
      </div>
    </div>
  );
};
