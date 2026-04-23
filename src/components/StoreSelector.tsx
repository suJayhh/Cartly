'use client';

import { useState, useEffect } from 'react';
import { useStore, AVAILABLE_STORES, type StoreSelection } from '@/store/useStore';
import { useGeolocation } from '@/hooks/useGeolocation';

interface NearbyStore {
  id: string;
  name: string;
  chainBrand: string;
  address?: string;
  postalCode?: string;
  distance: number;
}

const LOGO_COLORS: Record<string, string> = {
  walmart: '#0071CE',
  'no frills': '#00A651',
  loblaws: '#E31837',
  'no-frills': '#00A651',
  default: '#6B7280',
};

function getStoreColor(chainBrand: string): string {
  const key = chainBrand.toLowerCase().replace('-', ' ');
  return LOGO_COLORS[key] || LOGO_COLORS.default;
}

export default function StoreSelector() {
  const [isOpen, setIsOpen] = useState(false);
  const [showPostalInput, setShowPostalInput] = useState(false);
  const [nearbyStores, setNearbyStores] = useState<NearbyStore[]>([]);
  const [isLoadingNearby, setIsLoadingNearby] = useState(false);
  const { selectedStore, setSelectedStore, postalCode, setPostalCode } = useStore();
  const { latitude, longitude, getLocation, error: geoError } = useGeolocation();

  // Fetch nearby stores when we have location
  useEffect(() => {
    if (latitude && longitude) {
      setIsLoadingNearby(true);
      fetch(`/api/stores?lat=${latitude}&lon=${longitude}&radius=10`)
        .then((res) => res.json())
        .then((data) => {
          if (data.stores && data.stores.length > 0) {
            setNearbyStores(data.stores);
          }
        })
        .catch(console.error)
        .finally(() => setIsLoadingNearby(false));
    }
  }, [latitude, longitude]);

  const handleStoreSelect = (store: StoreSelection) => {
    setSelectedStore(store);
    setIsOpen(false);
  };

  const handleNearbySelect = (store: NearbyStore) => {
    setSelectedStore({
      id: store.id,
      name: store.name,
      chain: store.chainBrand,
      logoColor: getStoreColor(store.chainBrand),
    });
    setIsOpen(false);
  };

  const handleFindNearby = () => {
    getLocation();
  };

  const handlePostalCodeSubmit = () => {
    setShowPostalInput(false);
  };

  // Merge static stores with nearby stores, removing duplicates
  const nearbyIds = new Set(nearbyStores.map((s) => s.id));
  const allStores = [
    ...AVAILABLE_STORES.map((s) => ({ ...s, distance: 0, isStatic: true })),
    ...nearbyStores
      .filter((s) => !nearbyIds.has(s.id) && !AVAILABLE_STORES.some((a) => a.id === s.id))
      .map((s) => ({ ...s, isStatic: false })),
  ];

  return (
    <div className="relative">
      {/* Current Store Display / Trigger */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 rounded-lg bg-gray-100 px-3 py-2 min-h-[44px] transition-colors hover:bg-gray-200"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
      >
        {/* Store Logo Badge */}
        <div
          className="flex h-8 w-8 items-center justify-center rounded-md text-white font-bold text-sm"
          style={{ backgroundColor: selectedStore?.logoColor || '#0071CE' }}
        >
          {selectedStore?.name.charAt(0) || 'W'}
        </div>
        
        {/* Store Name */}
        <div className="flex flex-col items-start">
          <span className="text-xs text-gray-500">Shopping at</span>
          <span className="font-semibold text-gray-900">
            {selectedStore?.name || 'Select Store'}
          </span>
        </div>

        {/* Chevron */}
        <svg
          className={`ml-1 h-4 w-4 text-gray-500 transition-transform ${isOpen ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Dropdown Modal */}
      {isOpen && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 z-40 bg-black/40"
            onClick={() => setIsOpen(false)}
          />
          
          {/* Modal */}
          <div className="absolute left-0 top-full mt-2 z-50 w-80 rounded-xl bg-white shadow-xl border border-gray-200 overflow-hidden max-h-[70vh] flex flex-col">
            <div className="p-3 border-b border-gray-100 shrink-0">
              <h3 className="font-semibold text-gray-900">Select Your Store</h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Choose the store where you&apos;re shopping
              </p>
            </div>

            {/* Store Options - Scrollable */}
            <div className="overflow-y-auto flex-1 p-2">
              {/* Static Stores Section */}
              <div className="mb-2">
                <p className="px-2 py-1 text-xs font-medium text-gray-500 uppercase tracking-wide">
                  Popular Stores
                </p>
                <ul role="listbox">
                  {AVAILABLE_STORES.map((store) => (
                    <li key={store.id}>
                      <button
                        onClick={() => handleStoreSelect(store)}
                        className={`flex w-full items-center gap-3 rounded-lg p-3 min-h-[48px] transition-colors ${
                          selectedStore?.id === store.id
                            ? 'bg-green-50 border border-green-200'
                            : 'hover:bg-gray-50'
                        }`}
                        role="option"
                        aria-selected={selectedStore?.id === store.id}
                      >
                        {/* Store Logo */}
                        <div
                          className="flex h-10 w-10 items-center justify-center rounded-lg text-white font-bold"
                          style={{ backgroundColor: store.logoColor }}
                        >
                          {store.name.charAt(0)}
                        </div>
                        
                        {/* Store Info */}
                        <div className="flex flex-col items-start flex-1">
                          <span className="font-medium text-gray-900">{store.name}</span>
                          <span className="text-xs text-gray-500 capitalize">
                            {store.chain.replace('-', ' ')}
                          </span>
                        </div>

                        {/* Selected Indicator */}
                        {selectedStore?.id === store.id && (
                          <svg className="h-5 w-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Nearby Stores Section */}
              {nearbyStores.length > 0 && (
                <div className="mb-2">
                  <p className="px-2 py-1 text-xs font-medium text-gray-500 uppercase tracking-wide">
                    Nearby Stores ({nearbyStores.length} within 10km)
                  </p>
                  <ul role="listbox">
                    {nearbyStores.map((store) => (
                      <li key={store.id}>
                        <button
                          onClick={() => handleNearbySelect(store)}
                          className={`flex w-full items-center gap-3 rounded-lg p-3 min-h-[48px] transition-colors hover:bg-gray-50`}
                          role="option"
                        >
                          {/* Location Pin Icon */}
                          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gray-100">
                            <svg className="h-5 w-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                            </svg>
                          </div>
                          
                          {/* Store Info */}
                          <div className="flex flex-col items-start flex-1">
                            <span className="font-medium text-gray-900">{store.name}</span>
                            <span className="text-xs text-gray-500">
                              {store.chainBrand} • {store.distance.toFixed(1)} km away
                            </span>
                          </div>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Find Nearby Button */}
            <div className="border-t border-gray-100 p-3 shrink-0">
              {showPostalInput ? (
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Enter postal code"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm min-h-[44px] focus:border-green-500 focus:outline-none focus:ring-2 focus:ring-green-500/20"
                    maxLength={7}
                  />
                  <button
                    onClick={handlePostalCodeSubmit}
                    className="rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white min-h-[44px] min-w-[80px] hover:bg-green-700 transition-colors"
                  >
                    Find
                  </button>
                </div>
              ) : (
                <button
                  onClick={handleFindNearby}
                  disabled={isLoadingNearby}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border-2 border-dashed border-gray-300 bg-gray-50 px-4 py-3 text-sm font-medium text-gray-700 min-h-[44px] hover:border-green-400 hover:bg-green-50 transition-colors disabled:opacity-50"
                >
                  {isLoadingNearby ? (
                    <>
                      <svg className="h-5 w-5 animate-spin" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.216A8 8 0 0112 20v-4.586a8 8 0 01-6-4.216V12h4z" />
                      </svg>
                      Finding stores...
                    </>
                  ) : geoError ? (
                    <>
                      <svg className="h-5 w-5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                      </svg>
                      Enable Location
                    </>
                  ) : (
                    <>
                      <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                      Find Nearby Stores
                    </>
                  )}
                </button>
              )}
              {geoError && (
                <p className="mt-2 text-xs text-red-500 text-center">{geoError}</p>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
