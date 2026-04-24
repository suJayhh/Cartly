'use client';

import { useState, useEffect } from 'react';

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
  currentStoreName: string | null;
  currentPrice: number;
}

export function PriceComparisonModal({
  isOpen,
  onClose,
  productId,
  productName,
  currentStoreName,
  currentPrice,
}: PriceComparisonModalProps) {
  const [prices, setPrices] = useState<StorePrice[]>([]);
  const [loading, setLoading] = useState(false);

  const chainBrandToColor = (name?: string): string => {
    if (!name) return '#6B7280';
    const n = name.toLowerCase();
    if (n.includes('walmart')) return '#0071CE';
    if (n.includes('frills')) return '#00A651';
    if (n.includes('loblaws')) return '#E31837';
    if (n.includes('metro')) return '#F37021';
    if (n.includes('sobeys')) return '#005430';
    return '#6B7280';
  };

  useEffect(() => {
    if (isOpen && productId) {
      const fetchPrices = async () => {
        setLoading(true);
        try {
          const response = await fetch(`/api/pricing?productId=${productId}`);
          if (response.ok) {
            const data = await response.json();
            if (data.pricing && data.pricing.length > 0) {
              const mappedPrices: StorePrice[] = data.pricing.map((p: { storeId: string; storeName?: string; price: number; flyerProofUrl?: string | null }) => ({
                storeId: p.storeId,
                storeName: p.storeName || 'Unknown Store',
                price: p.price,
                color: chainBrandToColor(p.storeName),
                flyerProofUrl: p.flyerProofUrl || null,
              }));
              setPrices(mappedPrices);
            }
          }
        } catch (error) {
          console.error('Error fetching prices:', error);
        } finally {
          setLoading(false);
        }
      };
      fetchPrices();
    }
  }, [isOpen, productId]);

  if (!isOpen) return null;

  const cheapestPrice = prices.length > 0 ? prices[0].price : currentPrice;
  const cheapestStore = prices.length > 0 ? prices[0].storeName : 'Best Store';

  return (
    <>
      <div
        className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />

      <div className="fixed inset-x-4 top-1/2 z-50 -translate-y-1/2 mx-auto max-w-md rounded-2xl bg-white shadow-2xl overflow-hidden">
        <div className="bg-gradient-to-r from-green-600 to-emerald-600 px-5 py-4">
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

        <div className='p-5 max-h-[60vh] overflow-y-auto'>
          {loading ? (
            <div className='flex items-center justify-center py-8'>
              <div className='animate-spin rounded-full h-8 w-8 border-b-2 border-green-600'></div>
            </div>
          ) : (
            <>
              <div className='space-y-3'>
                {prices.map((store, index) => {
                  const isCheapest = index === 0;
                  const isCurrentStore = store.storeName === currentStoreName;
                  const priceDiff = currentPrice - store.price;

                  return (
                    <div
                      key={store.storeId}
                      className={`relative rounded-xl p-4 border-2 transition-all ${
                        isCheapest
                          ? 'bg-green-50 border-green-400 shadow-md'
                          : 'bg-gray-50 border-gray-200'
                      }`}
                    >
                      {isCheapest && (
                        <div className='absolute -top-2 left-3 bg-gradient-to-r from-yellow-400 to-amber-400 text-yellow-900 text-xs font-bold px-3 py-0.5 rounded-full shadow-sm flex items-center gap-1'>
                          <span>⭐</span> Best Price
                        </div>
                      )}

                      <div className='flex items-center justify-between'>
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
