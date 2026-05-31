"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Sparkles, Smartphone, Menu, X } from "lucide-react";

const LINKS = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "Services", href: "/services" },
  { label: "Contact", href: "/contact" },
];

export default function Navbar({ active = "Home" }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 50);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Lock body scroll while the mobile menu is open.
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <nav
        id="main-nav"
        className="fixed top-0 w-full z-50 glass-nav transition-shadow duration-300"
        style={{
          background: scrolled
            ? "rgba(255,255,255,0.9)"
            : "rgba(244,246,248,0.75)",
          boxShadow: scrolled ? "0 1px 2px rgba(0,0,0,0.05)" : "none",
        }}
      >
        <div className="max-w-8xl mx-auto px-6 h-20 flex items-center justify-between">
          <Link
            href="/"
            className="flex items-center space-x-3 group cursor-pointer"
            aria-label="Lumiere home"
          >
            <span className="w-10 h-10 skeuo-card !rounded-2xl flex items-center justify-center bg-white group-hover:scale-105 transition-transform">
              <Sparkles className="text-gold w-5 h-5" />
            </span>
            <span className="text-2xl font-display font-bold tracking-tight text-ink">
              Lumiere
            </span>
          </Link>

          <div className="hidden md:flex items-center space-x-10 text-sm font-medium">
            {LINKS.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                className={
                  active === link.label
                    ? "text-gold"
                    : "text-gray-500 hover:text-ink transition-colors"
                }
              >
                {link.label}
              </Link>
            ))}
          </div>

          <div className="flex items-center space-x-4">
            <Link
              href="/simulator"
              className="hidden md:flex items-center space-x-2 skeuo-btn px-5 py-2.5 text-sm"
            >
              <Smartphone className="w-4 h-4 text-gray-500" />
              <span>Simulator</span>
            </Link>
            <Link
              href="/contact"
              className="skeuo-primary px-6 py-2.5 text-sm hidden sm:block"
            >
              Get a Quote
            </Link>

            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              aria-controls="mobile-menu"
              className="md:hidden w-10 h-10 skeuo-card !rounded-2xl flex items-center justify-center bg-white cursor-pointer relative z-50"
            >
              {open ? (
                <X className="w-5 h-5 text-ink" />
              ) : (
                <Menu className="w-5 h-5 text-ink" />
              )}
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile menu overlay */}
      <div
        id="mobile-menu"
        className={`fixed inset-0 bg-white/95 backdrop-blur-2xl z-40 flex flex-col items-center justify-center space-y-8 text-2xl font-display font-bold transition-transform duration-500 md:hidden ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {LINKS.map((link) => (
          <Link
            key={link.label}
            href={link.href}
            onClick={() => setOpen(false)}
            className={
              active === link.label
                ? "text-gold hover:scale-105 transition-transform"
                : "text-ink hover:text-gold hover:scale-105 transition-transform"
            }
          >
            {link.label}
          </Link>
        ))}
        <Link
          href="/simulator"
          onClick={() => setOpen(false)}
          className="skeuo-btn px-8 py-3 text-base flex items-center gap-2 mt-4"
        >
          <Smartphone className="w-5 h-5 text-gray-500" /> Simulator
        </Link>
      </div>
    </>
  );
}
