'use client';

import Link from 'next/link';
import { MapPin, ShoppingCart } from 'lucide-react';
import StoreSelector from '@/components/StoreSelector';
import ProductCard from '@/components/ProductCard';
import Navigation from '@/components/Navigation';
import { EmptyState } from '@/components/EmptyState';
import { useStore } from '@/store/useStore';

// Sample featured deals data
const FEATURED_DEALS = [
  {
    id: '1',
    name: "President's Choice Whole Milk 4L",
    brand: "President's Choice",
    price: 6.49,
    salePrice: 4.99,
    isOnSale: true,
    category: 'Dairy',
  },
  {
    id: '2',
    name: "Lay's Ketchup Chips 184g",
    brand: "Lay's",
    price: 3.99,
    salePrice: 2.49,
    isOnSale: true,
    category: 'Snacks',
  },
  {
    id: '3',
    name: "Chicken Breast Boneless Skinless ~1kg",
    brand: "No Name",
    price: 12.99,
    salePrice: 8.99,
    isOnSale: true,
    category: 'Meat',
  },
  {
    id: '4',
    name: "Gala Apples 3lb Bag",
    brand: "Orchard",
    price: 5.99,
    salePrice: 3.99,
    isOnSale: true,
    category: 'Produce',
  },
];

export default function Home() {
  const { recentScans, shoppingList, selectedStore } = useStore();
  const hasStoreSelected = !!selectedStore;

  return (
    <div className="flex min-h-screen flex-col bg-gray-50 pb-20">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white shadow-sm">
        <div className="mx-auto flex h-16 max-w-lg items-center justify-between px-4">
          {/* Logo */}
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-green-600">
              <svg className="h-5 w-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            <span className="text-xl font-bold text-gray-900">Cartly</span>
          </div>

          {/* Store Selector */}
          <StoreSelector />
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {/* Location Prompt - Empty State */}
        {!hasStoreSelected && (
          <section className="mx-auto max-w-lg px-4 py-6">
            <EmptyState
              icon={MapPin}
              title="Set Up Your Location"
              description="Select a store to start comparing prices and find the best deals in your area."
              action={{
                label: 'Select Store',
                onClick: () => {
                  const storeSelectorButton = document.querySelector('[aria-haspopup="listbox"]') as HTMLButtonElement;
                  storeSelectorButton?.click();
                },
              }}
            />
          </section>
        )}

        {/* Hero Section */}
        <section className="mx-auto max-w-lg px-4 py-6">
          <div className="rounded-2xl bg-gradient-to-br from-green-600 to-green-700 p-6 text-white shadow-lg">
            <h1 className="text-2xl font-bold">Compare prices. Save money.</h1>
            <p className="mt-1 text-green-100">
              Scan your cart and find the best deals across nearby stores.
            </p>
            
            {/* Quick Action Buttons */}
            <div className="mt-5 grid grid-cols-2 gap-3">
              <Link
                href="/scan"
                className="flex flex-col items-center justify-center gap-2 rounded-xl bg-white/20 p-4 backdrop-blur-sm transition-colors hover:bg-white/30 min-h-[80px]"
              >
                <svg className="h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2" />
                  <line x1="7" y1="12" x2="17" y2="12" />
                </svg>
                <span className="text-sm font-semibold">Scan Cart</span>
              </Link>
              
              <Link
                href="/products"
                className="flex flex-col items-center justify-center gap-2 rounded-xl bg-white/20 p-4 backdrop-blur-sm transition-colors hover:bg-white/30 min-h-[80px]"
              >
                <svg className="h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 0 0-8 0v4M5 9h14l1 12H4L5 9z" />
                </svg>
                <span className="text-sm font-semibold">Browse Products</span>
              </Link>
            </div>
          </div>
        </section>

        {/* Empty Cart State on Home */}
        {shoppingList.length === 0 && hasStoreSelected && (
          <section className="mx-auto max-w-lg px-4 py-2">
            <EmptyState
              icon={ShoppingCart}
              title="Your cart is empty"
              description="Start adding products from featured deals or scan your cart to find items."
              action={{
                label: 'Scan Cart',
                onClick: () => {},
              }}
            />
          </section>
        )}

        {/* Featured Deals Section */}
        <section className="mx-auto max-w-lg px-4 py-2">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-gray-900">🔥 Featured Deals</h2>
            <Link
              href="/deals"
              className="text-sm font-medium text-green-600 hover:text-green-700"
            >
              See all →
            </Link>
          </div>
          
          <div className="mt-3 grid grid-cols-2 gap-3">
            {FEATURED_DEALS.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>

        {/* Recent Scans Section */}
        {recentScans.length > 0 && (
          <section className="mx-auto max-w-lg px-4 py-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900">📷 Recent Scans</h2>
              <Link
                href="/history"
                className="text-sm font-medium text-green-600 hover:text-green-700"
              >
                View all →
              </Link>
            </div>
            
            <div className="mt-3 space-y-3">
              {recentScans.slice(0, 3).map((scan) => (
                <Link
                  key={scan.id}
                  href={`/scan/${scan.id}`}
                  className="flex items-center gap-3 rounded-xl bg-white p-4 shadow-sm border border-gray-100 transition-shadow hover:shadow-md"
                >
                  {/* Scan Thumbnail */}
                  <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-lg bg-gray-100">
                    <svg className="h-6 w-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                  
                  {/* Scan Info */}
                  <div className="flex flex-1 flex-col">
                    <span className="font-medium text-gray-900">
                      {scan.itemCount} items scanned
                    </span>
                    <span className="text-sm text-gray-500">
                      {new Date(scan.createdAt).toLocaleDateString('en-CA', {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  
                  {/* Savings Badge */}
                  {scan.savings > 0 && (
                    <div className="rounded-full bg-green-100 px-3 py-1">
                      <span className="text-sm font-semibold text-green-700">
                        Save ${scan.savings.toFixed(2)}
                      </span>
                    </div>
                  )}
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Shopping List Preview */}
        {shoppingList.length > 0 && (
          <section className="mx-auto max-w-lg px-4 py-2">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900">🛒 Your List</h2>
              <Link
                href="/list"
                className="text-sm font-medium text-green-600 hover:text-green-700"
              >
                {shoppingList.length} items →
              </Link>
            </div>
            
            <div className="mt-3 space-y-2">
              {shoppingList.slice(0, 3).map((product) => (
                <ProductCard key={product.id} product={product} compact />
              ))}
              {shoppingList.length > 3 && (
                <Link
                  href="/list"
                  className="flex items-center justify-center rounded-lg border-2 border-dashed border-gray-300 p-3 text-sm font-medium text-gray-500 hover:border-green-400 hover:text-green-600 min-h-[44px]"
                >
                  + {shoppingList.length - 3} more items
                </Link>
              )}
            </div>
          </section>
        )}
      </main>

      {/* Bottom Navigation */}
      <Navigation />
    </div>
  );
}
