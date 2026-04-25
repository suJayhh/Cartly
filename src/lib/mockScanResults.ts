import type { Product } from '@/lib/types';

// 10 realistic grocery receipt items with real product names
export const MOCK_RECEIPT_ITEMS = [
  { name: "Olympic 2% Milk", price: 2.99 },
  { name: "Wonder White Bread", price: 2.49 },
  { name: "Burnbrae Farms Large Eggs", price: 3.99 },
  { name: "Olympic Butter Unsalted", price: 5.49 },
  { name: "Quaker Oats Instant Oatmeal", price: 3.79 },
  { name: "Barilla Spaghetti No. 5", price: 1.99 },
  { name: "Hunt's Tomato Sauce", price: 2.29 },
  { name: "Tone Prosciutto", price: 6.99 },
  { name: "President's Choice Coffee", price: 7.99 },
  { name: "Compliments Napkins", price: 1.49 }
];

export function getMockScanResults(products: Product[] = []) {
  // Match against database if products provided
  const items = MOCK_RECEIPT_ITEMS.map(item => ({
    name: item.name,
    estimatedPrice: item.price,
    matchedProduct: products.find(p => 
      p.normalizedName?.toLowerCase().includes(item.name.toLowerCase().split(' ')[0])
    )
  }));
  
  return {
    items,
    confidence: 0.85,
    store: "Mock Store",
    timestamp: new Date().toISOString()
  };
}

// Export multiple test scenarios for different testing purposes
export const TEST_SCENARIOS = {
  fullCart: MOCK_RECEIPT_ITEMS,
  singleItem: [MOCK_RECEIPT_ITEMS[0]],
  multipleDeals: [
    { name: "Olympic 2% Milk", price: 2.99, hasDeal: true, dealPrice: 1.99 },
    { name: "Wonder White Bread", price: 2.49, hasDeal: true, dealPrice: 1.49 }
  ]
};
