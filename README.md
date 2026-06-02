# Lumiere — Premium Minimalist Holiday Lighting

A Next.js 14 (App Router) rebuild of the Lumiere lighting site. Faithful to the
original neumorphic / skeuomorphic design, but rebuilt as components with the
bugs fixed and the CDN dependencies removed.

## Getting started

```bash
npm install
npm run dev      # http://localhost:3000
```

Production:

```bash
npm run build
npm start
```

Requires Node 18.18+ (built and tested on Node 22).

## Routes

| Path         | Page                                            |
| ------------ | ----------------------------------------------- |
| `/`          | Home — hero, why-us, bento, products, contact   |
| `/about`     | Company story, stats, team                      |
| `/simulator` | Interactive lighting simulator                  |
| `*`          | Custom 404                                      |

## Project structure

```
src/
  app/
    layout.js          Root layout, fonts (self-hosted), SEO metadata
    page.js            Home
    about/page.js      About
    simulator/page.js  Simulator route (renders the client component)
    not-found.js       Custom 404
    globals.css        Tailwind layers + neumorphic component classes
    fonts/             Self-hosted Inter + Outfit (woff2)
  components/
    Navbar.js          Shared responsive nav + mobile menu
    Footer.js          Shared footer
    Preloader.js       Splash preloader
    AmbientBackground.js
    Reveal.js          IntersectionObserver scroll-reveal (replaces GSAP)
    Hero.js            Day/night toggle
    WhatWeDo.js        Bento grid + Live Symphony color picker
    Contact.js         Validated contact form
    Simulator.js       Color wheel, presets, Web Audio, parallax
    HouseScene.js      Self-contained SVG night-house scene
    simulator.module.css
```

## What changed from the original

**Bugs fixed**

- About page linked to a non-existent `contact.html`; now points to `/#contact`.
- About page anchor `index.html#whatwedo` never matched the real `#what-we-do` id.
- Invalid `md:row` Tailwind class in the about footer (now `md:flex-row`).
- Simulator "Get a Quote" linked to the non-existent `contact.html`.
- Three inconsistent navbars (about had no mobile menu) unified into one shared,
  responsive `Navbar`.
- The simulator referenced a missing house background image (404). Replaced with
  a self-contained SVG night-house scene whose rooflines the LEDs trace exactly,
  so it can never show a broken image.
- The contact form's submit button did nothing. It now validates and shows a
  success state.

**Improvements**

- Tailwind is compiled (the original used `cdn.tailwindcss.com`, which is not for
  production and logs a console warning).
- Icons via `lucide-react` instead of the CDN icon script.
- Fonts self-hosted via `next/font/local` — no runtime Google Fonts request.
- GSAP ScrollTrigger replaced by a lightweight IntersectionObserver reveal.
- `next/image` for all images (lazy loading, sizing, alt text).
- SEO metadata, Open Graph tags, favicon, and a custom 404.
- `prefers-reduced-motion` respected across animations.
- Accessibility: aria labels on the nav toggle, color buttons, and form fields.

## Notes

- The contact form is front-end only (no backend). Wire `handleSubmit` in
  `src/components/Contact.js` to your API or form service to receive messages.
- Image assets live in `public/`.
```
