import Image from "next/image";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import AmbientBackground from "@/components/AmbientBackground";
import Reveal from "@/components/Reveal";

export const metadata = {
  title: "Our Story",
  description:
    "Lumiere was founded on a simple idea: holiday lighting shouldn't be a chore, and architectural beauty shouldn't be reserved for the elite. Meet the team behind the glow.",
};

const STATS = [
  { value: "5+", label: "Years XP" },
  { value: "1.2M", label: "Lights Installed" },
  { value: "100%", label: "Satisfaction" },
];

const TEAM = [
  { img: "/team_jordan.png", name: "Jordan Miller", role: "Founder & CEO" },
  { img: "/team_sarah.png", name: "Sarah Chen", role: "Head of Design" },
];

export default function AboutPage() {
  return (
    <>
      <AmbientBackground />
      <Navbar active="About" />

      <main className="relative z-10">
        {/* Header */}
        <section className="pt-28 sm:pt-36 md:pt-40 pb-12 sm:pb-16 md:pb-20 bg-surface px-6">
          <Reveal className="max-w-8xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 font-bold text-gold uppercase tracking-[0.15em] text-xs mb-6 px-4 py-2 skeuo-card !rounded-full">
              Our Story
            </div>
            <h1 className="font-display text-4xl sm:text-5xl md:text-7xl font-bold tracking-tight mb-6 text-ink">
              Guided by excellence.
            </h1>
            <p className="text-gray-500 max-w-2xl mx-auto text-xl leading-relaxed">
              Powered by technology. We&apos;re on a mission to light up homes
              across the nation with elegance and ease.
            </p>
          </Reveal>
        </section>

        {/* Content */}
        <section className="py-16 sm:py-24 bg-white px-6 rounded-[3rem] relative z-20 shadow-[0_-20px_50px_rgba(0,0,0,0.02)]">
          <div className="max-w-4xl mx-auto space-y-16 leading-relaxed text-gray-600 text-lg">
            <Reveal className="grid lg:grid-cols-2 gap-12 items-center">
              <div className="space-y-6">
                <h2 className="font-display text-3xl font-bold text-ink">
                  Lighting that lives with you.
                </h2>
                <p>
                  Lumiere was founded in 2018 with a simple realization: holiday
                  lighting shouldn&apos;t be a chore, and architectural beauty
                  shouldn&apos;t be reserved only for the elite.
                </p>
                <p>
                  We set out to create a system that was virtually invisible
                  during the day but capable of professional-grade light shows by
                  night.
                </p>
              </div>
              <div className="relative aspect-[4/3] w-full skeuo-card !p-2 bg-white">
                <div className="relative w-full h-full rounded-[2rem] overflow-hidden">
                  <Image
                    src="/about_architecture.png"
                    alt="Architectural lighting detail"
                    fill
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    className="object-cover"
                  />
                </div>
              </div>
            </Reveal>

            <Reveal className="space-y-6">
              <h3 className="font-display text-2xl font-bold text-ink">
                Quality is our North Star
              </h3>
              <p>
                Unlike temporary lights that fail after a single season, our
                permanent LED systems are engineered for longevity. We use
                aircraft-grade aluminum tracks and UV-resistant LED housings that
                withstand the harshest elements.
              </p>
            </Reveal>

            {/* Stats */}
            <Reveal className="grid grid-cols-1 md:grid-cols-3 gap-8 py-12">
              {STATS.map(({ value, label }) => (
                <div
                  key={label}
                  className="text-center space-y-2 skeuo-card !p-8"
                >
                  <p className="font-display text-4xl font-bold text-gold">
                    {value}
                  </p>
                  <p className="text-sm font-bold uppercase tracking-widest text-ink">
                    {label}
                  </p>
                </div>
              ))}
            </Reveal>

            {/* Team */}
            <Reveal className="space-y-6 text-center">
              <h3 className="font-display text-3xl font-bold text-ink">
                Meet the Team
              </h3>
              <p className="max-w-2xl mx-auto">
                Our certified electrical technicians and design specialists work
                together to ensure your home is treated with the utmost respect
                and craftsmanship.
              </p>
              <div className="grid sm:grid-cols-2 gap-8 pt-10">
                {TEAM.map(({ img, name, role }) => (
                  <div key={name} className="space-y-4">
                    <div className="relative aspect-square skeuo-card !p-3 bg-white">
                      <div className="relative w-full h-full rounded-[1.7rem] overflow-hidden">
                        <Image
                          src={img}
                          alt={`${name}, ${role}`}
                          fill
                          sizes="(max-width: 640px) 100vw, 50vw"
                          className="object-cover"
                        />
                      </div>
                    </div>
                    <h4 className="font-display font-bold text-xl text-ink">
                      {name}
                    </h4>
                    <p className="text-xs text-gray-400 uppercase tracking-widest">
                      {role}
                    </p>
                  </div>
                ))}
              </div>
            </Reveal>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
