/**
 * Vision Recognition Pipeline Test
 *
 * Tests the end-to-end Gemini vision recognition against the gold standard
 * defined in Expected Output.md.
 *
 * Usage: npx tsx tests/e2e/scan-pipeline.manual.ts
 *
 * Requires: GEMINI_API_KEY set in .env.local or environment
 */

import * as fs from 'fs';
import * as path from 'path';

// Load .env.local
const envPath = path.join(__dirname, '..', '..', '.env.local');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf-8');
  for (const line of envContent.split('\n')) {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith('#')) {
      const [key, ...rest] = trimmed.split('=');
      if (key && rest.length > 0 && !process.env[key.trim()]) {
        process.env[key.trim()] = rest.join('=').trim();
      }
    }
  }
}

// Gold standard from Expected Output.md
const EXPECTED_ITEMS = [
  'red onions',
  'bag of oranges',
  "bag of Bob's Red Mill super-fine almond flour",
  "bag of Bob's Red Mill extra thick rolled oats",
  'carton of Vital Farms pasture-raised eggs',
  'bunch of cilantro',
];

// Pass threshold: at least 4 out of 6 items
const PASS_THRESHOLD = 4;

function normalizeItem(item: string): string {
  return item.toLowerCase().replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, ' ').trim();
}

async function analyzeImage(imagePath: string): Promise<string[]> {
  const apiKey = process.env.GEMINI_API_KEY || process.env.NEXT_PUBLIC_GEMINI_API_KEY;
  if (!apiKey) {
    console.error('❌ GEMINI_API_KEY not found in environment or .env.local');
    process.exit(1);
  }

  // Read image as base64
  const imageBuffer = fs.readFileSync(imagePath);
  const base64Data = imageBuffer.toString('base64');

  const model = 'gemini-flash-lite-latest';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  const systemPrompt = `You are a grocery item identifier for a Canadian grocery shopping app.

Rules — follow every one exactly:
1. Respond ONLY with a JSON array of item names. No greetings, explanations, apologies, caveats, or any other text.
2. Use the most common, everyday Canadian English name for each item.
3. For fresh produce and unpackaged goods: list only the generic item name.
4. For packaged/branded items: include the brand AND flavour/variant.
5. If a quantity is clearly visible, append it.
6. This is a Canadian-only product. Use Canadian brand names and spellings.
7. If you cannot identify an item, omit it entirely.
8. Return an empty array [] if no grocery items are detected.`;

  console.log('📤 Sending image to Gemini API...');

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      system_instruction: {
        parts: [{ text: systemPrompt }]
      },
      contents: [{
        role: 'user',
        parts: [{
          inline_data: { mime_type: 'image/jpeg', data: base64Data }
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

  console.log(`📥 Response status: ${response.status}`);

  if (!response.ok) {
    const errorBody = await response.text();
    console.error(`❌ API error: ${errorBody}`);
    process.exit(1);
  }

  const data = await response.json();
  const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;

  if (!rawText) {
    console.error('❌ No text returned from Gemini');
    return [];
  }

  // Parse response
  let cleaned = rawText.trim();
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*\n?/i, '').replace(/\n?```\s*$/, '').trim();
  }

  try {
    const parsed = JSON.parse(cleaned);
    if (Array.isArray(parsed)) {
      return parsed.map((item: unknown) => {
        if (typeof item === 'string') return item;
        if (item && typeof item === 'object' && item !== null) {
          const obj = item as Record<string, unknown>;
          return String(obj.name || obj.item || '');
        }
        return String(item);
      }).filter(Boolean);
    }
    console.error('❌ Expected JSON array but got:', typeof parsed);
    return [];
  } catch {
    console.error('❌ JSON parse failed:', cleaned.slice(0, 200));
    return [];
  }
}

function scoreResults(detected: string[]): { score: number; matched: string[]; missed: string[]; extra: string[] } {
  const detectedNormalized = detected.map(normalizeItem);
  const expectedNormalized = EXPECTED_ITEMS.map(normalizeItem);

  const matched: string[] = [];
  const missed: string[] = [];

  for (const expected of expectedNormalized) {
    const found = detectedNormalized.some(d =>
      d.includes(expected) || expected.includes(d) ||
      d.split(' ').some(token => token.length > 3 && expected.includes(token))
    );
    if (found) {
      matched.push(expected);
    } else {
      missed.push(expected);
    }
  }

  const extra = detectedNormalized.filter(d =>
    !expectedNormalized.some(e => d.includes(e) || e.includes(d))
  );

  return { score: matched.length, matched, missed, extra };
}

async function main() {
  console.log('━'.repeat(50));
  console.log('🧪 Cartly Vision Pipeline Test');
  console.log('━'.repeat(50));

  // Place a sanitized receipt image at tests/fixtures/test-cart-image.png before running
  const imagePath = path.join(__dirname, '..', 'fixtures', 'test-cart-image.png');

  if (!fs.existsSync(imagePath)) {
    console.error(`❌ Test image not found at: ${imagePath}`);
    console.error('   Place a sanitized receipt image there to run this manual test.');
    process.exit(1);
  }

  console.log(`📷 Test image: tests/fixtures/test-cart-image.png`);
  console.log(`🎯 Model: gemini-flash-lite-latest`);
  console.log(`📋 Expected items: ${EXPECTED_ITEMS.length}`);
  console.log(`✅ Pass threshold: ${PASS_THRESHOLD}/${EXPECTED_ITEMS.length}`);
  console.log('━'.repeat(50));

  const start = Date.now();
  const detected = await analyzeImage(imagePath);
  const elapsed = ((Date.now() - start) / 1000).toFixed(1);

  console.log(`\n⏱️  Response time: ${elapsed}s`);
  console.log(`🔍 Detected ${detected.length} items:`);
  detected.forEach((item, i) => console.log(`   ${i + 1}. ${item}`));

  const { score, matched, missed, extra } = scoreResults(detected);

  console.log(`\n━`.repeat(50));
  console.log(`📊 Score: ${score}/${EXPECTED_ITEMS.length}`);

  if (matched.length > 0) {
    console.log(`\n✅ Matched (${matched.length}):`);
    matched.forEach(item => console.log(`   ✓ ${item}`));
  }

  if (missed.length > 0) {
    console.log(`\n❌ Missed (${missed.length}):`);
    missed.forEach(item => console.log(`   ✗ ${item}`));
  }

  if (extra.length > 0) {
    console.log(`\n➕ Extra detected (${extra.length}):`);
    extra.forEach(item => console.log(`   + ${item}`));
  }

  console.log(`\n━`.repeat(50));
  if (score >= PASS_THRESHOLD) {
    console.log(`🎉 PASS — ${score}/${EXPECTED_ITEMS.length} items matched (threshold: ${PASS_THRESHOLD})`);
  } else {
    console.log(`💔 FAIL — ${score}/${EXPECTED_ITEMS.length} items matched (threshold: ${PASS_THRESHOLD})`);
  }
  console.log(`━`.repeat(50));
}

main().catch((err) => {
  console.error('Test failed with error:', err);
  process.exit(1);
});
