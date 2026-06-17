import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import AmbientBackground from "@/components/AmbientBackground";
import Contact from "@/components/Contact";
import Reveal from "@/components/Reveal";

export const metadata = {
  title: "Contact",
  description:
    "Schedule your free design consultation with Lumiere. Get in touch to bring permanent LED lighting to your home or business.",
};

export default function ContactPage() {
  return (
    <>
      <AmbientBackground />
      <Navbar active="Contact" />

      <main className="relative z-10">
        <section className="pt-28 sm:pt-36 md:pt-40 pb-12 sm:pb-16 md:pb-20 bg-surface px-6">
          <Reveal className="max-w-8xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 font-bold text-gold uppercase tracking-[0.15em] text-xs mb-6 px-4 py-2 skeuo-card !rounded-full">
              Contact
            </div>
            <h1 className="font-display text-4xl sm:text-5xl md:text-7xl font-bold tracking-tight mb-6 text-ink">
              Let&apos;s Connect.
            </h1>
            <p className="text-gray-500 max-w-2xl mx-auto text-xl leading-relaxed">
              Schedule your free design consultation today and see the magic on
              your own home.
            </p>
          </Reveal>
        </section>

        <Contact hideHeader />
      </main>

      <Footer />
    </>
  );
}
