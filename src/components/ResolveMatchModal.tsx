'use client';

import { useState, useEffect, useRef, useCallback } from 'react';

export interface SearchProduct {
  id: string;
  name: string;
  brand: string | null;
  genericName: string | null;
  score: number;
}

interface ResolveMatchModalProps {
  /** The OCR text of the unmatched item */
  originalText: string;
  /** Called when user selects a product to match */
  onSelectProduct: (product: SearchProduct) => void;
  /** Called when user wants to add as a new manual item */
  onAddManually: (name: string) => void;
  /** Called to close/dismiss the modal */
  onDismiss: () => void;
}

export default function ResolveMatchModal({
  originalText,
  onSelectProduct,
  onAddManually,
  onDismiss,
}: ResolveMatchModalProps) {
  const [searchQuery, setSearchQuery] = useState(originalText);
  const [results, setResults] = useState<SearchProduct[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Focus input on mount
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const performSearch = useCallback(async (query: string) => {
    if (!query.trim()) {
      setResults([]);
      setSearched(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/products/search?q=${encodeURIComponent(query)}&limit=8`);
      if (!response.ok) {
        const errData = await response.json().catch(() => null);
        throw new Error(errData?.error || `Search returned ${response.status}`);
      }
      const data = await response.json();
      setResults(data.products || []);
      setSearched(true);
    } catch (err) {
      console.error('[ResolveMatchModal] Search error:', err);
      setError(err instanceof Error ? err.message : 'Search failed');
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // Debounced search on input change
  const handleInputChange = (value: string) => {
    setSearchQuery(value);
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    searchTimerRef.current = setTimeout(() => performSearch(value), 300);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="w-full sm:max-w-lg sm:rounded-2xl bg-gray-900 border border-white/10 rounded-t-2xl sm:rounded-b-2xl overflow-hidden max-h-[85vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
          <div>
            <h3 className="font-semibold text-white text-sm">Resolve Match</h3>
            <p className="text-xs text-white/50 mt-0.5">{originalText}</p>
          </div>
          <button
            onClick={onDismiss}
            className="p-1.5 rounded-full hover:bg-white/10 transition-colors"
          >
            <span className="material-symbols-outlined text-white/70 text-xl">close</span>
          </button>
        </div>

        {/* Search Input */}
        <div className="px-4 py-3">
          <div className="relative">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-white/40 text-lg">
              search
            </span>
            <input
              ref={inputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => handleInputChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') performSearch(searchQuery);
              }}
              placeholder="Search for a product..."
              className="w-full bg-white/10 border border-white/20 rounded-xl py-2.5 pl-10 pr-4 text-white text-sm placeholder-white/40 outline-none focus:border-[#065f18] focus:ring-1 focus:ring-[#065f18]/50 transition-colors"
            />
            {loading && (
              <div className="absolute right-3 top-1/2 -translate-y-1/2">
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              </div>
            )}
          </div>
        </div>

        {/* Results */}
        <div className="flex-1 overflow-y-auto px-4 pb-3 space-y-1.5 min-h-0">
          {error && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3">
              <p className="text-red-400 text-xs">{error}</p>
            </div>
          )}

          {!loading && searched && results.length === 0 && (
            <div className="text-center py-6">
              <span className="material-symbols-outlined text-3xl text-white/20 mb-2">search_off</span>
              <p className="text-white/40 text-sm">No products found</p>
              <button
                onClick={() => onAddManually(searchQuery || originalText)}
                className="mt-3 text-xs text-[#a3f69c] hover:underline"
              >
                Add &ldquo;{searchQuery || originalText}&rdquo; as a new item
              </button>
            </div>
          )}

          {!searched && !loading && (
            <div className="text-center py-6">
              <span className="material-symbols-outlined text-3xl text-white/20 mb-2">manage_search</span>
              <p className="text-white/40 text-sm">Type to search products</p>
            </div>
          )}

          {results.map((product) => (
            <button
              key={product.id}
              onClick={() => onSelectProduct(product)}
              className="w-full flex items-start gap-3 p-3 rounded-xl bg-white/5 hover:bg-white/10 active:bg-white/[0.08] transition-colors text-left"
            >
              <div className="w-8 h-8 rounded-full bg-[#065f18]/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="material-symbols-outlined text-[#a3f69c] text-lg">inventory_2</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-white text-sm font-medium truncate">
                  {product.brand ? `${product.brand} ${product.name}` : product.name}
                </p>
                <div className="flex items-center gap-2 mt-0.5">
                  {product.brand && (
                    <span className="text-[10px] text-white/40 uppercase tracking-wider">{product.brand}</span>
                  )}
                  {product.genericName && (
                    <span className="text-[10px] text-white/30 italic">{product.genericName}</span>
                  )}
                  <span className="text-[10px] text-white/30 ml-auto">
                    {product.score}% match
                  </span>
                </div>
              </div>
              <span className="material-symbols-outlined text-white/20 text-lg flex-shrink-0">chevron_right</span>
            </button>
          ))}

          {results.length > 0 && (
            <div className="pt-2 border-t border-white/5 mt-2">
              <button
                onClick={() => onAddManually(searchQuery || originalText)}
                className="w-full flex items-center gap-2 p-3 rounded-xl text-white/60 hover:text-white hover:bg-white/5 transition-colors text-sm"
              >
                <span className="material-symbols-outlined text-lg">add_circle</span>
                Add &ldquo;{searchQuery || originalText}&rdquo; manually
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
