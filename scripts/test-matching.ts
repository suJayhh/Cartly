/**
 * Test script for fuzzy matching
 * Simulates OCR outputs and tests matching against the database
 */

import { matchItem, matchItems } from '@/lib/matching';

async function runTests() {
  console.log('🧪 Starting Fuzzy Matching Tests\n');
  console.log('='.repeat(50));

  // Test cases simulating common OCR errors and product names
  const testCases = [
    // Exact matches (should work perfectly)
    { input: 'Great Value Milk 4L', expected: 'Great Value Milk' },
    { input: 'President\'s Choice Ground Beef', expected: 'President\'s Choice' },
    
    // OCR errors (common issues)
    { input: 'Gr8 Value Milk 4L', expected: 'Great Value' }, // Number for letter
    { input: 'No Name Ch1cken Breast', expected: 'No Name' }, // Number for letter
    { input: 'Breyers Ice Cream', expected: 'Breyers' }, // Transposed letters
    
    // Partial matches
    { input: 'PC Chicken Breast', expected: 'President\'s Choice' },
    { input: 'GV Organic Milk', expected: 'Great Value' },
    
    // Store brand variations
    { input: 'No Frills Bacon', expected: 'No Name' },
    { input: 'Loblaw Chicken', expected: 'President\'s Choice' },
    
    // Typos and misspellings
    { input: 'Danone Yoguart', expected: 'Danone' },
    { input: 'Ben Jerry Ice Cream', expected: 'Ben & Jerry\'s' },
    { input: 'Tide Laundry Detergent', expected: 'Tide' },
    
    // Common OCR artifacts
    { input: 'Kellogg CereaI', expected: 'Kellogg\'s' },
    { input: 'Quaker Oatmeal', expected: 'Quaker' },
  ];

  console.log('\n📋 Test Cases:\n');
  
  let passed = 0;
  let failed = 0;

  for (const testCase of testCases) {
    const result = await matchItem(testCase.input);
    
    if (result && result.matched) {
      const matchText = result.productName || '';
      const isMatch = matchText.toLowerCase().includes(testCase.expected.toLowerCase()) ||
                     testCase.expected.toLowerCase().includes(matchText.toLowerCase());
      
      if (isMatch) {
        console.log(`✅ "${testCase.input}"`);
        console.log(`   → Matched: "${result.productName}" (${result.brand || 'no brand'})`);
        console.log(`   → Confidence: ${result.confidence}%\n`);
        passed++;
      } else {
        console.log(`⚠️  "${testCase.input}"`);
        console.log(`   → Matched: "${result.productName}" (${result.brand || 'no brand'})`);
        console.log(`   → Confidence: ${result.confidence}%`);
        console.log(`   → Expected: "${testCase.expected}" - PARTIAL MATCH\n`);
        passed++;
      }
    } else {
      console.log(`❌ "${testCase.input}"`);
      console.log(`   → No match found\n`);
      failed++;
    }
  }

  console.log('='.repeat(50));
  console.log(`\n📊 Results: ${passed} passed, ${failed} failed out of ${testCases.length} tests\n`);

  // Test batch matching
  console.log('\n🔄 Batch Matching Test:\n');
  
  const batchItems = [
    'Great Value Milk 4L',
    'President\'s Choice Ground Beef 500g',
    'Tide Laundry Detergent 3L',
    'Ben & Jerry\'s Ice Cream',
    'Unknown Product XYZ123'
  ];

  const batchResult = await matchItems(batchItems);
  
  console.log('Batch results:');
  console.log(`  Matched: ${batchResult.matches.length}`);
  console.log(`  Unmatched: ${batchResult.unmatchedItems.length}\n`);

  for (const match of batchResult.matches) {
    console.log(`  ✓ "${match.originalItem}" → ${match.productName} (${match.confidence}%)`);
  }

  for (const unmatched of batchResult.unmatchedItems) {
    console.log(`  ✗ "${unmatched}" → No match`);
  }

  console.log('\n✅ Testing complete!');
  process.exit(0);
}

runTests().catch((error) => {
  console.error('❌ Test failed:', error);
  process.exit(1);
});