'use client';



interface MatchedItemRowProps {
  /** OCR text from the image */
  originalText: string;
  /** Matched product name */
  productName: string;
  /** Brand name (if any) */
  brand: string | null;
  /** Generic/description name (if any) */
  genericName: string | null;
  /** Match confidence score (0-100) */
  confidence: number;
  /** Price at store A (e.g. Loblaws) */
  priceA: number | null;
  /** Store A label */
  storeALabel: string;
  /** Price at store B (e.g. No Frills) */
  priceB: number | null;
  /** Store B label */
  storeBLabel: string;
  /** Savings amount (lower minus higher, or null if same/missing) */
  savings: number | null;
  /** Which store is cheaper: 'A' | 'B' | 'same' | null */
  cheaper: 'A' | 'B' | 'same' | null;
}

export default function MatchedItemRow({
  originalText,
  productName,
  brand,
  genericName,
  confidence,
  priceA,
  storeALabel,
  priceB,
  storeBLabel,
  savings,
  cheaper,
}: MatchedItemRowProps) {
  return (
    <div className="flex items-start gap-3 p-3 rounded-xl bg-white/5 border border-white/5">
      {/* Match indicator */}
      <div className="w-8 h-8 rounded-full bg-[#065f18]/20 flex items-center justify-center flex-shrink-0 mt-0.5">
        <span className="material-symbols-outlined text-[#a3f69c] text-lg">check_circle</span>
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0 space-y-1.5">
        {/* Product name + confidence */}
        <div className="flex items-center gap-2">
          <p className="text-white text-sm font-medium truncate">
            {brand ? `${brand} ${productName}` : productName}
          </p>
          <span className="text-[10px] text-[#a3f69c] bg-[#065f18]/30 px-1.5 py-0.5 rounded-full flex-shrink-0">
            {confidence}%
          </span>
        </div>

        {/* Generic name / OCR text */}
        {(genericName || originalText) && (
          <div className="flex items-center gap-2">
            {genericName && (
              <span className="text-[11px] text-white/40 italic">{genericName}</span>
            )}
            {originalText && originalText !== productName && (
              <span className="text-[10px] text-white/30 truncate">&ldquo;{originalText}&rdquo;</span>
            )}
          </div>
        )}

        {/* Price comparison */}
        <div className="flex items-center gap-3 pt-1">
          <PriceChip label={storeALabel} price={priceA} highlighted={cheaper === 'A'} />
          <span className="text-white/20 text-xs">vs</span>
          <PriceChip label={storeBLabel} price={priceB} highlighted={cheaper === 'B'} />
          {savings !== null && savings > 0 && (
            <span className="text-[11px] text-[#a3f69c] ml-auto flex-shrink-0">
              Save ${savings.toFixed(2)}
            </span>
          )}
          {cheaper === 'same' && (
            <span className="text-[11px] text-white/30 ml-auto flex-shrink-0">Same price</span>
          )}
        </div>
      </div>
    </div>
  );
}

function PriceChip({ label, price, highlighted }: { label: string; price: number | null; highlighted: boolean }) {
  return (
    <div className={`text-xs px-2 py-1 rounded-lg ${
      highlighted
        ? 'bg-[#065f18]/30 text-[#a3f69c] border border-[#065f18]/40'
        : price !== null
        ? 'bg-white/10 text-white/70 border border-white/10'
        : 'bg-white/5 text-white/30 border border-white/5'
    }`}>
      <span className="text-[10px] opacity-70">{label}</span>{' '}
      {price !== null ? `$${price.toFixed(2)}` : '—'}
    </div>
  );
}
