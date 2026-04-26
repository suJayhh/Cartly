# UI/UX Design Critique: Cartly App

This document outlines the current design flaws and areas for improvement in the Cartly (formerly Aisle Insight) user interface, based on the recent build.

## 1. Icon Rendering Failures (Critical)
The most glaring issue is that Material Design icon names are being rendered as literal text instead of graphical icons. This suggests the icon font is not loaded or the tags are incorrect.
- **Top Left**: The word "menu" appears instead of a hamburger/tray icon.
- **Top Right**: The word "account_circle" appears instead of a user profile icon.
- **Primary Store Card**: The word "expand_more" appears next to the store name.
- **Savings Card**: The word "trending_down" appears instead of a trend arrow.
- **History Items**: The word "check_circle" appears on each item row.
- **Footer Button**: The word "auto_stories" appears inside the "View Price Match Flyers" button.

## 2. Branding Inconsistency
- **Incorrect App Name**: The header displays "Aisle Insight" while the project and intended branding is **Cartly**. This creates brand confusion.
- **Sub-branding**: The small text "Discover the Deal" under the logo is hard to read and lacks professional styling.

## 3. Layout & White Space Management
- **Extreme Letterboxing**: The main content is constrained to a very narrow central column, leaving roughly 70% of the screen as empty white space on desktop. This makes the app feel like a mobile-only port rather than a responsive web app.
- **Content Density**: The "History" items are very tall and sparse. More information could be presented more efficiently.

## 4. Visual Aesthetics & "Premium" Feel
- **Color Palette**: The combination of dark navy, bright green, and pale blue feels disjointed. A more cohesive, modern color system (using HSL-tailored shades) is needed.
- **Lack of Depth**: The cards and buttons are flat and lack subtle shadows, glassmorphism effects, or rounded corners that define modern "premium" UI.
- **Button Styling**: The "View Price Match Flyers" button is a blocky green rectangle. It lacks gradients, micro-animations, or a refined border-radius.
- **Typography**: The font choices appear to be browser defaults. Transitioning to a high-quality typeface like *Inter*, *Outfit*, or *Roboto* would immediately elevate the design.

## 5. Component Specific Issues
- **Savings Card**: The "Total Weekly Savings" card uses a serif font for "$0.00" which clashes with the sans-serif UI.
- **History List**: The "View All 12" link is very small and tucked away, making it easy to miss.
- **Price Match Chips**: The "Matched $5.44" chips are a bit bulky and could use better padding and typography to feel integrated into the item row.

## Summary of Immediate Fixes
1. Fix Material Icon integration.
2. Update branding to "Cartly".
3. Implement a wider, responsive layout for desktop.
4. Apply a modern CSS design system with improved shadows, gradients, and typography.
