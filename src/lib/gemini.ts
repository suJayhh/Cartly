import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.NEXT_PUBLIC_GEMINI_API_KEY!);

/**
 * Hardened Gemini cart image analyzer.
 * Extracts structured grocery items with brand, variant, and category metadata
 * to maximize downstream matching accuracy.
 */

export interface ExtractedItem {
  /** Full product name as it appears or should appear on receipt */
  name: string;
  /** Brand name extracted */
  brand?: string;
  /** Size/weight variant (e.g., "500ml", "1kg", "12-pack") */
  size?: string;
  /** Product category hint (produce, dairy, pantry, pharmacy, etc.) */
  category?: string;
}

export interface CartAnalysisResult {
  items: ExtractedItem[];
  /** Overall confidence 0-1 (0.9+ = very reliable detection) */
  confidence: number;
  /** Any warnings or issues detected */
  warnings?: string[];
}

/** Validate and normalize Gemini's extraction response */
function validateExtractionResponse(data: unknown): ExtractedItem[] {
  if (!data || typeof data !== 'object') {
    return [];
  }

  const obj = data as Record<string, unknown>;
  const itemsVal = obj.items;
  
  if (!Array.isArray(itemsVal) || itemsVal.length === 0) {
    // Try alternative keys Gemini might use
    for (const key of Object.keys(obj)) {
      const val = obj[key];
      if (Array.isArray(val) && val.length > 0) {
        return extractItems(val as Record<string, unknown>[]);
      }
    }
    return [];
  }

  return extractItems(itemsVal as Record<string, unknown>[]);
}

/** Helper to convert raw objects to ExtractedItem array */
function extractItems(raw: Record<string, unknown>[]): ExtractedItem[] {
  const results: ExtractedItem[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const name = typeof item.name === 'string' ? item.name.trim() : '';
    if (!name) continue;
    
    const extracted: ExtractedItem = { name };
    if (typeof item.brand === 'string' && item.brand.trim()) {
      extracted.brand = item.brand.trim();
    }
    if (typeof item.size === 'string' && item.size.trim()) {
      extracted.size = item.size.trim();
    }
    if (typeof item.category === 'string' && item.category.trim()) {
      extracted.category = item.category.trim();
    }
    results.push(extracted);
  }
  return results;
}

/** Build the structured prompt for cart image analysis */
function buildCartAnalysisPrompt(): string {
  return `You are a grocery receipt scanning assistant. Analyze this image and extract all visible grocery items.

**Extraction Guidelines:**
1. Extract each distinct grocery product you see
2. For each item, determine:
   - **name**: The full product name (e.g., "Bananas", "Tylenol Extra Strength Caplets 500mg")
   - **brand**: The manufacturer brand if visible (e.g., "Tylenol", "PC", "President's Choice", "Irresistibles")
   - **size**: The size/weight/pack variant if visible (e.g., "1kg", "500ml", "12-pack", "500mg")
   - **category**: Classify into one of: "produce", "dairy", "pantry", "pharmacy", "beverages", "bakery", "meat", "frozen", "snacks", "other"
3. Be thorough - include every item visible
4. If an item is partially visible or unclear, still include it with your best guess
5. Separate identical items (e.g., "3 Bananas" → extract as one item "Bananas" with count implied)

**Response Schema (JSON only):**
\`\`\`json
{
  "items": [
    {
      "name": "string (required)",
      "brand": "string (optional)",
      "size": "string (optional)",
      "category": "string (optional, one of listed categories)"
    }
  ]
}
\`\`\``;
}

const MAX_RETRIES = 2;

export async function analyzeCartImage(imageBase64: string): Promise<CartAnalysisResult> {
  const model = genAI.getGenerativeModel({ 
    model: "gemini-flash-lite-latest",
    generationConfig: {
      responseMimeType: "application/json",
      temperature: 0.1,
    }
  });
  
  const imagePart = {
    inlineData: {
      data: imageBase64.replace(/^data:image\/\w+;base64,/, ''),
      mimeType: "image/jpeg"
    }
  };
  
  const prompt = buildCartAnalysisPrompt();
  
  let retries = 0;
  
  while (retries <= MAX_RETRIES) {
    try {
      const result = await model.generateContent([imagePart, prompt]);
      const text = result.response.text();
      console.log("Gemini extraction response (attempt", retries + 1, "):", text.substring(0, 200));

      // Strip markdown code block wrapper if present
      const cleanText = text.replace(/^```(?:json)?\n/, '').replace(/\n```$/, '');
      const parsed = JSON.parse(cleanText);
      
      const items = validateExtractionResponse(parsed);
      
      if (items.length > 0) {
        return {
          items,
          confidence: items.length >= 3 ? 0.9 : 0.75,
          warnings: items.length < 2 ? ['Few items detected - image quality may be poor'] : undefined,
        };
      }

      // No valid items found - retry
      retries++;
      console.warn(`Extraction returned no valid items (attempt ${retries}/${MAX_RETRIES}), retrying...`);
      
    } catch (error) {
      retries++;
      if (retries <= MAX_RETRIES) {
        console.error(`Gemini extraction failed (attempt ${retries}/${MAX_RETRIES}):`, error);
      } else {
        console.error("Gemini extraction failed after retries:", error);
      }
    }
  }

  // All attempts exhausted or failed
  return {
    items: [],
    confidence: 0,
    warnings: ['Failed to extract items from image after multiple attempts'],
  };
}