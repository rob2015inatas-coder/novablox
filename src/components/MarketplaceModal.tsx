/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  ShoppingBag, 
  Gavel, 
  Clock, 
  Trash2, 
  Coins, 
  Tag, 
  AlertCircle, 
  Check, 
  X, 
  TrendingDown,
  Sparkles,
  ArrowUpRight
} from 'lucide-react';
import { UgcListing, MembershipTier } from '../types/game';
import { soundEngine } from '../audio/soundEngine';
import confetti from 'canvas-confetti';

interface MarketplaceModalProps {
  isOpen: boolean;
  onClose: () => void;
  ownedItemIds: string[];
  activeListing: UgcListing | null;
  tier: MembershipTier;
  lastAuctionAt: number;
  lastSaleAt: number;
  onPostListing: (listing: UgcListing) => void;
  onBinEventUgc: (itemId: string) => void;
  onClaimListingEarnings: (earnings: number) => void;
  isDarkMode: boolean;
  itemCatalog: { id: string; name: string; type: 'hat' | 'back' | 'face' | 'aura'; price: number; isEventUgc?: boolean }[];
}

export const MarketplaceModal: React.FC<MarketplaceModalProps> = ({
  isOpen,
  onClose,
  ownedItemIds,
  activeListing,
  tier,
  lastAuctionAt,
  lastSaleAt,
  onPostListing,
  onBinEventUgc,
  onClaimListingEarnings,
  isDarkMode,
  itemCatalog,
}) => {
  const [selectedItemId, setSelectedItemId] = useState<string>('');
  const [listingType, setListingType] = useState<'sale' | 'auction'>('sale');
  const [customPrice, setCustomPrice] = useState<number>(50);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  if (!isOpen) return null;

  // Cooldown durations in milliseconds
  // Standard: 30m auction, 25m sale
  // Premium: 20m auction, 10m sale
  // Supreme: 10m auction, 5m sale
  const auctionCooldownMin = tier === 'supreme' ? 10 : tier === 'premium' ? 20 : 30;
  const saleCooldownMin = tier === 'supreme' ? 5 : tier === 'premium' ? 10 : 25;

  const now = Date.now();
  const timeSinceAuction = now - lastAuctionAt;
  const timeSinceSale = now - lastSaleAt;

  const auctionOnCd = timeSinceAuction < auctionCooldownMin * 60 * 1000;
  const saleOnCd = timeSinceSale < saleCooldownMin * 60 * 1000;

  const selectedItem = itemCatalog.find((i) => i.id === selectedItemId);

  // When selecting an item, if it's for sale, auto-price at 20% less than original price
  const handleSelectItem = (id: string) => {
    setSelectedItemId(id);
    const item = itemCatalog.find((i) => i.id === id);
    if (item) {
      if (listingType === 'sale') {
        const autoDiscounted = Math.max(10, Math.round(item.price * 0.8));
        setCustomPrice(autoDiscounted);
      } else {
        setCustomPrice(Math.max(10, Math.round(item.price * 0.5)));
      }
    }
  };

  const handleCreateListing = () => {
    if (activeListing && !activeListing.isSold && !activeListing.isExpired) {
      setStatusNotice('You already have an active listing in progress! Wait until it expires or sells.');
      return;
    }

    if (!selectedItem) {
      setStatusNotice('Please select an owned item to list.');
      return;
    }

    if (selectedItem.isEventUgc) {
      setStatusNotice('EVENT UGC items cannot be sold or auctioned! You can only Bin/Discard them.');
      return;
    }

    if (listingType === 'auction' && auctionOnCd) {
      const waitM = Math.ceil((auctionCooldownMin * 60 * 1000 - timeSinceAuction) / 60000);
      setStatusNotice(`Auction cooldown active! Wait ${waitM} mins before auctioning again.`);
      return;
    }

    if (listingType === 'sale' && saleOnCd) {
      const waitM = Math.ceil((saleCooldownMin * 60 * 1000 - timeSinceSale) / 60000);
      setStatusNotice(`Sale listing cooldown active! Wait ${waitM} mins before listing for sale.`);
      return;
    }

    const durationMin = listingType === 'auction' ? 5 : 10;
    const expiresAt = Date.now() + durationMin * 60 * 1000;

    const newListing: UgcListing = {
      id: `listing_${Date.now()}`,
      itemId: selectedItem.id,
      itemName: selectedItem.name,
      itemType: selectedItem.type,
      sellerName: 'Player_1',
      listingType,
      price: customPrice,
      currentBid: customPrice,
      createdAt: Date.now(),
      expiresAt,
      isSold: false,
      isExpired: false,
      originalPrice: selectedItem.price,
    };

    soundEngine.playBlockPlace();
    onPostListing(newListing);
    setStatusNotice(`Your item "${selectedItem.name}" is now live on the UGC Marketplace!`);
  };

  const handleBin = (itemId: string) => {
    soundEngine.playOof();
    onBinEventUgc(itemId);
    setStatusNotice('Event UGC discarded/binned from your inventory.');
    setSelectedItemId('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md select-none animate-fadeIn">
      <div 
        className={`w-full max-w-2xl max-h-[92vh] rounded-3xl border shadow-2xl overflow-hidden flex flex-col p-6 sm:p-7 space-y-5 ${
          isDarkMode ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-300 text-slate-800'
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-purple-500/20 text-purple-400 flex items-center justify-center text-xl">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-black">UGC Marketplace & Auctions</h2>
              <p className="text-xs text-slate-400">List your avatar accessories on sale or 5-min auctions</p>
            </div>
          </div>

          <button onClick={onClose} className="p-2 rounded-xl text-slate-400 hover:text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-5">
          {/* Active Listing Status Card */}
          {activeListing && (
            <div className={`p-4 rounded-2xl border flex flex-col sm:flex-row items-center justify-between gap-3 ${
              activeListing.isSold 
                ? 'bg-emerald-950/20 border-emerald-500/40 text-emerald-300' 
                : isDarkMode ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-100 border-slate-200'
            }`}>
              <div>
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                    activeListing.listingType === 'auction' ? 'bg-purple-500/30 text-purple-300' : 'bg-blue-500/30 text-blue-300'
                  }`}>
                    Active {activeListing.listingType}
                  </span>
                  <h4 className="font-bold text-xs">{activeListing.itemName}</h4>
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  {activeListing.isSold ? (
                    <span className="text-emerald-400 font-bold">SOLD! Community buyer bought this for {activeListing.price} B$!</span>
                  ) : activeListing.isExpired ? (
                    <span className="text-rose-400 font-bold">Listing expired without buyer.</span>
                  ) : (
                    <span>Live on market ({activeListing.listingType === 'auction' ? '5-min auction' : '10-min sale'})</span>
                  )}
                </p>
              </div>

              {activeListing.isSold && (
                <button
                  onClick={() => onClaimListingEarnings(activeListing.price)}
                  className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs cursor-pointer shadow-md"
                >
                  Claim +{activeListing.price} B$
                </button>
              )}
            </div>
          )}

          {/* Cooldown Rules Box */}
          <div className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800 text-xs space-y-1">
            <div className="flex items-center justify-between font-black text-slate-300">
              <span>Marketplace Cooldowns ({tier.toUpperCase()} Tier):</span>
              <span className="text-purple-400">Sale: {saleCooldownMin}m | Auction: {auctionCooldownMin}m</span>
            </div>
            <p className="text-[11px] text-slate-400">
              Only 1 active listing at a time allowed. Sale listings last 10m (auto-priced at 20% off original). Auctions last 5m.
            </p>
          </div>

          {/* Select Item to List */}
          <div className="space-y-2">
            <label className="text-xs font-black uppercase tracking-wider text-slate-400 block">
              Choose an Owned Item to Sell / Auction
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-48 overflow-y-auto p-1">
              {ownedItemIds
                .filter((id) => id !== 'none' && id !== 'smile')
                .map((id) => {
                  const item = itemCatalog.find((i) => i.id === id);
                  if (!item) return null;
                  const isSelected = selectedItemId === id;

                  return (
                    <div
                      key={id}
                      onClick={() => handleSelectItem(id)}
                      className={`p-3 rounded-2xl border flex flex-col justify-between gap-1.5 transition-all cursor-pointer ${
                        isSelected 
                          ? 'border-purple-500 bg-purple-500/10 shadow-md' 
                          : isDarkMode ? 'border-slate-800 bg-slate-950/40 hover:border-slate-700' : 'border-slate-200 bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-slate-400 uppercase">{item.type}</span>
                        {item.isEventUgc && (
                          <span className="text-[9px] font-black px-1.5 py-0.2 rounded bg-rose-500 text-white">
                            EVENT UGC
                          </span>
                        )}
                      </div>
                      <h4 className="font-extrabold text-xs line-clamp-1">{item.name}</h4>
                      <span className="text-xs font-mono font-bold text-amber-400">{item.price} B$</span>
                    </div>
                  );
                })}
            </div>
          </div>

          {/* If Event UGC: Show BIN / DISCARD option */}
          {selectedItem && selectedItem.isEventUgc ? (
            <div className="p-4 rounded-2xl bg-rose-950/30 border border-rose-500/40 space-y-3">
              <div className="flex items-center gap-2 text-rose-300 font-bold text-xs">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>EVENT UGC cannot be listed for sale or auction, but you can bin it!</span>
              </div>
              <button
                onClick={() => handleBin(selectedItem.id)}
                className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs flex items-center gap-1.5 shadow-md cursor-pointer active:scale-95"
              >
                <Trash2 className="w-4 h-4" />
                <span>Bin / Discard This Event UGC Item</span>
              </button>
            </div>
          ) : selectedItem ? (
            /* Listing Options */
            <div className="space-y-4 p-4 rounded-2xl bg-slate-950/40 border border-slate-800">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => {
                    setListingType('sale');
                    setCustomPrice(Math.max(10, Math.round(selectedItem.price * 0.8)));
                  }}
                  className={`flex-1 py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    listingType === 'sale'
                      ? 'bg-blue-600 text-white shadow-md'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  <Tag className="w-3.5 h-3.5" />
                  <span>Direct Sale (10 Mins)</span>
                </button>

                <button
                  onClick={() => {
                    setListingType('auction');
                    setCustomPrice(Math.max(10, Math.round(selectedItem.price * 0.5)));
                  }}
                  className={`flex-1 py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    listingType === 'auction'
                      ? 'bg-purple-600 text-white shadow-md'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  <Gavel className="w-3.5 h-3.5" />
                  <span>Auction (5 Mins)</span>
                </button>
              </div>

              {/* Price Setup */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-slate-400">
                    {listingType === 'sale' ? 'Sale Price (Auto -20% off original)' : 'Starting Bid Price'}
                  </span>
                  <span className="text-amber-400 font-mono font-black">{customPrice} B$</span>
                </div>
                <input
                  type="number"
                  min="5"
                  max="10000"
                  value={customPrice}
                  onChange={(e) => setCustomPrice(Math.max(5, parseInt(e.target.value, 10) || 5))}
                  className="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono text-xs focus:outline-none"
                />
              </div>

              <button
                onClick={handleCreateListing}
                className="w-full py-3 rounded-2xl bg-gradient-to-r from-purple-600 to-blue-600 text-white font-black text-xs shadow-xl hover:brightness-110 active:scale-95 transition-all cursor-pointer"
              >
                Post Listing on Marketplace
              </button>
            </div>
          ) : null}

          {statusNotice && (
            <div className="p-3 rounded-2xl bg-blue-500/20 border border-blue-500/30 text-blue-300 text-xs font-bold">
              {statusNotice}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
