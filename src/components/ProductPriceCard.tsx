'use client';

import { useState } from 'react';
import { PriceComparisonModal } from './PriceComparisonModal';

interface StorePrice {
  storeId: string;
  storeName: string;
  price: number;
  color: string;
}

interface ProductPriceCardProps {
  productId: string;
  productName: string;
  currentPrice: number;
  currentStore: string;
  isOnSale: boolean;
  salePrice?: number;
}

export function ProductPriceCard({ 
  productId, 
  productName, 
  currentPrice, 
  currentStore,
  isOnSale,
  salePrice 
}: ProductPriceCardProps) {
  const [showModal, setShowModal] = useState(false);

  // Simulated store prices for comparison
  const storePrices: StorePrice[] = [
    { storeId: 'walmart-1', storeName: 'Walmart', price: currentPrice * 0.92, color: '#0071CE' },
    { storeId: 'no-frills-1', storeName: 'No Frills', price: currentPrice * 0.88, color: '#00A651' },
    { storeId: 'loblaws-1', storeName: 'Loblaws', price: currentPrice * 0.95, color: '#E31837' },
    { storeId: 'metro-1', storeName: 'Metro', price: currentPrice * 0.94, color: '#F37021' },
  ].sort((a, b) => a.price - b.price);

  const cheapestPrice = storePrices[0].price;
  const savings = currentPrice - cheapestPrice;
  const isCurrentStoreBest = currentPrice <= cheapestPrice;

  return (
    <>
      <div
        className="rounded-xl bg-white p-4 shadow-sm border border-gray-100 hover:shadow-md transition-shadow cursor-pointer"
        onClick={() => setShowModal(true)}
      >
        <div className="flex items-start justify-between">
          <div className="flex-1">
            {isOnSale && (
              <span className="inline-block rounded bg-red-100 px-2 py-0.5 text-xs font-medium text-red-600 mb-1">
                🔥 SALE
              </span>
            )}
            <h3 className="font-semibold text-gray-900">{productName}</h3>
            <p className="text-sm text-gray-500 mt-1">
              Current: <span className="font-medium">{currentStore}</span>
            </p>
          </div>
          
          <div className="text-right">
            {isOnSale && salePrice ? (
              <>
                <p className="text-lg font-bold text-red-600">${salePrice.toFixed(2)}</p>
                <p className="text-xs text-gray-400 line-through">${currentPrice.toFixed(2)}</p>
              </>
            ) : (
              <p className="text-lg font-bold text-gray-900">${currentPrice.toFixed(2)}</p>
            )}
          </div>
        </div>

        {/* Price Comparison Indicator */}
        <div className="mt-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-500">Best price:</span>
            <span 
              className="text-sm font-semibold"
              style={{ color: storePrices[0].color }}
            >
              {storePrices[0].storeName}
            </span>
          </div>
          
          {savings > 0 && !isCurrentStoreBest && (
            <span className="text-sm font-medium text-green-600 bg-green-50 px-2 py-1 rounded-full">
              Save ${savings.toFixed(2)}
            </span>
          )}
          
          {isCurrentStoreBest && (
            <span className="text-sm font-medium text-green-600 bg-green-50 px-2 py-1 rounded-full">
              ⭐ Best deal
            </span>
          )}
        </div>

        {/* Quick Comparison */}
        <div className="mt-3 pt-3 border-t border-gray-100">
          <p className="text-xs text-gray-500 mb-2">Compare stores:</p>
          <div className="flex gap-1">
            {storePrices.slice(0, 4).map((store, index) => (
              <div
                key={store.storeId}
                className={`flex-1 rounded-lg p-2 text-center text-xs ${
                  index === 0 
                    ? 'bg-green-100 border border-green-300' 
                    : 'bg-gray-50 border border-gray-200'
                }`}
              >
                <div 
                  className="h-2 w-2 rounded-full mx-auto mb-1"
                  style={{ backgroundColor: store.color }}
                />
                <p className="font-medium text-gray-700">${store.price.toFixed(2)}</p>
                {index === 0 && (
                  <span className="text-green-600 font-medium">Best</span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* View Details Link */}
        <button 
          onClick={(e) => {
            e.stopPropagation();
            setShowModal(true);
          }}
          className="mt-3 w-full py-2 text-sm font-medium text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
        >
          View price comparison →
        </button>
      </div>

      <PriceComparisonModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        productId={productId}
        productName={productName}
        storePrices={storePrices}
        currentStore={currentStore}
        currentPrice={isOnSale && salePrice ? salePrice : currentPrice}
      />
    </>
  );
}