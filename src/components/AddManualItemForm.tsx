'use client';

import { useState, useCallback } from 'react';

import { useStore } from '@/store/useStore';

/**
 * AddManualItemForm — a collapsible section at the bottom of the shopping list
 * that allows users to manually add items (name, price, quantity, optional store).
 * Uses the addManualItem store method which also generates aliases for matching.
 */
export function AddManualItemForm() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const addManualItem = useStore((state: any) => state.addManualItem) as (args: { name: string; price?: number; quantity?: number }) => void;
  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [store, setStore] = useState('');

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (!name.trim() || !price.trim()) return;

      const parsedPrice = parseFloat(price);
      const parsedQty = parseInt(quantity, 10);

      if (isNaN(parsedPrice) || parsedPrice <= 0) return;

      addManualItem({
        name: name.trim(),
        price: parsedPrice,
        quantity: isNaN(parsedQty) || parsedQty < 1 ? 1 : parsedQty,
      });

      // Reset form
      setName('');
      setPrice('');
      setQuantity('1');
      setStore('');
      setIsOpen(false);
    },
    [name, price, quantity, store, addManualItem],
  );

  return (
    <div className="mt-6">
      {/* Toggle Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-white border border-dashed border-slate-300 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-50 hover:border-slate-400 transition-all"
      >
        {isOpen ? (
          <>
            <span className="material-symbols-outlined text-lg">close</span>
            Cancel
          </>
        ) : (
          <>
            <span className="material-symbols-outlined text-lg">add</span>
            Add Item Manually
          </>
        )}
      </button>

      {/* Form */}
      {isOpen && (
        <form
          onSubmit={handleSubmit}
          className="mt-4 bg-white rounded-2xl p-4 space-y-3 shadow-sm border border-slate-200/50"
        >
          <div>
            <label htmlFor="manual-name" className="block text-xs font-semibold text-slate-500 mb-1.5">
              Item Name *
            </label>
            <input
              id="manual-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Organic Whole Milk"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#00450d]/30"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="manual-price" className="block text-xs font-semibold text-slate-500 mb-1.5">
                Price ($) *
              </label>
              <input
                id="manual-price"
                type="number"
                step="0.01"
                min="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="0.00"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#00450d]/30"
                required
              />
            </div>

            <div>
              <label htmlFor="manual-qty" className="block text-xs font-semibold text-slate-500 mb-1.5">
                Quantity
              </label>
              <input
                id="manual-qty"
                type="number"
                min="1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#00450d]/30"
              />
            </div>
          </div>

          <div>
            <label htmlFor="manual-store" className="block text-xs font-semibold text-slate-500 mb-1.5">
              Store (optional)
            </label>
            <input
              id="manual-store"
              type="text"
              value={store}
              onChange={(e) => setStore(e.target.value)}
              placeholder="e.g., No Frills"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#00450d]/30"
            />
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-[#005faf] py-3 font-medium text-white hover:bg-[#003d80] transition-colors"
          >
            Add to List
          </button>
        </form>
      )}
    </div>
  );
}
