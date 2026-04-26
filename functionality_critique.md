# Functionality Critique: Cartly MVP

This document outlines the primary functional hurdle currently blocking the value proposition of the Cartly prototype.

## 1. Identical Home vs. Away Pricing (Critical)
The most significant blocker is that the price matching engine is failing to surface actual savings between stores.
- **Identical Pricing**: The current UI shows that the **"YOU PAY"** price and the **"BEST PRICE"** are identical for every matched item (e.g., $1.49 for Red Onions, $0.79 for Cilantro).
- **Zero Savings**: Because the prices are mirrored, the "Potential Savings" calculation remains at **$0.00**, even when items are successfully identified and matched.
- **Missing Competitive Data**: This indicates that the engine is either not querying competitor stores correctly or the database lacks comparative pricing data for these items across different chains (Walmart, Loblaws, etc.).

## 2. MVP Default Configuration
To ensure consistent testing, the following defaults are enforced for the prototype:
- **Primary Store**: **NoFrills** (Baseline for the "Won't Be Beat" policy).
- **Base Location**: **Toronto, ON** (For proximity-based flyer retrieval).

## 3. Immediate Functional Requirements
1. **Resolve Identical Pricing**: Debug the price comparison logic to ensure that "BEST PRICE" actually queries all available stores in the 5-10km radius and returns the lowest value found, rather than defaulting to the home store's price.
2. **Verify Cross-Store Data**: Confirm that the database contains pricing for the same products at multiple competing stores to enable non-zero savings.

---

## 4. Current State Transcription (Reference Image)
Based on the latest prototype build (Port 3033), the following data is being rendered in the `List` view:

**Header Context:**
- **Store**: No Frills
- **Location**: Richmond Hill, ON
- **Total Items**: 6
- **Potential Savings**: $0.00

**Itemized Results:**
| Item Name | YOU PAY (Home) | BEST PRICE (Away) | Status |
| :--- | :--- | :--- | :--- |
| **red onions** | $1.49 | $1.49 | MATCH |
| **oranges** | $0.79 | $0.79 | MATCH |
| **bobs red mill superfine almond flour** | $13.99 | $13.99 | MATCH |
| **bobs red mill extra thick rolled oats** | $8.49 | $8.49 | MATCH |
| **vital farms pastureraised eggs** | $7.49 | $7.49 | MATCH |
| **cilantro** | $0.79 | $0.79 | MATCH |

**UI Discrepancies:**
- A **"1 error"** toast is visible in the bottom left corner, suggesting an unhandled exception during the scan or pricing retrieval process.
- All items show a green **"MATCH"** badge, yet the pricing logic is defaulting to a 1:1 mirror between the home store and the competitor database.

---
*Note: This critique focuses exclusively on the core pricing logic hurdle.*
