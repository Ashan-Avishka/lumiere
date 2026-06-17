import Image from "next/image";
import { EyeOff, ShieldCheck, CalendarClock } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Preloader from "@/components/Preloader";
import AmbientBackground from "@/components/AmbientBackground";
import Hero from "@/components/Hero";
import WhatWeDo from "@/components/WhatWeDo";
import ProjectVideo from "@/components/ProjectVideo";
import Contact from "@/components/Contact";
import Reveal from "@/components/Reveal";

const WHY_US = [
  {
    Icon: EyeOff,
    title: "Invisible Integration",
    desc: "Our tracks are custom color-matched to your fascia perfectly. You won't even know they're there until the glow starts.",
  },
  {
    Icon: ShieldCheck,
    title: "Built For Extremes",
    desc: "IP68 waterproof rated nodes and premium aircraft-grade aluminum track ensure a lifetime of reliability in extreme weather.",
  },
  {
    Icon: CalendarClock,
    title: "Set & Forget",
    desc: "Automate your lighting with sunrise/sunset timers and calendar events for every major holiday automatically.",
  },
];

const PRODUCTS = [
  { img: "/product_1.png", title: "Aluminum Track", desc: "Color matched seamlessly." },
  { img: "/product_2.png", title: "Pro LED Node", desc: "16M colors. Pure white." },
  { img: "/product_3.png", title: "Smart IoT Hub", desc: "Cloud app integration." },
  { img: "/product_4.png", title: "Outdoor Cabling", desc: "Maximum durability." },
];

export default function HomePage() {
  return (
    <>
      <Preloader />
      <AmbientBackground />
      <Navbar active="Home" />

      <main className="relative">
        <Hero />

        {/* Why choose us */}
        <section
          id="why-us"
          className="py-16 sm:py-24 md:py-32 bg-surface px-6 relative z-40"
        >
          <Reveal className="max-w-8xl mx-auto text-center space-y-4 mb-12 sm:mb-16 md:mb-20">
            <div className="inline-flex items-center gap-2 font-bold text-gold uppercase tracking-[0.15em] text-xs mb-2 px-4 py-2 skeuo-card !rounded-full">
              Why Choose Us
            </div>
            <h2 className="font-display text-4xl md:text-6xl font-bold tracking-tight text-ink">
              The Lumiere Difference
            </h2>
            <p className="text-gray-500 max-w-2xl mx-auto text-xl pt-2">
              Why homeowners trust us with their most valuable asset.
            </p>
          </Reveal>

          <div className="max-w-8xl mx-auto grid md:grid-cols-3 gap-8">
            {WHY_US.map(({ Icon, title, desc }, i) => (
              <Reveal
                key={title}
                delay={i * 120}
                className="skeuo-card !p-8 sm:!p-10 md:!p-12 flex flex-col items-center text-center relative overflow-hidden"
              >
                <span
                  className="absolute text-9xl font-display font-bold leading-none select-none pointer-events-none text-gold/[0.13]"
                  style={{ top: "-1.8rem", left: "-0.75rem" }}
                >
                  0{i + 1}
                </span>
                <span className="w-20 h-20 skeuo-inner !rounded-[1.5rem] flex items-center justify-center mb-8 text-ink">
                  <Icon className="w-9 h-9" />
                </span>
                <h3 className="font-display text-2xl font-bold mb-4 text-ink">
                  {title}
                </h3>
                <p className="text-gray-500 font-light leading-relaxed text-lg">{desc}</p>
              </Reveal>
            ))}
          </div>
        </section>

        <WhatWeDo />

        <ProjectVideo />

        {/* Products */}
        <section id="products" className="py-16 sm:py-24 md:py-32 bg-surface px-6 relative z-40">
          <Reveal className="max-w-8xl mx-auto mb-12 sm:mb-16 md:mb-20 text-center space-y-4">
            <div className="inline-flex items-center gap-2 font-bold text-gold uppercase tracking-[0.15em] text-xs mb-2 px-4 py-2 skeuo-card !rounded-full">
              Hardware
            </div>
            <h2 className="font-display text-4xl md:text-6xl font-bold text-ink tracking-tight">
              Premium Architecture Components
            </h2>
            <p className="text-gray-500 text-xl pt-2">
              Built to last a lifetime, designed to be invisible.
            </p>
          </Reveal>

          <div className="max-w-8xl mx-auto grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6 sm:gap-8">
            {PRODUCTS.map(({ img, title, desc }, i) => (
              <Reveal
                key={title}
                delay={i * 100}
                className="skeuo-card !rounded-3xl !p-4 sm:!p-7 flex flex-col items-center text-center mix-blend-multiply-img cursor-pointer group transition-colors relative overflow-hidden"
              >
                <div className="relative h-64 sm:h-56 md:h-52 w-full flex items-center justify-center mb-5 skeuo-inner !rounded-2xl p-4">
                  <Image
                    src={img}
                    alt={title}
                    fill
                    sizes="(max-width: 768px) 50vw, 25vw"
                    className="object-contain p-4 filter grayscale group-hover:grayscale-0 transition-all duration-500 group-hover:scale-110"
                  />
                </div>
                <h4 className="font-bold text-ink mb-2 text-xl">{title}</h4>
                <p className="text-sm text-gray-500 font-light">{desc}</p>
                <div className="mt-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  <span className="text-xs font-bold text-gold uppercase tracking-widest">View Details →</span>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <Contact />
      </main>

      <Footer />
    </>
  );
}
