'use client';

import { useState, useRef } from 'react';
import { useStore } from '@/store/useStore';

/**
 * AddNewItemForm — a compact, inline form for users to manually add items
 * (name, price, quantity) to their shopping list without scanning.
 */
export function AddNewItemForm() {
  const { addManualItem } = useStore();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [quantity, setQuantity] = useState('1');
  const nameRef = useRef<HTMLInputElement>(null);

  const clearForm = () => {
    setName('');
    setPrice('');
    setQuantity('1');
  };

  const handleOpen = () => {
    setIsFormOpen(true);
    // Focus name field after render
    setTimeout(() => nameRef.current?.focus(), 100);
  };

  const handleClose = () => {
    setIsFormOpen(false);
    clearForm();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const trimmedName = name.trim();
    if (!trimmedName) return;

    const parsedPrice = parseFloat(price);
    const parsedQty = parseInt(quantity, 10);

    addManualItem({
      name: trimmedName,
      price: isNaN(parsedPrice) ? 0 : parsedPrice,
      quantity: isNaN(parsedQty) || parsedQty < 1 ? 1 : parsedQty,
    });

    handleClose();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      handleSubmit(e);
    }
    if (e.key === 'Escape') {
      handleClose();
    }
  };

  if (isFormOpen) {
    return (
      <form
        onSubmit={handleSubmit}
        onKeyDown={handleKeyDown}
        className="bg-[#f0f7fc] dark:bg-[#0f3c54] rounded-2xl p-4 flex flex-col gap-3 border border-[#64b5f6]/40 dark:border-[#1e659a]/40 shadow-sm transition-all duration-200"
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-[#005faf] uppercase tracking-wider">
            + Add New Item
          </span>
          <button
            type="button"
            onClick={handleClose}
            className="text-slate-400 hover:text-red-400 transition-colors"
            aria-label="Close form"
          >
            <span className="material-symbols-outlined text-xl">close</span>
          </button>
        </div>

        <input
          ref={nameRef}
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Item name (required)"
          required
          className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-4 py-3 text-sm font-medium text-[#071e27] dark:text-gray-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-400/50"
        />

        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            step="0.01"
            min="0"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="Price (optional)"
            className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-4 py-3 text-sm font-medium text-[#071e27] dark:text-gray-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-400/50"
          />
          <input
            type="number"
            min="1"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            placeholder="Qty"
            className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-4 py-3 text-sm font-medium text-[#071e27] dark:text-gray-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-400/50"
          />
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleClose}
            className="flex-1 rounded-xl border border-gray-300 dark:border-gray-600 py-3 text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!name.trim()}
            className="flex-1 rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-sm"
          >
            Add to List
          </button>
        </div>
      </form>
    );
  }

  return (
    <button
      onClick={handleOpen}
      className="w-full rounded-2xl border-2 border-dashed border-[#64b5f6]/50 dark:border-[#1e659a]/50 py-4 flex items-center justify-center gap-2 bg-[#f0f7fc]/50 dark:bg-[#0f3c54]/50 hover:bg-[#e3f2fd] dark:hover:bg-[#0f3c54] transition-all duration-200 text-sm font-semibold text-[#005faf] dark:text-[#4dabf5]"
    >
      <span className="material-symbols-outlined text-lg">add_circle</span>
      Add Item Manually
    </button>
  );
}
