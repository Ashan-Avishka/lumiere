# Lumiere Features Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add 4 features: Resend email notifications, Square appointment booking with payment, a project video section, and an Indoor Lighting auto-sliding carousel — all matching the existing skeuo design system.

**Architecture:** Next.js 14 hybrid — static pages stay static, two new API routes (`/api/contact`, `/api/book`) handle server-side Resend email and Square payment. UI uses existing `skeuo-card`, `skeuo-inner`, `skeuo-btn`, `skeuo-primary` CSS classes. Carousel uses CSS `@keyframes` added to `tailwind.config.js`.

**Tech Stack:** Next.js 14 App Router, Tailwind CSS, `resend` npm package, `square` npm package, Square Web Payments SDK (CDN script), lucide-react

---

## Task 1: Install Dependencies + Environment Setup

**Files:**
- Modify: `package.json` (via npm install)
- Create: `.env.local`

- [ ] **Step 1: Install Resend and Square SDKs**

```bash
cd "c:/Users/MSI/Downloads/lumiere/lumiere"
npm install resend square
```

Expected output: `added X packages` with no errors.

- [ ] **Step 2: Create `.env.local` with placeholder values**

Create the file `c:/Users/MSI/Downloads/lumiere/lumiere/.env.local` with this content:

```env
# Resend — get key from https://resend.com/api-keys
RESEND_API_KEY=re_your_key_here

# Square — get from https://developer.squareup.com/apps
# Use Sandbox credentials for testing, switch to Production when going live
SQUARE_ACCESS_TOKEN=your_square_sandbox_access_token
SQUARE_LOCATION_ID=your_square_location_id
NEXT_PUBLIC_SQUARE_APP_ID=your_square_sandbox_app_id
NEXT_PUBLIC_SQUARE_LOCATION_ID=your_square_location_id
```

- [ ] **Step 3: Add `.env.local` to `.gitignore` (verify it's already excluded)**

```bash
cat .gitignore
```

If `.env.local` is not listed, add it:

```bash
echo ".env.local" >> .gitignore
```

- [ ] **Step 4: Verify build still passes**

```bash
npm run build
```

Expected: Build completes with no errors. Ignore any pre-existing warnings.

- [ ] **Step 5: Commit**

```bash
git add package.json package-lock.json .gitignore
git commit -m "chore: install resend and square dependencies"
```

---

## Task 2: Add Carousel Keyframe to Tailwind Config

**Files:**
- Modify: `tailwind.config.js`

The carousel has 5 cards + 5 clones (10 total). Each card is `280px` wide with `gap-6` (24px = 1.5rem) between them. Translating by `calc(-5 * (280px + 24px))` = `-1520px` moves exactly to the first clone, creating a seamless infinite loop.

- [ ] **Step 1: Add `carousel` keyframe and animation to `tailwind.config.js`**

In `tailwind.config.js`, inside `theme.extend.keyframes`, add after the existing `"fade-up"` entry:

```js
        carousel: {
          from: { transform: "translateX(0)" },
          to: { transform: "translateX(calc(-5 * (280px + 1.5rem)))" },
        },
```

Inside `theme.extend.animation`, add after the existing `"fade-up"` entry:

```js
        carousel: "carousel 20s linear infinite",
```

The final `keyframes` and `animation` blocks should look like:

```js
      keyframes: {
        "ambient-1": { /* unchanged */ },
        "ambient-2": { /* unchanged */ },
        "ambient-3": { /* unchanged */ },
        "pulse-light": { /* unchanged */ },
        float: { /* unchanged */ },
        "fade-up": {
          from: { opacity: "0", transform: "translateY(45px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        carousel: {
          from: { transform: "translateX(0)" },
          to: { transform: "translateX(calc(-5 * (280px + 1.5rem)))" },
        },
      },
      animation: {
        "ambient-1": "ambient-1 25s infinite alternate ease-in-out",
        "ambient-2": "ambient-2 18s infinite alternate ease-in-out",
        "ambient-3": "ambient-3 22s infinite alternate ease-in-out",
        "pulse-light": "pulse-light 2s infinite ease-in-out",
        float: "float 6s ease-in-out infinite",
        "fade-up": "fade-up 1s cubic-bezier(0.2,0.8,0.2,1) forwards",
        carousel: "carousel 20s linear infinite",
      },
```

- [ ] **Step 2: Verify dev server starts without errors**

```bash
npm run dev
```

Open `http://localhost:3000`. Expected: site loads normally, no console errors.

- [ ] **Step 3: Commit**

```bash
git add tailwind.config.js
git commit -m "feat: add carousel keyframe animation to tailwind config"
```

---

## Task 3: Create IndoorLightingCarousel Component

**Files:**
- Create: `src/components/IndoorLightingCarousel.js`

The carousel duplicates the 5 cards array so 10 cards render total. The CSS animation translates the strip left until card 6 (clone of card 1) is at position 0 — then loops seamlessly. Hover pauses the animation.

- [ ] **Step 1: Create `src/components/IndoorLightingCarousel.js`**

```jsx
"use client";

import Image from "next/image";
import { Lightbulb } from "lucide-react";
import Reveal from "./Reveal";

const INDOOR_CARDS = [
  { img: "/indoor_1.png", title: "Under Cabinet", desc: "Clean task lighting." },
  { img: "/indoor_2.png", title: "Cove Lighting", desc: "Ambient ceiling glow." },
  { img: "/indoor_3.png", title: "Accent Walls", desc: "Highlight any space." },
  { img: "/indoor_4.png", title: "Living Room", desc: "Warm cozy ambiance." },
  { img: "/indoor_5.png", title: "Dining & Kitchen", desc: "Perfect mood lighting." },
];

export default function IndoorLightingCarousel() {
  const cards = [...INDOOR_CARDS, ...INDOOR_CARDS];

  return (
    <div className="mt-16 pt-16 border-t border-white/60">
      <Reveal className="text-center space-y-4 mb-12">
        <div className="inline-flex items-center gap-2 font-bold text-gold uppercase tracking-[0.15em] text-xs mb-2 px-4 py-2 skeuo-card !rounded-full bg-surface">
          Indoor Lighting
        </div>
        <h3 className="font-display text-3xl lg:text-5xl font-bold tracking-tight text-ink">
          Indoor Lighting
        </h3>
        <p className="text-gray-500 max-w-xl mx-auto text-lg pt-2">
          Beautiful permanent light for every room inside your home.
        </p>
      </Reveal>

      <div className="overflow-hidden relative">
        {/* Fade edges */}
        <div className="pointer-events-none absolute left-0 top-0 bottom-0 w-20 z-10 bg-gradient-to-r from-white to-transparent" />
        <div className="pointer-events-none absolute right-0 top-0 bottom-0 w-20 z-10 bg-gradient-to-l from-white to-transparent" />

        <div
          className="flex gap-6 animate-carousel hover:[animation-play-state:paused]"
          style={{ width: `calc(10 * (280px + 1.5rem))` }}
        >
          {cards.map(({ img, title, desc }, i) => (
            <div
              key={`${title}-${i}`}
              className="skeuo-card p-4 group cursor-pointer overflow-hidden relative shrink-0 flex items-end"
              style={{ width: "280px", minHeight: "320px" }}
            >
              <div className="absolute inset-4 rounded-[2rem] overflow-hidden bg-gray-100">
                <Image
                  src={img}
                  alt={title}
                  fill
                  sizes="280px"
                  className="object-cover group-hover:scale-110 transition-transform duration-1000"
                />
              </div>
              <div className="absolute inset-4 bg-gradient-to-t from-black/50 via-transparent to-transparent z-10 pointer-events-none rounded-[2rem]" />
              <div className="relative z-20 bg-white/90 backdrop-blur-xl p-5 rounded-[2rem] w-full shadow-2xl border-[1.5px] border-white/40 m-2 mt-auto">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-bold text-ink text-base">{title}</h4>
                    <p className="text-[10px] text-gray-500 font-light">{desc}</p>
                  </div>
                  <span className="w-9 h-9 rounded-full flex items-center justify-center skeuo-inner !rounded-full bg-inset">
                    <Lightbulb className="w-3.5 h-3.5 text-gold" />
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Add placeholder indoor lighting images to `/public`**

The component references `/indoor_1.png` through `/indoor_5.png`. Create 5 minimal placeholder PNG files in `public/`. The simplest approach — copy any existing image as placeholders:

```bash
cp public/service_holiday.png public/indoor_1.png
cp public/service_commercial.png public/indoor_2.png
cp public/service_patio.png public/indoor_3.png
cp public/service_rgb.png public/indoor_4.png
cp public/service_holiday.png public/indoor_5.png
```

> **Note:** Replace these with real indoor lighting photos when available. The filename mapping: indoor_1=Under Cabinet, indoor_2=Cove Lighting, indoor_3=Accent Walls, indoor_4=Living Room, indoor_5=Dining & Kitchen.

- [ ] **Step 3: Commit**

```bash
git add src/components/IndoorLightingCarousel.js public/indoor_1.png public/indoor_2.png public/indoor_3.png public/indoor_4.png public/indoor_5.png
git commit -m "feat: add IndoorLightingCarousel component with CSS infinite scroll"
```

---

## Task 4: Add IndoorLightingCarousel to WhatWeDo

**Files:**
- Modify: `src/components/WhatWeDo.js`

- [ ] **Step 1: Import IndoorLightingCarousel at the top of `src/components/WhatWeDo.js`**

After the existing imports, add:

```js
import IndoorLightingCarousel from "./IndoorLightingCarousel";
```

- [ ] **Step 2: Add `<IndoorLightingCarousel />` inside the section, after the bento grid div**

In `src/components/WhatWeDo.js`, find the closing `</div>` of the bento grid wrapper (the div with class `max-w-8xl mx-auto bg-surface p-4 sm:p-8 rounded-[3rem] border border-white skeuo-inner`) and add the carousel after it, before the closing `</section>`:

```jsx
      <div className="max-w-8xl mx-auto bg-surface p-4 sm:p-8 rounded-[3rem] border border-white skeuo-inner">
        <div className="bento-grid">
          {/* ... existing bento grid content unchanged ... */}
        </div>
      </div>

      {/* Indoor Lighting carousel — new section, existing cards above are unchanged */}
      <div className="max-w-8xl mx-auto mt-8 px-4">
        <IndoorLightingCarousel />
      </div>
    </section>
```

- [ ] **Step 3: Verify in browser**

```bash
npm run dev
```

Navigate to `http://localhost:3000` and scroll to the "What We Do" section. The 4 existing cards must be unchanged. Below them should be the "Indoor Lighting" heading and a carousel of 5 cards sliding left automatically. Hovering the carousel should pause it.

- [ ] **Step 4: Commit**

```bash
git add src/components/WhatWeDo.js
git commit -m "feat: add Indoor Lighting carousel to WhatWeDo section"
```

---

## Task 5: Create ProjectVideo Component

**Files:**
- Create: `src/components/ProjectVideo.js`

The section matches the dark bento card style from `WhatWeDo.js`. Set `VIDEO_URL` to `""` — when empty, a styled placeholder renders. Swap in a real YouTube/Vimeo embed URL when ready.

- [ ] **Step 1: Create `src/components/ProjectVideo.js`**

```jsx
import Reveal from "./Reveal";

// Replace with your YouTube or Vimeo embed URL when ready.
// YouTube format:  https://www.youtube.com/embed/VIDEO_ID
// Vimeo format:    https://player.vimeo.com/video/VIDEO_ID
const VIDEO_URL = "";

export default function ProjectVideo() {
  return (
    <section className="py-16 px-6 bg-surface relative z-40">
      <Reveal className="max-w-8xl mx-auto">
        <div className="bg-gradient-to-br from-[#18181b] to-[#09090b] rounded-[2.5rem] shadow-[0_30px_60px_rgba(0,0,0,0.2)] border border-white/5 p-8 sm:p-12 flex flex-col lg:flex-row gap-10 items-center">
          {/* Text */}
          <div className="lg:w-2/5 shrink-0">
            <div className="inline-flex items-center gap-2 font-semibold text-gray-400 uppercase tracking-[0.15em] text-xs mb-4">
              Featured Project
            </div>
            <h2 className="font-display text-3xl lg:text-5xl font-bold mb-4 text-white tracking-tight leading-tight">
              See the<br />Transformation
            </h2>
            <p className="text-gray-400 text-base sm:text-lg font-light leading-relaxed">
              Watch how we brought a client&apos;s home to life with our permanent
              LED system — from installation to the first lights-on moment.
            </p>
          </div>

          {/* Video */}
          <div className="w-full lg:flex-1 aspect-video rounded-[1.5rem] overflow-hidden bg-[#111] border border-white/10 relative">
            {VIDEO_URL ? (
              <iframe
                src={VIDEO_URL}
                title="Featured Project Video"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="w-full h-full"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center gap-4">
                <div className="w-16 h-16 rounded-full bg-white/10 flex items-center justify-center">
                  <div className="w-0 h-0 border-t-[12px] border-t-transparent border-b-[12px] border-b-transparent border-l-[20px] border-l-[#cba35c] ml-1" />
                </div>
                <p className="text-gray-500 text-sm">Video coming soon</p>
              </div>
            )}
          </div>
        </div>
      </Reveal>
    </section>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/ProjectVideo.js
git commit -m "feat: add ProjectVideo component with YouTube/Vimeo embed support"
```

---

## Task 6: Add ProjectVideo to Homepage and Services Page

**Files:**
- Modify: `src/app/page.js`
- Modify: `src/app/services/page.js`

- [ ] **Step 1: Add ProjectVideo to homepage (`src/app/page.js`)**

Add the import at the top of the file, with the other component imports:

```js
import ProjectVideo from "@/components/ProjectVideo";
```

Find the Products section (the `<section id="products" ...>` block) and insert `<ProjectVideo />` immediately before it:

```jsx
        <WhatWeDo />

        <ProjectVideo />

        {/* Products */}
        <section id="products" className="py-32 bg-surface px-6 relative z-40">
```

- [ ] **Step 2: Add ProjectVideo to services page (`src/app/services/page.js`)**

Add the import at the top:

```js
import ProjectVideo from "@/components/ProjectVideo";
```

Insert `<ProjectVideo />` after `<WhatWeDo />`:

```jsx
        <WhatWeDo />
        <ProjectVideo />
```

- [ ] **Step 3: Verify in browser**

```bash
npm run dev
```

- Visit `http://localhost:3000` — scroll past "What We Do", verify the dark video section appears before "Products"
- Visit `http://localhost:3000/services` — verify the dark video section appears below "What We Do"
- The placeholder play button should be visible (VIDEO_URL is empty)

- [ ] **Step 4: Commit**

```bash
git add src/app/page.js src/app/services/page.js
git commit -m "feat: add ProjectVideo section to homepage and services page"
```

---

## Task 7: Update Contact Details + Create Resend API Route

**Files:**
- Modify: `src/components/Contact.js`
- Create: `src/app/api/contact/route.js`

- [ ] **Step 1: Update contact details in `src/components/Contact.js`**

Find the `CONTACT_DETAILS` array at the top of the file and replace the `Email Us` and `Call us directly` values:

```js
const CONTACT_DETAILS = [
  { Icon: Mail, label: "Email Us", value: "Minispotlights@gmail.com" },
  { Icon: Phone, label: "Call us directly", value: "(647) 247-1008" },
  { Icon: MapPin, label: "Design Studio", value: "123 Lighting Blvd, CA" },
];
```

- [ ] **Step 2: Create the API directory and route file**

Create the directory `src/app/api/contact/` and the file `src/app/api/contact/route.js`:

```js
import { Resend } from "resend";
import { NextResponse } from "next/server";

const resend = new Resend(process.env.RESEND_API_KEY);

export async function POST(request) {
  try {
    const { name, email, phone, service, date, time, details } = await request.json();

    if (!name || !email || !phone || !service || !details) {
      return NextResponse.json({ error: "Missing required fields." }, { status: 400 });
    }

    await resend.emails.send({
      from: "Lumiere Inquiries <onboarding@resend.dev>",
      to: "Minispotlights@gmail.com",
      subject: `New Inquiry from ${name}`,
      html: `
        <h2 style="font-family:sans-serif;color:#1d1d1f;">New Inquiry — Lumiere</h2>
        <table style="font-family:sans-serif;font-size:15px;border-collapse:collapse;width:100%">
          <tr><td style="padding:8px 0;color:#888;width:140px">Name</td><td style="padding:8px 0;font-weight:600">${name}</td></tr>
          <tr><td style="padding:8px 0;color:#888">Email</td><td style="padding:8px 0">${email}</td></tr>
          <tr><td style="padding:8px 0;color:#888">Phone</td><td style="padding:8px 0">${phone}</td></tr>
          <tr><td style="padding:8px 0;color:#888">Service</td><td style="padding:8px 0">${service}</td></tr>
          <tr><td style="padding:8px 0;color:#888">Preferred Date</td><td style="padding:8px 0">${date || "Not specified"}</td></tr>
          <tr><td style="padding:8px 0;color:#888">Preferred Time</td><td style="padding:8px 0">${time || "Not specified"}</td></tr>
          <tr><td style="padding:8px 0;color:#888;vertical-align:top">Details</td><td style="padding:8px 0">${details}</td></tr>
        </table>
      `,
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Contact email error:", err);
    return NextResponse.json({ error: "Failed to send message. Please try again." }, { status: 500 });
  }
}
```

- [ ] **Step 3: Update `handleSubmit` in `src/components/Contact.js` to call the API**

Replace the existing `handleSubmit` function:

```js
  const handleSubmit = async () => {
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Something went wrong.");
      setSubmitted(true);
      setForm(EMPTY);
    } catch (err) {
      setErrors({ submit: err.message });
    }
  };
```

- [ ] **Step 4: Add error display for the submit error in the form, just before the Submit button**

After the `<Field label="Project Details" ...>` block and before the submit `<button>`, add:

```jsx
              {errors.submit && (
                <p className="text-sm text-red-500 font-medium text-center">{errors.submit}</p>
              )}
```

- [ ] **Step 5: Verify in browser**

```bash
npm run dev
```

Navigate to `http://localhost:3000/contact`. Confirm:
- Email shows `Minispotlights@gmail.com`
- Phone shows `(647) 247-1008`
- Submitting the form with valid data should call `/api/contact` (check Network tab in browser DevTools — expect a `200 OK` response once `RESEND_API_KEY` is set with a real key; with the placeholder key it will return 500 but the network call itself proves wiring is correct)

- [ ] **Step 6: Commit**

```bash
git add src/components/Contact.js src/app/api/contact/route.js
git commit -m "feat: update contact details and wire Resend email notification"
```

---

## Task 8: Create Booking Component

**Files:**
- Create: `src/components/Booking.js`

Three-step UI: (1) date + time picker, (2) Square card payment, (3) confirmation. Matches the existing skeuo form style in `Contact.js`.

- [ ] **Step 1: Create `src/components/Booking.js`**

```jsx
"use client";

import { useEffect, useRef, useState } from "react";
import Script from "next/script";
import { ArrowRight, Check } from "lucide-react";
import Reveal from "./Reveal";

const DEPOSIT = 50;
const TIME_SLOTS = ["9:00 AM", "11:00 AM", "2:00 PM", "4:00 PM"];
const EMPTY = { name: "", email: "", date: "", time: "" };

const inputClass =
  "w-full skeuo-input px-6 py-4 outline-none focus:ring-2 focus:ring-gold/50 transition-all text-ink placeholder-gray-400";

export default function Booking() {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [sdkReady, setSdkReady] = useState(false);
  const cardInstanceRef = useRef(null);

  const update = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setErrors((prev) => { const next = { ...prev }; delete next[key]; return next; });
  };

  // Initialize Square card element when entering step 2
  useEffect(() => {
    if (step !== 2 || !sdkReady) return;
    let card;
    (async () => {
      const payments = window.Square.payments(
        process.env.NEXT_PUBLIC_SQUARE_APP_ID,
        process.env.NEXT_PUBLIC_SQUARE_LOCATION_ID
      );
      card = await payments.card();
      await card.attach("#square-card-container");
      cardInstanceRef.current = card;
    })();
    return () => { card?.destroy(); };
  }, [step, sdkReady]);

  const validateStep1 = () => {
    const next = {};
    if (!form.name.trim()) next.name = "Please enter your name.";
    if (!form.email.trim()) next.email = "Please enter your email.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) next.email = "Please enter a valid email.";
    if (!form.date) next.date = "Please select a date.";
    if (!form.time) next.time = "Please select a time slot.";
    return next;
  };

  const handleStep1 = () => {
    const errs = validateStep1();
    setErrors(errs);
    if (Object.keys(errs).length === 0) setStep(2);
  };

  const handlePayment = async () => {
    setLoading(true);
    setErrors({});
    try {
      const result = await cardInstanceRef.current.tokenize();
      if (result.status !== "OK") {
        setErrors({ payment: result.errors?.[0]?.message || "Card error. Please try again." });
        setLoading(false);
        return;
      }
      const res = await fetch("/api/book", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, sourceId: result.token }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Payment failed. Please try again.");
      setStep(3);
    } catch (err) {
      setErrors({ payment: err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="py-32 px-6 bg-surface relative z-40">
      {/* Load Square Web Payments SDK — use sandbox URL for testing */}
      <Script
        src="https://sandbox.web.squarecdn.com/v1/square.js"
        onReady={() => setSdkReady(true)}
      />

      <Reveal className="max-w-8xl mx-auto text-center space-y-4 mb-20">
        <div className="inline-flex items-center gap-2 font-bold text-gold uppercase tracking-[0.15em] text-xs mb-2 px-4 py-2 skeuo-card !rounded-full bg-surface">
          Book Now
        </div>
        <h2 className="font-display text-4xl md:text-6xl font-bold tracking-tight text-ink">
          Schedule Your Consultation
        </h2>
        <p className="text-gray-500 text-xl max-w-lg mx-auto pt-2">
          Reserve your spot with a ${DEPOSIT} deposit. We&apos;ll confirm within one business day.
        </p>
      </Reveal>

      <Reveal className="max-w-2xl mx-auto">
        <div className="skeuo-card !p-8 sm:!p-12 bg-surface border-[6px] border-white">

          {step === 3 && (
            <div className="flex flex-col items-center justify-center text-center py-12 space-y-5">
              <span className="w-20 h-20 skeuo-inner !rounded-full flex items-center justify-center text-gold">
                <Check className="w-9 h-9" />
              </span>
              <h4 className="font-display text-2xl font-bold text-ink">Booking Confirmed!</h4>
              <p className="text-gray-500 max-w-xs">
                Your consultation on <strong>{form.date}</strong> at <strong>{form.time}</strong> is booked.
                We&apos;ll be in touch shortly.
              </p>
              <button
                type="button"
                onClick={() => { setStep(1); setForm(EMPTY); }}
                className="skeuo-btn px-7 py-3 text-sm mt-2"
              >
                Book another
              </button>
            </div>
          )}

          {step === 1 && (
            <form
              className="space-y-6"
              noValidate
              onSubmit={(e) => { e.preventDefault(); handleStep1(); }}
            >
              <h3 className="font-display text-2xl font-bold mb-8 text-ink">Pick a Date & Time</h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <Field label="Full Name" error={errors.name}>
                  <input
                    type="text"
                    placeholder="John Doe"
                    value={form.name}
                    onChange={update("name")}
                    className={inputClass}
                  />
                </Field>
                <Field label="Email Address" error={errors.email}>
                  <input
                    type="email"
                    placeholder="you@example.com"
                    value={form.email}
                    onChange={update("email")}
                    className={inputClass}
                  />
                </Field>
              </div>

              <Field label="Preferred Date" error={errors.date}>
                <input
                  type="date"
                  min={new Date().toISOString().split("T")[0]}
                  value={form.date}
                  onChange={update("date")}
                  className={inputClass}
                />
              </Field>

              <Field label="Preferred Time" error={errors.time}>
                <div className="flex flex-wrap gap-3">
                  {TIME_SLOTS.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => {
                        setForm((f) => ({ ...f, time: slot }));
                        setErrors((p) => { const n = { ...p }; delete n.time; return n; });
                      }}
                      className={`px-5 py-3 rounded-2xl text-sm font-semibold transition-all border-2 ${
                        form.time === slot
                          ? "bg-gold text-white border-gold"
                          : "skeuo-card border-white text-ink hover:border-gold/50"
                      }`}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
                {errors.time && <p className="text-xs text-red-500 font-medium ml-1 mt-1">{errors.time}</p>}
              </Field>

              <button
                type="submit"
                className="skeuo-primary w-full py-5 !rounded-[1.5rem] text-lg flex items-center justify-center gap-3"
              >
                Continue to Payment <ArrowRight className="w-5 h-5" />
              </button>
            </form>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <h3 className="font-display text-2xl font-bold mb-2 text-ink">Pay Deposit</h3>
              <p className="text-gray-500 mb-6">
                Consultation deposit:{" "}
                <span className="font-bold text-ink">${DEPOSIT}.00 CAD</span>
              </p>

              <Field label="Card Details" error={null}>
                {/* Square Web Payments SDK attaches the card form here */}
                <div id="square-card-container" className="skeuo-input px-4 py-4 min-h-[60px]" />
              </Field>

              {errors.payment && (
                <p className="text-sm text-red-500 font-medium ml-1">{errors.payment}</p>
              )}

              <button
                type="button"
                onClick={handlePayment}
                disabled={loading || !sdkReady}
                className="skeuo-primary w-full py-5 !rounded-[1.5rem] text-lg flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? "Processing..." : `Pay $${DEPOSIT}.00 & Confirm Booking`}
                {!loading && <ArrowRight className="w-5 h-5" />}
              </button>

              <button
                type="button"
                onClick={() => setStep(1)}
                className="w-full text-center text-sm text-gray-400 hover:text-gray-600 transition-colors"
              >
                ← Back to date selection
              </button>
            </div>
          )}
        </div>
      </Reveal>
    </section>
  );
}

function Field({ label, error, children }) {
  return (
    <div className="space-y-3">
      <label className="text-[11px] font-bold text-gray-500 uppercase tracking-widest ml-1 block">
        {label}
      </label>
      {children}
      {error && <p className="text-xs text-red-500 font-medium ml-1">{error}</p>}
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/Booking.js
git commit -m "feat: add Booking component with date picker and Square payment UI"
```

---

## Task 9: Create Square Booking API Route

**Files:**
- Create: `src/app/api/book/route.js`

- [ ] **Step 1: Create `src/app/api/book/route.js`**

```js
import { Client, Environment } from "square";
import { Resend } from "resend";
import { NextResponse } from "next/server";

const squareClient = new Client({
  accessToken: process.env.SQUARE_ACCESS_TOKEN,
  environment: Environment.Sandbox, // Change to Environment.Production when going live
});

const resend = new Resend(process.env.RESEND_API_KEY);

export async function POST(request) {
  try {
    const { name, email, date, time, sourceId } = await request.json();

    if (!name || !email || !date || !time || !sourceId) {
      return NextResponse.json({ error: "Missing required fields." }, { status: 400 });
    }

    // Charge deposit via Square
    const { result } = await squareClient.paymentsApi.createPayment({
      sourceId,
      idempotencyKey: crypto.randomUUID(),
      amountMoney: {
        amount: BigInt(5000), // $50.00 in cents
        currency: "CAD",
      },
      locationId: process.env.SQUARE_LOCATION_ID,
      note: `Consultation deposit — ${name} — ${date} at ${time}`,
    });

    const paymentId = result.payment.id;

    // Notify admin
    await resend.emails.send({
      from: "Lumiere Bookings <onboarding@resend.dev>",
      to: "Minispotlights@gmail.com",
      subject: `New Booking — ${name} on ${date} at ${time}`,
      html: `
        <h2 style="font-family:sans-serif;color:#1d1d1f;">New Consultation Booking — Lumiere</h2>
        <table style="font-family:sans-serif;font-size:15px;border-collapse:collapse;width:100%">
          <tr><td style="padding:8px 0;color:#888;width:140px">Name</td><td style="padding:8px 0;font-weight:600">${name}</td></tr>
          <tr><td style="padding:8px 0;color:#888">Email</td><td style="padding:8px 0">${email}</td></tr>
          <tr><td style="padding:8px 0;color:#888">Date</td><td style="padding:8px 0">${date}</td></tr>
          <tr><td style="padding:8px 0;color:#888">Time</td><td style="padding:8px 0">${time}</td></tr>
          <tr><td style="padding:8px 0;color:#888">Amount Paid</td><td style="padding:8px 0;font-weight:600">$50.00 CAD</td></tr>
          <tr><td style="padding:8px 0;color:#888">Square Payment ID</td><td style="padding:8px 0;font-size:12px;color:#888">${paymentId}</td></tr>
        </table>
      `,
    });

    return NextResponse.json({ success: true, paymentId });
  } catch (err) {
    console.error("Booking error:", err);
    return NextResponse.json(
      { error: "Payment failed. Please check your card details and try again." },
      { status: 500 }
    );
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/api/book/route.js
git commit -m "feat: add Square booking API route with Resend admin notification"
```

---

## Task 10: Add Booking Component to Contact Page

**Files:**
- Modify: `src/app/contact/page.js`

- [ ] **Step 1: Add Booking import and component to `src/app/contact/page.js`**

Add the import after the existing imports:

```js
import Booking from "@/components/Booking";
```

Add `<Booking />` after `<Contact />` inside `<main>`:

```jsx
      <main className="relative z-10">
        <section className="pt-40 pb-20 bg-surface px-6">
          {/* ... existing hero section unchanged ... */}
        </section>

        <Contact />
        <Booking />
      </main>
```

- [ ] **Step 2: Verify in browser**

```bash
npm run dev
```

Navigate to `http://localhost:3000/contact`. Verify:
- Existing contact form still works and looks identical
- Below it, a new "Schedule Your Consultation" section appears
- Filling out step 1 (name, email, date, time slot) and clicking "Continue to Payment" advances to step 2
- Step 2 shows the Square card form (loads from CDN — requires real `NEXT_PUBLIC_SQUARE_APP_ID`)
- With real Square sandbox credentials, completing payment shows the step 3 confirmation

- [ ] **Step 3: Commit**

```bash
git add src/app/contact/page.js
git commit -m "feat: add Booking section to contact page"
```

---

## Task 11: Production Switchover Notes (README)

**Files:**
- Create: `docs/square-go-live.md`

- [ ] **Step 1: Create `docs/square-go-live.md` with go-live checklist**

```markdown
# Square Go-Live Checklist

When ready to accept real payments, make these changes:

## 1. Replace sandbox Square SDK with production SDK

In `src/components/Booking.js`, change:
```
src="https://sandbox.web.squarecdn.com/v1/square.js"
```
to:
```
src="https://web.squarecdn.com/v1/square.js"
```

## 2. Update `.env.local` with production credentials

```env
SQUARE_ACCESS_TOKEN=your_production_access_token
SQUARE_LOCATION_ID=your_production_location_id
NEXT_PUBLIC_SQUARE_APP_ID=your_production_app_id
NEXT_PUBLIC_SQUARE_LOCATION_ID=your_production_location_id
```

## 3. Switch environment in `src/app/api/book/route.js`

Change:
```js
environment: Environment.Sandbox,
```
to:
```js
environment: Environment.Production,
```

## 4. Resend custom domain (optional but recommended)

The `from` address currently uses `onboarding@resend.dev`. To send from your own domain,
verify a domain at https://resend.com/domains and update the `from` field in both
`src/app/api/contact/route.js` and `src/app/api/book/route.js`.

## 5. Update deposit currency

If operating in USD instead of CAD, change `currency: "CAD"` to `currency: "USD"` in
`src/app/api/book/route.js`.
```

- [ ] **Step 2: Final build check**

```bash
npm run build
```

Expected: Build completes with no errors. The site is ready for deployment.

- [ ] **Step 3: Commit**

```bash
git add docs/square-go-live.md
git commit -m "docs: add Square go-live checklist"
```

---

## Summary of Files Created / Modified

| File | Action |
|------|--------|
| `src/components/Contact.js` | Updated email/phone, async API submit |
| `src/app/api/contact/route.js` | New — Resend email handler |
| `src/components/Booking.js` | New — date picker + Square payment UI |
| `src/app/api/book/route.js` | New — Square charge + admin email |
| `src/components/ProjectVideo.js` | New — dark video section with placeholder |
| `src/components/IndoorLightingCarousel.js` | New — 5-card CSS infinite carousel |
| `src/components/WhatWeDo.js` | Added IndoorLightingCarousel below bento grid |
| `src/app/page.js` | Added ProjectVideo between WhatWeDo and Products |
| `src/app/services/page.js` | Added ProjectVideo below WhatWeDo |
| `src/app/contact/page.js` | Added Booking below Contact |
| `tailwind.config.js` | Added carousel keyframe + animation |
| `public/indoor_1-5.png` | Placeholder images (swap with real photos) |
| `.env.local` | New — env vars (never committed) |
| `docs/square-go-live.md` | New — go-live checklist |
