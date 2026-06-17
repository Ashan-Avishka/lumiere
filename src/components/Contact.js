"use client";

import { useState, useEffect, useRef } from "react";
import Script from "next/script";
import { Mail, Phone, MapPin, ArrowRight, Check, Upload, X, Calendar, CreditCard } from "lucide-react";
import Reveal from "./Reveal";

const CONTACT_DETAILS = [
  { Icon: Mail,  label: "Email Us",      value: "Minispotlights@gmail.com" },
  { Icon: Phone, label: "Call us directly", value: "(647) 247-1008" },
  { Icon: MapPin, label: "Design Studio", value: "123 Lighting Blvd, CA" },
];

const SERVICES = [
  "Residential Permanent Lighting",
  "Holiday Seasonal Lighting",
  "Commercial / Business",
  "Patio & Outdoor Entertainment",
  "Dynamic RGB Setup",
  "Other",
];

const TIME_SLOTS = ["9:00 AM", "11:00 AM", "2:00 PM", "4:00 PM"];

const EMPTY_BOOKING = { name: "", email: "", phone: "", service: "", date: "", time: "", details: "" };
const EMPTY_ORDER   = { name: "", email: "", phone: "", amount: "", date: "", time: "", details: "" };

const inputClass =
  "w-full skeuo-input px-6 py-4 outline-none focus:ring-2 focus:ring-gold/50 transition-all text-ink placeholder-gray-400";

export default function Contact({ hideHeader = false }) {
  const [mode, setMode]           = useState("booking"); // "booking" | "order"
  const [form, setForm]           = useState(EMPTY_BOOKING);
  const [errors, setErrors]       = useState({});
  const [step, setStep]           = useState(1);
  const [payMethod, setPayMethod] = useState("card"); // "card" | "afterpay"
  const [loading, setLoading]     = useState(false);
  const [sdkReady, setSdkReady]   = useState(false);
  const [cardError, setCardError] = useState(null);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [successData, setSuccessData]   = useState(null);
  const cardInstanceRef = useRef(null);
  const previewUrlRef   = useRef(null);

  useEffect(() => {
    return () => { if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current); };
  }, []);

  const switchMode = (next) => {
    setMode(next);
    setForm(next === "booking" ? EMPTY_BOOKING : EMPTY_ORDER);
    setErrors({});
    setStep(1);
    setPayMethod("card");
    setSuccessData(null);
    clearPhoto();
  };

  // Init Square card when order step 2 + card payment
  useEffect(() => {
    if (mode !== "order" || step !== 2 || payMethod !== "card" || !sdkReady) return;
    let cancelled = false;
    setCardError(null);
    (async () => {
      try {
        if (!window.Square) throw new Error("Square SDK not loaded.");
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

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setErrors((prev) => ({ ...prev, photo: "Photo must be under 5 MB." }));
      return;
    }
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    const url = URL.createObjectURL(file);
    previewUrlRef.current = url;
    setPhotoFile(file);
    setPhotoPreview(url);
    setErrors((prev) => { const n = { ...prev }; delete n.photo; return n; });
  };

  const clearPhoto = () => {
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    previewUrlRef.current = null;
    setPhotoFile(null);
    setPhotoPreview(null);
  };

  const validateBooking = () => {
    const errs = {};
    if (!form.name.trim())  errs.name  = "Please enter your name.";
    if (!form.email.trim()) errs.email = "Please enter your email address.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errs.email = "Please enter a valid email.";
    const digits = form.phone.replace(/\D/g, "");
    if (!form.phone.trim())   errs.phone = "Please enter a phone number.";
    else if (digits.length < 7) errs.phone = "That number looks too short.";
    if (!form.service) errs.service = "Please select a service type.";
    if (!form.date)    errs.date    = "Please select a preferred date.";
    if (!form.time)    errs.time    = "Please select a time slot.";
    if (!form.details.trim()) errs.details = "Tell us a little about your project.";
    return errs;
  };

  const validateOrder = () => {
    const errs = {};
    if (!form.name.trim())  errs.name  = "Please enter your name.";
    if (!form.email.trim()) errs.email = "Please enter your email address.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errs.email = "Please enter a valid email.";
    if (!form.date) errs.date = "Please select a preferred date.";
    if (!form.time) errs.time = "Please select a time slot.";
    const amt = parseFloat(form.amount);
    if (!form.amount)                          errs.amount = "Please enter the job amount.";
    else if (isNaN(amt) || amt < 2000 || amt > 4000) errs.amount = "Amount must be between $2,000 and $4,000 CAD.";
    return errs;
  };

  const handleStep1 = () => {
    const errs = mode === "booking" ? validateBooking() : validateOrder();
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
      if (photoFile) fd.set("photo", photoFile);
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
    <section
      id="contact"
      className="py-16 sm:py-24 md:py-32 px-6 bg-white relative z-40 border-t border-white shadow-[0_-20px_50px_rgba(0,0,0,0.02)] rounded-[3rem] mt-[-2rem]"
    >
      <Script
        src="https://sandbox.web.squarecdn.com/v1/square.js"
        onReady={() => setSdkReady(true)}
      />

      {!hideHeader && (
        <Reveal className="max-w-8xl mx-auto text-center space-y-4 mb-12 sm:mb-16 md:mb-20">
          <div className="inline-flex items-center gap-2 font-bold text-gold uppercase tracking-[0.15em] text-xs mb-2 px-4 py-2 skeuo-card !rounded-full bg-surface">
            Reach Out
          </div>
          <h2 className="font-display text-4xl md:text-6xl font-bold tracking-tight text-ink">
            Let&apos;s Connect.
          </h2>
          <p className="text-gray-500 text-xl max-w-lg mx-auto pt-2">
            Book a free consultation or place your order directly.
          </p>
        </Reveal>
      )}

      <Reveal className="max-w-6xl mx-auto grid md:grid-cols-2 gap-10 md:gap-16 items-start">

        {/* Contact details sidebar */}
        <div className="space-y-8">
          {CONTACT_DETAILS.map(({ Icon, label, value }) => (
            <div
              key={label}
              className="flex items-center gap-5 group cursor-pointer skeuo-card !p-6 border-[3px] border-white w-full bg-surface"
            >
              <span className="w-16 h-16 skeuo-inner !rounded-[1.5rem] border-[3px] border-white flex items-center justify-center group-hover:bg-gold group-hover:text-white transition-all text-ink shrink-0">
                <Icon />
              </span>
              <div>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{label}</p>
                <p className="text-base sm:text-xl font-medium text-ink group-hover:text-gold transition-colors break-all">{value}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Form card */}
        <div>
          {/* Mode tab switcher — hidden on success */}
          {step < 3 && (
            <div className="flex skeuo-card !p-1.5 !rounded-[1.5rem] mb-6 gap-1.5">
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
                      <strong>{form.date}</strong> at <strong>{form.time}</strong>. Our team will be in touch shortly.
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
                  onClick={() => { setStep(1); setForm(mode === "booking" ? EMPTY_BOOKING : EMPTY_ORDER); setSuccessData(null); clearPhoto(); }}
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
                    <input type="text" placeholder="John Doe" value={form.name} onChange={update("name")} className={inputClass} />
                  </Field>
                  <Field label="Phone" error={errors.phone}>
                    <input type="tel" placeholder="(555) 000-0000" value={form.phone} onChange={update("phone")} className={inputClass} />
                  </Field>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <Field label="Email Address" error={errors.email}>
                    <input type="email" placeholder="you@example.com" value={form.email} onChange={update("email")} className={inputClass} />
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
                    <Field label="Service Type" error={errors.service}>
                      <select value={form.service} onChange={update("service")} className={`${inputClass} cursor-pointer`}>
                        <option value="">Select a service…</option>
                        {SERVICES.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </Field>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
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
                    <div className="flex flex-wrap gap-2">
                      {TIME_SLOTS.map((slot) => (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => setTime(slot)}
                          className={`px-3 py-2 rounded-xl text-xs font-semibold transition-all border-2 ${
                            form.time === slot
                              ? "bg-gold text-white border-gold"
                              : "skeuo-card border-white text-ink hover:border-gold/50"
                          }`}
                        >
                          {slot}
                        </button>
                      ))}
                    </div>
                  </Field>
                </div>

                <Field label="Project Details (optional)" error={errors.details}>
                  <textarea
                    rows={3}
                    placeholder={mode === "booking" ? "Briefly describe your home and goals..." : "Any special requirements or notes..."}
                    value={form.details}
                    onChange={update("details")}
                    className={`${inputClass} resize-none`}
                  />
                </Field>

                {/* Photo upload — booking only */}
                {mode === "booking" && (
                  <Field label="Photo of your home (optional)" error={errors.photo}>
                    {!photoPreview ? (
                      <label className="flex flex-col items-center justify-center gap-2 skeuo-input px-6 py-6 cursor-pointer text-center hover:border-gold/50 transition-colors rounded-[1.5rem]">
                        <Upload className="w-6 h-6 text-gray-400" />
                        <span className="text-sm text-gray-500">Click to upload a photo</span>
                        <span className="text-xs text-gray-400">JPG, PNG, HEIC · max 5 MB</span>
                        <input type="file" accept="image/*" className="hidden" onChange={handlePhotoChange} />
                      </label>
                    ) : (
                      <div className="flex items-center gap-4 skeuo-input px-5 py-4 rounded-[1.5rem]">
                        <img src={photoPreview} alt="preview" className="w-14 h-14 object-cover rounded-xl shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-ink truncate">{photoFile.name}</p>
                          <p className="text-xs text-gray-400 mt-0.5">{(photoFile.size / 1024 / 1024).toFixed(1)} MB</p>
                        </div>
                        <button type="button" onClick={clearPhoto} className="text-gray-400 hover:text-red-400 transition-colors shrink-0">
                          <X className="w-5 h-5" />
                        </button>
                      </div>
                    )}
                  </Field>
                )}

                {errors.submit && <p className="text-sm text-red-500 font-medium ml-1">{errors.submit}</p>}

                <button
                  type="submit"
                  disabled={loading}
                  className="skeuo-primary w-full py-5 !rounded-[1.5rem] text-lg flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? "Submitting..." : mode === "booking" ? "Send Inquiry" : "Continue to Payment"}
                  {!loading && <ArrowRight className="w-5 h-5" />}
                </button>
              </form>
            )}

            {/* ── Step 2: Payment (order only) ── */}
            {step === 2 && mode === "order" && (
              <div className="space-y-6">
                <div>
                  <h3 className="font-display text-2xl font-bold mb-1 text-ink">Payment</h3>
                  <p className="text-gray-500 text-sm">
                    Job total: <span className="font-bold text-ink">{formattedAmount} CAD</span>
                  </p>
                </div>

                {/* Pay Now / Installments toggle */}
                <div className="flex skeuo-card !p-1.5 !rounded-2xl gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPayMethod("card")}
                    className={`flex-1 py-3 rounded-[1rem] text-sm font-semibold transition-all ${
                      payMethod === "card" ? "bg-ink text-white shadow-sm" : "text-gray-500 hover:text-ink"
                    }`}
                  >
                    Pay Now
                  </button>
                  <button
                    type="button"
                    onClick={() => setPayMethod("afterpay")}
                    className={`flex-1 py-3 rounded-[1rem] text-sm font-semibold transition-all ${
                      payMethod === "afterpay" ? "bg-gold text-white shadow-sm" : "text-gray-500 hover:text-ink"
                    }`}
                  >
                    Pay in Installments
                  </button>
                </div>

                {/* Pay Now — Square card */}
                {payMethod === "card" && (
                  <div className="space-y-4">
                    <Field label="Card Details" error={cardError}>
                      <div id="square-card-container" className="skeuo-input px-4 py-4 min-h-[60px]" />
                    </Field>
                    {errors.payment && <p className="text-sm text-red-500 font-medium ml-1">{errors.payment}</p>}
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
                    {errors.payment && <p className="text-sm text-red-500 font-medium ml-1">{errors.payment}</p>}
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
                  ← Back to details
                </button>
              </div>
            )}

          </div>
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
