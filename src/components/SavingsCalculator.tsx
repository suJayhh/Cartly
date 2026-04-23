'use client';

import { useStore } from '@/store/useStore';
import { useMemo, useEffect, useState, useCallback } from 'react';

interface StorePriceData {
  storeId: string;
  storeName: string;
  price: number;
  originalPrice: number;
  isOnSale: boolean;
  salePrice: number | null;
  chainBrand: string;
  flyerProofUrl: string | null;
}

interface SavingsItem {
  name: string;
  currentPrice: number;
  cheapestPrice: number;
  storeName: string;
  productId: string;
  flyerProofUrl?: string | null;
}

interface SavingsData {
  currentTotal: number;
  potentialSavings: number;
  percentage: number;
  itemSavings: SavingsItem[];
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

interface PricingResponse {
  pricing: PricingResponseItem[];
}

export function SavingsCalculator() {
  const { shoppingList, selectedStore } = useStore();
  const [pricingData, setPricingData] = useState<Record<string, StorePriceData[]>>({});
  const [loading, setLoading] = useState(true);

  // Fetch pricing for all products
  const fetchAllPricing = useCallback(async () => {
    if (!shoppingList.length) {
      setLoading(false);
      return;
    }

    setLoading(true);
    const results: Record<string, StorePriceData[]> = {};

    try {
      await Promise.all(
        shoppingList.map(async (product) => {
          const response = await fetch(`/api/pricing?productId=${product.id}`);
          if (response.ok) {
            const data: PricingResponse = await response.json();
            results[product.id] = data.pricing.map((p: PricingResponseItem) => ({
              storeId: p.storeId,
              storeName: p.storeName,
              price: p.price,
              originalPrice: p.originalPrice,
              isOnSale: p.isOnSale,
              salePrice: p.salePrice,
              chainBrand: p.chainBrand || 'Unknown',
              flyerProofUrl: p.flyerProofUrl || null,
            }));
          }
        })
      );
      setPricingData(results);
    } catch (error) {
      console.error('Error fetching pricing data:', error);
    } finally {
      setLoading(false);
    }
  }, [shoppingList]);

  useEffect(() => {
    fetchAllPricing();
  }, [fetchAllPricing]);

  const savings = useMemo((): SavingsData | null => {
    if (!shoppingList.length || !selectedStore || loading) return null;

    const itemSavings: SavingsItem[] = [];

    let totalCurrent = 0;
    let totalCheapest = 0;

    for (const item of shoppingList) {
      const currentPrice = item.isOnSale && item.salePrice ? item.salePrice : item.price;
      const storePrices = pricingData[item.id] || [];

      let cheapestPrice = currentPrice;
      let cheapestStoreName = selectedStore.name;
      let flyerProofUrl: string | null = null;

      if (storePrices.length > 0) {
        const cheapestStorePrice = storePrices.reduce((min, p) =>
          p.price < min.price ? p : min
        , storePrices[0]);
        cheapestPrice = cheapestStorePrice.price;
        cheapestStoreName = cheapestStorePrice.storeName;
        flyerProofUrl = cheapestStorePrice.flyerProofUrl;
      }

      totalCurrent += currentPrice;
      totalCheapest += cheapestPrice;

      if (currentPrice > cheapestPrice) {
        itemSavings.push({
          name: item.name,
          currentPrice,
          cheapestPrice,
          storeName: cheapestStoreName,
          productId: item.id,
          flyerProofUrl,
        });
      }
    }

    const potentialSavings = totalCurrent - totalCheapest;
    const percentage = totalCurrent > 0
      ? Math.round((potentialSavings / totalCurrent) * 100)
      : 0;

    return {
      currentTotal: totalCurrent,
      potentialSavings,
      percentage,
      itemSavings: itemSavings.slice(0, 3)
    };
  }, [shoppingList, selectedStore, loading, pricingData]);

  if (!selectedStore || loading) {
    return (
      <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-xl p-4 shadow-sm">
        <div className="flex items-center gap-2 mb-3">
          <span className="text-xl">💰</span>
          <span className="font-semibold text-green-800">Calculating savings...</span>
        </div>
        <div className="animate-pulse">
          <div className="h-4 bg-green-200 rounded w-3/4 mb-2"></div>
          <div className="h-4 bg-green-200 rounded w-1/2"></div>
        </div>
      </div>
    );
  }

  if (!savings || savings.potentialSavings <= 0) return null;

  return (
    <div className='bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-xl p-4 shadow-sm'>
      <div className='flex items-center gap-2 mb-3'>
        <span className='text-xl'>💰</span>
        <span className='font-semibold text-green-800'>
          You could save ${savings.potentialSavings.toFixed(2)}!
        </span>
      </div>
      <p className='text-sm text-green-700 mb-3'>
        Shopping at the cheapest store would save you {savings.percentage}% on this list.
      </p>

      {/* Top Savings Items */}
      {savings.itemSavings.length > 0 && (
        <div className='space-y-2 mb-3'>
          {savings.itemSavings.map((item, idx) => (
            <div key={idx} className='flex items-center justify-between text-sm bg-white/60 rounded-lg px-3 py-2'>
              <div className='flex items-center gap-2'>
                <span className='text-green-600'>↓</span>
                <span className='text-gray-700 truncate max-w-[120px]'>{item.name}</span>
                <span className="text-xs text-gray-500">@ {item.storeName}</span>
                {item.flyerProofUrl && (
                  <span className='text-xs bg-green-100 text-green-700 px-1.5 py-0.5 rounded-full' title="Price verified">
                    ✓
                  </span>
                )}
              </div>
              <span className='text-green-600 font-medium'>
                ${(item.currentPrice - item.cheapestPrice).toFixed(2)}
              </span>
            </div>
          ))}
        </div>
      )}

      <button className='w-full mt-2 text-sm text-green-700 font-medium bg-green-100 hover:bg-green-200 rounded-lg py-2 transition-colors'>
        Compare all prices →
      </button>
    </div>
  );
}