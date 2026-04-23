'use client';

import { useState, useRef, useCallback } from 'react';
import Link from 'next/link';
import { Camera, SearchX } from 'lucide-react';
import Navigation from '@/components/Navigation';
import { EmptyState } from '@/components/EmptyState';
import CameraCapture from '@/components/CameraCapture';
import { useStore } from '@/store/useStore';

export default function ScanPage() {
  const [isScanning, setIsScanning] = useState(false);
  const [scanResult, setScanResult] = useState<{
    items: number;
    savings: number;
  } | null>(null);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [showCamera, setShowCamera] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { addScan } = useStore();

  const handleScan = async (imageFile: File) => {
    setIsScanning(true);
    setSelectedImage(URL.createObjectURL(imageFile));

    // Simulate scanning delay
    await new Promise((resolve) => setTimeout(resolve, 2000));

    // Mock scan result
    const mockItems = Math.floor(Math.random() * 8) + 3;
    const mockSavings = Math.random() * 15 + 5;

    setScanResult({
      items: mockItems,
      savings: mockSavings,
    });

    addScan({
      imageUrl: selectedImage || '/placeholder-scan.jpg',
      itemCount: mockItems,
      savings: mockSavings,
    });

    setIsScanning(false);
  };

  // Handle camera capture
  const handleCameraCapture = useCallback((imageData: string) => {
    setSelectedImage(imageData);
    setShowCamera(false);
    
    // Convert base64 to File-like blob for processing
    fetch(imageData)
      .then(res => res.blob())
      .then(blob => {
        const file = new File([blob], 'capture.jpg', { type: 'image/jpeg' });
        handleScan(file);
      });
  }, []);

  // Handle image analysis (for API integration)
  const handleImageAnalyze = useCallback(async (imageBlob: Blob) => {
    // This will be called when the user confirms the photo
    // In Phase 3, this will call the Gemini API for item detection
    console.log('Image ready for analysis:', imageBlob.size, 'bytes');
  }, []);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleScan(file);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file && (file.type === 'image/jpeg' || file.type === 'image/png')) {
      handleScan(file);
    }
  };

  const resetScan = () => {
    setScanResult(null);
    setSelectedImage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const openCamera = () => {
    setShowCamera(true);
  };

  const closeCamera = () => {
    setShowCamera(false);
  };

  return (
    <div className="flex min-h-screen flex-col bg-gray-50 pb-20">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white shadow-sm">
        <div className="mx-auto flex h-16 max-w-lg items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-green-600">
              <svg className="h-5 w-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            <span className="text-xl font-bold text-gray-900">Cartly</span>
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex flex-1 flex-col items-center justify-center px-4 py-6">
        <input
          type="file"
          ref={fileInputRef}
          accept="image/jpeg,image/png"
          onChange={handleFileSelect}
          className="hidden"
        />

        {/* Full-screen Camera Capture */}
        {showCamera && (
          <CameraCapture
            onCapture={handleCameraCapture}
            onClose={closeCamera}
            onAnalyze={handleImageAnalyze}
          />
        )}

        {scanResult ? (
          /* Scan Results */
          <div className="w-full max-w-lg">
            <div className="rounded-2xl bg-white p-6 shadow-lg">
              <div className="text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
                  <svg className="h-8 w-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <h2 className="mt-4 text-xl font-bold text-gray-900">Scan Complete!</h2>
                <p className="mt-1 text-sm text-gray-500">We found these items in your cart</p>
              </div>

              {/* Results Summary */}
              <div className="mt-6 grid grid-cols-2 gap-4">
                <div className="rounded-xl bg-gray-50 p-4 text-center">
                  <p className="text-3xl font-bold text-gray-900">{scanResult.items}</p>
                  <p className="text-sm text-gray-500">Items detected</p>
                </div>
                <div className="rounded-xl bg-green-50 p-4 text-center">
                  <p className="text-3xl font-bold text-green-600">
                    ${scanResult.savings.toFixed(2)}
                  </p>
                  <p className="text-sm text-green-600">Potential savings</p>
                </div>
              </div>

              {/* Savings Breakdown */}
              <div className="mt-6 rounded-xl border border-gray-200 p-4">
                <h3 className="font-semibold text-gray-900">Price Comparison</h3>
                <p className="mt-2 text-sm text-gray-500">
                  Based on your current store, you could save{' '}
                  <span className="font-bold text-green-600">
                    ${scanResult.savings.toFixed(2)}
                  </span>{' '}
                  by shopping at a competitor.
                </p>
              </div>

              {/* Actions */}
              <div className="mt-6 space-y-3">
                <Link
                  href="/list"
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 py-4 font-semibold text-white min-h-[48px] hover:bg-green-700 transition-colors"
                >
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                  </svg>
                  View Full List
                </Link>
                <button
                  onClick={resetScan}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-gray-300 py-4 font-medium text-gray-700 min-h-[48px] hover:bg-gray-50 transition-colors"
                >
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                  Scan Another Cart
                </button>
              </div>
            </div>
          </div>
        ) : isScanning ? (
          /* Scanning Animation */
          <div className="flex flex-col items-center">
            {selectedImage && (
              <div className="mb-6 overflow-hidden rounded-2xl">
                <img
                  src={selectedImage}
                  alt="Scanning"
                  className="h-48 w-auto object-cover"
                />
              </div>
            )}
            <div className="flex flex-col items-center">
              <div className="relative">
                <div className="h-16 w-16 animate-spin rounded-full border-4 border-gray-200 border-t-green-600" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <svg className="h-8 w-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2" />
                  </svg>
                </div>
              </div>
              <p className="mt-4 text-lg font-semibold text-gray-900">Analyzing your cart...</p>
              <p className="mt-1 text-sm text-gray-500">This may take a few seconds</p>
            </div>
          </div>
        ) : (scanResult as unknown as {items: number; savings: number})?.items === 0 ? (
          /* No Items Detected Empty State */
          <div className="w-full max-w-lg animate-fadeIn">
            <EmptyState
              icon={SearchX}
              title="No Items Detected"
              description="We couldn't find any items in your image. Try adjusting the lighting or angle."
              action={{
                label: 'Try Again',
                onClick: resetScan,
              }}
            />
            <div className="mt-8 rounded-xl bg-white p-4 shadow-sm border border-gray-100">
              <h3 className="font-semibold text-gray-900">Tips for best results:</h3>
              <ul className="mt-2 space-y-2 text-sm text-gray-600">
                <li className="flex items-start gap-2">
                  <svg className="mt-0.5 h-5 w-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Ensure good lighting on your cart items
                </li>
                <li className="flex items-start gap-2">
                  <svg className="mt-0.5 h-5 w-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Capture a top-down or angled view
                </li>
              </ul>
            </div>
          </div>
        ) : (
          /* Scan Options - Pre-camera permission empty state */
          <div className="w-full max-w-lg">
            <EmptyState
              icon={Camera}
              title="Scan Your Receipt"
              description="Take a photo of your grocery cart and we'll find the best prices for you."
              action={{
                label: 'Start Scanning',
                onClick: () => fileInputRef.current?.click(),
              }}
            />

            {/* Additional Scan Options */}
            <div
              className="mt-8 rounded-2xl border-2 border-dashed border-gray-300 bg-gray-50 p-8 text-center transition-colors hover:border-green-400 hover:bg-green-50 cursor-pointer animate-fadeIn"
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleDrop}
            >
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-gray-100">
                <svg className="h-8 w-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <p className="mt-4 font-semibold text-gray-900">Upload or drag & drop</p>
              <p className="mt-1 text-sm text-gray-500">JPG or PNG (max 10MB)</p>
            </div>

            <div className="mt-4 flex items-center gap-4 px-4">
              <div className="flex-1 h-px bg-gray-200" />
              <span className="text-sm text-gray-400">or</span>
              <div className="flex-1 h-px bg-gray-200" />
            </div>

            {/* Camera Button */}
            <button
              onClick={openCamera}
              className="mt-4 flex w-full items-center justify-center gap-3 rounded-xl bg-green-600 py-4 font-semibold text-white min-h-[56px] hover:bg-green-700 transition-colors"
            >
              <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              Take Photo
            </button>

            {/* Tips */}
            <div className="mt-8 rounded-xl bg-white p-4 shadow-sm border border-gray-100">
              <h3 className="font-semibold text-gray-900">Tips for best results:</h3>
              <ul className="mt-2 space-y-2 text-sm text-gray-600">
                <li className="flex items-start gap-2">
                  <svg className="mt-0.5 h-5 w-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Ensure good lighting on your cart items
                </li>
                <li className="flex items-start gap-2">
                  <svg className="mt-0.5 h-5 w-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Capture a top-down or angled view
                </li>
                <li className="flex items-start gap-2">
                  <svg className="mt-0.5 h-5 w-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Include price tags when visible
                </li>
              </ul>
            </div>
          </div>
        )}
      </main>

      {/* Bottom Navigation */}
      <Navigation />
    </div>
  );
}
