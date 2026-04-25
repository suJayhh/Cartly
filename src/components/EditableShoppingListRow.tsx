'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { useStore } from '@/store/useStore';
import type { ShoppingListItem } from '@/lib/types';
import FlyerProofModal from '@/components/FlyerProofModal';

interface EditableShoppingListRowProps {
  item: ShoppingListItem;
}

/**
 * EditableShoppingListRow — renders a matched shopping list item with inline
 * editing capability for name, price, and quantity, plus delete functionality.
 *
 * Design matches the existing list/page.tsx card style (rounded-full, white bg,
 * match badge, savings info).
 */
export function EditableShoppingListRow({ item }: EditableShoppingListRowProps) {
  const { editShoppingListItem, removeFromList } = useStore();
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(item.name);
  const [editPrice, setEditPrice] = useState(item.price.toString());
  const [editQuantity, setEditQuantity] = useState(item.quantity.toString());
  const [flyerModalOpen, setFlyerModalOpen] = useState(false);
  const [selectedFlyerUrl, setSelectedFlyerUrl] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);

  const hasSavings = (item.savings ?? 0) > 0 && item.bestPrice != null;
  const bestStoreName = item.bestStore || 'Unknown';

  useEffect(() => {
    if (isEditing && nameRef.current) {
      nameRef.current.focus();
    }
  }, [isEditing]);

  const handleSave = useCallback(() => {
    const name = editName.trim() || item.name;
    const price = parseFloat(editPrice);
    const quantity = parseInt(editQuantity, 10);

    const updates: Partial<Omit<ShoppingListItem, 'id'>> = {
      name,
      price: isNaN(price) ? item.price : price,
      quantity: isNaN(quantity) || quantity < 1 ? item.quantity : quantity,
    };

    editShoppingListItem(item.id, updates);
    setIsEditing(false);
  }, [editName, editPrice, editQuantity, item, editShoppingListItem]);

  const handleCancel = useCallback(() => {
    setEditName(item.name);
    setEditPrice(item.price.toString());
    setEditQuantity(item.quantity.toString());
    setIsEditing(false);
  }, [item]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSave();
    if (e.key === 'Escape') handleCancel();
  }, [handleSave, handleCancel]);

  const handleViewFlyer = useCallback((url: string) => {
    setSelectedFlyerUrl(url);
    setFlyerModalOpen(true);
  }, []);

  const handleDelete = useCallback(() => {
    removeFromList(item.id);
    setShowDeleteConfirm(false);
  }, [item.id, removeFromList]);

  // Edit mode
  if (isEditing) {
    return (
      <article className="bg-white rounded-2xl p-4 flex flex-col gap-3 shadow-sm border border-blue-200/50 dark:border-blue-700/30 transition-all duration-200">
        {/* Edit Header */}
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
            Editing Item
          </span>
          <button
            onClick={() => setShowDeleteConfirm(true)}
            className="text-xs text-red-500 hover:text-red-700 dark:hover:text-red-400 font-medium transition-colors"
          >
            Delete
          </button>
        </div>

        {/* Edit Fields */}
        <div className="space-y-2" onKeyDown={handleKeyDown}>
          <div>
            <label className="block text-[10px] text-slate-400 uppercase tracking-wider mb-1">Name</label>
            <input
              ref={nameRef}
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3 py-2 text-sm font-medium text-[#071e27] dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-400/50"
              placeholder="Item name"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] text-slate-400 uppercase tracking-wider mb-1">Price ($)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={editPrice}
                onChange={(e) => setEditPrice(e.target.value)}
                className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3 py-2 text-sm font-medium text-[#071e27] dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-400/50"
                placeholder="0.00"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 uppercase tracking-wider mb-1">Qty</label>
              <input
                type="number"
                min="1"
                value={editQuantity}
                onChange={(e) => setEditQuantity(e.target.value)}
                className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3 py-2 text-sm font-medium text-[#071e27] dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-400/50"
                placeholder="1"
              />
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2">
          <button
            onClick={handleCancel}
            className="flex-1 rounded-xl border border-gray-300 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="flex-1 rounded-xl bg-green-600 py-2.5 text-sm font-medium text-white hover:bg-green-700 transition-colors"
          >
            Save
          </button>
        </div>

        {/* Delete Confirm */}
        {showDeleteConfirm && (
          <>
            <div className="fixed inset-0 z-[60] bg-black/40" onClick={() => setShowDeleteConfirm(false)} />
            <div className="fixed left-4 right-4 top-1/2 z-[60] -translate-y-1/2 rounded-2xl bg-white p-6 shadow-xl max-w-sm mx-auto">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">Delete this item?</h3>
              <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                Remove &quot;{item.name}&quot; from your shopping list?
              </p>
              <div className="mt-6 flex gap-3">
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  className="flex-1 rounded-xl border border-gray-300 py-3 font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  Keep
                </button>
                <button
                  onClick={handleDelete}
                  className="flex-1 rounded-xl bg-red-600 py-3 font-medium text-white hover:bg-red-700 transition-colors"
                >
                  Delete
                </button>
              </div>
            </div>
          </>
        )}

        {/* Edit mode Flyer Modal */}
        {item.flyerProofUrl && (
          <FlyerProofModal
            isOpen={flyerModalOpen}
            onClose={() => setFlyerModalOpen(false)}
            flyerUrl={selectedFlyerUrl}
            productName={item.name}
          />
        )}
      </article>
    );
  }

  // Default view mode — matches list/page.tsx card style
  return (
    <>
      <article
        className="bg-white rounded-full p-4 flex gap-4 items-center group transition-all duration-300 hover:shadow-md cursor-pointer"
        role="button"
        tabIndex={0}
        onClick={() => setIsEditing(true)}
        onKeyDown={(e) => { if (e.key === 'Enter') setIsEditing(true); }}
      >
        {/* Product Image */}
        <div className="relative w-20 h-20 flex-shrink-0 rounded-xl overflow-hidden bg-[#e6f6ff] flex items-center justify-center">
          <span className="material-symbols-outlined text-4xl text-slate-300">image</span>
          {hasSavings && (
            <div className="absolute top-1 left-1">
              <span className="bg-[#a3f69c] text-[#002204] text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-tight">Match</span>
            </div>
          )}
        </div>

        {/* Item Details */}
        <div className="flex-grow flex flex-col gap-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="font-['Inter'] font-semibold text-[#071e27] text-base truncate">{item.name}</h3>
            {item.flyerProofUrl && (
              <button
                onClick={(e) => { e.stopPropagation(); handleViewFlyer(item.flyerProofUrl!); }}
                className="flex-shrink-0 text-xs bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 px-1.5 py-0.5 rounded-full hover:bg-blue-200 transition-colors"
                title="View flyer proof"
              >
                📰
              </button>
            )}
          </div>
          {item.brand && (
            <span className="text-xs text-slate-400">{item.brand}</span>
          )}
          <div className="flex items-center gap-3">
            <div className="flex flex-col">
              <span className="font-['Inter'] text-[10px] text-slate-400">Current</span>
              <span className="font-['Inter'] text-sm font-medium">${item.price.toFixed(2)}</span>
            </div>
            <div className="h-6 w-px bg-[#c0c9bb] opacity-20"></div>
            <div className="flex flex-col">
              {hasSavings ? (
                <>
                  <span className="font-['Inter'] text-[10px] text-[#005faf] font-bold truncate max-w-[120px]">{bestStoreName}</span>
                  <span className="font-['Inter'] text-sm font-bold text-[#00450d]">${item.bestPrice!.toFixed(2)}</span>
                </>
              ) : (
                <>
                  <span className="font-['Inter'] text-[10px] text-slate-400 italic">No matches</span>
                  <span className="font-['Inter'] text-sm font-medium text-slate-400">—</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Right Side */}
        <div className="flex flex-col items-end gap-1 flex-shrink-0">
          {hasSavings && (
            <span className="bg-[#a3f69c] text-[#002204] text-[10px] font-bold px-2 py-0.5 rounded-full">
              Save ${(item.savings!).toFixed(2)}
            </span>
          )}
          <button
            onClick={(e) => { e.stopPropagation(); removeFromList(item.id); }}
            className="text-slate-300 hover:text-red-400 transition-colors"
            title="Remove item"
          >
            <span className="material-symbols-outlined text-xl">close</span>
          </button>
        </div>
      </article>

      {/* Flyer Modal */}
      <FlyerProofModal
        isOpen={flyerModalOpen}
        onClose={() => setFlyerModalOpen(false)}
        flyerUrl={selectedFlyerUrl}
        productName={item.name}
      />
    </>
  );
}
