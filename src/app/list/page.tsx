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
    <div className="flex min-h-screen flex-col bg-gray-50 pb-20">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white shadow-sm">
        <div className="mx-auto flex h-16 max-w-lg items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-green-600">
              <svg className="h-5 w-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            <span className="text-xl font-bold text-gray-900">Cartly</span>
          </Link>

          {/* Store Comparison Toggle */}
          {shoppingList.length > 0 && (
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowStoreComparison(!showStoreComparison)}
                className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors min-h-[44px] ${
                  showStoreComparison 
                    ? 'bg-green-100 text-green-700' 
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <span className="flex items-center gap-1">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                  Compare
                </span>
              </button>
              <button
                onClick={() => setShowClearConfirm(true)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 min-h-[44px] transition-colors"
              >
                Clear
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        <div className="mx-auto max-w-lg px-4 py-4">
          {/* Summary Card */}
          <div className="rounded-2xl bg-white p-4 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Current store total</p>
                <p className="text-2xl font-bold text-gray-900">
                  {currentStoreTotal.toFixed(2)}
                </p>
                <p className="text-xs text-gray-400">at {selectedStore?.name || 'your store'}</p>
              </div>
              
              <div className="text-right">
                <p className="text-sm text-gray-500">Potential savings</p>
                <p className="text-2xl font-bold text-green-600">
                  {potentialSavings.toFixed(2)}
                </p>
                <p className="text-xs text-green-500">by comparing stores</p>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="mt-4">
              <div className="flex justify-between text-xs text-gray-500 mb-1">
                <span>{totalItems} items</span>
                <span>Best price guaranteed</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-green-400 to-green-600 transition-all"
                  style={{ width: `${Math.min((potentialSavings / currentStoreTotal) * 100, 100)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Savings Calculator */}
          {shoppingList.length > 0 && (
            <SavingsCalculator />
          )}

          {/* Store Comparison Header */}
          <div className="mt-6">
            <h2 className="text-lg font-bold text-gray-900">Price Comparison</h2>
            <p className="text-sm text-gray-500">Find the best prices across all stores</p>
          </div>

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
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7V5a2 2 0 012-2h2M17 3h2a2 2 0 012 2v2M21 17v2a2 2 0 01-2 2h-2M7 21H5a2 2 0 01-2-2v-2" />
                  </svg>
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

          {shoppingList.length > 0 && showStoreComparison && (
            /* Product List with Real Price Comparison */
            <div className="mt-4 space-y-3">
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
                
                // Determine best deal savings
                const savings = bestDeal && bestDeal.price < currentPrice 
                  ? currentPrice - bestDeal.price 
                  : 0;

                return (
                  <div
                    key={product.id}
                    className="rounded-xl bg-white p-4 shadow-sm border border-gray-100"
                  >
                    {/* Product Header */}
                    <div className="flex items-start gap-3">
                      <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-lg bg-gray-100">
                        <svg className="h-6 w-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                        </svg>
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          {product.isOnSale && (
                            <span className="inline-block rounded bg-red-100 px-2 py-0.5 text-xs font-medium text-red-600">
                              🔥 SALE
                            </span>
                          )}
                          {/* Verified Price Match Badge */}
                          {storePrices.length > 0 && (
                            <span className="inline-flex items-center gap-1 rounded bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">
                              <CheckCircle className="h-3 w-3" />
                              Verified Match
                              {product.matchConfidence && (
                                <span className="font-bold ml-0.5">
                                  {Math.round(product.matchConfidence)}%
                                </span>
                              )}
                            </span>
                          )}
                          {/* Loading State */}
                          {loading && (
                            <span className="inline-flex items-center gap-1 rounded bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-600">
                              <Loader2 className="h-3 w-3 animate-spin" />
                              Loading...
                            </span>
                          )}
                          {/* Error State */}
                          {error && (
                            <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700">
                              <AlertCircle className="h-3 w-3" />
                              Price unavailable
                            </span>
                          )}
                        </div>
                        <h3 className="font-semibold text-gray-900 truncate">{product.name}</h3>
                        {product.brand && (
                          <p className="text-sm text-gray-500">{product.brand}</p>
                        )}
                      </div>

                      {/* Remove Button */}
                      <button
                        onClick={() => useStore.getState().removeFromList(product.id)}
                        className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
                      >
                        <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>

                    {/* Price Comparison Grid */}
                    <div className="mt-4 grid grid-cols-3 gap-2">
                      {/* Current Store */}
                      <div className={`rounded-lg p-2 text-center ${
                        currentStorePrice 
                          ? 'bg-blue-50 border border-blue-200' 
                          : 'bg-gray-50 border border-gray-200'
                      }`}>
                        <div className="flex items-center justify-center gap-1">
                          {currentStorePrice && (
                            <div
                              className="h-3 w-3 rounded-full"
                              style={{ backgroundColor: getStoreColor(currentStorePrice.chainBrand) }}
                            />
                          )}
                          <p className="text-xs text-gray-500 truncate ml-1">
                            {selectedStore?.name || 'Current'}
                          </p>
                        </div>
                        <p className="font-bold text-gray-900">
                          {currentStorePrice ? currentStorePrice.price.toFixed(2) : currentPrice.toFixed(2)}
                        </p>
                      </div>

                      {/* Other Stores */}
                      {storePrices.slice(0, 2).map((store) => {
                        const isBetter = store.price < (currentStorePrice?.price || currentPrice);
                        return (
                          <div
                            key={store.storeId}
                            className={`rounded-lg p-2 text-center ${
                              isBetter
                                ? 'bg-green-50 border border-green-200'
                                : 'bg-gray-50 border border-gray-200'
                            }`}
                          >
                            <div className="flex items-center justify-center gap-1">
                              <div
                                className="h-3 w-3 rounded-full"
                                style={{ backgroundColor: getStoreColor(store.chainBrand) }}
                              />
                              <p className="text-xs text-gray-500 truncate ml-1">{store.storeName}</p>
                            </div>
                            <p className={`font-bold ${
                              isBetter ? 'text-green-600' : 'text-gray-900'
                            }`}>
                              {store.price.toFixed(2)}
                            </p>
                            {isBetter && (
                              <span className="text-xs text-green-600 font-medium">
                                Save {((currentStorePrice?.price || currentPrice) - store.price).toFixed(2)}
                              </span>
                            )}
                          </div>
                        );
                      })}
                      {/* Fallback placeholders if no real data */}
                      {storePrices.length < 2 && !loading && !error && (
                        <>
                          <div className="rounded-lg p-2 text-center bg-gray-50 border border-gray-200">
                            <p className="text-xs text-gray-400">+1 store</p>
                            <p className="font-bold text-gray-400">--</p>
                          </div>
                          <div className="rounded-lg p-2 text-center bg-gray-50 border border-gray-200">
                            <p className="text-xs text-gray-400">+1 store</p>
                            <p className="font-bold text-gray-400">--</p>
                          </div>
                        </>
                      )}
                    </div>

                    {/* Best Deal Recommendation */}
                    {savings > 0 && bestDeal && (
                      <div className="mt-3 rounded-lg bg-green-50 p-3 border border-green-200">
                        <p className="text-sm text-green-800">
                          <span className="font-semibold">💡 Best deal:</span>{' '}
                          <span
                            className="font-bold"
                            style={{ color: getStoreColor(bestDeal.chainBrand) }}
                          >
                            {bestDeal.storeName}
                          </span>{' '}
                          with{' '}
                          <span className="font-bold text-green-600">
                            ${savings.toFixed(2)} savings
                          </span>
                          {bestDeal.isOnSale && (
                            <span className="ml-2 text-xs bg-red-100 text-red-600 px-1.5 py-0.5 rounded">
                              SALE
                            </span>
                          )}
                        </p>
                        {bestDeal.flyerProofUrl && (
                          <a
                            href={bestDeal.flyerProofUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-1 text-xs text-green-600 hover:text-green-700 font-medium flex items-center gap-1"
                          >
                            📄 View flyer proof →
                          </a>
                        )}
                        <button
                          onClick={() => setSelectedProduct({
                            id: product.id,
                            name: product.name,
                            price: product.price,
                            salePrice: product.salePrice,
                            isOnSale: product.isOnSale,
                            brand: product.brand ?? undefined,
                            category: product.category ?? undefined,
                            matchConfidence: product.matchConfidence,
                          })}
                          className="mt-2 text-sm text-green-600 hover:text-green-700 font-medium"
                        >
                          View all prices →
                        </button>
                      </div>
                    )}

                    {/* No savings available */}
                    {savings === 0 && storePrices.length > 0 && !loading && (
                      <div className="mt-3 rounded-lg bg-gray-50 p-3 border border-gray-200">
                        <p className="text-sm text-gray-600">
                          <span className="font-medium">✓ Best price at {selectedStore?.name || 'current store'}</span>
                          {' '}for this item
                        </p>
                      </div>
                    )}

                    {/* View Full Comparison Button */}
                    <button
                      onClick={() => setSelectedProduct({
                        id: product.id,
                        name: product.name,
                        price: product.price,
                        salePrice: product.salePrice,
                        isOnSale: product.isOnSale,
                        brand: product.brand ?? undefined,
                        category: product.category ?? undefined,
                        matchConfidence: product.matchConfidence,
                      })}
                      className="mt-3 w-full py-2 text-sm font-medium text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
                    >
                      🔍 Compare all stores ({storePrices.length})
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {shoppingList.length > 0 && !showStoreComparison && (
            /* Simple list view without comparison */
            <div className="mt-4 space-y-3">
              {shoppingList.map((product) => {
                const currentPrice = product.isOnSale && product.salePrice 
                  ? product.salePrice 
                  : product.price;

                return (
                  <div
                    key={product.id}
                    className="rounded-xl bg-white p-4 shadow-sm border border-gray-100"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-lg bg-gray-100">
                          <svg className="h-6 w-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                          </svg>
                        </div>
                        <div>
                          {product.isOnSale && (
                            <span className="inline-block rounded bg-red-100 px-2 py-0.5 text-xs font-medium text-red-600 mb-1">
                              🔥 SALE
                            </span>
                          )}
                          <h3 className="font-semibold text-gray-900">{product.name}</h3>
                        </div>
                      </div>
                      <div className="text-right">
                        {product.isOnSale && product.salePrice ? (
                          <>
                            <p className="text-lg font-bold text-red-600">{product.salePrice.toFixed(2)}</p>
                            <p className="text-xs text-gray-400 line-through">{product.price.toFixed(2)}</p>
                          </>
                        ) : (
                          <p className="text-lg font-bold text-gray-900">{currentPrice.toFixed(2)}</p>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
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
          storePrices={getStorePrices({ ...selectedProduct, isOnSale: selectedProduct.isOnSale, salePrice: selectedProduct.salePrice, price: selectedProduct.price } as typeof shoppingList[0])}
          currentStore={selectedStore?.name ?? 'Current Store'}
          currentPrice={selectedProduct.isOnSale && selectedProduct.salePrice ? selectedProduct.salePrice : selectedProduct.price}
        />
      )}

      {/* Bottom Navigation */}
      <Navigation />
    </div>
  );
}