import Link from "next/link";
import { Sparkles } from "lucide-react";
import AmbientBackground from "@/components/AmbientBackground";

export default function NotFound() {
  return (
    <>
      <AmbientBackground />
      <main className="relative z-10 min-h-screen flex flex-col items-center justify-center text-center px-6 bg-surface">
        <span className="w-16 h-16 skeuo-card !rounded-2xl flex items-center justify-center bg-white mb-8">
          <Sparkles className="text-gold w-7 h-7" />
        </span>
        <p className="font-display text-7xl font-bold text-ink mb-4">404</p>
        <h1 className="font-display text-2xl font-bold text-ink mb-3">
          This page went dark.
        </h1>
        <p className="text-gray-500 max-w-sm mb-8">
          The page you&apos;re looking for doesn&apos;t exist or has been moved.
        </p>
        <Link href="/" className="skeuo-primary px-8 py-4 text-base font-bold">
          Back to Home
        </Link>
      </main>
    </>
  );
}
