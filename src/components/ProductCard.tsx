'use client';

import { useStore, type ShoppingListItem } from '@/store/useStore';

interface ProductCardProps {
  product: ShoppingListItem;
  showCompare?: boolean;
  compact?: boolean;
}

export default function ProductCard({ product, showCompare = false, compact = false }: ProductCardProps) {
  const { addToList, removeFromList, isInList } = useStore();
  const inList = isInList(product.id);

  const handleToggleList = () => {
    if (inList) {
      removeFromList(product.id);
    } else {
      addToList(product);
    }
  };

  const displayPrice = product.isOnSale && product.salePrice 
    ? product.salePrice 
    : product.price;

  const savings = product.isOnSale && product.salePrice
    ? product.price - product.salePrice
    : 0;

  if (compact) {
    return (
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
          {product.isOnSale && (
            <span className="mb-1 rounded bg-red-100 px-1.5 py-0.5 text-xs font-medium text-red-600">
              SALE
            </span>
          )}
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
            {product.isOnSale && (
              <span className="text-xs text-gray-400 line-through">
                ${product.price.toFixed(2)}
              </span>
            )}
          </div>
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
    );
  }

  return (
    <div className="flex flex-col overflow-hidden rounded-xl bg-white shadow-sm border border-gray-100 transition-shadow hover:shadow-md">
      {/* Sale Badge */}
      {product.isOnSale && (
        <div className="bg-red-500 px-3 py-1">
          <span className="text-xs font-bold uppercase tracking-wide text-white">
            🔥 On Sale — Save ${savings.toFixed(2)}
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

        {/* Category Badge */}
        {product.category && (
          <span className="absolute right-2 top-2 rounded-full bg-white/90 px-2 py-0.5 text-xs font-medium text-gray-700">
            {product.category}
          </span>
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
            {product.isOnSale && (
              <span className="text-sm text-gray-400 line-through">
                ${product.price.toFixed(2)}
              </span>
            )}
          </div>
        </div>

        {/* Add to List Button */}
        <button
          onClick={handleToggleList}
          className={`mt-3 flex w-full items-center justify-center gap-2 rounded-lg py-2.5 px-4 font-medium min-h-[44px] transition-colors ${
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

        {/* Price Comparison (if enabled) */}
        {showCompare && product.storePrices && product.storePrices.length > 1 && (
          <div className="mt-3 pt-3 border-t border-gray-100">
            <p className="text-xs text-gray-500 mb-2">Price at other stores:</p>
            <div className="flex flex-wrap gap-1">
              {product.storePrices.map((sp: { storeId: string; storeName: string; price: number }) => (
                <span
                  key={sp.storeId}
                  className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                    sp.price < displayPrice
                      ? 'bg-green-100 text-green-700'
                      : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {sp.storeName}: ${sp.price.toFixed(2)}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
