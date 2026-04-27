'use client';
import { useState, useRef, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Navigation from '@/components/Navigation';
import { ScanningLoader } from '@/components/ScanningLoader';
import ScanResultsPanel from '@/components/ScanResultsPanel';
import { useStore } from '@/store/useStore';

/**
 * Response shape from /api/scan/analyze-image
 */
interface ServerAnalyzeResult {
  items: {
    ocrText: string;
    brand?: string;
    size?: string;
    category?: string;
    genericName?: string | null;
    match: {
      matched: boolean;
      productId?: string;
      productName?: string;
      brand?: string | null;
      genericName?: string | null;
      confidence: number;
      strategy: string;
      bestPrice?: number | null;
      bestStore?: string | null;
      savings?: number | null;
    };
    priceComparison?: {
      productId: string;
      productName: string;
      brand?: string | null;
      standardUnit?: string | null;
      prices: {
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
      }[];
      bestPrice: number | null;
      bestPriceStore: string | null;
      averagePrice: number | null;
      priceRange: { min: number; max: number } | null;
      flyerDealsCount: number;
    } | null;
    savings?: {
      homeStorePrice: number;
      bestPrice: number;
      bestPriceStore: string;
      savings: number;
      savingsPercentage: number;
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

/** MatchedItem shape for ScanResultsPanel */
interface PanelMatchedItem {
  originalText: string;
  productName: string;
  brand: string | null;
  genericName: string | null;
  confidence: number;
  priceA: number | null;
  storeALabel: string;
  priceB: number | null;
  storeBLabel: string;
  savings: number | null;
  cheaper: 'A' | 'B' | 'same' | null;
}

/** UnmatchedItem shape for ScanResultsPanel */
interface PanelUnmatchedItem {
  originalText: string;
}

/** Product search result from API */
interface SearchProduct {
  id: string;
  name: string;
  brand: string | null;
  genericName: string | null;
  score: number;
}

export default function ScanPage() {
  const router = useRouter();
  const { selectedStore, addScan, addToList, addUnmatchedItem, removeUnmatchedItem } = useStore();

  const [isClient, setIsClient] = useState(false);
  const [cameraState, setCameraState] = useState<'idle' | 'starting' | 'active' | 'analyzing' | 'error' | 'results'>('idle');
  const [cameraErrorReason, setCameraErrorReason] = useState<'denied' | 'notfound' | 'service_unavailable' | 'unknown' | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);

  // Resolve state: store unmatched OCR texts with their local IDs
  const serverUnmatchedRef = useRef<{ ocrText: string; localId: string }[]>([]);

  // Results panel data
  const [panelMatched, setPanelMatched] = useState<PanelMatchedItem[]>([]);
  const [panelUnmatched, setPanelUnmatched] = useState<PanelUnmatchedItem[]>([]);
  const [panelSummary, setPanelSummary] = useState<{
    totalItems: number;
    matchedCount: number;
    totalSavings: number;
    cheapestStore: string;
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
    serverUnmatchedRef.current = [];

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
        if (response.status === 503) {
          setCameraErrorReason('service_unavailable');
        }
        setCameraState('error');
        return;
      }

      // Build resolution data: keep track of unmatched items
      const unmatchedRefs: { ocrText: string; localId: string }[] = [];

      let totalSavings = 0;

      for (const item of result.items) {
        if (item.match.matched && item.match.productId) {
          const priceFromComparison = item.savings?.homeStorePrice ?? item.priceComparison?.bestPrice ?? 0;
          const savingsFromServer = item.savings?.savings ?? 0;

          const listItem = {
            id: item.match.productId,
            name: item.match.productName || item.ocrText,
            brand: item.brand || item.match.brand || null,
            price: priceFromComparison,
            quantity: 1,
            checked: false,
            bestPrice: item.priceComparison?.bestPrice ?? null,
            bestStore: item.priceComparison?.bestPriceStore ?? null,
            savings: savingsFromServer,
            flyerProofUrl: item.priceComparison?.prices?.find(p => p.flyerProofUrl)?.flyerProofUrl ?? null,
            flyerDeal: item.priceComparison?.prices?.some(p => p.isFlyerDeal) ?? false,
            isBestPrice: item.priceComparison?.prices?.some(p => p.isBestPrice) ?? false,
          };
          addToList(listItem);
          totalSavings += savingsFromServer;
        } else {
          const localId = `unmatched-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
          unmatchedRefs.push({ ocrText: item.ocrText, localId });
          addUnmatchedItem({
            id: localId,
            originalName: item.ocrText,
            addedAt: new Date(),
          });
        }
      }

      serverUnmatchedRef.current = unmatchedRefs;

      const finalSavings = result.cartSummary?.totalSavings ?? totalSavings;

      addScan({
        itemCount: result.summary.matchedCount,
        savings: finalSavings,
      });

      // Determine store labels from price comparisons
      const storeALabel = result.items
        .find(i => i.priceComparison?.prices?.length)
        ?.priceComparison?.prices?.[0]?.storeName ?? 'Store A';

      // Build panel data
      const matched: PanelMatchedItem[] = result.items
        .filter(i => i.match.matched && i.match.productId)
        .map(i => {
          const comp = i.priceComparison;
          const homePrice = i.savings?.homeStorePrice ?? comp?.prices?.[0]?.price ?? null;
          const bestPriceVal = i.savings?.bestPrice ?? null;
          const bestStoreName = i.savings?.bestPriceStore ?? null;
          const savingsAmt = i.savings?.savings ?? null;

          let cheaper: 'A' | 'B' | 'same' | null = null;
          if (homePrice !== null && bestPriceVal !== null) {
            if (bestPriceVal < homePrice) cheaper = 'A';
            else if (homePrice < bestPriceVal) cheaper = 'B';
            else cheaper = 'same';
          }

          return {
            originalText: i.ocrText,
            productName: i.match.productName || i.ocrText,
            brand: i.match.brand ?? i.brand ?? null,
            genericName: i.match.genericName ?? i.genericName ?? null,
            confidence: i.match.confidence,
            priceA: bestPriceVal !== null ? bestPriceVal : homePrice,
            storeALabel: bestStoreName || storeALabel,
            priceB: homePrice,
            storeBLabel: selectedStore?.name ?? storeALabel,
            savings: savingsAmt,
            cheaper,
          };
        });

      const unmatched: PanelUnmatchedItem[] = result.items
        .filter(i => !i.match.matched)
        .map(i => ({ originalText: i.ocrText }));

      setPanelMatched(matched);
      setPanelUnmatched(unmatched);
      setPanelSummary({
        totalItems: result.summary.totalDetected,
        matchedCount: result.summary.matchedCount,
        totalSavings: finalSavings,
        cheapestStore: (() => {
          const storeNames = result.items
            .map(i => i.priceComparison?.bestPriceStore ?? i.priceComparison?.prices?.[0]?.storeName)
            .filter((s): s is string => !!s);
          if (storeNames.length === 0) return selectedStore?.name || 'Unknown';
          // Find the most frequently occurring cheapest store
          const freq = new Map<string, number>();
          let maxFreq = 0, bestStoreFinal = storeNames[0];
          for (const name of storeNames) {
            const count = (freq.get(name) || 0) + 1;
            freq.set(name, count);
            if (count > maxFreq) { maxFreq = count; bestStoreFinal = name; }
          }
          return bestStoreFinal;
        })(),
      });

      setCameraState('results');
    } catch (error) {
      console.error('[scan] Pipeline error:', error);
      setCameraState('error');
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

  const handleTryAgain = () => {
    setPanelMatched([]);
    setPanelUnmatched([]);
    setPanelSummary(null);
    serverUnmatchedRef.current = [];
    setCameraState('idle');
    setCapturedImage(null);
    startCamera();
  };

  const handleContinueToList = () => {
    router.push('/list');
  };

  /**
   * Handle resolving an unmatched item: call resolve-match API for pricing,
   * remove from unmatched, and add to shopping list.
   */
  const handleItemResolved = async (originalText: string, product: SearchProduct) => {
    // Find the local unmatched ID for this OCR text
    const ref = serverUnmatchedRef.current.find(r => r.ocrText === originalText);
    if (ref) {
      removeUnmatchedItem(ref.localId);
    }

    // Fetch price data from resolve-match API
    let bestPrice: number | null = null;
    let bestStore: string | null = null;
    let price = 0;
    try {
      const res = await fetch('/api/scan/resolve-match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ originalName: originalText, productId: product.id }),
      });
      if (res.ok) {
        const data = await res.json();
        bestPrice = data.bestPrice ?? null;
        bestStore = data.bestStore ?? null;
        if (data.pricing && data.pricing.length > 0) {
          // Use the selected store's price as the default price
          price = data.pricing[0].price;
        }
      }
    } catch (err) {
      console.error('[resolve-match] Failed to fetch pricing:', err);
    }

    // Add to shopping list
    addToList({
      id: product.id,
      name: product.name,
      brand: product.brand || null,
      price,
      quantity: 1,
      checked: false,
      bestPrice,
      bestStore,
      savings: bestPrice ? price - bestPrice : 0,
      flyerProofUrl: null,
      flyerDeal: false,
      isBestPrice: bestPrice !== null && price === bestPrice,
    });

    // Remove from panel unmatched list
    setPanelUnmatched(prev => prev.filter(u => u.originalText !== originalText));
    // Add to panel matched list
    setPanelMatched(prev => [
      ...prev,
      {
        originalText,
        productName: product.name,
        brand: product.brand,
        genericName: null,
        confidence: product.score,
        priceA: null,
        storeALabel: 'Store A',
        priceB: null,
        storeBLabel: 'Store B',
        savings: null,
        cheaper: null,
      },
    ]);

    // Update summary
    setPanelSummary(prev => prev ? {
      ...prev,
      matchedCount: prev.matchedCount + 1,
    } : prev);
  };

  /**
   * Handle adding an unmatched item manually.
   */
  const handleItemAddedManually = (originalText: string, name: string) => {
    const ref = serverUnmatchedRef.current.find(r => r.ocrText === originalText);
    if (ref) {
      removeUnmatchedItem(ref.localId);
    }

    addToList({
      id: `manual-${Date.now()}`,
      name,
      price: 0,
      quantity: 1,
      checked: false,
      bestPrice: null,
      bestStore: null,
      savings: 0,
      flyerProofUrl: null,
      flyerDeal: false,
      isBestPrice: false,
    });

    setPanelUnmatched(prev => prev.filter(u => u.originalText !== originalText));
    setPanelSummary(prev => prev ? {
      ...prev,
      matchedCount: prev.matchedCount + 1,
    } : prev);
  };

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
        {/* Background image/video */}
        {cameraState !== 'results' && (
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
        )}

        {/* Status Indicator */}
        {cameraState !== 'results' && (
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
        )}

        {/* Upload Button */}
        {cameraState !== 'results' && (
          <div className="absolute top-12 right-6 z-20">
            <button
              onClick={() => fileInputRef.current?.click()}
              className="bg-black/40 backdrop-blur-md p-2.5 rounded-full border border-white/10 text-white/80 hover:text-white transition-colors"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg>
            </button>
          </div>
        )}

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
            ) : cameraErrorReason === 'service_unavailable' ? (
              <>
                <p className="text-white font-medium text-lg mb-2">Vision Service Unavailable</p>
                <p className="text-white/60 text-sm mb-6 max-w-xs">
                  The AI vision service is temporarily overloaded. Please wait a moment and try again.
                </p>
              </>
            ) : (
              <>
                <p className="text-white font-medium text-lg mb-2">Scan Error</p>
                <p className="text-white/60 text-sm mb-6 max-w-xs">
                  Something went wrong processing the scan. Please try again.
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
              <button
                onClick={handleTryAgain}
                className="bg-white/10 text-white px-6 py-3 rounded-full font-medium hover:bg-white/20 transition-colors"
              >
                Try Again
              </button>
            </div>
          </div>
        )}

        {/* Capture Button */}
        {cameraState === 'active' && !cameraErrorReason && (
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

        {/* Scan Results Panel */}
        {cameraState === 'results' && panelSummary && (
          <div className="absolute inset-0 z-50 bg-black/90 overflow-y-auto">
            <ScanResultsPanel
              matchedItems={panelMatched}
              unmatchedItems={panelUnmatched}
              summary={panelSummary}
              onItemResolved={handleItemResolved}
              onItemAddedManually={handleItemAddedManually}
            />

            {/* Action buttons */}
            <div className="fixed bottom-0 left-0 right-0 z-50 bg-gradient-to-t from-black via-black/95 to-transparent pt-8 pb-6 px-4">
              <div className="max-w-lg mx-auto flex gap-3">
                <button
                  onClick={handleTryAgain}
                  className="flex-1 flex items-center justify-center gap-2 bg-white/10 text-white py-3 rounded-xl font-medium active:scale-[0.98] transition-colors hover:bg-white/20"
                >
                  <span className="material-symbols-outlined text-base">refresh</span>
                  New Scan
                </button>
                <button
                  onClick={handleContinueToList}
                  className="flex-[2] flex items-center justify-center gap-2 bg-gradient-to-r from-[#00450d] to-[#065f18] text-white py-3 rounded-xl font-semibold active:scale-[0.98] transition-transform"
                >
                  Continue to List <span className="material-symbols-outlined text-base">arrow_forward</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
      <Navigation />
    </div>
  );
}
