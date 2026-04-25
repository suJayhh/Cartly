/**
 * Gemini API Response Parsing Utilities
 *
 * Handles parsing of Gemini vision API responses, extracting grocery item names
 * from the raw text returned by the model.
 */

export interface GeminiParseResult {
  success: boolean;
  items: string[];
  rawText: string;
  error?: string;
}

function extractItemName(item: unknown): string {
  if (typeof item === 'string') return item;
  if (item && typeof item === 'object' && 'name' in item) {
    return typeof item.name === 'string' ? item.name : String(item.name);
  }
  if (item && typeof item === 'object' && 'item' in item) {
    return typeof item.item === 'string' ? item.item : String(item.item);
  }
  return '';
}

function isRecordWithArray(obj: unknown, key: string): obj is Record<string, unknown[]> {
  return (
    typeof obj === 'object' &&
    obj !== null &&
    key in obj &&
    Array.isArray((obj as Record<string, unknown>)[key])
  );
}

/**
 * Extract a JSON array of strings from Gemini's raw response text.
 *
 * Handles markdown code fences that Gemini sometimes wraps its JSON output in
 * despite the application/json response_mime_type.
 *
 * Strict mode: expects a bare JSON array of strings only.
 * Loose mode: falls back to extracting arrays from object wrappers.
 */
export function extractJsonArray(
  rawText: string,
  strict: boolean = true
): GeminiParseResult {
  if (!rawText || rawText.trim().length === 0) {
    return { success: false, items: [], rawText, error: 'Empty response from Gemini' };
  }

  let cleaned = rawText.trim();

  // Strip markdown code fences
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*\n?/i, '').replace(/\n?```\s*$/, '');
    cleaned = cleaned.trim();
  }

  try {
    const parsed: unknown = JSON.parse(cleaned);

    // Strict mode: only accept a bare array
    if (strict) {
      if (!Array.isArray(parsed)) {
        return { success: false, items: [], rawText, error: `Expected JSON array but got ${typeof parsed}` };
      }
      const items: string[] = parsed.map(extractItemName).filter(Boolean);
      return { success: true, items, rawText };
    }

    // Loose mode: handle object wrappers as fallback
    if (Array.isArray(parsed)) {
      const items = parsed.map(extractItemName).filter(Boolean);
      return { success: true, items, rawText };
    }

    // Handle { items: [...] }, { products: [...] }, { groceries: [...] }
    for (const key of ['items', 'products', 'groceries']) {
      if (isRecordWithArray(parsed, key)) {
        const items = parsed[key].map(extractItemName).filter(Boolean);
        return { success: true, items, rawText };
      }
    }

    return { success: false, items: [], rawText, error: `Unexpected JSON structure: ${JSON.stringify(parsed).slice(0, 100)}` };
  } catch (e) {
    const message = e instanceof Error ? e.message : 'unknown error';
    return { success: false, items: [], rawText, error: `JSON parse failed: ${message}` };
  }
}
