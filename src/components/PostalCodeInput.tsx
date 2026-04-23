'use client';

import { useState, useCallback } from 'react';
import { isValidPostalCode, formatPostalCode, detectLocation } from '../lib/location';
import { useStore } from '../lib/store/useStore';

interface PostalCodeInputProps {
  onLocationDetected?: (location: { lat: number; lng: number }) => void;
}

export default function PostalCodeInput({ onLocationDetected }: PostalCodeInputProps) {
  const [postalCode, setPostalCode] = useState('');
  const [isDetectingLocation, setIsDetectingLocation] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const setLocation = useStore((state) => state.setLocation);
  const setPostalCodeAction = useStore((state) => state.setPostalCode);
  
  const isValid = postalCode.length >= 6 && isValidPostalCode(postalCode);
  const formattedCode = postalCode.length >= 6 ? formatPostalCode(postalCode) : postalCode;
  
  const handlePostalCodeChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.toUpperCase().replace(/[^A-Za-z0-9 ]/g, '');
    setPostalCode(value.slice(0, 7)); // M1B 4S9 max length
    setError(null);
  }, []);
  
  const handlePostalCodeSubmit = useCallback(() => {
    if (isValidPostalCode(postalCode)) {
      setPostalCodeAction(formattedCode);
      setError(null);
    } else {
      setError('Please enter a valid Canadian postal code');
    }
  }, [postalCode, formattedCode, setPostalCodeAction]);
  
  const handleDetectLocation = useCallback(async () => {
    setIsDetectingLocation(true);
    setError(null);
    
    try {
      const location = await detectLocation();
      
      if (location) {
        setLocation(location);
        onLocationDetected?.(location);
      } else {
        setError('Could not detect location. Please check your browser permissions or enter your postal code manually.');
      }
    } catch {
      setError('Location access denied. Please enter your postal code manually.');
    } finally {
      setIsDetectingLocation(false);
    }
  }, [setLocation, onLocationDetected]);
  
  return (
    <div className="space-y-3">
      <label htmlFor="postal-code" className="block text-sm font-medium text-gray-700">
        Postal Code
      </label>
      
      <div className="flex gap-2">
        <div className="relative flex-1">
          <input
            id="postal-code"
            type="text"
            value={formattedCode}
            onChange={handlePostalCodeChange}
            placeholder="M1B 4S9"
            maxLength={7}
            className={`
              w-full px-3 py-2 pr-10 border rounded-lg text-lg tracking-wide font-mono
              ${isValid 
                ? 'border-green-500 bg-green-50 focus:ring-green-500' 
                : postalCode.length >= 6 
                  ? 'border-red-300 bg-red-50 focus:ring-red-500' 
                  : 'border-gray-300 focus:ring-blue-500'
              }
              focus:outline-none focus:ring-2 focus:border-transparent
              transition-colors duration-200
            `}
          />
          
          {isValid && (
            <div className="absolute inset-y-0 right-0 flex items-center pr-3">
              <svg 
                className="w-5 h-5 text-green-500" 
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
              >
                <path 
                  strokeLinecap="round" 
                  strokeLinejoin="round" 
                  strokeWidth={2} 
                  d="M5 13l4 4L19 7" 
                />
              </svg>
            </div>
          )}
        </div>
        
        <button
          type="button"
          onClick={handlePostalCodeSubmit}
          disabled={!isValid || !postalCode}
          className={`
            px-4 py-2 rounded-lg font-medium
            ${isValid && postalCode
              ? 'bg-blue-600 text-white hover:bg-blue-700 active:bg-blue-800'
              : 'bg-gray-200 text-gray-400 cursor-not-allowed'
            }
            transition-colors duration-200
          `}
        >
          Set
        </button>
      </div>
      
      {error && (
        <p className="text-sm text-red-600 flex items-start gap-1">
          <svg className="w-4 h-4 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
          {error}
        </p>
      )}
      
      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-gray-200" />
        </div>
        <div className="relative flex justify-center text-sm">
          <span className="px-2 bg-white text-gray-500">or</span>
        </div>
      </div>
      
      <button
        type="button"
        onClick={handleDetectLocation}
        disabled={isDetectingLocation}
        className={`
          w-full flex items-center justify-center gap-2 px-4 py-3 
          border-2 border-dashed rounded-lg font-medium
          ${isDetectingLocation 
            ? 'border-blue-300 bg-blue-50 text-blue-400' 
            : 'border-gray-300 hover:border-blue-500 hover:bg-blue-50 text-gray-600 hover:text-blue-600'
          }
          transition-all duration-200
        `}
      >
        {isDetectingLocation ? (
          <>
            <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.657A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
            Detecting Location...
          </>
        ) : (
          <>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            Detect My Location
          </>
        )}
      </button>
      
      <p className="text-xs text-gray-500 text-center">
        We use your location to find the nearest stores with price matching
      </p>
    </div>
  );
}
