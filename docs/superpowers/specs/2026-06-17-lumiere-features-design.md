# Lumiere — Feature Set Design Spec
**Date:** 2026-06-17  
**Status:** Approved

---

## Overview

Four independent features added to the existing Next.js 14 / Tailwind site. All UI changes follow the existing skeuo design system (`skeuo-card`, `skeuo-inner`, `skeuo-btn`, `skeuo-primary` CSS classes). No redesigns of existing components.

Architecture shifts from fully static to **Next.js hybrid** (static pages + API routes) to support email sending and Square payment processing server-side.

---

## Feature 1 — Contact Details + Resend Email Notification

### What changes
- Update `CONTACT_DETAILS` array in `src/components/Contact.js`:
  - Email: `Minispotlights@gmail.com`
  - Phone: `(647) 247-1008`
  - Address line stays as-is (or user can update separately)
- On form submit, call a new API route instead of simulating success.

### API Route: `src/app/api/contact/route.js`
- Method: `POST`
- Receives: `{ name, email, phone, service, date, time, details }`
- Uses Resend SDK to send an email to `Minispotlights@gmail.com`
- Email subject: `New Inquiry from {name}`
- Email body: all form fields formatted as plain HTML
- Returns `{ success: true }` on success, `{ error: "..." }` on failure
- Contact.js `handleSubmit` becomes `async`, calls `/api/contact`, shows success/error state

### Dependencies
- `resend` npm package
- `RESEND_API_KEY` environment variable in `.env.local`
- Resend free account (100 emails/day)

---

## Feature 2 — Appointment Booking + Square Payment

### What changes
- New component: `src/components/Booking.js`
- Added below the existing contact form section on `src/app/contact/page.js`
- Follows same skeuo card layout as the existing contact form

### Booking flow (3 steps, single page — no routing)
1. **Step 1 — Date & Time picker**
   - Native `<input type="date">` (min = today) and time slots as selectable buttons (9 AM, 11 AM, 2 PM, 4 PM)
   - User also fills name + email (reused from a short form)
2. **Step 2 — Square payment card form**
   - Square Web Payments SDK loaded via `<Script>` tag
   - Card element rendered in a div, tokenized on submit
   - Deposit amount: defined as a constant (e.g. `$50.00`) — easy to update
3. **Step 3 — Confirmation**
   - On successful payment, API route creates Square payment
   - Admin notified via Resend email (same as Feature 1 setup)
   - Success state shown inline (same `Check` icon pattern as existing contact form)

### API Route: `src/app/api/book/route.js`
- Receives: `{ name, email, date, time, sourceId }` (sourceId = Square card token)
- Calls Square Payments API to charge the deposit
- Sends admin notification email via Resend
- Returns `{ success: true, paymentId }` or error

### Dependencies
- `square` npm package (Square Node.js SDK)
- `SQUARE_ACCESS_TOKEN` env var (from Square Developer Dashboard)
- `SQUARE_LOCATION_ID` env var
- `NEXT_PUBLIC_SQUARE_APP_ID` env var (public, for Web Payments SDK)
- Square developer account (sandbox for testing, production for live)

---

## Feature 3 — Project Video Section

### What changes
- New component: `src/components/ProjectVideo.js`
- Added in two places:
  1. `src/app/page.js` — between `<WhatWeDo />` and the Products section
  2. `src/app/services/page.js` — below `<WhatWeDo />`

### Design
- Dark background section matching the existing dark bento cards in WhatWeDo
- Same `rounded-[2.5rem]`, `shadow-[0_30px_60px_rgba(0,0,0,0.2)]`, `border border-white/5` styling
- Layout: text column (left) + 16:9 video embed (right) on md+ screens, stacked on mobile
- Video: `<iframe>` embed (YouTube/Vimeo). Placeholder src used until real URL is provided.
- Text: "Featured Project" label (gold, uppercase), heading "See the Transformation", short description

### Placeholder
- iframe `src` set to `""` with a comment `// TODO: replace with YouTube/Vimeo embed URL`
- Renders a styled placeholder box until URL is added

---

## Feature 4 — Indoor Lighting Carousel

### What changes
- New component: `src/components/IndoorLightingCarousel.js`
- Added in `src/components/WhatWeDo.js` below the existing bento grid, inside the same outer section

### Design rules
- Existing 4 service cards (Holiday Lighting, Commercial, Patio & Bistro, Dynamic RGB) are **not changed**
- Section header: same pill label + h2 heading pattern as rest of WhatWeDo
- 5 cards using identical markup to the existing `SERVICE_CARDS` (skeuo-card, image fill, frosted glass overlay)
- Images: `/indoor_1.png` through `/indoor_5.png` (placeholder images to be added to `/public`)
- Titles + descriptions:
  1. Under Cabinet — "Clean task lighting."
  2. Cove Lighting — "Ambient ceiling glow."
  3. Accent Walls — "Highlight any space."
  4. Living Room — "Warm cozy ambiance."
  5. Dining & Kitchen — "Perfect mood lighting."

### Carousel mechanics
- CSS-only infinite scroll: cards duplicated in DOM (5 originals + 5 clones = 10 total)
- `@keyframes scroll` translates X from `0` to `-50%` continuously
- Speed: ~20s per full loop
- `animation-play-state: paused` on hover (pause on hover)
- No external carousel library

---

## Environment Variables Required

```
RESEND_API_KEY=re_...
SQUARE_ACCESS_TOKEN=...
SQUARE_LOCATION_ID=...
NEXT_PUBLIC_SQUARE_APP_ID=...
```

Add to `.env.local` (never committed to git).

---

## Files Changed / Created

| File | Action |
|------|--------|
| `src/components/Contact.js` | Update contact details, make submit call API |
| `src/app/api/contact/route.js` | New — Resend email handler |
| `src/components/Booking.js` | New — Square booking + payment component |
| `src/app/api/book/route.js` | New — Square payment API handler |
| `src/components/ProjectVideo.js` | New — video section component |
| `src/app/page.js` | Add ProjectVideo between WhatWeDo and Products |
| `src/app/services/page.js` | Add ProjectVideo below WhatWeDo |
| `src/components/IndoorLightingCarousel.js` | New — 5-card auto-sliding carousel |
| `src/components/WhatWeDo.js` | Add IndoorLightingCarousel below bento grid |
| `src/app/contact/page.js` | Add Booking component below Contact |
| `public/indoor_1-5.png` | Add placeholder indoor lighting images |
| `.env.local` | Add env vars (not committed) |
| `package.json` | Add `resend` and `square` dependencies |

---

## Out of Scope

- Backend appointment storage / calendar system
- Customer email confirmations (admin-only notifications for now)
- Square Appointments API (using Payments API only)
- Any redesign of existing components
