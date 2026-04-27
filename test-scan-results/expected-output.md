# Unit Test: Vision Recognition Verification
[[ROADMAP]]

## 1. Overview
This test case verifies the end-to-end vision recognition pipeline for the Cartly application. It ensures that the image processing logic correctly handles grocery cart photos and returns accurate item labels as defined by our production model.

## 2. Test Environment
- **Model:** Gemini-Flash-Lite-Latest (Production)
- **Input File:** `test photo of grocery cart.png`
- **Temperature:** 0.1 (Low creativity for deterministic results)

## 3. Test Procedure
1.  Upload the image `test photo of grocery cart.png` to the `/scan/upload` endpoint (or trigger the internal processing function).
2.  The system should base64-encode the image and send it to the Gemini API with the standard system prompt.
3.  The API response should be parsed and matched against the expected output below.

## 4. Success Criteria
To account for minor model variability or database matching discrepancies, the test is considered a **PASS** if:
- **At least 4 out of 6 items** are correctly identified and matched.
- The matching logic correctly handles the "bag of", "carton of", etc. phrasing via the enhanced normalization regex.

## 5. Expected Output (Gold Standard)
The following items must be identified in the response JSON array:

```json
[
  "red onions",
  "bag of oranges",
  "bag of Bob's Red Mill super-fine almond flour",
  "bag of Bob's Red Mill extra thick rolled oats",
  "carton of Vital Farms pasture-raised eggs",
  "bunch of cilantro"
]
```

## 6. Visual Reference
*Test image removed during sanitization. Place a sanitized receipt image at `./test-cart-image.png` to restore.*

---
*Note: This file serves as the ground truth for automated testing and manual verification of the product matching service.*
