/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  Newspaper, 
  Crown, 
  Sparkles, 
  X, 
  Lock, 
  Calendar, 
  User, 
  ArrowRight,
  Star
} from 'lucide-react';
import { MembershipTier, NovaNewsItem } from '../types/game';
import {
  getCombinedBasicNewsFeed,
  getCombinedVipNewsFeed,
  getCombinedSupremeNewsFeed,
} from '../utils/newsData';
import { soundEngine } from '../audio/soundEngine';

interface NewsModalProps {
  isOpen: boolean;
  onClose: () => void;
  tier: MembershipTier;
  onOpenPremium: () => void;
  isDarkMode: boolean;
  autoNewsItems?: NovaNewsItem[];
}

export const NewsModal: React.FC<NewsModalProps> = ({
  isOpen,
  onClose,
  tier,
  onOpenPremium,
  isDarkMode,
  autoNewsItems = [],
}) => {
  const [activeTab, setActiveTab] = useState<'basic' | 'super_vip' | 'supreme'>('basic');
  const [selectedArticle, setSelectedArticle] = useState<NovaNewsItem | null>(null);

  if (!isOpen) return null;

  const hasSuperVipAccess = tier === 'premium' || tier === 'supreme';
  const hasSupremeAccess = tier === 'supreme';

  const combinedBasicNews = getCombinedBasicNewsFeed(autoNewsItems);
  const currentNewsList =
    activeTab === 'supreme'
      ? getCombinedSupremeNewsFeed(autoNewsItems)
      : activeTab === 'super_vip'
        ? getCombinedVipNewsFeed(autoNewsItems)
        : combinedBasicNews;

  const handleSelectTab = (tab: 'basic' | 'super_vip' | 'supreme') => {
    soundEngine.playBlockPlace();
    setActiveTab(tab);
    setSelectedArticle(null);
  };

  const isCurrentTabLocked = 
    (activeTab === 'super_vip' && !hasSuperVipAccess) ||
    (activeTab === 'supreme' && !hasSupremeAccess);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-md select-none animate-fadeIn">
      <div 
        className={`w-full max-w-4xl max-h-[92vh] rounded-3xl border shadow-2xl flex flex-col overflow-hidden transition-all ${
          activeTab === 'supreme'
            ? isDarkMode
              ? 'bg-[#18160f] border-yellow-500/60 text-yellow-100 shadow-yellow-500/20'
              : 'bg-yellow-50/90 border-yellow-300 text-slate-900 shadow-yellow-500/20'
            : activeTab === 'super_vip'
              ? isDarkMode
                ? 'bg-[#18150f] border-amber-500/50 text-slate-100 shadow-amber-500/20'
                : 'bg-amber-50/90 border-amber-300 text-slate-900 shadow-amber-500/20'
              : isDarkMode 
                ? 'bg-[#181a1d] border-slate-700/80 text-slate-100' 
                : 'bg-white border-slate-300 text-slate-800'
        }`}
      >
        {/* Header */}
        <div className={`p-6 border-b flex items-center justify-between gap-4 shrink-0 ${
          activeTab === 'supreme'
            ? 'bg-gradient-to-r from-yellow-500 via-amber-400 to-yellow-600 text-slate-950 shadow-md'
            : activeTab === 'super_vip'
              ? 'bg-gradient-to-r from-amber-600 via-yellow-500 to-amber-600 text-slate-950 shadow-md'
              : isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-slate-50 border-slate-200'
        }`}>
          <div className="flex items-center gap-3">
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shadow-inner ${
              activeTab === 'supreme'
                ? 'bg-slate-950/20 text-slate-950 ring-2 ring-slate-950/30'
                : activeTab === 'super_vip' 
                  ? 'bg-slate-950/20 text-slate-950' 
                  : 'bg-blue-600/20 text-blue-500'
            }`}>
              {activeTab === 'supreme' ? '✨' : activeTab === 'super_vip' ? '👑' : <Newspaper className="w-6 h-6" />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl sm:text-2xl font-black tracking-tight">
                  {activeTab === 'supreme' 
                    ? 'SUPREME NOVABLOX DISPATCH' 
                    : activeTab === 'super_vip' 
                      ? 'SUPER NOVABLOX NEWS' 
                      : 'NovaBlox Daily Gazette'}
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-slate-950 text-amber-400 shadow-md">
                  {activeTab === 'supreme' ? 'SUPREME APEX' : activeTab === 'super_vip' ? 'PREMIUM VIP' : 'PUBLIC'}
                </span>
              </div>
              <p className={`text-xs font-semibold ${
                activeTab !== 'basic' ? 'text-slate-950/80' : 'text-slate-400'
              }`}>
                {activeTab === 'supreme'
                  ? 'Supreme exclusive event coordinate maps, economy blueprints & apex leaks'
                  : activeTab === 'super_vip' 
                    ? 'Classified developer leaks, obby milestone updates, and VIP speed physics' 
                    : 'Official community announcements, daily game drops, and beginner guides'}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className={`p-2 rounded-2xl transition-all cursor-pointer active:scale-90 ${
              activeTab !== 'basic'
                ? 'bg-black/20 hover:bg-black/30 text-slate-950'
                : isDarkMode
                  ? 'bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white'
                  : 'bg-slate-200 hover:bg-slate-300 text-slate-700'
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Selector Bar */}
        <div className={`px-6 py-2.5 border-b flex items-center justify-between gap-3 shrink-0 overflow-x-auto ${
          isDarkMode ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-100 border-slate-200'
        }`}>
          <div className="flex items-center gap-2">
            {/* Standard Tab */}
            <button
              onClick={() => handleSelectTab('basic')}
              className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer shrink-0 ${
                activeTab === 'basic'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                  : isDarkMode
                    ? 'text-slate-400 hover:text-white hover:bg-slate-800'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200'
              }`}
            >
              <Newspaper className="w-3.5 h-3.5" />
              <span>Standard Gazette</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                activeTab === 'basic' ? 'bg-white/20 text-white' : 'bg-cyan-500/20 text-cyan-400'
              }`}>
                {combinedBasicNews.length}
              </span>
            </button>

            {/* Super VIP Tab */}
            <button
              onClick={() => handleSelectTab('super_vip')}
              className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer relative shrink-0 ${
                activeTab === 'super_vip'
                  ? 'bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 shadow-md shadow-amber-500/30 font-black'
                  : isDarkMode
                    ? 'text-amber-400 hover:text-amber-300 hover:bg-amber-950/30 border border-amber-500/20'
                    : 'text-amber-700 hover:text-amber-900 hover:bg-amber-100 border border-amber-300'
              }`}
            >
              <Crown className="w-3.5 h-3.5 fill-current" />
              <span>SUPER NOVABLOX NEWS</span>
              {!hasSuperVipAccess && <Lock className="w-3 h-3 text-amber-500 ml-0.5" />}
            </button>

            {/* Supreme Tab */}
            <button
              onClick={() => handleSelectTab('supreme')}
              className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer relative shrink-0 ${
                activeTab === 'supreme'
                  ? 'bg-gradient-to-r from-yellow-400 via-amber-400 to-yellow-500 text-slate-950 shadow-md shadow-yellow-500/40 ring-1 ring-yellow-400 font-black'
                  : isDarkMode
                    ? 'text-yellow-400 hover:text-yellow-300 hover:bg-yellow-950/30 border border-yellow-500/30'
                    : 'text-yellow-800 hover:text-yellow-950 hover:bg-yellow-100 border border-yellow-400'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 fill-current" />
              <span>SUPREME NEWS</span>
              {!hasSupremeAccess && <Lock className="w-3 h-3 text-yellow-500 ml-0.5" />}
            </button>
          </div>

          <div className="hidden sm:flex items-center gap-2 text-xs font-bold shrink-0">
            <span className="text-slate-400">Your Rank:</span>
            <span className={`font-black uppercase ${
              tier === 'supreme' ? 'text-yellow-400' : tier === 'premium' ? 'text-amber-400' : 'text-slate-400'
            }`}>
              {tier}
            </span>
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* LOCKED GATEWAY */}
          {isCurrentTabLocked ? (
            <div className={`p-8 rounded-3xl border text-center space-y-4 ${
              activeTab === 'supreme'
                ? isDarkMode ? 'bg-yellow-950/20 border-yellow-500/40 text-yellow-200' : 'bg-yellow-100/60 border-yellow-300 text-yellow-900'
                : isDarkMode ? 'bg-amber-950/20 border-amber-500/40 text-amber-200' : 'bg-amber-100/60 border-amber-300 text-amber-900'
            }`}>
              <div className="w-16 h-16 rounded-3xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-3xl mx-auto shadow-inner">
                <Lock className="w-8 h-8 text-amber-400" />
              </div>
              <div className="max-w-md mx-auto space-y-1.5">
                <h3 className="text-xl font-black">
                  {activeTab === 'supreme' ? 'SUPREME NOVABLOX NEWS is Supreme Only' : 'SUPER NOVABLOX NEWS is VIP Only'}
                </h3>
                <p className="text-xs text-slate-400">
                  {activeTab === 'supreme'
                    ? 'Contains sovereign event coordinates, secret auction formulas, and developer telemetry blueprints.'
                    : 'Contains classified developer leaks, upcoming obby mechanics, and VIP speed physics.'}
                </p>
              </div>

              <button
                onClick={onOpenPremium}
                className="px-6 py-3 rounded-2xl bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 text-slate-950 font-black text-sm shadow-xl shadow-amber-500/30 hover:brightness-110 active:scale-95 transition-all cursor-pointer inline-flex items-center gap-2"
              >
                <Crown className="w-4 h-4 fill-slate-950 text-slate-950" />
                <span>
                  {activeTab === 'supreme' ? 'Upgrade to Supreme (5,000 B$)' : 'Upgrade to Premium (1,000 B$)'}
                </span>
              </button>
            </div>
          ) : selectedArticle ? (
            /* ARTICLE DETAIL VIEW */
            <div className="space-y-4">
              <button
                onClick={() => setSelectedArticle(null)}
                className="text-xs font-bold text-blue-400 hover:underline flex items-center gap-1 cursor-pointer"
              >
                ← Back to all news
              </button>

              <div 
                className="p-6 rounded-3xl text-white space-y-3 shadow-xl"
                style={{ background: selectedArticle.coverBg }}
              >
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-wider bg-black/40 border border-white/20">
                    {selectedArticle.category}
                  </span>
                  {selectedArticle.badge && (
                    <span className="px-2.5 py-0.5 rounded-lg text-[10px] font-black bg-amber-400 text-slate-950">
                      {selectedArticle.badge}
                    </span>
                  )}
                  {selectedArticle.isSupremeVip && (
                    <span className="px-2.5 py-0.5 rounded-lg text-[10px] font-black bg-yellow-400 text-slate-950">
                      SUPREME APEX
                    </span>
                  )}
                </div>

                <h2 className="text-2xl sm:text-3xl font-black">{selectedArticle.title}</h2>
                <div className="flex items-center gap-4 text-xs font-semibold text-white/80">
                  <span className="flex items-center gap-1">
                    <User className="w-3.5 h-3.5" />
                    {selectedArticle.author}
                  </span>
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    {selectedArticle.date}
                  </span>
                </div>
              </div>

              <div className={`p-6 rounded-3xl border whitespace-pre-line leading-relaxed text-sm ${
                isDarkMode ? 'bg-slate-900/60 border-slate-800 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-800'
              }`}>
                {selectedArticle.content}
              </div>
            </div>
          ) : (
            /* NEWS ARTICLES LIST */
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {currentNewsList.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => {
                      soundEngine.playBlockPlace();
                      setSelectedArticle(item);
                    }}
                    className={`rounded-3xl border overflow-hidden p-5 flex flex-col justify-between gap-3 transition-all cursor-pointer hover:-translate-y-1 hover:shadow-xl ${
                      item.isSupremeVip
                        ? isDarkMode
                          ? 'bg-yellow-950/20 border-yellow-500/40 hover:border-yellow-400'
                          : 'bg-yellow-50 border-yellow-300 hover:border-yellow-400'
                        : item.isSuperVip
                          ? isDarkMode
                            ? 'bg-amber-950/20 border-amber-500/40 hover:border-amber-400'
                            : 'bg-amber-50 border-amber-300 hover:border-amber-400'
                          : isDarkMode
                            ? 'bg-slate-900/80 border-slate-800 hover:border-slate-700'
                            : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                          item.isSupremeVip
                            ? 'bg-yellow-500/30 text-yellow-300 border border-yellow-500/40'
                            : item.isSuperVip 
                              ? 'bg-amber-500/30 text-amber-300 border border-amber-500/40' 
                              : 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                        }`}>
                          {item.category}
                        </span>

                        {item.badge && (
                          <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-amber-500 text-slate-950">
                            {item.badge}
                          </span>
                        )}
                      </div>

                      <h3 className="font-extrabold text-base leading-snug line-clamp-2">
                        {item.title}
                      </h3>
                      <p className="text-xs text-slate-400 line-clamp-2 mt-1.5 leading-relaxed">
                        {item.summary}
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-800/60 text-xs text-slate-400 font-semibold">
                      <span>{item.date}</span>
                      <span className="flex items-center gap-1 text-blue-400 font-bold">
                        Read More <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
