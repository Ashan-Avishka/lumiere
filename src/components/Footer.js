import Link from "next/link";
import { Sparkles } from "lucide-react";

export default function Footer() {
  return (
    <footer className="bg-surface border-t border-gray-100 pt-20 pb-12 px-6 relative z-40">
      <div className="max-w-8xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-12 mb-16">
        <div className="col-span-2 md:col-span-1 space-y-4">
          <div className="flex items-center space-x-2">
            <span className="w-8 h-8 rounded-full bg-ink flex items-center justify-center text-white">
              <Sparkles className="w-4 h-4 text-gold" />
            </span>
            <span className="text-lg font-display font-bold tracking-tight text-ink">
              Lumiere
            </span>
          </div>
          <p className="text-sm text-gray-500 font-light max-w-xs leading-relaxed">
            Redefining architectural aesthetics with minimalist smart lighting
            systems built to last a lifetime.
          </p>
        </div>

        <div className="space-y-4">
          <h4 className="text-xs font-bold text-ink uppercase tracking-wider">
            Services
          </h4>
          <ul className="space-y-2 text-sm text-gray-500">
            <li>
              <Link href="/#what-we-do" className="hover:text-gold transition-colors">
                Holiday Lighting
              </Link>
            </li>
            <li>
              <Link href="/#products" className="hover:text-gold transition-colors">
                Hardware Trim
              </Link>
            </li>
            <li>
              <Link href="/#what-we-do" className="hover:text-gold transition-colors">
                Patio &amp; Bistro
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-4">
          <h4 className="text-xs font-bold text-ink uppercase tracking-wider">
            Company
          </h4>
          <ul className="space-y-2 text-sm text-gray-500">
            <li>
              <Link href="/about" className="hover:text-gold transition-colors">
                About Us
              </Link>
            </li>
            <li>
              <Link href="/simulator" className="hover:text-gold transition-colors">
                Simulator
              </Link>
            </li>
            <li>
              <Link href="/#contact" className="hover:text-gold transition-colors">
                Contact Us
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-4">
          <h4 className="text-xs font-bold text-ink uppercase tracking-wider">
            Address
          </h4>
          <ul className="space-y-2 text-sm text-gray-500">
            <li>123 Lighting Blvd</li>
            <li>California, CA 90001</li>
            <li className="font-semibold text-ink pt-1">(555) 012-3456</li>
          </ul>
        </div>
      </div>

      <div className="max-w-8xl mx-auto border-t border-gray-200/50 pt-8 flex flex-col md:flex-row items-center justify-between gap-6">
        <p className="text-xs font-semibold text-gray-400">
          © 2026 Lumiere Lighting. All rights reserved.
        </p>

        <div className="flex items-center gap-2 text-xs text-gray-400">
          <span className="relative flex h-1.5 w-1.5 mr-1">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-500 opacity-75" />
            <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-green-500 shadow-[0_0_4px_rgba(34,197,94,0.6)]" />
          </span>
          <span>Powered by</span>
          <a
            href="https://pixelplusewp.online"
            target="_blank"
            rel="noopener noreferrer"
            className="font-bold text-ink hover:text-gold transition-colors"
          >
            PixelPlus WP
          </a>
        </div>
      </div>
    </footer>
  );
}
