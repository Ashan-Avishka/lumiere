"use client";

import { useEffect, useRef, useState } from "react";
import Script from "next/script";
import { ArrowRight, Check, CreditCard, Calendar } from "lucide-react";
import Reveal from "./Reveal";

const TIME_SLOTS = ["9:00 AM", "11:00 AM", "2:00 PM", "4:00 PM"];
const EMPTY_BOOKING = { name: "", email: "", phone: "", service: "", date: "", time: "", details: "" };
const EMPTY_ORDER   = { name: "", email: "", phone: "", amount: "", date: "", time: "", details: "" };

const inputClass =
  "w-full skeuo-input px-6 py-4 outline-none focus:ring-2 focus:ring-gold/50 transition-all text-ink placeholder-gray-400";

export default function Booking() {
  const [mode, setMode]           = useState("booking"); // "booking" | "order"
  const [form, setForm]           = useState(EMPTY_BOOKING);
  const [errors, setErrors]       = useState({});
  const [step, setStep]           = useState(1);
  const [payMethod, setPayMethod] = useState("card"); // "card" | "afterpay"
  const [loading, setLoading]     = useState(false);
  const [sdkReady, setSdkReady]   = useState(false);
  const [cardError, setCardError] = useState(null);
  const [successData, setSuccessData] = useState(null);
  const cardInstanceRef = useRef(null);

  const switchMode = (next) => {
    setMode(next);
    setForm(next === "booking" ? EMPTY_BOOKING : EMPTY_ORDER);
    setErrors({});
    setStep(1);
    setPayMethod("card");
    setSuccessData(null);
  };

  // Init Square card element when on order step 2 with card payment
  useEffect(() => {
    if (mode !== "order" || step !== 2 || payMethod !== "card" || !sdkReady) return;
    let cancelled = false;
    setCardError(null);
    (async () => {
      try {
        if (!window.Square) throw new Error("Square SDK not loaded. Check your internet connection.");
        const appId      = (process.env.NEXT_PUBLIC_SQUARE_APP_ID      || "").trim().replace(/^["']|["']$/g, "");
        const locationId = (process.env.NEXT_PUBLIC_SQUARE_LOCATION_ID || "").trim().replace(/^["']|["']$/g, "");
        if (!appId)      throw new Error("NEXT_PUBLIC_SQUARE_APP_ID is missing from .env.local");
        if (!locationId) throw new Error("NEXT_PUBLIC_SQUARE_LOCATION_ID is missing from .env.local");
        const payments = window.Square.payments(appId, locationId);
        const card = await payments.card();
        if (cancelled) { card.destroy(); return; }
        await card.attach("#square-card-container");
        cardInstanceRef.current = card;
      } catch (err) {
        if (!cancelled) setCardError(err.message);
      }
    })();
    return () => {
      cancelled = true;
      cardInstanceRef.current?.destroy();
      cardInstanceRef.current = null;
    };
  }, [mode, step, payMethod, sdkReady]);

  const update = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setErrors((prev) => { const next = { ...prev }; delete next[key]; return next; });
  };

  const setTime = (slot) => {
    setForm((f) => ({ ...f, time: slot }));
    setErrors((p) => { const n = { ...p }; delete n.time; return n; });
  };

  const validateStep1 = () => {
    const errs = {};
    if (!form.name.trim())  errs.name  = "Please enter your name.";
    if (!form.email.trim()) errs.email = "Please enter your email.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errs.email = "Please enter a valid email.";
    if (!form.date) errs.date = "Please select a date.";
    if (!form.time) errs.time = "Please select a time slot.";
    if (mode === "order") {
      const amt = parseFloat(form.amount);
      if (!form.amount)                  errs.amount = "Please enter the job amount.";
      else if (isNaN(amt) || amt < 2000 || amt > 4000) errs.amount = "Amount must be between $2,000 and $4,000 CAD.";
    }
    return errs;
  };

  const handleStep1 = () => {
    const errs = validateStep1();
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    if (mode === "booking") handleBookingSubmit();
    else setStep(2);
  };

  const handleBookingSubmit = async () => {
    setLoading(true);
    setErrors({});
    try {
      const fd = new FormData();
      fd.set("type",    "inquiry");
      fd.set("name",    form.name);
      fd.set("email",   form.email);
      fd.set("phone",   form.phone);
      fd.set("service", form.service);
      fd.set("date",    form.date);
      fd.set("time",    form.time);
      fd.set("details", form.details);
      const res  = await fetch("/api/book", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Submission failed. Please try again.");
      setStep(3);
    } catch (err) {
      setErrors({ submit: err.message });
    } finally {
      setLoading(false);
    }
  };

  const handleCardPayment = async () => {
    setLoading(true);
    setErrors({});
    try {
      const result = await cardInstanceRef.current.tokenize();
      if (result.status !== "OK") {
        setErrors({ payment: result.errors?.[0]?.message || "Card error. Please try again." });
        return;
      }
      const fd = new FormData();
      fd.set("type",     "order-card");
      fd.set("name",     form.name);
      fd.set("email",    form.email);
      fd.set("phone",    form.phone);
      fd.set("amount",   form.amount);
      fd.set("date",     form.date);
      fd.set("time",     form.time);
      fd.set("details",  form.details);
      fd.set("sourceId", result.token);
      const res  = await fetch("/api/book", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Payment failed. Please try again.");
      setSuccessData({ type: "card", paymentId: data.paymentId });
      setStep(3);
    } catch (err) {
      setErrors({ payment: err.message });
    } finally {
      setLoading(false);
    }
  };

  const handleAfterpaySend = async () => {
    setLoading(true);
    setErrors({});
    try {
      const fd = new FormData();
      fd.set("type",    "order-afterpay");
      fd.set("name",    form.name);
      fd.set("email",   form.email);
      fd.set("phone",   form.phone);
      fd.set("amount",  form.amount);
      fd.set("date",    form.date);
      fd.set("time",    form.time);
      fd.set("details", form.details);
      const res  = await fetch("/api/book", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to send invoice. Please try again.");
      setSuccessData({ type: "afterpay", invoiceId: data.invoiceId });
      setStep(3);
    } catch (err) {
      setErrors({ payment: err.message });
    } finally {
      setLoading(false);
    }
  };

  const formattedAmount = form.amount ? `$${parseFloat(form.amount).toLocaleString()}` : "";

  return (
    <section className="py-32 px-6 bg-surface relative z-40">
      <Script
        src="https://sandbox.web.squarecdn.com/v1/square.js"
        onReady={() => setSdkReady(true)}
      />

      <Reveal className="max-w-8xl mx-auto text-center space-y-4 mb-20">
        <div className="inline-flex items-center gap-2 font-bold text-gold uppercase tracking-[0.15em] text-xs mb-2 px-4 py-2 skeuo-card !rounded-full bg-surface">
          {mode === "booking" ? "Book Now" : "Place Order"}
        </div>
        <h2 className="font-display text-4xl md:text-6xl font-bold tracking-tight text-ink">
          {mode === "booking" ? "Schedule Your Consultation" : "Place Your Order"}
        </h2>
        <p className="text-gray-500 text-xl max-w-lg mx-auto pt-2">
          {mode === "booking"
            ? "Tell us about your project. We'll confirm within one business day."
            : "Enter your job details and choose how you'd like to pay."}
        </p>
      </Reveal>

      <Reveal className="max-w-2xl mx-auto">

        {/* Mode tab switcher — hidden on success screen */}
        {step < 3 && (
          <div className="flex skeuo-card !p-1.5 !rounded-[1.5rem] mb-8 gap-1.5">
            <button
              type="button"
              onClick={() => switchMode("booking")}
              className={`flex-1 py-3 rounded-[1.2rem] text-sm font-semibold transition-all flex items-center justify-center gap-2 ${
                mode === "booking" ? "bg-ink text-white shadow-sm" : "text-gray-500 hover:text-ink"
              }`}
            >
              <Calendar className="w-4 h-4" /> Book Consultation
            </button>
            <button
              type="button"
              onClick={() => switchMode("order")}
              className={`flex-1 py-3 rounded-[1.2rem] text-sm font-semibold transition-all flex items-center justify-center gap-2 ${
                mode === "order" ? "bg-gold text-white shadow-sm" : "text-gray-500 hover:text-ink"
              }`}
            >
              <CreditCard className="w-4 h-4" /> Place Order
            </button>
          </div>
        )}

        <div className="skeuo-card !p-8 sm:!p-12 bg-surface border-[6px] border-white">

          {/* ── Success ── */}
          {step === 3 && (
            <div className="flex flex-col items-center justify-center text-center py-12 space-y-5">
              <span className="w-20 h-20 skeuo-inner !rounded-full flex items-center justify-center text-gold">
                <Check className="w-9 h-9" />
              </span>

              {mode === "booking" && (
                <>
                  <h4 className="font-display text-2xl font-bold text-ink">Inquiry Received!</h4>
                  <p className="text-gray-500 max-w-xs">
                    Thanks {form.name.split(" ")[0]}! We&apos;ve received your consultation request for{" "}
                    <strong>{form.date}</strong> at <strong>{form.time}</strong>. We&apos;ll be in touch shortly.
                  </p>
                </>
              )}

              {mode === "order" && successData?.type === "afterpay" && (
                <>
                  <h4 className="font-display text-2xl font-bold text-ink">Invoice Sent!</h4>
                  <p className="text-gray-500 max-w-xs">
                    An Afterpay invoice for <strong>{formattedAmount} CAD</strong> has been sent to{" "}
                    <strong>{form.email}</strong>. Pay in monthly installments over 6 or 12 months.
                  </p>
                </>
              )}

              {mode === "order" && successData?.type === "card" && (
                <>
                  <h4 className="font-display text-2xl font-bold text-ink">Order Confirmed!</h4>
                  <p className="text-gray-500 max-w-xs">
                    Payment of <strong>{formattedAmount} CAD</strong> received. Your installation is booked for{" "}
                    <strong>{form.date}</strong> at <strong>{form.time}</strong>.
                  </p>
                </>
              )}

              <button
                type="button"
                onClick={() => {
                  setStep(1);
                  setForm(mode === "booking" ? EMPTY_BOOKING : EMPTY_ORDER);
                  setSuccessData(null);
                }}
                className="skeuo-btn px-7 py-3 text-sm mt-2"
              >
                {mode === "booking" ? "Book another" : "Place another order"}
              </button>
            </div>
          )}

          {/* ── Step 1: Details ── */}
          {step === 1 && (
            <form
              className="space-y-6"
              noValidate
              onSubmit={(e) => { e.preventDefault(); handleStep1(); }}
            >
              <h3 className="font-display text-2xl font-bold mb-8 text-ink">
                {mode === "booking" ? "Your Details" : "Order Details"}
              </h3>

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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <Field label="Phone (optional)" error={errors.phone}>
                  <input
                    type="tel"
                    placeholder="+1 (647) 000-0000"
                    value={form.phone}
                    onChange={update("phone")}
                    className={inputClass}
                  />
                </Field>

                {mode === "order" ? (
                  <Field label="Job Amount (CAD)" error={errors.amount}>
                    <div className="relative">
                      <span className="absolute left-6 top-1/2 -translate-y-1/2 text-gray-400 font-semibold pointer-events-none">$</span>
                      <input
                        type="number"
                        placeholder="2,000 – 4,000"
                        min="2000"
                        max="4000"
                        value={form.amount}
                        onChange={update("amount")}
                        className="w-full skeuo-input pl-10 pr-6 py-4 outline-none focus:ring-2 focus:ring-gold/50 transition-all text-ink placeholder-gray-400"
                      />
                    </div>
                  </Field>
                ) : (
                  <Field label="Service (optional)" error={errors.service}>
                    <input
                      type="text"
                      placeholder="e.g. Holiday lighting"
                      value={form.service}
                      onChange={update("service")}
                      className={inputClass}
                    />
                  </Field>
                )}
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
                      onClick={() => setTime(slot)}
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

              <Field label="Project Details (optional)" error={errors.details}>
                <textarea
                  placeholder="Tell us about your property or any special requirements..."
                  rows={3}
                  value={form.details}
                  onChange={update("details")}
                  className={`${inputClass} resize-none`}
                />
              </Field>

              {errors.submit && (
                <p className="text-sm text-red-500 font-medium ml-1">{errors.submit}</p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="skeuo-primary w-full py-5 !rounded-[1.5rem] text-lg flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading
                  ? "Submitting..."
                  : mode === "booking"
                  ? "Send Inquiry"
                  : "Continue to Payment"}
                {!loading && <ArrowRight className="w-5 h-5" />}
              </button>
            </form>
          )}

          {/* ── Step 2: Payment (order mode only) ── */}
          {step === 2 && mode === "order" && (
            <div className="space-y-6">
              <div>
                <h3 className="font-display text-2xl font-bold mb-1 text-ink">Payment</h3>
                <p className="text-gray-500 text-sm">
                  Job total:{" "}
                  <span className="font-bold text-ink">{formattedAmount} CAD</span>
                </p>
              </div>

              {/* Pay Now / Installments toggle */}
              <div className="flex skeuo-card !p-1.5 !rounded-2xl gap-1.5">
                <button
                  type="button"
                  onClick={() => setPayMethod("card")}
                  className={`flex-1 py-3 rounded-[1rem] text-sm font-semibold transition-all ${
                    payMethod === "card"
                      ? "bg-ink text-white shadow-sm"
                      : "text-gray-500 hover:text-ink"
                  }`}
                >
                  Pay Now
                </button>
                <button
                  type="button"
                  onClick={() => setPayMethod("afterpay")}
                  className={`flex-1 py-3 rounded-[1rem] text-sm font-semibold transition-all ${
                    payMethod === "afterpay"
                      ? "bg-gold text-white shadow-sm"
                      : "text-gray-500 hover:text-ink"
                  }`}
                >
                  Pay in Installments
                </button>
              </div>

              {/* Pay Now — Square card form */}
              {payMethod === "card" && (
                <div className="space-y-4">
                  <Field label="Card Details" error={cardError}>
                    <div id="square-card-container" className="skeuo-input px-4 py-4 min-h-[60px]" />
                  </Field>
                  {errors.payment && (
                    <p className="text-sm text-red-500 font-medium ml-1">{errors.payment}</p>
                  )}
                  <button
                    type="button"
                    onClick={handleCardPayment}
                    disabled={loading || !sdkReady}
                    className="skeuo-primary w-full py-5 !rounded-[1.5rem] text-lg flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? "Processing..." : `Pay ${formattedAmount} CAD`}
                    {!loading && <ArrowRight className="w-5 h-5" />}
                  </button>
                </div>
              )}

              {/* Installments — Afterpay invoice */}
              {payMethod === "afterpay" && (
                <div className="space-y-4">
                  <div className="skeuo-inner !rounded-2xl p-5 space-y-2">
                    <p className="text-sm font-semibold text-ink">How Afterpay works</p>
                    <p className="text-sm text-gray-500">
                      We&apos;ll send an invoice to <strong>{form.email}</strong>. You pay in monthly
                      installments over 6 or 12 months — interest-free. Lumiere gets paid in full
                      right away. Approval is handled by Afterpay.
                    </p>
                  </div>
                  {errors.payment && (
                    <p className="text-sm text-red-500 font-medium ml-1">{errors.payment}</p>
                  )}
                  <button
                    type="button"
                    onClick={handleAfterpaySend}
                    disabled={loading}
                    className="skeuo-primary w-full py-5 !rounded-[1.5rem] text-lg flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? "Sending Invoice..." : "Send me an Afterpay Invoice"}
                    {!loading && <ArrowRight className="w-5 h-5" />}
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => setStep(1)}
                className="w-full text-center text-sm text-gray-400 hover:text-gray-600 transition-colors"
              >
                ← Back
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
