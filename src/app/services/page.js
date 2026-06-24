import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import AmbientBackground from "@/components/AmbientBackground";
import WhatWeDo from "@/components/WhatWeDo";
import ProjectVideo from "@/components/ProjectVideo";
import Reveal from "@/components/Reveal";

export const metadata = {
  title: "Services",
  description:
    "Explore Lumiere's permanent LED lighting services — from holiday and seasonal lighting to commercial installations and dynamic RGB setups.",
};

export default function ServicesPage() {
  return (
    <>
      <AmbientBackground />
      <Navbar active="Services" />

      <main className="relative z-10">
        <section className="pt-28 sm:pt-36 md:pt-40 pb-12 sm:pb-16 md:pb-20 bg-surface px-6">
          <Reveal className="max-w-8xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 font-bold text-gold uppercase tracking-[0.15em] text-xs mb-6 px-4 py-2 skeuo-card !rounded-full">
              Services
            </div>
            <h1 className="font-display text-4xl sm:text-5xl md:text-7xl font-bold tracking-tight mb-6 text-ink">
              What We Do
            </h1>
            <p className="text-gray-500 max-w-2xl mx-auto text-xl leading-relaxed">
              One system. Infinite possibilities. Total control beautifully
              encapsulated.
            </p>
          </Reveal>
        </section>

        <WhatWeDo hideHeader />
        <ProjectVideo />
      </main>

      <Footer />
    </>
  );
}
