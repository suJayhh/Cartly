'use client';

interface ScanningLoaderProps {
  status?: string;
}

export function ScanningLoader({ status = 'Analyzing receipt...' }: ScanningLoaderProps) {
  return (
    <div className="flex flex-col items-center justify-center py-8 animate-fadeIn">
      {/* Scanning animation */}
      <div className="relative mb-5">
        {/* Outer pulse ring */}
        <div className="absolute inset-0 w-24 h-24 rounded-full border-2 border-[#10b981]/30 animate-ping" />
        {/* Middle ring */}
        <div className="absolute inset-0 w-24 h-24 rounded-full border-2 border-[#10b981]/20 animate-pulse scale-110" />
        {/* Center circle */}
        <div className="relative w-24 h-24 rounded-full bg-gradient-to-br from-[#10b981]/20 to-[#065f18]/20 flex items-center justify-center border-2 border-[#10b981]/40">
          <div className="flex flex-col items-center gap-1">
            <span className="material-symbols-outlined text-3xl text-[#34d399] animate-pulse">
              auto_awesome
            </span>
          </div>
        </div>
        {/* Scanning beam effect */}
        <div className="absolute inset-x-0 top-1/2 h-0.5 bg-gradient-to-r from-transparent via-[#10b981]/60 to-transparent animate-scanBeam" />
      </div>

      {/* Status text */}
      <p className="text-sm font-medium text-white/80 mb-1">{status}</p>
      <p className="text-xs text-white/40 animate-pulse">This may take a few seconds...</p>

      {/* Dots animation */}
      <div className="flex items-center gap-1.5 mt-3">
        <div className="w-1.5 h-1.5 rounded-full bg-[#10b981] animate-bounce" style={{ animationDelay: '0ms' }} />
        <div className="w-1.5 h-1.5 rounded-full bg-[#10b981] animate-bounce" style={{ animationDelay: '150ms' }} />
        <div className="w-1.5 h-1.5 rounded-full bg-[#10b981] animate-bounce" style={{ animationDelay: '300ms' }} />
      </div>
    </div>
  );
}
