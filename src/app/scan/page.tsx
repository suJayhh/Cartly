'use client';
import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Camera, Loader2, X, ArrowRight, RefreshCw } from 'lucide-react';
import Navigation from '@/components/Navigation';
import { useStore } from '@/store/useStore';
import { matchItems, loadProducts, matchToShoppingListItem, ProductItem } from '@/lib/clientMatching';
import { extractJsonArray } from '@/lib/geminiParsing';
import type { UnmatchedItem } from '@/lib/types';

// Gemini debug info shown to user after each scan
interface GeminiDebugInfo {
  success: boolean;
  rawText: string;
  parsedItems: string[];
  parseError: string | null;
  httpStatus: number | null;
  itemCount: number;
}

// Full Canadian grocery system prompt from spec (Cartly Specs.md §6.3)
const GEMINI_SYSTEM_PROMPT = `You are a grocery item identifier for a Canadian grocery shopping app.

Rules — follow every one exactly:
1. Respond ONLY with a JSON array of item names. No greetings, explanations, apologies, caveats, or any other text.
2. Use the most common, everyday Canadian English name for each item (e.g. "apples" not "Malus domestica", "milk" not "dairy beverage").
3. For fresh produce and unpackaged goods: list only the generic item name. Do NOT include brand, cultivar, species, or variety (e.g. "apples" not "Gala apples", "bananas" not "Cavendish bananas", "tomatoes" not "Roma tomatoes").
4. For packaged / branded convenience items (chips, drinks, cereal, etc.): include the brand AND flavour/variant when visible (e.g. "Lay's Ketchup Chips", "Old Dutch Salt & Vinegar Chips", "Coca-Cola Zero Sugar 355 mL").
5. If a quantity is clearly visible (e.g. a bag labelled "5 lb"), append it to the name (e.g. "apples 5 lb bag").
6. This is a Canadian-only product. Use Canadian brand names and spellings (e.g. "President's Choice", "No Name", "flavour" not "flavor").
7. If you cannot identify an item with reasonable confidence, omit it entirely — do NOT guess.
8. Return an empty array [] if no grocery items are detected.`;

export default function ScanPage() {
  const router = useRouter();
  const { addScan, addToList, addUnmatchedItem } = useStore();

  const [isClient, setIsClient] = useState(false);
  const [cameraState, setCameraState] = useState<'idle' | 'starting' | 'active' | 'analyzing' | 'error'>('idle');
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [products, setProducts] = useState<ProductItem[] | null>(null);

  // Gemini debug state
  const [geminiDebug, setGeminiDebug] = useState<GeminiDebugInfo | null>(null);

  // Auto-dismiss timer
  const autoDismissRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setIsClient(true);
    startCamera();
    loadProductData();
    return () => {
      stopCamera();
      if (autoDismissRef.current) clearTimeout(autoDismissRef.current);
    };
  }, []);

  const loadProductData = async () => {
    try {
      const data = await loadProducts();
      setProducts(data);
    } catch (e) {
      console.error('Failed to load products:', e);
    }
  };

  const startCamera = async () => {
    setCameraState('starting');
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
    } catch (err) {
      console.error('Camera error:', err);
      setCameraState('error');
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
  };

  const captureAndAnalyze = async () => {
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
  };

  const analyzeWithGemini = async (imageBase64: string): Promise<{ items: string[]; rawText: string; status: number; parseSuccess: boolean; parseError?: string }> => {
    const apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY;
    if (!apiKey) {
      console.error('[Gemini] Missing API key');
      return { items: [], rawText: '', status: 0, parseSuccess: false, parseError: 'API key not configured' };
    }

    const model = 'gemini-flash-lite-latest';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

    const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, '');

    console.log('[Gemini] Sending image to API...');

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: {
          parts: [{ text: GEMINI_SYSTEM_PROMPT }]
        },
        contents: [{
          role: 'user',
          parts: [{
            inline_data: {
              mime_type: 'image/jpeg',
              data: base64Data
            }
          }, {
            text: 'Identify every grocery item in this photo.'
          }]
        }],
        generation_config: {
          temperature: 0.1,
          max_output_tokens: 1024,
          response_mime_type: 'application/json'
        }
      })
    });

    console.log('[Gemini] Response status:', response.status);

    if (!response.ok) {
      const errorBody = await response.text();
      console.error('[Gemini] API error:', response.status, errorBody);
      return { items: [], rawText: `[HTTP ${response.status}] ${errorBody}`, status: response.status, parseSuccess: false, parseError: `API error: ${response.status}` };
    }

    const data = await response.json();
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;

    console.log('[Gemini] Raw response text:', rawText);

    if (!rawText) {
      console.error('[Gemini] No text in response');
      return { items: [], rawText: '', status: response.status, parseSuccess: false, parseError: 'No text returned from API' };
    }

    // Use the extracted parsing utility
    const parseResult = extractJsonArray(rawText, true);
    console.log('[Gemini] Parsed items:', parseResult.items);

    if (!parseResult.success) {
      console.error('[Gemini] Parse error:', parseResult.error);
    }

    return { items: parseResult.items, rawText, status: response.status, parseSuccess: parseResult.success, parseError: parseResult.error };
  };

  const processImage = async (dataUri: string) => {
    setCameraState('analyzing');

    try {
      // Step 1: Analyze image with Gemini
      const geminiResult = await analyzeWithGemini(dataUri);

      // Populate debug info for user visibility
      const debugInfo: GeminiDebugInfo = {
        success: geminiResult.parseSuccess && geminiResult.items.length > 0,
        rawText: geminiResult.rawText,
        parsedItems: geminiResult.items,
        parseError: geminiResult.parseError || null,
        httpStatus: geminiResult.status,
        itemCount: geminiResult.items.length,
      };
      setGeminiDebug(debugInfo);

      if (geminiResult.items.length === 0 || !products) {
        addScan({
          imageUrl: dataUri,
          itemCount: 0,
          savings: 0,
        });
        // Show debug panel even for empty results — don't auto-redirect
        return;
      }

      // Step 2: Match items against product database
      const { results, totalSavings, matchCount } = matchItems(geminiResult.items, products);

      // Step 3: Add ALL items — matched AND unmatched
      for (const result of results) {
        if (result.matched) {
          const listItem = matchToShoppingListItem(result);
          if (listItem) {
            addToList(listItem);
          }
        } else {
          // Track unmatched items for display on list page
          const unmatchedItem: UnmatchedItem = {
            id: `unmatched-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            originalName: result.originalItem,
            scanImageUrl: dataUri,
            addedAt: new Date(),
          };
          addUnmatchedItem(unmatchedItem);
        }
      }

      addScan({
        imageUrl: dataUri,
        itemCount: matchCount,
        savings: totalSavings,
      });
    } catch (error) {
      console.error('Scan error:', error);
      setGeminiDebug({
        success: false,
        rawText: '',
        parsedItems: [],
        parseError: String(error),
        httpStatus: null,
        itemCount: 0,
      });
      setCapturedImage(null);
    }
  };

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
    setGeminiDebug(null);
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
    if (geminiDebug && geminiDebug.success) {
      autoDismissRef.current = setTimeout(() => {
        router.push('/list');
      }, 8000);
    }
    return () => {
      if (autoDismissRef.current) clearTimeout(autoDismissRef.current);
    };
  }, [geminiDebug, router]);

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
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/50 backdrop-blur-sm">
            <Loader2 className="w-12 h-12 text-[#a3f69c] animate-spin mb-4" />
            <p className="text-white font-medium text-lg tracking-wide">Analyzing your cart...</p>
          </div>
        )}

        {/* Error Overlay */}
        {cameraState === 'error' && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/80 px-6 text-center">
            <div className="w-16 h-16 rounded-full bg-red-500/20 flex items-center justify-center mb-4">
              <Camera className="w-8 h-8 text-red-500" />
            </div>
            <p className="text-white font-medium text-lg mb-2">Camera Access Denied</p>
            <p className="text-white/60 text-sm mb-6 max-w-xs">Please allow camera access or upload an image.</p>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="bg-white text-black px-6 py-3 rounded-full font-semibold"
            >
              Upload Image
            </button>
          </div>
        )}

        {/* Gemini Debug Panel */}
        {geminiDebug && (
          <div className="absolute inset-0 z-50 bg-black/80 backdrop-blur-sm flex flex-col">
            {/* Panel header */}
            <div className="bg-gray-900/90 border-b border-white/10 px-4 py-3 flex items-center justify-between">
              <div className="flex items-center gap-3">
                {geminiDebug.success ? (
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
                    {geminiDebug.success ? 'Gemini Results' : 'Gemini Error'}
                  </h3>
                  <p className="text-xs text-white/50">
                    {geminiDebug.httpStatus && <span>HTTP {geminiDebug.httpStatus}</span>}
                    {geminiDebug.httpStatus && geminiDebug.itemCount !== undefined && ' • '}
                    {geminiDebug.itemCount} item{geminiDebug.itemCount !== 1 ? 's' : ''} detected
                  </p>
                </div>
              </div>
              <button
                onClick={handleDismissDebug}
                className="p-1.5 rounded-full hover:bg-white/10 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable content */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {/* Thumbnails */}
              {capturedImage && (
                <img src={capturedImage} alt="Scanned" className="w-20 h-20 rounded-lg object-cover border border-white/10" />
              )}

              {/* Raw Gemini Response */}
              <div>
                <h4 className="text-xs font-semibold text-white/60 uppercase tracking-wider mb-2">Raw Gemini Output</h4>
                <pre className="bg-black/50 border border-white/10 rounded-lg p-3 text-xs text-green-400 font-mono overflow-x-auto whitespace-pre-wrap break-words max-h-40">
                  {geminiDebug.rawText || '(empty response)'}
                </pre>
              </div>

              {/* Parsed Items */}
              {geminiDebug.parsedItems.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold text-white/60 uppercase tracking-wider mb-2">Parsed Items ({geminiDebug.parsedItems.length})</h4>
                  <ul className="space-y-1">
                    {geminiDebug.parsedItems.map((item, idx) => (
                      <li key={idx} className="flex items-center gap-2 text-sm">
                        <span className="w-5 h-5 rounded-full bg-[#065f18]/40 flex items-center justify-center text-xs font-bold">{idx + 1}</span>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Error Message */}
              {geminiDebug.parseError && !geminiDebug.success && (
                <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3">
                  <p className="text-red-400 text-sm">{geminiDebug.parseError}</p>
                </div>
              )}
            </div>

            {/* Action buttons */}
            <div className="bg-gray-900/90 border-t border-white/10 px-4 py-3 flex gap-3">
              {geminiDebug.success && (
                <button
                  onClick={handleContinueToList}
                  className="flex-1 flex items-center justify-center gap-2 bg-gradient-to-r from-[#00450d] to-[#065f18] text-white py-3 rounded-xl font-semibold active:scale-[0.98] transition-transform"
                >
                  Continue to List <ArrowRight className="w-4 h-4" />
                </button>
              )}
              <button
                onClick={handleTryAgain}
                className={`${geminiDebug.success ? 'flex-1' : 'flex-1'} flex items-center justify-center gap-2 bg-white/10 text-white py-3 rounded-xl font-medium active:scale-[0.98] transition-colors hover:bg-white/20`}
              >
                <RefreshCw className="w-4 h-4" />
                {geminiDebug.success ? 'Try Again' : 'Retry Scan'}
              </button>
            </div>
          </div>
        )}

        {/* Capture Button — hidden when debug panel is showing */}
        {!geminiDebug && cameraState !== 'analyzing' && (
          <div className="absolute bottom-32 left-0 w-full z-20 flex flex-col items-center gap-6">
            <div className="relative group">
              <div className="absolute inset-0 bg-[#00450d]/40 rounded-full blur-2xl scale-125 transition-transform"></div>
              <button
                onClick={captureAndAnalyze}
                disabled={cameraState !== 'active'}
                className="relative bg-gradient-to-br from-[#00450d] to-[#065f18] h-20 w-20 rounded-full flex items-center justify-center border-4 border-white shadow-2xl active:scale-95 transition-all duration-150 disabled:opacity-50"
              >
                <Camera className="text-white w-8 h-8" fill="currentColor" />
              </button>
            </div>
          </div>
        )}
      </main>
      <Navigation />
    </div>
  );
}