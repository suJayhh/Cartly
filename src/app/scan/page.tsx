'use client';
import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Camera, Zap, ZapOff, Loader2 } from 'lucide-react';
import Navigation from '@/components/Navigation';
import { useStore } from '@/store/useStore';

const resizeImage = (dataUri: string, maxWidth = 800, maxHeight = 800): Promise<string> => {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      let { width, height } = img;
      if (width > maxWidth || height > maxHeight) {
        if (width > height) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        } else {
          width = Math.round((width * maxHeight) / height);
          height = maxHeight;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.7));
      } else {
        resolve(dataUri);
      }
    };
    img.src = dataUri;
  });
};

export default function ScanPage() {
  const router = useRouter();
  const { addScan } = useStore();

  const [isClient, setIsClient] = useState(false);
  const [cameraState, setCameraState] = useState<'idle' | 'starting' | 'active' | 'analyzing' | 'error'>('idle');
  const [flashMode, setFlashMode] = useState<'off' | 'on'>('off');
  const [capturedImage, setCapturedImage] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setIsClient(true);
    startCamera();
    return () => stopCamera();
  }, []);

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

  const toggleFlash = () => {
    setFlashMode(prev => prev === 'off' ? 'on' : 'off');
    // Note: Actual flashlight control requires ImageCapture API which has limited browser support
  };

  const captureAndAnalyze = async () => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');
    if (!context) return;
    
    // Calculate new dimensions while maintaining aspect ratio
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

  const processImage = async (dataUri: string) => {
    setCameraState('analyzing');
    try {
      // Call the image analysis API
      const response = await fetch('/api/scan/image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: dataUri }),
      });
      
      if (!response.ok) {
        throw new Error('Failed to analyze image');
      }
      
      const data = await response.json();
      const itemsCount = data.items?.length || 0;
      
      if (itemsCount === 0) {
        addScan({
          imageUrl: dataUri,
          itemCount: 0,
          savings: 0,
        });
        router.push('/list');
        return;
      }

      // Calculate real savings by matching products
      let totalSavings = 0;
      // Using '3' (Loblaws) as a default home store for demo purposes if not set
      const homeStoreId = "3"; 

      const analyzePromises = data.items.map(async (item: { name: string }) => {
        try {
          const analyzeRes = await fetch('/api/scan/analyze', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
              rawText: item.name,
              currentStoreId: homeStoreId 
            }),
          });
          
          if (analyzeRes.ok) {
            const analyzeData = await analyzeRes.json();
            if (analyzeData.matched && analyzeData.savings) {
              totalSavings += analyzeData.savings.amount || 0;
            }
          }
        } catch (e) {
          console.error('Error analyzing item:', item.name, e);
        }
      });

      await Promise.all(analyzePromises);
      
      addScan({
        imageUrl: dataUri,
        itemCount: itemsCount,
        savings: Number(totalSavings.toFixed(2)),
      });
      
      // Redirect to list page after successful scan
      router.push('/list');
    } catch (error) {
      console.error('Scan error:', error);
      // Restart camera on error
      setCapturedImage(null);
      startCamera();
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
          const resized = await resizeImage(dataUri);
          await processImage(resized);
        }
      };
      reader.readAsDataURL(file);
    }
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
        {/* Live Camera Feed or Captured Image */}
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
        
        {/* Scanning Status Indicator */}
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
        
        {/* Upload Button (Top Right) */}
        <div className="absolute top-12 right-6 z-20">
          <button
            onClick={() => fileInputRef.current?.click()}
            className="bg-black/40 backdrop-blur-md p-2.5 rounded-full border border-white/10 text-white/80 hover:text-white transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg>
          </button>
        </div>
        
        {/* Scanning Overlay Text */}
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
            <p className="text-white font-medium text-lg tracking-wide">Extracting items...</p>
          </div>
        )}
        
        {/* Error Overlay */}
        {cameraState === 'error' && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/80 px-6 text-center">
            <div className="w-16 h-16 rounded-full bg-red-500/20 flex items-center justify-center mb-4">
              <Camera className="w-8 h-8 text-red-500" />
            </div>
            <p className="text-white font-medium text-lg mb-2">Camera Access Denied</p>
            <p className="text-white/60 text-sm mb-6 max-w-xs">Please allow camera access or upload an image from your gallery.</p>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="bg-white text-black px-6 py-3 rounded-full font-semibold"
            >
              Upload Image
            </button>
          </div>
        )}
        
        {/* Controls Layer */}
        {cameraState !== 'analyzing' && (
          <div className="absolute bottom-32 left-0 w-full z-20 flex flex-col items-center gap-6">
            {/* Camera Shutter Button */}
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

            {/* Flash Toggle */}
            <button
              onClick={toggleFlash}
              className="bg-white/10 backdrop-blur-md h-12 w-12 rounded-full flex items-center justify-center text-white border border-white/20 hover:bg-white/20 transition-all"
            >
              {flashMode === 'off' ? <ZapOff className="w-5 h-5" /> : <Zap className="w-5 h-5" />}
            </button>
          </div>
        )}
      </main>
      <Navigation />
    </div>
  );
}
