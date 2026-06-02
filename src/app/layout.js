import localFont from "next/font/local";
import "./globals.css";
import ThemeWrapper from "@/components/ThemeWrapper";

const inter = localFont({
  src: [
    { path: "./fonts/inter-300.woff2", weight: "300", style: "normal" },
    { path: "./fonts/inter-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts/inter-500.woff2", weight: "500", style: "normal" },
    { path: "./fonts/inter-600.woff2", weight: "600", style: "normal" },
    { path: "./fonts/inter-700.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-inter",
  display: "swap",
});

const outfit = localFont({
  src: [
    { path: "./fonts/outfit-300.woff2", weight: "300", style: "normal" },
    { path: "./fonts/outfit-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts/outfit-500.woff2", weight: "500", style: "normal" },
    { path: "./fonts/outfit-600.woff2", weight: "600", style: "normal" },
    { path: "./fonts/outfit-700.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-outfit",
  display: "swap",
});

export const metadata = {
  metadataBase: new URL("https://lumiere.example.com"),
  title: {
    default: "Lumiere | Premium Minimalist Holiday Lighting",
    template: "%s | Lumiere",
  },
  description:
    "Invisible during the day, breathtaking by night. Transform your property with a beautiful, minimalist permanent smart lighting system built to last a lifetime.",
  keywords: [
    "permanent holiday lighting",
    "architectural lighting",
    "smart LED",
    "minimalist lighting",
    "Lumiere",
  ],
  authors: [{ name: "Lumiere Lighting" }],
  openGraph: {
    title: "Lumiere | Premium Minimalist Holiday Lighting",
    description:
      "Invisible during the day, breathtaking by night. Premium permanent smart lighting.",
    type: "website",
    images: [{ url: "/hero_after.png", width: 1200, height: 900, alt: "Lumiere lighting at night" }],
  },
  icons: { icon: [{ url: "/favicon.svg", type: "image/svg+xml" }] },
};

export const viewport = {
  themeColor: "#f4f6f8",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${inter.variable} ${outfit.variable}`}>
      <body className="font-sans antialiased">
        <ThemeWrapper>{children}</ThemeWrapper>
      </body>
    </html>
  );
}
