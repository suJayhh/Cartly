'use client';

import { useStore } from '@/store/useStore';
import { useMemo, useCallback, useState } from 'react';
import { MapPin, Home, ShoppingCart, ChevronDown, ChevronUp } from 'lucide-react';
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
        <ShoppingCart className="w-16 h-16 mx-auto mb-4 text-gray-400" />
        <p className="text-gray-500 text-lg font-medium">Your list is empty</p>
        <p className="text-gray-400 text-sm mt-1">Scan a receipt to start finding the best prices</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Home vs. Away Summary Card */}
      <div className="bg-card border border-border rounded-xl p-4 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider">
            Home vs. Away Savings
          </h3>
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="p-1 hover:bg-accent rounded-lg transition-colors"
          >
            {collapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
          </button>
        </div>

        {/* Savings Totals */}
        <div className="grid grid-cols-3 gap-3 mb-3">
          <div className="bg-blue-50 dark:bg-blue-950/35 rounded-lg p-3 text-center">
            <div className="flex items-center justify-center gap-1 mb-1">
              <Home className="w-3.5 h-3.5 text-blue-500" />
              <span className="text-xs font-medium text-blue-700 dark:text-blue-400">Home</span>
            </div>
            <p className="text-xl font-bold text-blue-900 dark:text-blue-100">
              ${savingsBreakdown.homeTotal.toFixed(2)}
            </p>
            <p className="text-xs text-blue-600 dark:text-blue-500 mt-0.5">
              @ {selectedStore?.name || 'Selected'}
            </p>
          </div>

          <div className="bg-green-50 dark:bg-green-950/35 rounded-lg p-3 text-center">
            <div className="flex items-center justify-center gap-1 mb-1">
              <MapPin className="w-3.5 h-3.5 text-green-500" />
              <span className="text-xs font-medium text-green-700 dark:text-green-400">Away</span>
            </div>
            <p className="text-xl font-bold text-green-900 dark:text-green-100">
              ${savingsBreakdown.awayTotal.toFixed(2)}
            </p>
            <p className="text-xs text-green-600 dark:text-green-500 mt-0.5">
              Cheapest stores
            </p>
          </div>

          <div className="bg-emerald-50 dark:bg-emerald-950/35 rounded-lg p-3 text-center">
            <div className="flex items-center justify-center gap-1 mb-1">
              <span className="text-sm">💰</span>
              <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">Save</span>
            </div>
            <p className="text-xl font-bold text-emerald-900 dark:text-emerald-100">
              ${savingsBreakdown.totalSavings.toFixed(2)}
            </p>
            <p className="text-xs text-emerald-600 dark:text-emerald-500 mt-0.5">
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
                    ? 'bg-green-50/60 dark:bg-green-900/10'
                    : 'bg-gray-50/60 dark:bg-gray-800/10'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <span className="text-gray-700 dark:text-gray-200 truncate">{item.name}</span>
                  {item.flyerProofUrl && (
                    <button
                      onClick={() => handleViewFlyer(item.flyerProofUrl!)}
                      className="flex-shrink-0 text-xs bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 px-1.5 py-0.5 rounded-full hover:bg-blue-200 transition-colors"
                      title="View flyer proof"
                    >
                      📰
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-2 text-xs flex-shrink-0">
                  <span className="text-gray-500 dark:text-gray-400">
                    ${item.homePrice.toFixed(2)}
                  </span>
                  <span className="text-gray-400">→</span>
                  <span className="text-green-700 dark:text-green-400 font-medium">
                    ${item.awayPrice.toFixed(2)}
                  </span>
                  {item.saving > 0 && (
                    <span className="text-green-600 dark:text-green-500 font-semibold">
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
          className="w-full mt-3 text-sm text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 font-medium bg-red-50 dark:bg-red-950/25 hover:bg-red-100 dark:hover:bg-red-950/45 rounded-lg py-2 transition-colors"
        >
          Clear List
        </button>
      </div>

      {/* Unmatched Items */}
      {unmatchedItems.length > 0 && (
        <div className="bg-amber-50 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800/40 rounded-xl p-4">
          <h4 className="font-semibold text-sm text-amber-800 dark:text-amber-300 mb-2">
            Unmatched Items ({unmatchedItems.length})
          </h4>
          <ul className="space-y-1">
            {unmatchedItems.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between text-sm text-amber-700 dark:text-amber-400"
              >
                <span>{item.originalName}</span>
                <button
                  onClick={() => removeFromList(item.id)}
                  className="text-xs text-amber-600 hover:text-amber-800 dark:hover:text-amber-200 underline"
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
