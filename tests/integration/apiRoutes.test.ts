import { describe, it, expect, vi, beforeEach } from 'vitest';

// ─── Mocks ───────────────────────────────────────────────────────────────────
// vi.mock is hoisted — factories must be self-contained (no top-level refs).

vi.mock('@/db', () => {
  const mockRun = vi.fn();
  const mockSelect = vi.fn();
  return {
    db: {
      run: mockRun,
      select: mockSelect,
      query: { products: { findFirst: vi.fn() } },
    },
    __mockRun: mockRun,
    __mockSelect: mockSelect,
  };
});

vi.mock('@/lib/gemini', () => {
  const mockAnalyze = vi.fn();
  return {
    analyzeCartImage: mockAnalyze,
    __mockAnalyzeCartImage: mockAnalyze,
  };
});

vi.mock('@/lib/services/price-comparison', () => {
  const mockPrices = vi.fn();
  const mockBatchSavings = vi.fn((comparisons: unknown[], homeStoreId: string) => ({
    items: [],
    totalHomeStoreCost: 0,
    totalBestCost: 0,
    totalSavings: 0,
    totalSavingsPercentage: 0,
    topSavingsItems: [],
  }));
  return {
    getProductPrices: mockPrices,
    calculateBatchSavings: mockBatchSavings,
    __mockGetProductPrices: mockPrices,
  };
});

vi.mock('@/lib/services/product-matching', () => {
  const mockMatch = vi.fn();
  return {
    matchProduct: mockMatch,
    __mockMatchProduct: mockMatch,
  };
});

// Import the mocked modules to grab the mock functions
const { db, __mockRun: mockDbRun, __mockSelect: mockDbSelect } = await import('@/db') as unknown as {
  db: { run: ReturnType<typeof vi.fn>; select: ReturnType<typeof vi.fn> };
  __mockRun: ReturnType<typeof vi.fn>;
  __mockSelect: ReturnType<typeof vi.fn>;
};

const { __mockAnalyzeCartImage: mockAnalyzeCartImage } = await import('@/lib/gemini') as unknown as {
  __mockAnalyzeCartImage: ReturnType<typeof vi.fn>;
};

const { __mockGetProductPrices: mockGetProductPrices } = await import('@/lib/services/price-comparison') as unknown as {
  __mockGetProductPrices: ReturnType<typeof vi.fn>;
};

const { __mockMatchProduct: mockMatchProduct } = await import('@/lib/services/product-matching') as unknown as {
  __mockMatchProduct: ReturnType<typeof vi.fn>;
};

// Import route handlers AFTER mocks
import { GET as healthGET } from '@/app/api/health/route';
import { POST as resolveMatchPOST } from '@/app/api/scan/resolve-match/route';
import { POST as analyzeImagePOST } from '@/app/api/scan/analyze-image/route';

// Helper to build a Request-like object
function makeRequest(body: unknown): Request {
  return new Request('http://localhost/api/test', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

describe('API Routes Integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // ─── /api/health ───────────────────────────────────────────────────────────
  describe('GET /api/health', () => {
    it('returns healthy when DB is connected', async () => {
      mockDbRun.mockResolvedValueOnce(undefined);
      const response = await healthGET();
      expect(response.status).toBe(200);
      const json = await response.json();
      expect(json.status).toBe('healthy');
      expect(json.database).toBe('connected');
      expect(json.service).toBe('Cartly API');
      expect(json.timestamp).toBeDefined();
    });

    it('returns unhealthy when DB is disconnected', async () => {
      mockDbRun.mockRejectedValueOnce(new Error('Connection refused'));
      const response = await healthGET();
      expect(response.status).toBe(503);
      const json = await response.json();
      expect(json.status).toBe('unhealthy');
      expect(json.database).toBe('disconnected');
      expect(json.error).toContain('Connection refused');
    });
  });

  // ─── /api/scan/resolve-match ───────────────────────────────────────────────
  describe('POST /api/scan/resolve-match', () => {
    it('returns 400 when missing required fields', async () => {
      const response = await resolveMatchPOST(makeRequest({}));
      expect(response.status).toBe(400);
      const json = await response.json();
      expect(json.error).toContain('required');
    });

    it('returns 400 when originalName is missing', async () => {
      const response = await resolveMatchPOST(makeRequest({ productId: 'p1' }));
      expect(response.status).toBe(400);
    });

    it('returns 400 when productId is missing', async () => {
      const response = await resolveMatchPOST(makeRequest({ originalName: 'Milk' }));
      expect(response.status).toBe(400);
    });

    it('returns 404 when product not found', async () => {
      mockDbSelect.mockReturnValueOnce({ from: () => ({ where: () => ({ limit: () => Promise.resolve([]) }) }) });
      const response = await resolveMatchPOST(makeRequest({ originalName: 'Milk', productId: 'unknown' }));
      expect(response.status).toBe(404);
      const json = await response.json();
      expect(json.error).toContain('not found');
    });

    it('returns resolved product with pricing when found', async () => {
      const product = {
        id: 'p1',
        normalizedName: 'Milk 2%',
        brand: 'Dairyland',
        genericName: 'milk',
        category: 'dairy',
        standardUnit: '4L',
      };

      mockDbSelect.mockReturnValueOnce({
        from: () => ({
          where: () => ({
            limit: () => Promise.resolve([product]),
          }),
        }),
      });

      mockDbSelect.mockReturnValueOnce({
        from: () => Promise.resolve([
          { id: 'store-a', name: 'Store A' },
          { id: 'store-b', name: 'Store B' },
        ]),
      });

      mockGetProductPrices.mockResolvedValueOnce({
        productId: 'p1',
        productName: 'Milk 2%',
        prices: [
          { storeId: 'store-a', storeName: 'Store A', price: 3.99, isFlyerDeal: false, isBestPrice: true },
          { storeId: 'store-b', storeName: 'Store B', price: 4.49, isFlyerDeal: false, isBestPrice: false },
        ],
        bestPrice: 3.99,
        bestPriceStore: 'Store A',
        averagePrice: 4.24,
        priceRange: { min: 3.99, max: 4.49 },
        flyerDealsCount: 0,
      });

      const response = await resolveMatchPOST(makeRequest({ originalName: 'Milk', productId: 'p1' }));
      expect(response.status).toBe(200);
      const json = await response.json();
      expect(json.resolved).toBe(true);
      expect(json.product.name).toBe('Milk 2%');
      expect(json.pricing).toHaveLength(2);
      expect(json.bestPrice).toBe(3.99);
      expect(json.bestStore).toBe('Store A');
    });
  });

  // ─── /api/scan/analyze-image ───────────────────────────────────────────────
  describe('POST /api/scan/analyze-image', () => {
    it('returns 400 when image is missing', async () => {
      const response = await analyzeImagePOST(makeRequest({}));
      expect(response.status).toBe(400);
      const json = await response.json();
      expect(json.error).toContain('Image data is required');
    });

    it('returns 400 when no items detected', async () => {
      mockAnalyzeCartImage.mockResolvedValueOnce({
        items: [],
        confidence: 0.5,
        warnings: ['No items visible'],
      });

      const response = await analyzeImagePOST(makeRequest({ image: 'base64...' }));
      expect(response.status).toBe(400);
      const json = await response.json();
      expect(json.error).toContain('No items detected');
    });

    it('returns 503 when Gemini is unavailable', async () => {
      mockAnalyzeCartImage.mockRejectedValueOnce(new Error('Gemini vision service unavailable after retries'));

      const response = await analyzeImagePOST(makeRequest({ image: 'base64...' }));
      expect(response.status).toBe(503);
      const json = await response.json();
      expect(json.error).toContain('unavailable');
    });

    it('runs full pipeline and returns matched items', async () => {
      mockAnalyzeCartImage.mockResolvedValueOnce({
        items: [
          { name: 'Milk', brand: 'Dairyland', size: '4L', category: 'dairy' },
          { name: 'Bananas', category: 'produce' },
        ],
        confidence: 0.95,
      });

      mockMatchProduct.mockResolvedValueOnce({
        matched: true,
        productId: 'p1',
        productName: 'Milk 2%',
        brand: 'Dairyland',
        confidence: 92,
        strategy: 'fuzzy',
      });

      mockMatchProduct.mockResolvedValueOnce({
        matched: false,
        confidence: 0,
        strategy: 'none',
      });

      mockGetProductPrices.mockResolvedValueOnce({
        productId: 'p1',
        productName: 'Milk 2%',
        prices: [
          { storeId: 'home', storeName: 'Home Store', price: 4.99, isFlyerDeal: false, isBestPrice: false },
          { storeId: 'best', storeName: 'Best Store', price: 3.99, isFlyerDeal: false, isBestPrice: true },
        ],
        bestPrice: 3.99,
        bestPriceStore: 'Best Store',
        averagePrice: 4.49,
        priceRange: { min: 3.99, max: 4.99 },
        flyerDealsCount: 0,
      });

      const response = await analyzeImagePOST(makeRequest({ image: 'base64...', homeStoreId: 'home' }));
      expect(response.status).toBe(200);
      const json = await response.json();

      expect(json.summary.totalDetected).toBe(2);
      expect(json.summary.matchedCount).toBe(1);
      expect(json.summary.unmatchedCount).toBe(1);
      expect(json.items).toHaveLength(2);

      const matchedItem = json.items.find((i: { match: { matched: boolean } }) => i.match.matched);
      expect(matchedItem).toBeDefined();
      expect(matchedItem.match.productName).toBe('Milk 2%');
      expect(matchedItem.priceComparison).toBeDefined();

      const unmatchedItem = json.items.find((i: { match: { matched: boolean } }) => !i.match.matched);
      expect(unmatchedItem).toBeDefined();
      expect(unmatchedItem.ocrText).toBe('Bananas');

      expect(json.cartSummary).toBeDefined();
    });

    it('handles matching errors gracefully', async () => {
      mockAnalyzeCartImage.mockResolvedValueOnce({
        items: [{ name: 'Eggs' }],
        confidence: 0.9,
      });

      mockMatchProduct.mockRejectedValueOnce(new Error('DB timeout'));

      const response = await analyzeImagePOST(makeRequest({ image: 'base64...' }));
      expect(response.status).toBe(200);
      const json = await response.json();
      expect(json.items[0].match.matched).toBe(false);
      expect(json.summary.matchedCount).toBe(0);
    });
  });
});
