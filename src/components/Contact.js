"use client";

import { useState } from "react";
import { Mail, Phone, MapPin, ArrowRight, Check } from "lucide-react";
import Reveal from "./Reveal";

const CONTACT_DETAILS = [
  { Icon: Mail, label: "Email Us", value: "hello@lumiere.com" },
  { Icon: Phone, label: "Call us directly", value: "(555) 012-3456" },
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

const EMPTY = { name: "", email: "", phone: "", service: "", date: "", time: "", details: "" };

export default function Contact() {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);

  const update = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const validate = () => {
    const next = {};
    if (!form.name.trim()) next.name = "Please enter your name.";
    if (!form.email.trim()) next.email = "Please enter your email address.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) next.email = "Please enter a valid email.";
    const phoneDigits = form.phone.replace(/\D/g, "");
    if (!form.phone.trim()) next.phone = "Please enter a phone number.";
    else if (phoneDigits.length < 7) next.phone = "That number looks too short.";
    if (!form.service) next.service = "Please select a service type.";
    if (!form.details.trim()) next.details = "Tell us a little about your project.";
    return next;
  };

  const handleSubmit = () => {
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length === 0) {
      // No backend in this static build — show a success acknowledgement.
      setSubmitted(true);
      setForm(EMPTY);
    }
  };

  const inputClass =
    "w-full skeuo-input px-6 py-4 outline-none focus:ring-2 focus:ring-gold/50 transition-all text-ink placeholder-gray-400";

  return (
    <section
      id="contact"
      className="py-32 px-6 bg-white relative z-40 border-t border-white shadow-[0_-20px_50px_rgba(0,0,0,0.02)] rounded-[3rem] mt-[-2rem]"
    >
      <Reveal className="max-w-8xl mx-auto text-center space-y-4 mb-20">
        <div className="inline-flex items-center gap-2 font-bold text-gold uppercase tracking-[0.15em] text-xs mb-2 px-4 py-2 skeuo-card !rounded-full bg-surface">
          Reach Out
        </div>
        <h2 className="font-display text-4xl md:text-6xl font-bold tracking-tight text-ink">
          Let&apos;s Connect.
        </h2>
        <p className="text-gray-500 text-xl max-w-lg mx-auto pt-2">
          Schedule your free design consultation today and see the magic on your
          own home.
        </p>
      </Reveal>

      <Reveal className="max-w-6xl mx-auto grid md:grid-cols-2 gap-16 items-start">
        {/* Details */}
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
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                  {label}
                </p>
                <p className="text-xl font-medium text-ink group-hover:text-gold transition-colors break-words">
                  {value}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Form */}
        <div className="skeuo-card !p-8 sm:!p-12 bg-surface border-[6px] border-white h-full">
          <h3 className="font-display text-2xl font-bold mb-8 text-ink">
            Send a Message
          </h3>

          {submitted ? (
            <div className="flex flex-col items-center justify-center text-center py-12 space-y-5">
              <span className="w-20 h-20 rounded-full skeuo-inner !rounded-full flex items-center justify-center text-gold">
                <Check className="w-9 h-9" />
              </span>
              <h4 className="font-display text-2xl font-bold text-ink">
                Request received
              </h4>
              <p className="text-gray-500 max-w-xs">
                Thanks for reaching out. Our design team will be in touch within
                one business day.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="skeuo-btn px-7 py-3 text-sm mt-2"
              >
                Send another
              </button>
            </div>
          ) : (
            <form
              className="space-y-6"
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                handleSubmit();
              }}
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <Field label="Full Name" error={errors.name}>
                  <input
                    type="text"
                    placeholder="John Doe"
                    value={form.name}
                    onChange={update("name")}
                    className={inputClass}
                    aria-invalid={!!errors.name}
                  />
                </Field>
                <Field label="Phone" error={errors.phone}>
                  <input
                    type="tel"
                    placeholder="(555) 000-0000"
                    value={form.phone}
                    onChange={update("phone")}
                    className={inputClass}
                    aria-invalid={!!errors.phone}
                  />
                </Field>
              </div>

              <Field label="Email Address" error={errors.email}>
                <input
                  type="email"
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={update("email")}
                  className={inputClass}
                  aria-invalid={!!errors.email}
                />
              </Field>

              <Field label="Service Type" error={errors.service}>
                <select
                  value={form.service}
                  onChange={update("service")}
                  className={`${inputClass} cursor-pointer`}
                  aria-invalid={!!errors.service}
                >
                  <option value="">Select a service…</option>
                  {SERVICES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </Field>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <Field label="Preferred Date">
                  <input
                    type="date"
                    value={form.date}
                    onChange={update("date")}
                    className={inputClass}
                  />
                </Field>
                <Field label="Preferred Time">
                  <input
                    type="time"
                    value={form.time}
                    onChange={update("time")}
                    className={inputClass}
                  />
                </Field>
              </div>

              <Field label="Project Details" error={errors.details}>
                <textarea
                  rows={4}
                  placeholder="Briefly describe your home and goals..."
                  value={form.details}
                  onChange={update("details")}
                  className={`${inputClass} resize-none`}
                  aria-invalid={!!errors.details}
                />
              </Field>

              <button
                type="submit"
                className="skeuo-primary w-full py-5 !rounded-[1.5rem] text-lg flex items-center justify-center gap-3"
              >
                Submit Request <ArrowRight className="w-5 h-5" />
              </button>
            </form>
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
      {error && (
        <p className="text-xs text-red-500 font-medium ml-1">{error}</p>
      )}
    </div>
  );
}
