'use client';

import { useState } from 'react';
import { useStore } from '@/store/useStore';
import type { ShoppingListItem } from '@/lib/types';
import FlyerProofModal from './FlyerProofModal';

interface ProductCardProps {
  product: ShoppingListItem;
  showCompare?: boolean;
  compact?: boolean;
}

export default function ProductCard({ product, showCompare = false, compact = false }: ProductCardProps) {
  const { addToList, removeFromList, isInList } = useStore();
  const [showFlyerModal, setShowFlyerModal] = useState(false);
  const inList = isInList(product.id);

  const handleToggleList = () => {
    if (inList) {
      removeFromList(product.id);
    } else {
      addToList(product);
    }
  };

  const displayPrice = product.bestPrice ?? product.price;
  const savings = product.savings ?? 0;
  const hasFlyerProof = !!product.flyerProofUrl;

  if (compact) {
    return (
      <>
        <div className="flex items-center gap-3 rounded-lg bg-white p-3 shadow-sm border border-gray-100">
          {/* Product Image Placeholder */}
          <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-lg bg-gray-100">
            {product.imageUrl ? (
              <img src={product.imageUrl} alt={product.name} className="h-full w-full object-cover rounded-lg" />
            ) : (
              <svg className="h-6 w-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
              </svg>
            )}
          </div>

          {/* Product Info */}
          <div className="flex flex-1 flex-col items-start min-w-0">
            <h3 className="truncate text-sm font-medium text-gray-900 w-full">{product.name}</h3>
            {product.brand && (
              <p className="text-xs text-gray-500">{product.brand}</p>
            )}
          </div>

          {/* Price & Actions */}
          <div className="flex flex-col items-end gap-1">
            <div className="flex items-baseline gap-1">
              <span className="text-lg font-bold text-gray-900">
                ${displayPrice.toFixed(2)}
              </span>
              {savings > 0 && (
                <span className="text-xs text-gray-400 line-through">
                  ${product.price.toFixed(2)}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {hasFlyerProof && (
                <button
                  onClick={() => setShowFlyerModal(true)}
                  className="rounded-lg px-2 py-1.5 text-xs font-medium min-h-[32px] bg-blue-50 text-blue-600 hover:bg-blue-100 transition-colors"
                  title="View flyer proof"
                >
                  Flyer
                </button>
              )}
              <button
                onClick={handleToggleList}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium min-h-[32px] transition-colors ${
                  inList
                    ? 'bg-green-100 text-green-700 hover:bg-green-200'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {inList ? '✓ In List' : '+ Add'}
              </button>
            </div>
          </div>
        </div>
        {hasFlyerProof && showFlyerModal && (
          <FlyerProofModal
            isOpen={showFlyerModal}
            onClose={() => setShowFlyerModal(false)}
            flyerUrl={product.flyerProofUrl!}
            productName={product.name}
          />
        )}
      </>
    );
  }

  return (
    <>
      <div className="flex flex-col overflow-hidden rounded-xl bg-white shadow-sm border border-gray-100 transition-shadow hover:shadow-md">
        {/* Savings Badge */}
        {savings > 0 && (
          <div className="bg-green-600 px-3 py-1">
            <span className="text-xs font-bold uppercase tracking-wide text-white">
              💰 Save ${savings.toFixed(2)} at {product.bestStore ?? 'competitor'}
            </span>
          </div>
        )}

        {/* Product Image */}
        <div className="relative h-32 w-full bg-gray-100">
          {product.imageUrl ? (
            <img
              src={product.imageUrl}
              alt={product.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <svg className="h-12 w-12 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
              </svg>
            </div>
          )}
          {/* Flyer Deal Badge */}
          {product.flyerDeal && (
            <div className="absolute top-2 right-2 bg-orange-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
              Flyer Deal
            </div>
          )}
        </div>

        {/* Product Info */}
        <div className="flex flex-1 flex-col p-3">
          <h3 className="font-semibold text-gray-900 leading-tight">{product.name}</h3>
          {product.brand && (
            <p className="mt-0.5 text-sm text-gray-500">{product.brand}</p>
          )}

          {/* Price */}
          <div className="mt-auto pt-3">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-gray-900">
                ${displayPrice.toFixed(2)}
              </span>
              {savings > 0 && (
                <span className="text-sm text-gray-400 line-through">
                  ${product.price.toFixed(2)}
                </span>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="mt-3 flex gap-2">
            {hasFlyerProof && (
              <button
                onClick={() => setShowFlyerModal(true)}
                className="flex items-center justify-center gap-1.5 flex-1 rounded-lg py-2.5 px-4 font-medium min-h-[44px] bg-blue-50 text-blue-600 hover:bg-blue-100 transition-colors"
              >
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
                View Flyer
              </button>
            )}
            <button
              onClick={handleToggleList}
              className={`flex items-center justify-center gap-2 ${hasFlyerProof ? 'flex-1' : 'w-full'} rounded-lg py-2.5 px-4 font-medium min-h-[44px] transition-colors ${
                inList
                  ? 'bg-green-600 text-white hover:bg-green-700'
                  : 'bg-green-50 text-green-700 hover:bg-green-100'
              }`}
            >
              {inList ? (
                <>
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  In List
                </>
              ) : (
                <>
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  Add to List
                </>
              )}
            </button>
          </div>
        </div>
      </div>
      {hasFlyerProof && showFlyerModal && (
        <FlyerProofModal
          isOpen={showFlyerModal}
          onClose={() => setShowFlyerModal(false)}
          flyerUrl={product.flyerProofUrl!}
          productName={product.name}
        />
      )}
    </>
  );
}
