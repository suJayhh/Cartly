'use client';

import { useState } from 'react';
import ResolveMatchModal from './ResolveMatchModal';

interface SearchProduct {
  id: string;
  name: string;
  brand: string | null;
  genericName: string | null;
  score: number;
}

interface UnmatchedItemCardProps {
  /** The OCR text that could not be matched */
  originalText: string;
  /** Called when user resolves the match */
  onResolved: (originalText: string, product: SearchProduct) => void;
  /** Called when user wants to add manually */
  onAddManually: (originalText: string, name: string) => void;
}

export default function UnmatchedItemCard({
  originalText,
  onResolved,
  onAddManually,
}: UnmatchedItemCardProps) {
  const [showModal, setShowModal] = useState(false);

  const handleSelectProduct = (product: SearchProduct) => {
    onResolved(originalText, product);
    setShowModal(false);
  };

  const handleAddManually = (name: string) => {
    onAddManually(originalText, name);
    setShowModal(false);
  };

  return (
    <>
      <div className="flex items-start gap-3 p-3 rounded-xl bg-amber-500/5 border border-amber-500/20">
        {/* Warning indicator */}
        <div className="w-8 h-8 rounded-full bg-amber-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
          <span className="material-symbols-outlined text-amber-400 text-lg">warning</span>
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <p className="text-white text-sm font-medium truncate">{originalText}</p>
            <span className="text-[10px] text-amber-400 bg-amber-500/20 px-1.5 py-0.5 rounded-full flex-shrink-0">
              Unmatched
            </span>
          </div>
          <p className="text-[11px] text-white/40 mt-0.5">
            No product found in database. Resolve to compare prices.
          </p>
          <button
            onClick={() => setShowModal(true)}
            className="mt-2 flex items-center gap-1.5 text-xs text-amber-300 hover:text-amber-200 transition-colors"
          >
            <span className="material-symbols-outlined text-base">touch_app</span>
            Resolve Match
          </button>
        </div>
      </div>

      {showModal && (
        <ResolveMatchModal
          originalText={originalText}
          onSelectProduct={handleSelectProduct}
          onAddManually={handleAddManually}
          onDismiss={() => setShowModal(false)}
        />
      )}
    </>
  );
}
