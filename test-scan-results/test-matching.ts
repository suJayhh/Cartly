/**
 * Matching Pipeline Enhancement Test
 *
 * Tests the category-scoped matching against the DB directly.
 * Verifies that the 6 items from the test cart image can be matched
 * after the grocery essentials seed and category enhancements.
 *
 * Usage: npx tsx test-scan-results/test-matching.ts
 */

import { matchProduct } from '../src/lib/services/product-matching';
import type { MatchInput, ProductMatch } from '../src/lib/services/product-matching';

// Test items matching the 6 items Gemini extracted from the cart image
// (as recorded in manual-log.md)
const TEST_CASES: { label: string; input: MatchInput; expectMatch: boolean }[] = [
  // 1. Mangoes → was already matching before
  {
    label: 'mangoes',
    input: { rawText: 'mangoes', category: 'produce' },
    expectMatch: true,
  },
  // 2. Oranges → should match after category scoping + essentials seed
  {
    label: 'oranges',
    input: { rawText: 'oranges', category: 'produce' },
    expectMatch: true,
  },
  // 3. Cilantro → should match after category scoping + essentials seed
  {
    label: 'cilantro',
    input: { rawText: 'cilantro', category: 'produce' },
    expectMatch: true,
  },
  // 4. Vital Farms eggs → should match "Pasture-Raised Eggs" after essentials seed
  {
    label: 'eggs',
    input: { rawText: 'Vital Farms Pasture-Raised Eggs', category: 'dairy' },
    expectMatch: true,
  },
  // 5. Bob's Red Mill Almond Flour → may match after essentials seed
  {
    label: 'almond flour',
    input: { rawText: "Bob's Red Mill Super-Fine Almond Flour", category: 'pantry' },
    expectMatch: true,
  },
  // 6. Bob's Red Mill Rolled Oats → may match after essentials seed
  {
    label: 'rolled oats',
    input: { rawText: "Bob's Red Mill Extra Thick Rolled Oats", category: 'pantry' },
    expectMatch: true,
  },
];

async function main() {
  console.log('━'.repeat(60));
  console.log('🧪 Enhanced Matching Pipeline Test');
  console.log('━'.repeat(60));
  console.log(`Testing ${TEST_CASES.length} items with category-scoped matching...\n`);

  let passed = 0;
  let failed = 0;

  for (const tc of TEST_CASES) {
    console.log(`📋 Testing: "${tc.label}" (category: ${tc.input.category || 'none'})`);
    console.log(`   Raw text: "${tc.input.rawText}"`);

    const start = Date.now();
    const result: ProductMatch = await matchProduct(tc.input);
    const elapsed = Date.now() - start;

    const matched = result.matched;
    const status = matched ? '✅ MATCHED' : '❌ NO MATCH';

    console.log(`   ${status} | strategy: ${result.strategy} | confidence: ${result.confidence}% | time: ${elapsed}ms`);
    if (matched) {
      console.log(`   → Product: ${result.brand ? `[${result.brand}] ` : ''}${result.productName} (ID: ${result.productId})`);
    }
    console.log();

    if (matched) {
      passed++;
    } else {
      failed++;
    }
  }

  console.log('━'.repeat(60));
  console.log(`📊 RESULTS: ${passed}/${TEST_CASES.length} matched, ${failed} unmatched`);

  if (passed >= 5) {
    console.log('🎉 PASS — 5+ items matched successfully!');
  } else if (passed >= 3) {
    console.log('⚠️  PARTIAL — 3-4 items matched, needs review');
  } else {
    console.log('💔 FAIL — fewer than 3 items matched');
  }
  console.log('━'.repeat(60));
}

main().catch((err) => {
  console.error('Test failed with error:', err);
  process.exit(1);
});
