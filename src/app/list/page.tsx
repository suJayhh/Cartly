'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { ClipboardList, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import Navigation from '@/components/Navigation';
import { EmptyState } from '@/components/EmptyState';
import { useStore } from '@/store/useStore';
import { SavingsCalculator } from '@/components/SavingsCalculator';
import { PriceComparisonModal } from '@/components/PriceComparisonModal';

interface StorePrice {
  storeId: string;
  storeName: string;
  price: number;
  originalPrice: number;
  isOnSale: boolean;
  salePrice: number | null;
  chainBrand: string;
  flyerProofUrl: string | null;
  color: string;
}

interface PricingResponseItem {
  storeId: string;
  storeName: string;
  price: number;
  originalPrice: number;
  isOnSale: boolean;
  salePrice: number | null;
  chainBrand: string;
  flyerProofUrl: string | null;
}

interface ProductItem {
  id: string;
  name: string;
  price: number;
  salePrice?: number;
  isOnSale: boolean;
  brand?: string;
  category?: string;
  matchConfidence?: number;
  matched?: boolean;
}

interface ProductPricingCache {
  [productId: string]: {
    storePrices: StorePrice[];
    fetchedAt: number;
  };
}

// Store brand colors
const STORE_COLORS: { [chainBrand: string]: string } = {
  'walmart': '#0071CE',
  'no frills': '#00A651',
  'loblaws': '#E31837',
  'metro': '#F37021',
  'sobeys': '#FBB03B',
  'costco': '#B71C1C',
  'default': '#6B7280',
};

function getStoreColor(chainBrand: string): string {
  const key = chainBrand.toLowerCase();
  return STORE_COLORS[key] || STORE_COLORS['default'];
}

export default function ListPage() {
  const { shoppingList, clearList, selectedStore } = useStore();
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<ProductItem | null>(null);
  const [showStoreComparison, setShowStoreComparison] = useState(true);
  const [pricingCache, setPricingCache] = useState<ProductPricingCache>({});
  const [loadingPrices, setLoadingPrices] = useState<Set<string>>(new Set());
  const [errorPrices, setErrorPrices] = useState<Set<string>>(new Set());

  // Fetch real pricing data from API
  const fetchProductPricing = useCallback(async (productId: string) => {
    // Check cache (1 hour TTL)
    const cached = pricingCache[productId];
    if (cached && Date.now() - cached.fetchedAt < 3600000) {
      return cached.storePrices;
    }

    setLoadingPrices(prev => new Set(prev).add(productId));
    setErrorPrices(prev => {
      const next = new Set(prev);
      next.delete(productId);
      return next;
    });

    try {
      const response = await fetch(`/api/pricing?productId=${productId}`);
      if (!response.ok) throw new Error('Failed to fetch pricing');
      
      const data = await response.json() as { pricing: PricingResponseItem[] };
      const storePrices: StorePrice[] = data.pricing.map((p: PricingResponseItem) => ({
        storeId: p.storeId,
        storeName: p.storeName,
        price: p.price,
        originalPrice: p.originalPrice,
        isOnSale: p.isOnSale,
        salePrice: p.salePrice,
        chainBrand: p.chainBrand || 'Unknown',
        flyerProofUrl: p.flyerProofUrl || null,
        color: getStoreColor(p.chainBrand || 'default'),
      }));

      // Update cache
      setPricingCache(prev => ({
        ...prev,
        [productId]: {
          storePrices,
          fetchedAt: Date.now(),
        },
      }));

      return storePrices;
    } catch (error) {
      console.error(`Error fetching pricing for product ${productId}:`, error);
      setErrorPrices(prev => new Set(prev).add(productId));
      return [];
    } finally {
      setLoadingPrices(prev => {
        const next = new Set(prev);
        next.delete(productId);
        return next;
      });
    }
  }, [pricingCache]);

  // Fetch pricing for all products in list
  useEffect(() => {
    if (shoppingList.length > 0 && showStoreComparison) {
      shoppingList.forEach(product => {
        if (!pricingCache[product.id]) {
          fetchProductPricing(product.id);
        }
      });
    }
  }, [shoppingList, showStoreComparison, fetchProductPricing, pricingCache]);

  // Calculate totals
  const totalItems = shoppingList.length;
  const currentStoreTotal = shoppingList.reduce((sum, item) => {
    const price = item.isOnSale && item.salePrice ? item.salePrice : item.price;
    return sum + price;
  }, 0);

  // Calculate real potential savings
  const potentialSavings = shoppingList.reduce((sum, product) => {
    const cached = pricingCache[product.id];
    if (!cached || cached.storePrices.length === 0) {
      // Fallback: estimate savings for unmatched products
      if (product.isOnSale && product.salePrice) {
        return sum + (product.price - product.salePrice);
      }
      return sum + (product.price * 0.05); // 5% estimated savings
    }

    const currentPrice = product.isOnSale && product.salePrice ? product.salePrice : product.price;
    const cheapestPrice = Math.min(...cached.storePrices.map(p => p.price));
    
    if (cheapestPrice < currentPrice) {
      return sum + (currentPrice - cheapestPrice);
    }
    return sum;
  }, 0);

  // Get store prices for a product (real data)
  const getStorePrices = (product: typeof shoppingList[0]): StorePrice[] => {
    const cached = pricingCache[product.id];
    if (cached) {
      return cached.storePrices.sort((a, b) => a.price - b.price);
    }
    return [];
  };

  const handleClearList = () => {
    clearList();
    setShowClearConfirm(false);
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#f3faff] pb-20 font-['Inter'] text-[#071e27]">
      {/* Header */}
            {/* Header */}
      <header className="sticky top-0 z-50 bg-[#f3faff] dark:bg-slate-900 flex justify-between items-center px-4 py-4">
        <div className="flex items-center gap-3">
            <div className="relative group">
                <button
                    className="flex items-center gap-2 bg-[#dbf1fe] rounded-full pl-2 pr-3 py-1.5 hover:bg-[#cfe6f2] transition-colors active:scale-95 border border-[#c0c9bb]/30">
                    <div
                        className="w-7 h-7 rounded-full bg-white flex items-center justify-center overflow-hidden shadow-sm">
                        <img alt="Loblaws" className="w-5 h-5 object-contain"
                            src="https://lh3.googleusercontent.com/aida-public/AB6AXuAqJie2Bn_XjukuB5e6wrr2SbphY1hS_zEJOCAXOIv2a3tN356PUrHF3ISHsGsebWmLDhuIQPVhK-8n4HrqAWPAvBztQva4hxdUUDQx6kEuRLAMArcuV-XrkuICS8zijqhm0tMM4J9EJngW_Ay5dXMd3wB1LDxnpvgMkTJ4Esc_hGgstadXAPBGTsjoHY4_0qCLQmX9elxy2hv4CNIhv-BMQ4B_4ghWA1_Q4gz66-51GxslgrNaBMPT7-wbkJPeXwtCuOH_TqqHc9iq" />
                    </div>
                    <span className="font-['Plus_Jakarta_Sans'] font-bold text-sm text-green-900">Loblaws</span>
                    <span className="material-symbols-outlined text-sm leading-none">keyboard_arrow_down</span>
                </button>
            </div>
            <div
                className="flex items-center gap-1 bg-[#e6f6ff] px-2 py-1 rounded-full border border-[#c0c9bb]/20 ml-2">
                <span className="material-symbols-outlined text-[14px] text-[#005faf]">location_on</span>
                <span className="text-[10px] font-bold text-[#41493e] uppercase tracking-wider">Richmond Hill, ON</span>
            </div>
            <h1
                className="hidden sm:block font-['Plus_Jakarta_Sans'] font-bold tracking-tight text-xl text-green-900 dark:text-green-500">
                Aisle Insight</h1>
        </div>
        <div className="flex items-center gap-2">
            {shoppingList.length > 0 && (
              <button
                  onClick={() => setShowClearConfirm(true)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 transition-colors"
              >
                  Clear
              </button>
            )}
            <button
                className="hover:opacity-80 transition-opacity active:scale-95 duration-150 text-green-900 dark:text-green-400">
                <span className="material-symbols-outlined">account_circle</span>
            </button>
        </div>
      </header>

      {/* Main Content */}
            {/* Main Content */}
      <main className="max-w-2xl mx-auto px-4 pt-4 pb-32">
          {/* Summary Dashboard */}
          <section className="mb-8 flex flex-col gap-4">
              <div
                  className="bg-white rounded-full p-6 shadow-[0_4px_24px_rgba(7,30,39,0.04)] relative overflow-hidden">
                  <div className="absolute top-0 left-0 w-1 bg-[#005faf] h-full"></div>
                  <div className="flex flex-col gap-1">
                      <span className="font-['Inter'] text-xs text-slate-500 uppercase tracking-widest">Potential
                          Savings</span>
                      <div className="flex items-baseline gap-2">
                          <span className="font-['Plus_Jakarta_Sans'] font-extrabold text-4xl text-[#00450d]">${potentialSavings.toFixed(2)}</span>
                          <span className="font-['Inter'] text-[#005faf] text-sm font-semibold">{totalItems} Items</span>
                      </div>
                  </div>
                  {/* Subtle Texture Placeholder */}
                  <div className="absolute -right-4 -bottom-4 opacity-5 pointer-events-none">
                      <span className="material-symbols-outlined text-9xl">savings</span>
                  </div>
              </div>
              <p className="text-[#41493e] text-sm px-2">Showing comparison results for <span
                      className="font-bold">{selectedStore?.name || 'Loblaws Richmond Hill'}</span>.</p>
          </section>

          {/* Empty State */}
          {shoppingList.length === 0 && (
            <div className="animate-fadeIn">
              <EmptyState
                icon={ClipboardList}
                title="Your List is Empty"
                description="Start by scanning your cart or adding products from the home page."
              />
              {/* Action Links */}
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

          {shoppingList.length > 0 && (
            <div className="space-y-4">
              {shoppingList.map((product) => {
                const storePrices = getStorePrices(product);
                const loading = loadingPrices.has(product.id);
                const error = errorPrices.has(product.id);
                
                const currentPrice = product.isOnSale && product.salePrice 
                  ? product.salePrice 
                  : product.price;

                const bestDeal = storePrices.length > 0 ? storePrices[0] : null;
                const currentStorePrice = storePrices.find(
                  p => selectedStore && (
                    p.storeName.toLowerCase().includes(selectedStore.name.toLowerCase()) ||
                    (p.chainBrand && p.chainBrand.toLowerCase().includes(selectedStore.name.toLowerCase()))
                  )
                );
                
                const savings = bestDeal && bestDeal.price < currentPrice 
                  ? currentPrice - bestDeal.price 
                  : 0;
                  
                const isMatch = savings > 0 && bestDeal;

                return (
                  <article
                      key={product.id}
                      className={`bg-white rounded-full p-4 flex gap-4 items-center group transition-all duration-300 ${!isMatch ? 'opacity-80 bg-[#e6f6ff]/50' : ''}`}>
                      <div className="relative w-20 h-20 flex-shrink-0 rounded-xl overflow-hidden bg-[#e6f6ff] flex items-center justify-center">
                          {/* Image Placeholder */}
                          <span className="material-symbols-outlined text-4xl text-slate-300">image</span>
                          {isMatch && (
                            <div className="absolute top-1 left-1">
                                <span
                                    className="bg-[#a3f69c] text-[#002204] text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-tight">Match</span>
                            </div>
                          )}
                      </div>
                      <div className="flex-grow flex flex-col gap-1 min-w-0">
                          <h3 className="font-['Inter'] font-semibold text-[#071e27] text-base truncate">{product.name}</h3>
                          <div className="flex items-center gap-3">
                              <div className="flex flex-col">
                                  <span className="font-['Inter'] text-[10px] text-slate-400">Current</span>
                                  <span className="font-['Inter'] text-sm font-medium">${currentPrice.toFixed(2)}</span>
                              </div>
                              <div className="h-6 w-px bg-[#c0c9bb] opacity-20"></div>
                              <div className="flex flex-col">
                                  {isMatch ? (
                                    <>
                                      <span className="font-['Inter'] text-[10px] text-[#005faf] font-bold truncate max-w-[120px]">{bestDeal.storeName}</span>
                                      <span className="font-['Inter'] text-sm font-bold text-[#00450d]">${bestDeal.price.toFixed(2)}</span>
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
                      <button
                          onClick={() => setSelectedProduct({
                            id: product.id,
                            name: product.name,
                            price: product.price,
                            salePrice: product.salePrice ?? undefined,
                            isOnSale: product.isOnSale,
                            brand: product.brand ?? undefined,
                            category: product.category ?? undefined,
                            matchConfidence: product.matchConfidence,
                          })}
                          className={isMatch ? "bg-gradient-to-br from-[#00450d] to-[#065f18] text-white p-3 rounded-full shadow-lg active:scale-90 transition-transform flex items-center justify-center flex-shrink-0" : "bg-[#cfe6f2] text-[#41493e] p-3 rounded-full opacity-30 cursor-not-allowed flex items-center justify-center flex-shrink-0"}>
                          <span className="material-symbols-outlined">{isMatch ? 'menu_book' : 'block'}</span>
                      </button>
                  </article>
                );
              })}
            </div>
          )}

          {/* Floating Action Button Contextual */}
          <Link href="/scan"
              className="fixed bottom-24 right-6 w-14 h-14 rounded-full bg-gradient-to-br from-[#00450d] to-[#065f18] text-white shadow-2xl flex items-center justify-center z-40 active:scale-95 transition-transform">
              <span className="material-symbols-outlined">barcode_scanner</span>
          </Link>
      </main>

      {/* Clear Confirmation Modal */}
      {showClearConfirm && (
        <>
          <div
            className="fixed inset-0 z-50 bg-black/50"
            onClick={() => setShowClearConfirm(false)}
          />
          <div className="fixed left-4 right-4 top-1/2 z-50 -translate-y-1/2 rounded-2xl bg-white p-6 shadow-xl max-w-lg mx-auto">
            <h3 className="text-lg font-bold text-gray-900">Clear your list?</h3>
            <p className="mt-2 text-sm text-gray-500">
              This will remove all {totalItems} items from your shopping list. This action cannot be undone.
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

      {/* Price Comparison Modal */}
      {selectedProduct && (
        <PriceComparisonModal
          isOpen={!!selectedProduct}
          onClose={() => setSelectedProduct(null)}
          productId={selectedProduct.id}
          productName={selectedProduct.name}
          currentStoreName={selectedStore?.name ?? null}
          currentPrice={selectedProduct.isOnSale && selectedProduct.salePrice ? selectedProduct.salePrice : selectedProduct.price}
        />
      )}

      {/* Bottom Navigation */}
      <Navigation />
    </div>
  );
}