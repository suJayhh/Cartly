'use client';

import { useState } from 'react';

interface StorePrice {
  storeId: string;
  storeName: string;
  price: number;
  color: string;
  flyerProofUrl?: string | null;
}

interface PriceComparisonModalProps {
  isOpen: boolean;
  onClose: () => void;
  productId: string;
  productName: string;
  storePrices?: StorePrice[];
  currentStore: string | null;
  currentPrice: number;
}

export function PriceComparisonModal({
  isOpen,
  onClose,
  productId,
  productName,
  storePrices = [],
  currentStore,
  currentPrice,
}: PriceComparisonModalProps) {
  const [prices, setPrices] = useState<StorePrice[]>(storePrices);
  const [loading, setLoading] = useState(false);

  // Fetch prices from API
  const fetchPrices = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/pricing?productId=${productId}`);
      if (response.ok) {
        const data = await response.json();
        if (data.pricing && data.pricing.length > 0) {
          const mappedPrices: StorePrice[] = data.pricing.map((p: { storeId: string; storeName: string; price: number; chainBrand?: string; flyerProofUrl?: string | null }) => ({
            storeId: p.storeId,
            storeName: p.storeName || 'Unknown Store',
            price: p.price,
            color: chainBrandToColor(p.chainBrand),
            flyerProofUrl: p.flyerProofUrl || null,
          })).sort((a: StorePrice, b: StorePrice) => a.price - b.price);
          setPrices(mappedPrices);
        } else {
          setPrices(getFallbackPrices());
        }
      } else {
        setPrices(getFallbackPrices());
      }
    } catch {
      setPrices(getFallbackPrices());
    } finally {
      setLoading(false);
    }
  };

  const chainBrandToColor = (chainBrand?: string): string => {
    if (!chainBrand) return '#6B7280';
    const brand = chainBrand.toLowerCase();
    if (brand.includes('walmart')) return '#0071CE';
    if (brand.includes('frills') || brand.includes('no frills')) return '#00A651';
    if (brand.includes('loblaws')) return '#E31837';
    if (brand.includes('metro')) return '#F37021';
    return '#6B7280';
  };

  const getFallbackPrices = (): StorePrice[] => [
    { storeId: 'store-1', storeName: 'Walmart', price: currentPrice * 0.92, color: '#0071CE', flyerProofUrl: null },
    { storeId: 'store-2', storeName: 'No Frills', price: currentPrice * 0.88, color: '#00A651', flyerProofUrl: null },
    { storeId: 'store-3', storeName: 'Loblaws', price: currentPrice * 0.95, color: '#E31837', flyerProofUrl: null },
    { storeId: 'store-4', storeName: 'Metro', price: currentPrice * 0.94, color: '#F37021', flyerProofUrl: null },
  ].sort((a, b) => a.price - b.price);

  // Fetch when modal opens
  if (isOpen && prices.length === 0) {
    fetchPrices();
  }

  if (!isOpen) return null;

  const cheapestPrice = prices[0]?.price || currentPrice;
  const cheapestStore = prices[0]?.storeName || 'Best Store';
  const storeName = currentStore || 'Current Store';

  return (
    <>
      {/* Backdrop */}
      <div 
        className={`fixed inset-0 z-50 bg-black/50 backdrop-blur-sm ${isOpen ? 'block' : 'hidden'}`}
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className={`fixed inset-x-4 top-1/2 z-50 -translate-y-1/2 mx-auto max-w-md rounded-2xl bg-white shadow-2xl overflow-hidden transition-all duration-200 ${isOpen ? 'opacity-100 scale-100' : 'opacity-0 scale-95 pointer-events-none'}`}>
        {/* Header */}
        <div className={`bg-gradient-to-r from-green-600 to-emerald-600 px-5 py-4`}>
          <div className='flex items-center justify-between'>
            <div>
              <h2 className='text-lg font-bold text-white'>Price Comparison</h2>
              <p className='text-green-100 text-sm'>{productName}</p>
            </div>
            <button
              onClick={onClose}
              className='h-8 w-8 rounded-full bg-white/20 flex items-center justify-center text-white hover:bg-white/30 transition-colors'
            >
              ✕
            </button>
          </div>
        </div>

        {/* Content */}
        <div className='p-5 max-h-[60vh] overflow-y-auto'>
          {loading ? (
            <div className='flex items-center justify-center py-8'>
              <div className='animate-spin rounded-full h-8 w-8 border-b-2 border-green-600'></div>
            </div>
          ) : (
            <>
              {/* Store Prices List */}
              <div className='space-y-3'>
                {prices.map((store, index) => {
                  const isCheapest = index === 0;
                  const isCurrentStore = store.storeName === storeName;
                  const priceDiff = currentPrice - store.price;

                  return (
                    <div
                      key={store.storeId}
                      className={`relative rounded-xl p-4 border-2 transition-all ${
                        isCheapest 
                          ? 'bg-green-50 border-green-400 shadow-md' 
                          : 'bg-gray-50 border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      {/* Star Badge for Cheapest */}
                      {isCheapest && (
                        <div className='absolute -top-2 left-3 bg-gradient-to-r from-yellow-400 to-amber-400 text-yellow-900 text-xs font-bold px-3 py-0.5 rounded-full shadow-sm flex items-center gap-1'>
                          <span>⭐</span> Best Price
                        </div>
                      )}

                      <div className='flex items-center justify-between'>
                        {/* Store Info */}
                        <div className='flex items-center gap-3'>
                          <div 
                            className='h-10 w-10 rounded-full flex items-center justify-center'
                            style={{ backgroundColor: `${store.color}20` }}
                          >
                            <div 
                              className='h-4 w-4 rounded-full'
                              style={{ backgroundColor: store.color }}
                            />
                          </div>
                          <div className='flex flex-col gap-1'>
                            <div className='flex items-center gap-2'>
                              <p className='font-semibold text-gray-900'>{store.storeName}</p>
                              {store.flyerProofUrl && (
                                <span className='text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full flex items-center gap-1 font-medium'>
                                  ✓ Verified
                                </span>
                              )}
                            </div>
                            <div className='flex items-center gap-1'>
                              {isCurrentStore && (
                                <span className='text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full'>
                                  Current
                                </span>
                              )}
                              {!isCurrentStore && priceDiff > 0 && (
                                <span className='text-xs text-green-600 font-medium'>
                                  Save ${priceDiff.toFixed(2)}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Price */}
                        <div className='text-right'>
                          <p className={`text-xl font-bold ${
                            isCheapest ? 'text-green-600' : 'text-gray-900'
                          }`}>
                            ${store.price.toFixed(2)}
                          </p>
                          {store.flyerProofUrl && (
                            <p className='text-xs text-green-600 font-medium'>
                              Flyer Price
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Summary */}
              <div className='mt-5 p-4 bg-gradient-to-r from-gray-100 to-gray-50 rounded-xl'>
                <div className='flex items-center justify-between'>
                  <div>
                    <p className='text-sm text-gray-600'>
                      {cheapestStore} has the best price
                    </p>
                    {prices[0]?.flyerProofUrl && (
                      <p className='text-xs text-green-600 font-medium mt-0.5'>
                        ✓ Verified flyer price
                      </p>
                    )}
                  </div>
                  <span className='text-2xl font-bold text-green-600'>${cheapestPrice.toFixed(2)}</span>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}