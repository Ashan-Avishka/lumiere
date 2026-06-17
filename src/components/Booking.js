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
  const [cardError, setCardError] = useState(null);
  const cardInstanceRef = useRef(null);

  const update = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setErrors((prev) => { const next = { ...prev }; delete next[key]; return next; });
  };

  // Initialize Square card element when entering step 2
  useEffect(() => {
    if (step !== 2 || !sdkReady) return;
    let cancelled = false;
    setCardError(null);
    (async () => {
      try {
        if (!window.Square) throw new Error("Square SDK not loaded. Check your internet connection.");
        const appId = (process.env.NEXT_PUBLIC_SQUARE_APP_ID || "").trim().replace(/^["']|["']$/g, "");
        const locationId = (process.env.NEXT_PUBLIC_SQUARE_LOCATION_ID || "").trim().replace(/^["']|["']$/g, "");
        console.log("[Square] appId:", appId);
        console.log("[Square] locationId:", locationId);
        if (!appId) throw new Error("NEXT_PUBLIC_SQUARE_APP_ID is missing from .env.local");
        if (!locationId) throw new Error("NEXT_PUBLIC_SQUARE_LOCATION_ID is missing from .env.local");
        const payments = window.Square.payments(appId, locationId);
        const card = await payments.card();
        if (cancelled) { card.destroy(); return; }
        await card.attach("#square-card-container");
        cardInstanceRef.current = card;
      } catch (err) {
        console.error("Square card init error:", err);
        if (!cancelled) setCardError(err.message);
      }
    })();
    return () => {
      cancelled = true;
      cardInstanceRef.current?.destroy();
      cardInstanceRef.current = null;
    };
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

              <Field label="Card Details" error={cardError}>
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
