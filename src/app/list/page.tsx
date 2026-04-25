'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ClipboardList, AlertCircle } from 'lucide-react';
import Navigation from '@/components/Navigation';
import { EmptyState } from '@/components/EmptyState';
import { useStore } from '@/store/useStore';

export default function ListPage() {
  const { shoppingList, clearList, selectedStore, unmatchedItems, removeUnmatchedItem, clearUnmatchedItems } = useStore();
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  // Calculate totals using ShoppingListItem fields
  const totalItems = shoppingList.length;
  const currentStoreTotal = shoppingList.reduce((sum, item) => sum + item.price, 0);
  const totalSavings = shoppingList.reduce((sum, item) => sum + (item.savings ?? 0), 0);
  const bestStoreTotal = shoppingList.reduce((sum, item) => sum + (item.bestPrice ?? item.price), 0);

  const handleClearList = () => {
    clearList();
    clearUnmatchedItems();
    setShowClearConfirm(false);
  };

  const hasAnyItems = shoppingList.length > 0 || unmatchedItems.length > 0;

  return (
    <div className="flex min-h-screen flex-col bg-[#f3faff] pb-20 font-['Inter'] text-[#071e27]">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-[#f3faff] dark:bg-slate-900 flex justify-between items-center px-4 py-4">
        <div className="flex items-center gap-3">
          <div className="relative group">
            <button className="flex items-center gap-2 bg-[#dbf1fe] rounded-full pl-2 pr-3 py-1.5 hover:bg-[#cfe6f2] transition-colors active:scale-95 border border-[#c0c9bb]/30">
              <div className="w-7 h-7 rounded-full bg-white flex items-center justify-center overflow-hidden shadow-sm">
                <img alt="Loblaws" className="w-5 h-5 object-contain"
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuAqJie2Bn_XjukuB5e6wrr2SbphY1hS_zEJOCAXOIv2a3tN356PUrHF3ISHsGsebWmLDhuIQPVhK-8n4HrqAWPAvBztQva4hxdUUDQx6kEuRLAMArcuV-XrkuICS8zijqhm0tMM4J9EJngW_Ay5dXMd3wB1LDxnpvgMkTJ4Esc_hGgstadXAPBGTsjoHY4_0qCLQmX9elxy2hv4CNIhv-BMQ4B_4ghWA1_Q4gz66-51GxslgrNaBMPT7-wbkJPeXwtCuOH_TqqHc9iq" />
              </div>
              <span className="font-['Plus_Jakarta_Sans'] font-bold text-sm text-green-900">Loblaws</span>
              <span className="material-symbols-outlined text-sm leading-none">keyboard_arrow_down</span>
            </button>
          </div>
          <div className="flex items-center gap-1 bg-[#e6f6ff] px-2 py-1 rounded-full border border-[#c0c9bb]/20 ml-2">
            <span className="material-symbols-outlined text-[14px] text-[#005faf]">location_on</span>
            <span className="text-[10px] font-bold text-[#41493e] uppercase tracking-wider">Richmond Hill, ON</span>
          </div>
          <h1 className="hidden sm:block font-['Plus_Jakarta_Sans'] font-bold tracking-tight text-xl text-green-900 dark:text-green-500">
            Aisle Insight</h1>
        </div>
        <div className="flex items-center gap-2">
          {hasAnyItems && (
            <button
              onClick={() => setShowClearConfirm(true)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 transition-colors"
            >
              Clear
            </button>
          )}
          <button className="hover:opacity-80 transition-opacity active:scale-95 duration-150 text-green-900 dark:text-green-400">
            <span className="material-symbols-outlined">account_circle</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-2xl mx-auto px-4 pt-4 pb-32">
        {/* Summary Dashboard */}
        {shoppingList.length > 0 && (
          <section className="mb-8 flex flex-col gap-4">
            <div className="bg-white rounded-full p-6 shadow-[0_4px_24px_rgba(7,30,39,0.04)] relative overflow-hidden">
              <div className="absolute top-0 left-0 w-1 bg-[#005faf] h-full"></div>
              <div className="flex flex-col gap-1">
                <span className="font-['Inter'] text-xs text-slate-500 uppercase tracking-widest">Potential Savings</span>
                <div className="flex items-baseline gap-2">
                  <span className="font-['Plus_Jakarta_Sans'] font-extrabold text-4xl text-[#00450d]">${totalSavings.toFixed(2)}</span>
                  <span className="font-['Inter'] text-[#005faf] text-sm font-semibold">{totalItems} Items</span>
                </div>
              </div>
              <div className="absolute -right-4 -bottom-4 opacity-5 pointer-events-none">
                <span className="material-symbols-outlined text-9xl">savings</span>
              </div>
            </div>
            <p className="text-[#41493e] text-sm px-2">Showing comparison results for <span
              className="font-bold">{selectedStore?.name || 'Loblaws Richmond Hill'}</span>.</p>
          </section>
        )}

        {/* Empty State */}
        {!hasAnyItems && (
          <div className="animate-fadeIn">
            <EmptyState
              icon={ClipboardList}
              title="Your List is Empty"
              description="Start by scanning your cart or adding products from the home page."
            />
            <div className="mt-6 flex flex-col gap-3 px-4">
              <Link
                href="/scan"
                className="flex items-center justify-center gap-2 rounded-xl bg-green-600 px-6 py-3 font-semibold text-white min-h-[48px] hover:bg-green-700 transition-colors"
              >
                <span className="material-symbols-outlined">barcode_scanner</span>
                Scan Cart
              </Link>
              <Link
                href="/"
                className="flex items-center justify-center gap-2 rounded-xl border border-gray-300 px-6 py-3 font-medium text-gray-700 min-h-[48px] hover:bg-gray-50 transition-colors"
              >
                Browse Products
              </Link>
            </div>
          </div>
        )}

        {/* Matched Items */}
        {shoppingList.length > 0 && (
          <div className="space-y-4">
            {shoppingList.map((item) => {
              const hasSavings = (item.savings ?? 0) > 0 && item.bestPrice != null;
              const bestStoreName = item.bestStore || 'Unknown';

              return (
                <article
                  key={item.id}
                  className={`bg-white rounded-full p-4 flex gap-4 items-center group transition-all duration-300 ${!hasSavings ? 'opacity-80 bg-[#e6f6ff]/50' : ''}`}>
                  <div className="relative w-20 h-20 flex-shrink-0 rounded-xl overflow-hidden bg-[#e6f6ff] flex items-center justify-center">
                    <span className="material-symbols-outlined text-4xl text-slate-300">image</span>
                    {hasSavings && (
                      <div className="absolute top-1 left-1">
                        <span className="bg-[#a3f69c] text-[#002204] text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-tight">Match</span>
                      </div>
                    )}
                  </div>
                  <div className="flex-grow flex flex-col gap-1 min-w-0">
                    <h3 className="font-['Inter'] font-semibold text-[#071e27] text-base truncate">{item.name}</h3>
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
                  <div className="flex flex-col items-end gap-1 flex-shrink-0">
                    {hasSavings && (
                      <span className="bg-[#a3f69c] text-[#002204] text-[10px] font-bold px-2 py-0.5 rounded-full">
                        Save ${(item.savings!).toFixed(2)}
                      </span>
                    )}
                    <button
                      onClick={() => useStore.getState().removeFromList(item.id)}
                      className="text-slate-300 hover:text-red-400 transition-colors"
                      title="Remove item"
                    >
                      <span className="material-symbols-outlined text-xl">close</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Unmatched Items Section */}
        {unmatchedItems.length > 0 && (
          <div className="mt-8">
            <div className="flex items-center justify-between mb-3 px-1">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-500" />
                <h2 className="font-semibold text-sm text-gray-500 uppercase tracking-wider">
                  Items Not Found in Database ({unmatchedItems.length})
                </h2>
              </div>
              <button
                onClick={clearUnmatchedItems}
                className="text-xs text-gray-400 hover:text-gray-600 transition-colors"
              >
                Clear all
              </button>
            </div>
            <div className="space-y-2">
              {unmatchedItems.map((item) => (
                <article
                  key={item.id}
                  className="bg-white/60 rounded-full p-3 flex gap-3 items-center opacity-75"
                >
                  <div className="w-12 h-12 flex-shrink-0 rounded-xl bg-gray-100 flex items-center justify-center">
                    <span className="material-symbols-outlined text-2xl text-gray-300">image</span>
                  </div>
                  <div className="flex-grow flex flex-col gap-0.5 min-w-0">
                    <h3 className="font-medium text-gray-500 text-sm truncate italic">
                      &quot;{item.originalName}&quot;
                    </h3>
                    <span className="text-[10px] text-gray-400">
                      No matching product found in database
                    </span>
                  </div>
                  <button
                    onClick={() => removeUnmatchedItem(item.id)}
                    className="text-gray-300 hover:text-red-400 transition-colors"
                    title="Remove item"
                  >
                    <span className="material-symbols-outlined text-lg">close</span>
                  </button>
                </article>
              ))}
            </div>
          </div>
        )}

        {/* Floating Action Button */}
        <Link href="/scan"
          className="fixed bottom-24 right-6 w-14 h-14 rounded-full bg-gradient-to-br from-[#00450d] to-[#065f18] text-white shadow-2xl flex items-center justify-center z-40 active:scale-95 transition-transform">
          <span className="material-symbols-outlined">barcode_scanner</span>
        </Link>
      </main>

      {/* Clear Confirmation Modal */}
      {showClearConfirm && (
        <>
          <div className="fixed inset-0 z-50 bg-black/50" onClick={() => setShowClearConfirm(false)} />
          <div className="fixed left-4 right-4 top-1/2 z-50 -translate-y-1/2 rounded-2xl bg-white p-6 shadow-xl max-w-lg mx-auto">
            <h3 className="text-lg font-bold text-gray-900">Clear your list?</h3>
            <p className="mt-2 text-sm text-gray-500">
              This will remove all {totalItems} items and {unmatchedItems.length} unmatched items from your shopping list. This action cannot be undone.
            </p>
            <div className="mt-6 flex gap-3">
              <button
                onClick={() => setShowClearConfirm(false)}
                className="flex-1 rounded-xl border border-gray-300 py-3 font-medium text-gray-700 min-h-[48px] hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleClearList}
                className="flex-1 rounded-xl bg-red-600 py-3 font-medium text-white min-h-[48px] hover:bg-red-700 transition-colors"
              >
                Clear List
              </button>
            </div>
          </div>
        </>
      )}

      <Navigation />
    </div>
  );
}