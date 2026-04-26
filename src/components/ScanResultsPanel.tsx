'use client';

import { useState } from 'react';
import MatchedItemRow from './MatchedItemRow';
import UnmatchedItemCard from './UnmatchedItemCard';
import { type SearchProduct } from './ResolveMatchModal';

interface MatchedItem {
  originalText: string;
  productName: string;
  brand: string | null;
  genericName: string | null;
  confidence: number;
  priceA: number | null;
  storeALabel: string;
  priceB: number | null;
  storeBLabel: string;
  savings: number | null;
  cheaper: 'A' | 'B' | 'same' | null;
}

interface UnmatchedItem {
  originalText: string;
  /** If resolved, the resolution info */
  resolution?: {
    productId: string;
    productName: string;
    brand: string | null;
  };
}

interface ScanResultsPanelProps {
  /** Items successfully matched */
  matchedItems: MatchedItem[];
  /** Items not matched by pipeline */
  unmatchedItems: UnmatchedItem[];
  /** Summary info */
  summary: {
    totalItems: number;
    matchedCount: number;
    totalSavings: number;
    cheapestStore: string;
  };
  /** Called when an unmatched item is resolved */
  onItemResolved: (originalText: string, product: SearchProduct) => void;
  /** Called when user adds a manual item */
  onItemAddedManually: (originalText: string, name: string) => void;
}

export default function ScanResultsPanel({
  matchedItems,
  unmatchedItems,
  summary,
  onItemResolved,
  onItemAddedManually,
}: ScanResultsPanelProps) {
  const [showAll, setShowAll] = useState(false);

  const visibleUnmatched = showAll ? unmatchedItems : unmatchedItems.slice(0, 3);
  const needsShowMore = unmatchedItems.length > 3;

  return (
    <div className="w-full max-w-lg mx-auto space-y-4 px-4 pb-24">
      {/* Summary header */}
      <div className="bg-gradient-to-br from-[#065f18]/20 to-[#065f18]/5 border border-[#065f18]/30 rounded-2xl p-4">
        <div className="flex items-center gap-2 mb-3">
          <span className="material-symbols-outlined text-[#a3f69c] text-xl">receipt_long</span>
          <h2 className="text-white font-semibold text-sm">Scan Results</h2>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <SummaryTile label="Items" value={`${summary.matchedCount}/${summary.totalItems}`} />
          <SummaryTile label="Savings" value={`$${summary.totalSavings.toFixed(2)}`} highlight />
          <SummaryTile label="Best Store" value={summary.cheapestStore} />
          <SummaryTile
            label="Unmatched"
            value={`${unmatchedItems.length}`}
            warn={unmatchedItems.length > 0}
          />
        </div>
      </div>

      {/* Matched items */}
      {matchedItems.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-xs font-semibold text-white/50 uppercase tracking-wider px-1">
            Matched ({matchedItems.length})
          </h3>
          <div className="space-y-1.5">
            {matchedItems.map((item, idx) => (
              <MatchedItemRow key={idx} {...item} />
            ))}
          </div>
        </div>
      )}

      {/* Unmatched items needing resolution */}
      {unmatchedItems.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-xs font-semibold text-white/50 uppercase tracking-wider px-1">
            Needs Review ({unmatchedItems.length})
          </h3>
          <div className="space-y-1.5">
            {visibleUnmatched.map((item, idx) => (
              <UnmatchedItemCard
                key={idx}
                originalText={item.originalText}
                onResolved={onItemResolved}
                onAddManually={onItemAddedManually}
              />
            ))}
            {needsShowMore && !showAll && (
              <button
                onClick={() => setShowAll(true)}
                className="w-full text-center text-xs text-white/40 hover:text-white/60 py-2 transition-colors"
              >
                +{unmatchedItems.length - 3} more unresolved
              </button>
            )}
          </div>
        </div>
      )}

      {/* Empty state */}
      {matchedItems.length === 0 && unmatchedItems.length === 0 && (
        <div className="text-center py-12">
          <span className="material-symbols-outlined text-4xl text-white/20 mb-3">shopping_cart</span>
          <p className="text-white/40 text-sm">No items found in scan</p>
        </div>
      )}
    </div>
  );
}

function SummaryTile({
  label,
  value,
  highlight,
  warn,
}: {
  label: string;
  value: string;
  highlight?: boolean;
  warn?: boolean;
}) {
  return (
    <div className="bg-white/5 rounded-xl p-2.5">
      <p className="text-[10px] text-white/40 uppercase tracking-wider">{label}</p>
      <p
        className={`text-sm font-bold mt-0.5 ${
          highlight
            ? 'text-[#a3f69c]'
            : warn
            ? 'text-amber-400'
            : 'text-white'
        }`}
      >
        {value}
      </p>
    </div>
  );
}
