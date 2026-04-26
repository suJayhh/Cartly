import type { Product, Store } from '@/lib/types';

// Sample products for testing UI components
export const SAMPLE_PRODUCTS: Product[] = [
  { id: '1', normalizedName: 'Olympic 2% Milk', brand: 'Olympic', upc: '123456789', standardUnit: '1L', createdAt: new Date(), category: 'dairy', genericName: null },
  { id: '2', normalizedName: 'Wonder White Bread', brand: 'Wonder', upc: '234567890', standardUnit: '675g', createdAt: new Date(), category: 'bakery', genericName: null },
  { id: '3', normalizedName: 'Burnbrae Farms Large Eggs', brand: 'Burnbrae', upc: '345678901', standardUnit: '12ct', createdAt: new Date(), category: 'dairy', genericName: null },
  { id: '4', normalizedName: 'Olympic Butter Unsalted', brand: 'Olympic', upc: '456789012', standardUnit: '454g', createdAt: new Date(), category: 'dairy', genericName: null },
  { id: '5', normalizedName: 'Quaker Oats Instant Oatmeal', brand: 'Quaker', upc: '567890123', standardUnit: '500g', createdAt: new Date(), category: 'pantry', genericName: null }
];

export const SAMPLE_STORES: Store[] = [
  { id: '1', name: 'Walmart', slug: 'walmart', logoUrl: null, flyerUrl: null, lat: 43.6479, lng: -79.4221, postalCode: 'M6H1L9', createdAt: new Date() },
  { id: '2', name: 'No Frills', slug: 'nofrills', logoUrl: null, flyerUrl: null, lat: 43.6468, lng: -79.4225, postalCode: 'M6H1L9', createdAt: new Date() },
  { id: '3', name: 'Loblaws', slug: 'loblaws', logoUrl: null, flyerUrl: null, lat: 43.6485, lng: -79.4218, postalCode: 'M6H2H8', createdAt: new Date() }
];

export const SAMPLE_CART = [
  { id: '1', name: 'Olympic 2% Milk', price: 2.99, quantity: 1, storeId: '1' },
  { id: '2', name: 'Wonder White Bread', price: 2.49, quantity: 2, storeId: '1' },
  { id: '5', name: 'Quaker Oats Instant Oatmeal', price: 3.79, quantity: 1, storeId: '1' }
];
