'use client';

import { useState, useRef, useEffect, useCallback } from 'react';

// Camera states enum
export type CameraState = 
  | 'idle' 
  | 'requesting' 
  | 'active' 
  | 'preview' 
  | 'analyzing' 
  | 'error';

interface CameraCaptureProps {
  onCapture: (imageData: string) => void;
  onClose: () => void;
  onAnalyze?: (imageBlob: Blob) => Promise<void>;
}

export default function CameraCapture({ onCapture, onClose, onAnalyze }: CameraCaptureProps) {
  // State management
  const [state, setState] = useState<CameraState>('idle');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [flashMode, setFlashMode] = useState<'off' | 'on' | 'auto'>('off');
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [hasMultipleCameras, setHasMultipleCameras] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);

  // Refs
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Check for multiple cameras
  useEffect(() => {
    const checkCameras = async () => {
      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const videoDevices = devices.filter(d => d.kind === 'videoinput');
        setHasMultipleCameras(videoDevices.length > 1);
      } catch {
        // Silently fail - we can still try with default camera
      }
    };
    checkCameras();
  }, []);

  // Start camera
  const startCamera = useCallback(async () => {
    setState('requesting');
    setErrorMessage('');

    try {
      // Stop any existing stream
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }

      const constraints: MediaStreamConstraints = {
        video: {
          facingMode: facingMode,
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: false,
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      setState('active');
      setCameraReady(true);
    } catch (err) {
      console.error('Camera error:', err);
      
      let message = 'Unable to access camera. ';
      
      if (err instanceof DOMException) {
        if (err.name === 'NotAllowedError') {
          message = 'Camera permission denied. Please allow camera access in your browser settings.';
        } else if (err.name === 'NotFoundError') {
          message = 'No camera found. Please connect a camera and try again.';
        } else if (err.name === 'NotReadableError') {
          message = 'Camera is being used by another application.';
        } else if (err.name === 'OverconstrainedError') {
          message = 'Camera does not support the requested settings.';
        }
      }
      
      setErrorMessage(message);
      setState('error');
    }
  }, [facingMode]);

  // Stop camera
  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setCameraReady(false);
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  // Toggle camera facing mode
  const toggleFacingMode = () => {
    if (state === 'active' || state === 'preview') {
      stopCamera();
      setFacingMode(prev => prev === 'environment' ? 'user' : 'environment');
      setState('idle');
    }
  };

  // Toggle flash mode
  const toggleFlash = () => {
    setFlashMode(prev => {
      const modes: Array<'off' | 'on' | 'auto'> = ['off', 'on', 'auto'];
      const currentIndex = modes.indexOf(prev);
      return modes[(currentIndex + 1) % modes.length];
    });
  };

  // Capture image
  const captureImage = () => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');

    if (!context) return;

    // Set canvas size to match video
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    // Draw video frame to canvas
    context.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Convert to data URL
    const imageData = canvas.toDataURL('image/jpeg', 0.9);
    
    // Stop camera stream
    stopCamera();
    
    // Set captured image and transition to preview state
    setCapturedImage(imageData);
    setState('preview');
    
    // Also trigger onCapture callback with base64 data
    onCapture(imageData);
  };

  // Retake photo
  const retakePhoto = () => {
    setCapturedImage(null);
    setState('idle');
    // Restart camera after a brief delay
    setTimeout(() => {
      startCamera();
    }, 100);
  };

  // Analyze image
  const analyzeImage = async () => {
    if (!capturedImage) return;

    setState('analyzing');

    try {
      // Convert data URL to Blob for API upload
      const response = await fetch(capturedImage);
      const blob = await response.blob();
      
      if (onAnalyze) {
        await onAnalyze(blob);
      }
    } catch (err) {
      console.error('Analysis error:', err);
      setErrorMessage('Failed to analyze image. Please try again.');
      setState('error');
    }
  };

  // Retry from error state
  const retry = () => {
    setErrorMessage('');
    setState('idle');
  };

  // Render idle state
  const renderIdleState = () => (
    <div className="flex flex-col items-center justify-center h-full p-8 text-center">
      <div className="mb-8 rounded-full bg-white/10 p-6">
        <svg className="h-16 w-16 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      </div>
      <h2 className="mb-4 text-2xl font-bold text-white">Ready to Scan</h2>
      <p className="mb-8 text-white/70 max-w-xs">
        Scan your shopping cart to detect items and find the best prices
      </p>
      <button
        onClick={startCamera}
        className="flex items-center gap-3 rounded-full bg-white px-8 py-4 font-semibold text-gray-900 shadow-lg transition-transform hover:scale-105 active:scale-95"
      >
        <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
        </svg>
        Start Camera
      </button>
    </div>
  );

  // Render requesting permission state
  const renderRequestingState = () => (
    <div className="flex flex-col items-center justify-center h-full p-8 text-center">
      <div className="mb-8 relative">
        <div className="h-16 w-16 rounded-full border-4 border-white/30 border-t-white animate-spin" />
      </div>
      <h2 className="mb-4 text-xl font-bold text-white">Requesting Camera Access</h2>
      <p className="text-white/70 max-w-xs">
        Please allow camera access when prompted by your browser
      </p>
    </div>
  );

  // Render error state
  const renderErrorState = () => (
    <div className="flex flex-col items-center justify-center h-full p-8 text-center">
      <div className="mb-8 rounded-full bg-red-500/20 p-6">
        <svg className="h-16 w-16 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
      </div>
      <h2 className="mb-4 text-xl font-bold text-white">Camera Error</h2>
      <p className="mb-8 text-white/70 max-w-xs">{errorMessage}</p>
      <div className="flex gap-4">
        <button
          onClick={retry}
          className="flex items-center gap-2 rounded-full bg-white px-6 py-3 font-semibold text-gray-900 transition-transform hover:scale-105 active:scale-95"
        >
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          Try Again
        </button>
        <button
          onClick={onClose}
          className="flex items-center gap-2 rounded-full bg-white/20 px-6 py-3 font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/30"
        >
          Cancel
        </button>
      </div>
    </div>
  );

  // Render analyzing state
  const renderAnalyzingState = () => (
    <div className="flex flex-col items-center justify-center h-full p-8 text-center">
      <div className="mb-8 relative">
        <div className="h-20 w-20 rounded-full border-4 border-green-500/30 border-t-green-500 animate-spin" />
        <div className="absolute inset-0 flex items-center justify-center">
          <svg className="h-8 w-8 text-green-500 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
          </svg>
        </div>
      </div>
      <h2 className="mb-4 text-xl font-bold text-white">Analyzing Your Cart</h2>
      <p className="text-white/70 max-w-xs">
        Detecting items and finding the best prices...
      </p>
    </div>
  );

  // Render camera controls
  const renderCameraControls = () => (
    <>
      {/* Top Controls */}
      <div className="absolute top-0 left-0 right-0 z-20 flex items-center justify-between p-4 bg-gradient-to-b from-black/60 to-transparent">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm transition-colors hover:bg-black/60"
          aria-label="Close camera"
        >
          <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* Camera Controls */}
        <div className="flex items-center gap-3">
          {/* Flash Toggle */}
          <button
            onClick={toggleFlash}
            className={`flex h-10 w-10 items-center justify-center rounded-full backdrop-blur-sm transition-colors ${
              flashMode === 'off' 
                ? 'bg-black/40 text-white' 
                : 'bg-yellow-500/80 text-black'
            }`}
            aria-label={`Flash: ${flashMode}`}
          >
            {flashMode === 'off' && (
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            )}
            {flashMode === 'on' && (
              <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            )}
            {flashMode === 'auto' && (
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
              </svg>
            )}
          </button>

          {/* Flip Camera */}
          {hasMultipleCameras && (
            <button
              onClick={toggleFacingMode}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm transition-colors hover:bg-black/60"
              aria-label="Switch camera"
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Bottom Controls */}
      <div className="absolute bottom-0 left-0 right-0 z-20 p-6 bg-gradient-to-t from-black/60 to-transparent">
        {/* Instructions */}
        <p className="mb-4 text-center text-sm text-white/80">
          Position your cart items within the frame
        </p>

        {/* Capture Button */}
        <div className="flex items-center justify-center">
          <button
            onClick={captureImage}
            disabled={!cameraReady}
            className={`flex h-16 w-16 items-center justify-center rounded-full border-4 border-white bg-transparent transition-all ${
              cameraReady 
                ? 'hover:scale-110 active:scale-95 cursor-pointer' 
                : 'opacity-50 cursor-not-allowed'
            }`}
            aria-label="Capture photo"
          >
            <div className="h-12 w-12 rounded-full bg-white transition-colors" />
          </button>
        </div>
      </div>
    </>
  );

  // Render preview controls
  const renderPreviewControls = () => (
    <>
      {/* Top Controls */}
      <div className="absolute top-0 left-0 right-0 z-20 flex items-center justify-between p-4 bg-gradient-to-b from-black/60 to-transparent">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm transition-colors hover:bg-black/60"
          aria-label="Close camera"
        >
          <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* Preview indicator */}
        <div className="flex items-center gap-2 rounded-full bg-black/40 px-3 py-1.5 text-xs text-white backdrop-blur-sm">
          <span className="h-2 w-2 rounded-full bg-green-400" />
          Photo Captured
        </div>
      </div>

      {/* Bottom Controls */}
      <div className="absolute bottom-0 left-0 right-0 z-20 p-6 bg-gradient-to-t from-black/80 to-transparent">
        {/* Action Buttons */}
        <div className="flex items-center justify-center gap-4">
          {/* Retake Button */}
          <button
            onClick={retakePhoto}
            className="flex items-center gap-2 rounded-full bg-white/20 px-6 py-3 font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/30"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Retake
          </button>

          {/* Analyze Button */}
          <button
            onClick={analyzeImage}
            className="flex items-center gap-2 rounded-full bg-green-500 px-8 py-3 font-semibold text-white shadow-lg transition-colors hover:bg-green-600"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
            </svg>
            Analyze
          </button>
        </div>
      </div>
    </>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black">
      {/* Hidden canvas for image capture */}
      <canvas ref={canvasRef} className="hidden" />

      {/* Idle State */}
      {state === 'idle' && renderIdleState()}

      {/* Requesting Permission State */}
      {state === 'requesting' && renderRequestingState()}

      {/* Error State */}
      {state === 'error' && renderErrorState()}

      {/* Analyzing State */}
      {state === 'analyzing' && renderAnalyzingState()}

      {/* Active Camera State */}
      {(state === 'active') && (
        <div className="relative h-full w-full overflow-hidden">
          {/* Video Feed */}
          <video
            ref={videoRef}
            className="h-full w-full object-cover"
            playsInline
            muted
            autoPlay
          />

          {/* Overlay Guide Frame */}
          <div className="absolute inset-0 flex items-center justify-center">
            {/* Scan Area Frame */}
            <div className="relative">
              {/* Corner markers */}
              <div className="absolute -top-4 -left-4 h-8 w-8 border-t-4 border-l-4 border-white" />
              <div className="absolute -top-4 -right-4 h-8 w-8 border-t-4 border-r-4 border-white" />
              <div className="absolute -bottom-4 -left-4 h-8 w-8 border-b-4 border-l-4 border-white" />
              <div className="absolute -bottom-4 -right-4 h-8 w-8 border-b-4 border-r-4 border-white" />
              
              {/* Center frame */}
              <div className="h-[60vh] w-[80vw] max-w-md border-2 border-white/40 rounded-2xl" />
            </div>
          </div>

          {/* Camera Controls */}
          {renderCameraControls()}
        </div>
      )}

      {/* Preview State */}
      {state === 'preview' && capturedImage && (
        <div className="relative h-full w-full overflow-hidden">
          {/* Captured Image */}
          <img
            src={capturedImage}
            alt="Captured preview"
            className="h-full w-full object-contain bg-black"
          />

          {/* Preview Controls */}
          {renderPreviewControls()}
        </div>
      )}
    </div>
  );
}