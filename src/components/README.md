# Components (`src/components/`)

React components for the Cartly UI. All components use Tailwind CSS with Material Design 3-inspired tokens.

## Core Components

| Component | Purpose |
|-----------|---------|
| `CameraCapture.tsx` | Camera/gallery capture with flash toggle and analyze flow |
| `EditableShoppingListRow.tsx` | Single shopping list item (view/edit modes, flyer modal) |
| `ShoppingListPanel.tsx` | List summary panel (Home/Away costs, unmatched, clear) |
| `StoreSelector.tsx` | Store picker with geolocation support |
| `PriceComparisonModal.tsx` | All-store price comparison for a product |
| `SavingsCalculator.tsx` | Savings computation display |
| `Navigation.tsx` | Bottom tab bar with badge counts |
| `FlyerProofModal.tsx` | Flyer image viewer |
| `ScanningLoader.tsx` | Animated scanning indicator |
| `ServiceWorkerProvider.tsx` | PWA install/update banners |

## Form Components

| Component | Purpose |
|-----------|---------|
| `AddManualItemForm.tsx` | Add an item manually to the list |
| `AddNewItemForm.tsx` | Add a completely new product |
| `PostalCodeInput.tsx` | Postal code entry with validation |

## Scan Results

| Component | Purpose |
|-----------|---------|
| `ScanResultsPanel.tsx` | Post-scan results display |
| `MatchedItemRow.tsx` | Matched item preview |
| `UnmatchedItemCard.tsx` | Unmatched item with manual add options |
| `ResolveMatchModal.tsx` | Manual match resolution UI |

## Design System

- **Font:** `Plus Jakarta Sans` (headlines), `Inter` (body)
- **Icons:** Material Symbols Outlined (string names, not Lucide)
- **Colors:** Custom M3 palette in `globals.css` (`primary`, `secondary`, `surface`, etc.)
- **Goal:** All components should use semantic Tailwind classes (`bg-surface`, `text-primary`) rather than hardcoded hex values.
