# Services & Contact Pages Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add standalone `/services` and `/contact` pages that reuse existing components, and update Navbar links to point to the new routes.

**Architecture:** Two new Next.js App Router page files wrap the existing `WhatWeDo` and `Contact` components inside the same shell pattern used by `/about` (AmbientBackground + Navbar + main + Footer). The Navbar gets three href updates.

**Tech Stack:** Next.js 14 App Router, React 18, Tailwind CSS

---

## File Map

| File | Action | Responsibility |
|------|--------|---------------|
| `src/app/services/page.js` | Create | `/services` route — wraps `WhatWeDo` with page shell |
| `src/app/contact/page.js` | Create | `/contact` route — wraps `Contact` with page shell |
| `src/components/Navbar.js` | Modify | Update 3 hrefs: Services, Contact link, Get a Quote button |

---

### Task 1: Create the Services page

**Files:**
- Create: `src/app/services/page.js`

- [ ] **Step 1: Create the file**

```js
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import AmbientBackground from "@/components/AmbientBackground";
import WhatWeDo from "@/components/WhatWeDo";
import Reveal from "@/components/Reveal";

export const metadata = {
  title: "Services",
  description:
    "Explore Lumiere's permanent LED lighting services — from holiday and seasonal lighting to commercial installations and dynamic RGB setups.",
};

export default function ServicesPage() {
  return (
    <>
      <AmbientBackground />
      <Navbar active="Services" />

      <main className="relative z-10">
        <section className="pt-40 pb-0 bg-surface px-6">
          <Reveal className="max-w-8xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 font-bold text-gold uppercase tracking-[0.15em] text-xs mb-6 px-4 py-2 skeuo-card !rounded-full">
              Services
            </div>
            <h1 className="font-display text-5xl md:text-7xl font-bold tracking-tight mb-6 text-ink">
              What We Do
            </h1>
            <p className="text-gray-500 max-w-2xl mx-auto text-xl leading-relaxed">
              One system. Infinite possibilities. Total control beautifully
              encapsulated.
            </p>
          </Reveal>
        </section>

        <WhatWeDo />
      </main>

      <Footer />
    </>
  );
}
```

- [ ] **Step 2: Verify the dev server renders `/services` without errors**

Run: `npm run dev`
Open: `http://localhost:3000/services`
Expected: Page loads with the navbar, the "What We Do" bento grid, and the footer. No console errors.

- [ ] **Step 3: Commit**

```bash
git add src/app/services/page.js
git commit -m "feat: add /services page"
```

---

### Task 2: Create the Contact page

**Files:**
- Create: `src/app/contact/page.js`

- [ ] **Step 1: Create the file**

```js
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import AmbientBackground from "@/components/AmbientBackground";
import Contact from "@/components/Contact";
import Reveal from "@/components/Reveal";

export const metadata = {
  title: "Contact",
  description:
    "Schedule your free design consultation with Lumiere. Get in touch to bring permanent LED lighting to your home or business.",
};

export default function ContactPage() {
  return (
    <>
      <AmbientBackground />
      <Navbar active="Contact" />

      <main className="relative z-10">
        <section className="pt-40 pb-0 bg-surface px-6">
          <Reveal className="max-w-8xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 font-bold text-gold uppercase tracking-[0.15em] text-xs mb-6 px-4 py-2 skeuo-card !rounded-full">
              Contact
            </div>
            <h1 className="font-display text-5xl md:text-7xl font-bold tracking-tight mb-6 text-ink">
              Let&apos;s Connect.
            </h1>
            <p className="text-gray-500 max-w-2xl mx-auto text-xl leading-relaxed">
              Schedule your free design consultation today and see the magic on
              your own home.
            </p>
          </Reveal>
        </section>

        <Contact />
      </main>

      <Footer />
    </>
  );
}
```

- [ ] **Step 2: Verify the dev server renders `/contact` without errors**

Open: `http://localhost:3000/contact`
Expected: Page loads with the navbar, contact details, the form, and the footer. No console errors.

- [ ] **Step 3: Commit**

```bash
git add src/app/contact/page.js
git commit -m "feat: add /contact page"
```

---

### Task 3: Update Navbar links

**Files:**
- Modify: `src/components/Navbar.js`

There are three places to update:

1. The `LINKS` array at the top of the file (lines 7–12) — update `Services` and `Contact` hrefs.
2. The "Get a Quote" `<Link>` (around line 84) — update its `href`.

- [ ] **Step 1: Update the LINKS array**

Find:
```js
const LINKS = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "Services", href: "/#what-we-do" },
  { label: "Contact", href: "/#contact" },
];
```

Replace with:
```js
const LINKS = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "Services", href: "/services" },
  { label: "Contact", href: "/contact" },
];
```

- [ ] **Step 2: Update the "Get a Quote" button href**

Find (around line 84):
```jsx
<Link
  href="/#contact"
  className="skeuo-primary px-6 py-2.5 text-sm hidden sm:block"
>
  Get a Quote
</Link>
```

Replace with:
```jsx
<Link
  href="/contact"
  className="skeuo-primary px-6 py-2.5 text-sm hidden sm:block"
>
  Get a Quote
</Link>
```

- [ ] **Step 3: Verify all navbar links work**

With the dev server running:
- Click **Services** in the navbar → should navigate to `/services`
- Click **Contact** in the navbar → should navigate to `/contact`
- Click **Get a Quote** → should navigate to `/contact`
- Open the mobile menu (resize to < 768px) → Services and Contact links should also navigate correctly

- [ ] **Step 4: Commit**

```bash
git add src/components/Navbar.js
git commit -m "feat: update navbar links to /services and /contact routes"
```

---

### Task 4: Production build check

- [ ] **Step 1: Run the production build**

```bash
npm run build
```

Expected output: Build completes successfully. You should see `/services` and `/contact` listed as static pages in the build output. No errors or warnings about missing modules.

- [ ] **Step 2: Commit if not already committed**

All changes should already be committed from Tasks 1–3. If anything is unstaged, commit it now.
