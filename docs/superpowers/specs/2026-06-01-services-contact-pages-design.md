# Services & Contact Pages Design

**Date:** 2026-06-01
**Status:** Approved

## Overview

Add dedicated `/services` and `/contact` routes to the Lumiere Next.js app. The homepage sections (`WhatWeDo`, `Contact`) remain untouched. The new pages reuse those existing components inside the same shell pattern as `/about`.

## Pages

### `/services` — `src/app/services/page.js`
- Shell: `AmbientBackground` + `Navbar active="Services"` + `Footer`
- No `Preloader` (matches the About page pattern)
- Hero header section: `pt-40 pb-0 bg-surface` with a "Services" badge, brief headline, and subline
- `WhatWeDo` component rendered below the header (already self-contained with its own heading and layout)
- Page metadata: `title: "Services"`, `description: "Explore Lumiere's permanent LED lighting services..."`

### `/contact` — `src/app/contact/page.js`
- Shell: `AmbientBackground` + `Navbar active="Contact"` + `Footer`
- Hero header section: same style, "Contact" badge, brief headline, subline
- `Contact` component rendered below the header
- Page metadata: `title: "Contact"`, `description: "Schedule your free design consultation..."`

## Navbar Changes — `src/components/Navbar.js`

| Link | Before | After |
|------|--------|-------|
| Services | `/#what-we-do` | `/services` |
| Contact | `/#contact` | `/contact` |
| "Get a Quote" button | `/#contact` | `/contact` |

## What Does NOT Change

- Homepage (`src/app/page.js`) — untouched, `WhatWeDo` and `Contact` sections remain
- `WhatWeDo` component — no changes
- `Contact` component — no changes
- All other pages and components — untouched

## Files Touched

| File | Action |
|------|--------|
| `src/app/services/page.js` | Create |
| `src/app/contact/page.js` | Create |
| `src/components/Navbar.js` | Update 3 hrefs |
