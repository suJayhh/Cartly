# Testing Cartly
[[README]] | [[ROADMAP]] | [[PROJECT_SNAPSHOT]] | [[PROJECT_COMPLETION_SUMMARY]] | [[change]]

## 1. Vision Recognition Pipeline (Unit Testing)

For verifying the production AI vision pipeline, we use a dedicated unit test suite.

### Test Environment
- **Location:** `/Test Scan Output/`
- **Reference Model:** `Gemini-Flash-Lite-Latest`
- **Target Image:** `test photo of grocery cart.png`

### Running the Test
1.  Ensure `GEMINI_API_KEY` is set in `.env.local`.
2.  Upload the test photo in the `/scan` page or run the verification script.
3.  Compare the output against the "Gold Standard" in [Expected Output.md](file:///c:/Users/jayde/Desktop/Coding Projects/Cartly2/Test Scan Output/Expected Output.md).

### Success Criteria
The test is considered a **PASS** if at least **4 out of 6** items are correctly identified and matched, with quantity descriptors (e.g., "bag of") correctly filtered out.

---

## 2. Testing Without Camera/Gemini (Mock Mode)


Cartly can be tested without a camera or Gemini API key by using mock data that simulates receipt scanning. This is ideal for development and UI testing.

## Mock Data Mode

The app automatically uses mock data when:
- No Gemini API key is configured (`.env.local` without `GEMINI_API_KEY`)
- Camera is not available or denied
- During development (`npm run dev` without API keys)

## Testing Flow

### 1. Home Page
- Select a store to browse products
- Browse available deals and promotions
- View product catalog by category

### 2. Scan Page
- Click "Simulate Scan" button to add mock items to cart
- View parsed receipt items
- See confidence scores for each item match

### 3. List Page
- View your shopping cart
- See savings calculator showing:
  - Total at current store
  - Price comparison with nearby stores
  - Potential savings recommendations
- Add/remove items manually

## Test Scenarios

### Empty Cart
- Shows empty state with "Add items to your list" message
- Displays suggested products based on popular items

### Single Item
- Shows basic savings calculation
- Compares price across 2-3 nearby stores
- Simple item detail view

### Full Cart (Recommended for Testing)
- Shows full comparison across all nearby stores
- Calculates total savings between stores
- Demonstrates price comparison UI
- Tests performance with multiple items

## Available Mock Data

Located in `src/lib/mockScanResults.ts`:
- `MOCK_RECEIPT_ITEMS` - 10 realistic grocery items
- `TEST_SCENARIOS` - Pre-configured test scenarios
  - `fullCart`: All 10 items
  - `singleItem`: One test item
  - `multipleDeals`: Items with active deals

Located in `src/lib/testData.ts`:
- `SAMPLE_PRODUCTS` - 5 sample products with UPC codes
- `SAMPLE_STORES` - 3 sample stores (Walmart, No Frills, Loblaws)
- `SAMPLE_CART` - Pre-built cart for quick testing

## Sample Receipt

A sample receipt file is available at:
```
public/test/sample-receipt.txt
```

This can be used for manual testing or as reference when creating new mock data.

## Running Tests

```bash
# Start development server
npm run dev

# The app will use mock data automatically
# Visit http://localhost:3000
```

## Debug Mode

To see mock data in console:
```typescript
import { getMockScanResults } from '@/lib/mockScanResults';

const results = getMockScanResults();
console.log('Mock scan results:', results);
```
