'use client';
import { useState, useRef, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Navigation from '@/components/Navigation';
import { ScanningLoader } from '@/components/ScanningLoader';
import { useStore } from '@/store/useStore';
import type { ShoppingListItem, UnmatchedItem } from '@/lib/types';

/**
 * Response shape from /api/scan/analyze-image
 */
interface ServerAnalyzeResult {
  items: {
    ocrText: string;
    brand?: string;
    size?: string;
    category?: string;
    match: {
      matched: boolean;
      productId?: string;
      productName?: string;
      brand?: string | null;
      confidence: number;
      strategy: string;
      bestPrice?: number | null;
      bestStore?: string | null;
      savings?: number | null;
    };
    priceComparison?: {
      storeId: string;
      storeName: string;
      storeSlug?: string;
      storeLogoUrl?: string | null;
      price: number;
      unitPrice?: number | null;
      unitSize?: string | null;
      rawName?: string | null;
      flyerProofUrl?: string | null;
      validUntil?: string | null;
      isFlyerDeal: boolean;
      isBestPrice: boolean;
    } | null;
    savings?: {
      homeStorePrice: number;
      bestPrice: number;
      bestPriceStore: string;
      amount: number;
      percentage: number;
      isFlyerDeal: boolean;
    } | null;
  }[];
  summary: {
    totalDetected: number;
    matchedCount: number;
    unmatchedCount: number;
    averageMatchConfidence: number;
  };
  cartSummary?: {
    totalHomeStoreCost: number;
    totalBestCost: number;
    totalSavings: number;
    totalSavingsPercentage: number;
    topSavingsItems: unknown[];
  };
  warnings?: string[];
  error?: string;
}

export default function ScanPage() {
  const router = useRouter();
  const { selectedStore, addScan, addToList, addUnmatchedItem } = useStore();

  const [isClient, setIsClient] = useState(false);
  const [cameraState, setCameraState] = useState<'idle' | 'starting' | 'active' | 'analyzing' | 'error'>('idle');
  const [cameraErrorReason, setCameraErrorReason] = useState<'denied' | 'notfound' | 'unknown' | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);

  // Debug state
  const [scanDebug, setScanDebug] = useState<{
    success: boolean;
    matchedCount: number;
    totalDetected: number;
    unmatchedCount: number;
    totalSavings: number;
    warnings: string[];
    error: string | null;
    items: { name: string; matched: boolean; productName?: string; confidence: number }[];
  } | null>(null);

  // Auto-dismiss timer
  const autoDismissRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setIsClient(true);
    startCamera();
    return () => {
      stopCamera();
      if (autoDismissRef.current) clearTimeout(autoDismissRef.current);
    };
  }, []);

  const startCamera = async () => {
    setCameraState('starting');
    setCameraErrorReason(null);
    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
      const constraints = {
        video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: false,
      };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraState('active');
    } catch (err: unknown) {
      console.error('Camera error:', err);
      stopCamera();
      if (err instanceof DOMException) {
        if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
          setCameraErrorReason('denied');
        } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
          setCameraErrorReason('notfound');
        } else {
          setCameraErrorReason('unknown');
        }
      } else {
        setCameraErrorReason('unknown');
      }
      setCameraState('error');
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  };

  const captureAndAnalyze = useCallback(async () => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');
    if (!context) return;

    const maxWidth = 800;
    const maxHeight = 800;
    let width = video.videoWidth;
    let height = video.videoHeight;

    if (width > maxWidth || height > maxHeight) {
      if (width > height) {
        height = Math.round((height * maxWidth) / width);
        width = maxWidth;
      } else {
        width = Math.round((width * maxHeight) / height);
        height = maxHeight;
      }
    }

    canvas.width = width;
    canvas.height = height;
    context.drawImage(video, 0, 0, width, height);

    const imageData = canvas.toDataURL('image/jpeg', 0.7);
    setCapturedImage(imageData);
    stopCamera();

    await processImage(imageData);
  }, []);

  /**
   * Send image to server API for E2E pipeline: Gemini OCR + product matching + price comparison.
   */
  const processImage = useCallback(async (dataUri: string) => {
    setCameraState('analyzing');
    setScanDebug(null);

    try {
      const response = await fetch('/api/scan/analyze-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          image: dataUri,
          homeStoreId: selectedStore?.id ?? undefined,
        }),
      });

      const result: ServerAnalyzeResult = await response.json();

      if (!response.ok) {
        console.error('[scan] Server error:', result.error || result);
        setScanDebug({
          success: false,
          matchedCount: 0,
          totalDetected: 0,
          unmatchedCount: 0,
          totalSavings: 0,
          warnings: Array.isArray(result.warnings) ? result.warnings : [],
          error: result.error || `Server returned ${response.status}`,
          items: [],
        });
        return;
      }

      // Map server response to ShoppingListItem and add each matched item
      let totalSavings = 0;

      for (const item of result.items) {
        if (item.match.matched && item.match.productId) {
          // Determine price info
          const priceFromComparison = item.priceComparison?.price ?? item.match.bestPrice ?? 0;
          const savingsFromServer = item.savings?.amount ?? item.match.savings ?? 0;

          const listItem: ShoppingListItem = {
            id: item.match.productId,
            name: item.match.productName || item.ocrText,
            brand: item.brand || item.match.brand || null,
            price: priceFromComparison,
            quantity: 1,
            checked: false,
            bestPrice: item.match.bestPrice ?? null,
            bestStore: item.match.bestStore ?? null,
            savings: savingsFromServer,
            flyerProofUrl: item.priceComparison?.flyerProofUrl ?? null,
            flyerDeal: item.priceComparison?.isFlyerDeal ?? false,
            isBestPrice: item.priceComparison?.isBestPrice ?? false,
          };
          addToList(listItem);
          totalSavings += savingsFromServer;
        } else {
          // Track unmatched items
          const unmatchedItem: UnmatchedItem = {
            id: `unmatched-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            originalName: item.ocrText,
            addedAt: new Date(),
          };
          addUnmatchedItem(unmatchedItem);
        }
      }

      // Use cart-level savings if available from server
      const finalSavings = result.cartSummary?.totalSavings ?? totalSavings;

      // Record scan in history
      addScan({
        itemCount: result.summary.matchedCount,
        savings: finalSavings,
      });

      // Populate debug info for user visibility
      setScanDebug({
        success: result.summary.matchedCount > 0,
        matchedCount: result.summary.matchedCount,
        totalDetected: result.summary.totalDetected,
        unmatchedCount: result.summary.unmatchedCount,
        totalSavings: finalSavings,
        warnings: Array.isArray(result.warnings) ? result.warnings : [],
        error: null,
        items: result.items.map((i) => ({
          name: i.ocrText,
          matched: i.match.matched,
          productName: i.match.productName || undefined,
          confidence: i.match.confidence,
        })),
      });
    } catch (error) {
      console.error('[scan] Pipeline error:', error);
      setScanDebug({
        success: false,
        matchedCount: 0,
        totalDetected: 0,
        unmatchedCount: 0,
        totalSavings: 0,
        warnings: [],
        error: String(error),
        items: [],
      });
      setCapturedImage(null);
    }
  }, [selectedStore, addScan, addToList, addUnmatchedItem]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = async (event) => {
        const dataUri = event.target?.result as string;
        if (dataUri) {
          setCapturedImage(dataUri);
          stopCamera();
          await processImage(dataUri);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDismissDebug = () => {
    if (autoDismissRef.current) clearTimeout(autoDismissRef.current);
    setScanDebug(null);
  };

  const handleContinueToList = () => {
    handleDismissDebug();
    router.push('/list');
  };

  const handleTryAgain = () => {
    handleDismissDebug();
    setCapturedImage(null);
    startCamera();
  };

  // Auto-dismiss after 8 seconds if successful
  useEffect(() => {
    if (scanDebug && scanDebug.success) {
      autoDismissRef.current = setTimeout(() => {
        router.push('/list');
      }, 8000);
    }
    return () => {
      if (autoDismissRef.current) clearTimeout(autoDismissRef.current);
    };
  }, [scanDebug, router]);

  if (!isClient) return null;

  return (
    <div className="bg-black text-white font-['Inter'] h-screen overflow-hidden flex flex-col">
      <canvas ref={canvasRef} className="hidden" />
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileUpload}
        accept="image/*"
        className="hidden"
      />

      <main className="relative flex-1 w-full bg-black overflow-hidden">
        <div className="absolute inset-0 z-0">
          {capturedImage ? (
            <img src={capturedImage} alt="Captured" className="h-full w-full object-cover" />
          ) : (
            <video
              ref={videoRef}
              className="h-full w-full object-cover"
              playsInline
              muted
              autoPlay
            />
          )}
        </div>

        {/* Status Indicator */}
        <div className="absolute top-12 left-6 z-20">
          <div className="bg-black/40 backdrop-blur-md px-4 py-2 rounded-full border border-white/10 flex items-center gap-3">
            <div className={`w-2 h-2 rounded-full ${cameraState === 'analyzing' ? 'bg-blue-500' : 'bg-[#065f18]'} animate-pulse shadow-[0_0_8px_rgba(134,216,129,0.8)]`}></div>
            <div className="flex flex-col">
              <p className="text-[10px] uppercase font-bold text-[#a3f69c] leading-none mb-0.5 tracking-wider">
                {cameraState === 'analyzing' ? 'Analyzing' : 'Scanning Live'}
              </p>
              <span className="text-xs font-medium text-white/90">
                {cameraState === 'analyzing' ? 'Processing image...' : 'Detecting items...'}
              </span>
            </div>
          </div>
        </div>

        {/* Upload Button */}
        <div className="absolute top-12 right-6 z-20">
          <button
            onClick={() => fileInputRef.current?.click()}
            className="bg-black/40 backdrop-blur-md p-2.5 rounded-full border border-white/10 text-white/80 hover:text-white transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg>
          </button>
        </div>

        {/* Scanning Overlay */}
        {cameraState === 'active' && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center pointer-events-none">
            <div className="px-6 py-3 rounded-full bg-black/30 backdrop-blur-sm border border-white/10">
              <p className="text-white font-medium text-sm md:text-base tracking-wide">
                Position your cart within the frame
              </p>
            </div>
          </div>
        )}

        {/* Analyzing Overlay */}
        {cameraState === 'analyzing' && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/60 backdrop-blur-md">
            <ScanningLoader status="Analyzing your cart..." />
          </div>
        )}

        {/* Error Overlay */}
        {cameraState === 'error' && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/80 px-6 text-center">
            <div className="w-16 h-16 rounded-full bg-red-500/20 flex items-center justify-center mb-4">
              <span className="material-symbols-outlined text-4xl text-red-500">camera_alt</span>
            </div>
            {cameraErrorReason === 'denied' ? (
              <>
                <p className="text-white font-medium text-lg mb-2">Camera Access Denied</p>
                <p className="text-white/60 text-sm mb-6 max-w-xs">
                  Camera permission was blocked. You can enable it in your browser settings, or upload an image instead.
                </p>
              </>
            ) : cameraErrorReason === 'notfound' ? (
              <>
                <p className="text-white font-medium text-lg mb-2">No Camera Found</p>
                <p className="text-white/60 text-sm mb-6 max-w-xs">
                  No camera was detected on this device. You can upload an image instead.
                </p>
              </>
            ) : (
              <>
                <p className="text-white font-medium text-lg mb-2">Camera Error</p>
                <p className="text-white/60 text-sm mb-6 max-w-xs">
                  Something went wrong accessing the camera. Try again or upload an image.
                </p>
              </>
            )}
            <div className="flex gap-3">
              <button
                onClick={() => fileInputRef.current?.click()}
                className="bg-white text-black px-6 py-3 rounded-full font-semibold"
              >
                Upload Image
              </button>
              {cameraErrorReason !== 'notfound' && (
                <button
                  onClick={startCamera}
                  className="bg-white/10 text-white px-6 py-3 rounded-full font-medium hover:bg-white/20 transition-colors"
                >
                  Retry Camera
                </button>
              )}
            </div>
          </div>
        )}

        {/* Scan Results Debug Panel */}
        {scanDebug && (
          <div className="absolute inset-0 z-50 bg-black/80 backdrop-blur-sm flex flex-col">
            {/* Panel header */}
            <div className="bg-gray-900/90 border-b border-white/10 px-4 py-3 flex items-center justify-between">
              <div className="flex items-center gap-3">
                {scanDebug.success ? (
                  <div className="w-8 h-8 rounded-full bg-green-500/20 flex items-center justify-center">
                    <span className="text-green-400 text-lg">✓</span>
                  </div>
                ) : (
                  <div className="w-8 h-8 rounded-full bg-red-500/20 flex items-center justify-center">
                    <span className="text-red-400 text-lg">✗</span>
                  </div>
                )}
                <div>
                  <h3 className="font-semibold text-sm">
                    {scanDebug.success ? 'Scan Results' : 'Scan Error'}
                  </h3>
                  <p className="text-xs text-white/50">
                    {scanDebug.matchedCount} matched / {scanDebug.totalDetected} detected
                    {scanDebug.unmatchedCount > 0 && ` • ${scanDebug.unmatchedCount} unmatched`}
                    {scanDebug.totalSavings > 0 && ` • $${scanDebug.totalSavings.toFixed(2)} savings`}
                  </p>
                </div>
              </div>
              <button
                onClick={handleDismissDebug}
                className="p-1.5 rounded-full hover:bg-white/10 transition-colors"
              >
                <span className="material-symbols-outlined text-xl">close</span>
              </button>
            </div>

            {/* Scrollable content */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {/* Thumbnail */}
              {capturedImage && (
                <img src={capturedImage} alt="Scanned" className="w-20 h-20 rounded-lg object-cover border border-white/10" />
              )}

              {/* Matched Items */}
              {scanDebug.items.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold text-white/60 uppercase tracking-wider mb-2">
                    Detected Items ({scanDebug.items.length})
                  </h4>
                  <ul className="space-y-1">
                    {scanDebug.items.map((item, idx) => (
                      <li key={idx} className="flex items-center gap-2 text-sm">
                        <span className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold ${item.matched ? 'bg-[#065f18]/40' : 'bg-red-500/20'}`}>
                          {item.matched ? '✓' : '✗'}
                        </span>
                        <span>{item.name}</span>
                        {item.matched && item.productName && (
                          <span className="text-white/40 text-xs">→ {item.productName} ({item.confidence}%)</span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Warnings */}
              {scanDebug.warnings.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold text-yellow-500/60 uppercase tracking-wider mb-2">Warnings</h4>
                  <ul className="text-yellow-400 text-sm space-y-1">
                    {scanDebug.warnings.map((w, idx) => (
                      <li key={idx}>• {w}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Error */}
              {scanDebug.error && (
                <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3">
                  <p className="text-red-400 text-sm">{scanDebug.error}</p>
                </div>
              )}
            </div>

            {/* Action buttons */}
            <div className="bg-gray-900/90 border-t border-white/10 px-4 py-3 flex gap-3">
              {scanDebug.success && (
                <button
                  onClick={handleContinueToList}
                  className="flex-1 flex items-center justify-center gap-2 bg-gradient-to-r from-[#00450d] to-[#065f18] text-white py-3 rounded-xl font-semibold active:scale-[0.98] transition-transform"
                >
                  Continue to List <span className="material-symbols-outlined text-base">arrow_forward</span>
                </button>
              )}
              <button
                onClick={handleTryAgain}
                className={`${scanDebug.success ? 'flex-1' : 'flex-1'} flex items-center justify-center gap-2 bg-white/10 text-white py-3 rounded-xl font-medium active:scale-[0.98] transition-colors hover:bg-white/20`}
              >
                <span className="material-symbols-outlined text-base">refresh</span>
                {scanDebug.success ? 'Try Again' : 'Retry Scan'}
              </button>
            </div>
          </div>
        )}

        {/* Capture Button — hidden when debug panel is showing */}
        {!scanDebug && cameraState !== 'analyzing' && (
          <div className="absolute bottom-32 left-0 w-full z-20 flex flex-col items-center gap-6">
            <div className="relative group">
              <div className="absolute inset-0 bg-[#00450d]/40 rounded-full blur-2xl scale-125 transition-transform"></div>
              <button
                onClick={captureAndAnalyze}
                disabled={cameraState !== 'active'}
                className="relative bg-gradient-to-br from-[#00450d] to-[#065f18] h-20 w-20 rounded-full flex items-center justify-center border-4 border-white shadow-2xl active:scale-95 transition-all duration-150 disabled:opacity-50"
              >
                <span className="material-symbols-outlined text-white text-4xl">photo_camera</span>
              </button>
            </div>
          </div>
        )}
      </main>
      <Navigation />
    </div>
  );
}
