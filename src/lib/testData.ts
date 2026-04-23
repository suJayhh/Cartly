import type { Product, Store } from '@/lib/types';

// Sample products for testing UI components
export const SAMPLE_PRODUCTS: Product[] = [
  { id: '1', name: 'Olympic 2% Milk', brand: 'Olympic', category: 'Dairy', upc: '123456789' },
  { id: '2', name: 'Wonder White Bread', brand: 'Wonder', category: 'Bakery', upc: '234567890' },
  { id: '3', name: 'Burnbrae Farms Large Eggs', brand: 'Burnbrae', category: 'Dairy', upc: '345678901' },
  { id: '4', name: 'Olympic Butter Unsalted', brand: 'Olympic', category: 'Dairy', upc: '456789012' },
  { id: '5', name: 'Quaker Oats Instant Oatmeal', brand: 'Quaker', category: 'Pantry', upc: '567890123' }
];

export const SAMPLE_STORES: Store[] = [
  { id: '1', name: 'Walmart', chainBrand: 'walmart', address: '123 Queen St', postalCode: 'M6H1L9', lat: 43.6479, lng: -79.4221 },
  { id: '2', name: 'No Frills', chainBrand: 'nofrills', address: '456 Queen St', postalCode: 'M6H1L9', lat: 43.6468, lng: -79.4225 },
  { id: '3', name: 'Loblaws', chainBrand: 'loblaws', address: '789 Queen St', postalCode: 'M6H2H8', lat: 43.6485, lng: -79.4218 }
];

export const SAMPLE_CART = [
  { id: '1', name: 'Olympic 2% Milk', price: 2.99, quantity: 1, storeId: '1' },
  { id: '2', name: 'Wonder White Bread', price: 2.49, quantity: 2, storeId: '1' },
  { id: '5', name: 'Quaker Oats Instant Oatmeal', price: 3.79, quantity: 1, storeId: '1' }
];

// Total: $11.26 at Walmart
// Same items at No Frills: $11.06 → Save $0.20
// Same items at Loblaws: $12.89 → Would pay $1.63 MORE
