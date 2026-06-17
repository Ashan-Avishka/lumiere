"use client";

import { useState, useEffect, useRef } from "react";
import Script from "next/script";
import { Mail, Phone, MapPin, ArrowRight, Check, Upload, X } from "lucide-react";
import Reveal from "./Reveal";

const DEPOSIT = 50;

const CONTACT_DETAILS = [
  { Icon: Mail, label: "Email Us", value: "Minispotlights@gmail.com" },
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

const EMPTY = { name: "", email: "", phone: "", service: "", date: "", time: "", details: "" };

const inputClass =
  "w-full skeuo-input px-6 py-4 outline-none focus:ring-2 focus:ring-gold/50 transition-all text-ink placeholder-gray-400";

const STEPS = ["Your Info", "Deposit", "Confirmed"];

export default function Contact({ hideHeader = false }) {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [sdkReady, setSdkReady] = useState(false);
  const [cardError, setCardError] = useState(null);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const cardInstanceRef = useRef(null);
  const previewUrlRef = useRef(null);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    };
  }, []);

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

  useEffect(() => {
    if (step !== 2 || !sdkReady) return;
    let cancelled = false;
    setCardError(null);
    (async () => {
      try {
        if (!window.Square) throw new Error("Square SDK not loaded.");
        const appId = (process.env.NEXT_PUBLIC_SQUARE_APP_ID || "").trim().replace(/^["']|["']$/g, "");
        const locationId = (process.env.NEXT_PUBLIC_SQUARE_LOCATION_ID || "").trim().replace(/^["']|["']$/g, "");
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

  const update = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setErrors((prev) => { const next = { ...prev }; delete next[key]; return next; });
  };

  const validateStep1 = () => {
    const next = {};
    if (!form.name.trim()) next.name = "Please enter your name.";
    if (!form.email.trim()) next.email = "Please enter your email address.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) next.email = "Please enter a valid email.";
    const digits = form.phone.replace(/\D/g, "");
    if (!form.phone.trim()) next.phone = "Please enter a phone number.";
    else if (digits.length < 7) next.phone = "That number looks too short.";
    if (!form.service) next.service = "Please select a service type.";
    if (!form.date) next.date = "Please select a preferred date.";
    if (!form.time) next.time = "Please select a time slot.";
    if (!form.details.trim()) next.details = "Tell us a little about your project.";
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

      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      fd.append("sourceId", result.token);
      if (photoFile) fd.append("photo", photoFile);

      const res = await fetch("/api/book", { method: "POST", body: fd });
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
    <section
      id="contact"
      className="py-32 px-6 bg-white relative z-40 border-t border-white shadow-[0_-20px_50px_rgba(0,0,0,0.02)] rounded-[3rem] mt-[-2rem]"
    >
      <Script
        src="https://sandbox.web.squarecdn.com/v1/square.js"
        onReady={() => setSdkReady(true)}
      />

      {!hideHeader && (
        <Reveal className="max-w-8xl mx-auto text-center space-y-4 mb-20">
          <div className="inline-flex items-center gap-2 font-bold text-gold uppercase tracking-[0.15em] text-xs mb-2 px-4 py-2 skeuo-card !rounded-full bg-surface">
            Reach Out
          </div>
          <h2 className="font-display text-4xl md:text-6xl font-bold tracking-tight text-ink">
            Let&apos;s Connect.
          </h2>
          <p className="text-gray-500 text-xl max-w-lg mx-auto pt-2">
            Book your free design consultation and see the magic on your own home.
            Reserve your spot with a ${DEPOSIT} deposit.
          </p>
        </Reveal>
      )}

      <Reveal className="max-w-6xl mx-auto grid md:grid-cols-2 gap-16 items-start">
        {/* Contact details */}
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
                <p className="text-xl font-medium text-ink group-hover:text-gold transition-colors break-words">{value}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Form card */}
        <div className="skeuo-card !p-8 sm:!p-12 bg-surface border-[6px] border-white">

          {/* Step indicator */}
          {step < 3 && (
            <div className="flex items-center mb-10">
              {STEPS.map((label, i) => {
                const n = i + 1;
                const done = step > n;
                const active = step === n;
                return (
                  <div key={n} className="flex items-center flex-1 last:flex-none">
                    <div className="flex flex-col items-center gap-1.5">
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300 ${
                          done ? "bg-gold text-white" : active ? "bg-ink text-white" : "bg-gray-200 text-gray-400"
                        }`}
                      >
                        {done ? <Check className="w-4 h-4" /> : n}
                      </div>
                      <span className={`text-[10px] font-bold uppercase tracking-wider whitespace-nowrap ${active ? "text-ink" : "text-gray-400"}`}>
                        {label}
                      </span>
                    </div>
                    {i < STEPS.length - 1 && (
                      <div className={`flex-1 h-px mx-3 mb-5 transition-all duration-500 ${done ? "bg-gold" : "bg-gray-200"}`} />
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Step 3 — Success */}
          {step === 3 && (
            <div className="flex flex-col items-center justify-center text-center py-12 space-y-5">
              <span className="w-20 h-20 skeuo-inner !rounded-full flex items-center justify-center text-gold">
                <Check className="w-9 h-9" />
              </span>
              <h4 className="font-display text-2xl font-bold text-ink">Booking Confirmed!</h4>
              <p className="text-gray-500 max-w-xs">
                Your consultation on <strong>{form.date}</strong> at <strong>{form.time}</strong> is booked.
                Our design team will be in touch shortly.
              </p>
              <button
                type="button"
                onClick={() => { setStep(1); setForm(EMPTY); clearPhoto(); }}
                className="skeuo-btn px-7 py-3 text-sm mt-2"
              >
                Book another
              </button>
            </div>
          )}

          {/* Step 1 — Details */}
          {step === 1 && (
            <form
              className="space-y-6"
              noValidate
              onSubmit={(e) => { e.preventDefault(); handleStep1(); }}
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <Field label="Full Name" error={errors.name}>
                  <input type="text" placeholder="John Doe" value={form.name} onChange={update("name")} className={inputClass} />
                </Field>
                <Field label="Phone" error={errors.phone}>
                  <input type="tel" placeholder="(555) 000-0000" value={form.phone} onChange={update("phone")} className={inputClass} />
                </Field>
              </div>

              <Field label="Email Address" error={errors.email}>
                <input type="email" placeholder="you@example.com" value={form.email} onChange={update("email")} className={inputClass} />
              </Field>

              <Field label="Service Type" error={errors.service}>
                <select value={form.service} onChange={update("service")} className={`${inputClass} cursor-pointer`}>
                  <option value="">Select a service…</option>
                  {SERVICES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </Field>

              <div className="grid grid-cols-2 gap-6">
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
                        onClick={() => {
                          setForm((f) => ({ ...f, time: slot }));
                          setErrors((p) => { const n = { ...p }; delete n.time; return n; });
                        }}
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

              <Field label="Project Details" error={errors.details}>
                <textarea
                  rows={3}
                  placeholder="Briefly describe your home and goals..."
                  value={form.details}
                  onChange={update("details")}
                  className={`${inputClass} resize-none`}
                />
              </Field>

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

              <button
                type="submit"
                className="skeuo-primary w-full py-5 !rounded-[1.5rem] text-lg flex items-center justify-center gap-3"
              >
                Continue <ArrowRight className="w-5 h-5" />
              </button>
            </form>
          )}

          {/* Step 2 — Payment */}
          {step === 2 && (
            <div className="space-y-6">
              {/* Summary */}
              <div className="skeuo-inner !rounded-[1.5rem] p-5 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500">Name</span>
                  <span className="font-semibold text-ink">{form.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Service</span>
                  <span className="font-semibold text-ink">{form.service}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Date & Time</span>
                  <span className="font-semibold text-ink">{form.date} · {form.time}</span>
                </div>
                <div className="flex justify-between border-t border-gray-200 pt-2 mt-2">
                  <span className="text-gray-500">Deposit due</span>
                  <span className="font-bold text-ink">${DEPOSIT}.00 CAD</span>
                </div>
              </div>

              <Field label="Card Details" error={cardError}>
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
                {loading ? "Processing..." : `Pay $${DEPOSIT}.00 & Confirm`}
                {!loading && <ArrowRight className="w-5 h-5" />}
              </button>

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
