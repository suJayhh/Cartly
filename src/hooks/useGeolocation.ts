'use client';

import { useState, useCallback, useEffect } from 'react';

interface GeolocationState {
  latitude: number | null;
  longitude: number | null;
  postalCode: string | null;
  isLoading: boolean;
  error: string | null;
}

// Canadian postal code regex
const CANADA_POSTAL_REGEX = /^[A-Za-z]\d[A-Za-z][ -]?\d[A-Za-z]\d$/;

export function useGeolocation(options?: PositionOptions) {
  const [state, setState] = useState<GeolocationState>({
    latitude: null,
    longitude: null,
    postalCode: null,
    isLoading: false,
    error: null,
  });

  const getLocation = useCallback(async () => {
    if (!navigator.geolocation) {
      setState((prev) => ({
        ...prev,
        error: 'Geolocation is not supported by your browser',
        isLoading: false,
      }));
      return;
    }

    setState((prev) => ({ ...prev, isLoading: true, error: null }));

    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 300000, // 5 minutes cache
          ...options,
        });
      });

      const { latitude, longitude } = position.coords;

      // Try to get postal code from reverse geocoding
      let postalCode: string | null = null;
      
      try {
        const response = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&countrycodes=ca`
        );
        
        if (response.ok) {
          const data = await response.json();
          // Extract Canadian postal code from address
          const postcode = data.address?.postcode;
          if (postcode && CANADA_POSTAL_REGEX.test(postcode)) {
            postalCode = postcode.toUpperCase().replace(/ /g, '');
          }
        }
      } catch {
        // Geocoding failed, continue without postal code
        console.warn('[Geolocation] Reverse geocoding failed');
      }

      setState({
        latitude,
        longitude,
        postalCode,
        isLoading: false,
        error: null,
      });
    } catch (error) {
      let errorMessage = 'Failed to get location';
      
      if (error instanceof GeolocationPositionError) {
        switch (error.code) {
          case error.PERMISSION_DENIED:
            errorMessage = 'Location access denied. Please enable location in browser settings.';
            break;
          case error.POSITION_UNAVAILABLE:
            errorMessage = 'Location information unavailable';
            break;
          case error.TIMEOUT:
            errorMessage = 'Location request timed out';
            break;
        }
      }

      setState((prev) => ({
        ...prev,
        isLoading: false,
        error: errorMessage,
      }));
    }
  }, [options]);

  // Clear error
  const clearError = useCallback(() => {
    setState((prev) => ({ ...prev, error: null }));
  }, []);

  return {
    ...state,
    getLocation,
    clearError,
  };
}
