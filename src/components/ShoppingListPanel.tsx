'use client';

import { useStore } from '@/store/useStore';
import { useMemo, useCallback, useState } from 'react';
import FlyerProofModal from '@/components/FlyerProofModal';

/**
 * ShoppingListPanel — the definitive list view with Home vs. Away savings logic.
 *
 * "Home": every item priced at the user's selectedStore
 * "Away": every item priced at its cheapest available store
 *
 * Calculations are derived from ShoppingListItem fields (bestPrice, savings, flyerProofUrl)
 * without redundant API calls, keeping the UI instant and consistent.
 */
export function ShoppingListPanel() {
  const { shoppingList, unmatchedItems, removeFromList, clearList, selectedStore } = useStore();
  const [flyerModalOpen, setFlyerModalOpen] = useState(false);
  const [selectedFlyerUrl, setSelectedFlyerUrl] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState(false);

  // Home vs. Away totals derived from ShoppingListItem fields
  const savingsBreakdown = useMemo(() => {
    if (!shoppingList.length) return null;

    let homeTotal = 0;    // Total if all items bought at selectedStore
    let awayTotal = 0;    // Total if each item bought at its cheapest store
    let totalSavings = 0;

    const itemDetails = shoppingList.map((item) => {
      const itemHomePrice = item.price;        // price at matched / selected store
      const itemAwayPrice = item.bestPrice ?? item.price;    // lowest price across all stores, fallback to home
      const itemSaving = item.savings || 0;

      homeTotal += itemHomePrice;
      awayTotal += itemAwayPrice;
      totalSavings += itemSaving;

      return {
        id: item.id,
        name: item.name,
        homePrice: itemHomePrice,
        awayPrice: itemAwayPrice,
        saving: itemSaving,
        bestStore: item.bestStore,
        flyerProofUrl: item.flyerProofUrl,
        checked: item.checked,
      };
    });

    const savingsPercentage = homeTotal > 0
      ? Math.round((totalSavings / homeTotal) * 100)
      : 0;

    return {
      homeTotal: Number(homeTotal.toFixed(2)),
      awayTotal: Number(awayTotal.toFixed(2)),
      totalSavings: Number(totalSavings.toFixed(2)),
      savingsPercentage,
      itemCount: shoppingList.length,
      itemDetails,
    };
  }, [shoppingList]);

  const handleViewFlyer = useCallback((url: string) => {
    setSelectedFlyerUrl(url);
    setFlyerModalOpen(true);
  }, []);

  if (!savingsBreakdown) {
    return (
      <div className="text-center py-16">
        <span className="material-symbols-outlined text-6xl mx-auto mb-4 text-gray-400">shopping_cart</span>
        <p className="text-gray-500 text-lg font-medium">Your list is empty</p>
        <p className="text-gray-400 text-sm mt-1">Scan a receipt to start finding the best prices</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Home vs. Away Summary Card */}
      <div className="bg-white border border-slate-100 rounded-xl p-4 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-sm text-slate-500 uppercase tracking-wider">
            Home vs. Away Savings
          </h3>
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="p-1 hover:bg-slate-50 rounded-lg transition-colors"
          >
            {collapsed
              ? <span className="material-symbols-outlined text-lg">expand_more</span>
              : <span className="material-symbols-outlined text-lg">expand_less</span>}
          </button>
        </div>

        {/* Savings Totals */}
        <div className="grid grid-cols-3 gap-3 mb-3">
          <div className="bg-surface-container-low rounded-lg p-3 text-center">
            <div className="flex items-center justify-center gap-1 mb-1">
              <span className="material-symbols-outlined text-sm text-secondary">home</span>
              <span className="text-xs font-medium text-secondary">Home</span>
            </div>
            <p className="text-xl font-bold text-on-surface">
              ${savingsBreakdown.homeTotal.toFixed(2)}
            </p>
            <p className="text-xs text-on-surface-variant mt-0.5">
              @ {selectedStore?.name || 'Selected'}
            </p>
          </div>

          <div className="bg-primary-fixed/20 rounded-lg p-3 text-center">
            <div className="flex items-center justify-center gap-1 mb-1">
              <span className="material-symbols-outlined text-sm text-primary">location_on</span>
              <span className="text-xs font-medium text-primary">Away</span>
            </div>
            <p className="text-xl font-bold text-primary">
              ${savingsBreakdown.awayTotal.toFixed(2)}
            </p>
            <p className="text-xs text-primary/70 mt-0.5">
              Cheapest stores
            </p>
          </div>

          <div className="bg-primary-fixed-dim/20 rounded-lg p-3 text-center">
            <div className="flex items-center justify-center gap-1 mb-1">
              <span className="text-sm">💰</span>
              <span className="text-xs font-medium text-primary">Save</span>
            </div>
            <p className="text-xl font-bold text-primary">
              ${savingsBreakdown.totalSavings.toFixed(2)}
            </p>
            <p className="text-xs text-primary/70 mt-0.5">
              {savingsBreakdown.savingsPercentage}% off
            </p>
          </div>
        </div>

        {/* Collapsible Item-By-Item Breakdown */}
        {!collapsed && savingsBreakdown.itemDetails.length > 0 && (
          <div className="space-y-1 max-h-64 overflow-y-auto">
            {savingsBreakdown.itemDetails.map((item) => (
              <div
                key={item.id}
                className={`flex items-center justify-between text-sm px-3 py-2 rounded-lg transition-colors ${
                  item.saving > 0
                    ? 'bg-primary-fixed/10'
                    : 'bg-surface-container-low/50'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <span className="text-on-surface truncate">{item.name}</span>
                  {item.flyerProofUrl && (
                    <button
                      onClick={() => handleViewFlyer(item.flyerProofUrl!)}
                      className="flex-shrink-0 text-xs bg-secondary-fixed text-secondary px-1.5 py-0.5 rounded-full hover:bg-secondary-fixed-dim transition-colors"
                      title="View flyer proof"
                    >
                      📰
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-2 text-xs flex-shrink-0">
                  <span className="text-on-surface-variant">
                    ${item.homePrice.toFixed(2)}
                  </span>
                  <span className="text-on-surface-variant">→</span>
                  <span className="text-primary font-medium">
                    ${item.awayPrice.toFixed(2)}
                  </span>
                  {item.saving > 0 && (
                    <span className="text-primary font-semibold">
                      (-${item.saving.toFixed(2)})
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Clear List */}
        <button
          onClick={() => clearList()}
          className="w-full mt-3 text-sm text-error hover:text-red-700 font-medium bg-error-container hover:bg-red-100 rounded-lg py-2 transition-colors"
        >
          Clear List
        </button>
      </div>

      {/* Unmatched Items */}
      {unmatchedItems.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
          <h4 className="font-semibold text-sm text-amber-800 mb-2">
            Unmatched Items ({unmatchedItems.length})
          </h4>
          <ul className="space-y-1">
            {unmatchedItems.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between text-sm text-amber-700"
              >
                <span>{item.originalName}</span>
                <button
                  onClick={() => removeFromList(item.id)}
                  className="text-xs text-amber-600 hover:text-amber-800 underline"
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Flyer Proof Modal */}
      <FlyerProofModal
        isOpen={flyerModalOpen}
        onClose={() => setFlyerModalOpen(false)}
        flyerUrl={selectedFlyerUrl}
      />
    </div>
  );
}
