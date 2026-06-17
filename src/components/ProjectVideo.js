import Reveal from "./Reveal";

// Replace with your YouTube or Vimeo embed URL when ready.
// YouTube format:  https://www.youtube.com/embed/VIDEO_ID
// Vimeo format:    https://player.vimeo.com/video/VIDEO_ID
const VIDEO_URL = "";

export default function ProjectVideo() {
  return (
    <section className="py-16 px-6 bg-surface relative z-40">
      <Reveal className="max-w-8xl mx-auto">
        <div className="bg-gradient-to-br from-[#18181b] to-[#09090b] rounded-[2.5rem] shadow-[0_30px_60px_rgba(0,0,0,0.2)] border border-white/5 p-8 sm:p-12 flex flex-col lg:flex-row gap-10 items-center">
          {/* Text */}
          <div className="lg:w-2/5 shrink-0">
            <div className="inline-flex items-center gap-2 font-semibold text-gray-400 uppercase tracking-[0.15em] text-xs mb-4">
              Featured Project
            </div>
            <h2 className="font-display text-3xl lg:text-5xl font-bold mb-4 text-white tracking-tight leading-tight">
              See the<br />Transformation
            </h2>
            <p className="text-gray-400 text-base sm:text-lg font-light leading-relaxed">
              Watch how we brought a client&apos;s home to life with our permanent
              LED system — from installation to the first lights-on moment.
            </p>
          </div>

          {/* Video */}
          <div className="w-full lg:flex-1 aspect-video rounded-[1.5rem] overflow-hidden bg-[#111] border border-white/10 relative">
            {VIDEO_URL ? (
              <iframe
                src={VIDEO_URL}
                title="Featured Project Video"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="w-full h-full"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center gap-4">
                <div className="w-16 h-16 rounded-full bg-white/10 flex items-center justify-center">
                  <div className="w-0 h-0 border-t-[12px] border-t-transparent border-b-[12px] border-b-transparent border-l-[20px] border-l-[#cba35c] ml-1" />
                </div>
                <p className="text-gray-500 text-sm">Video coming soon</p>
              </div>
            )}
          </div>
        </div>
      </Reveal>
    </section>
  );
}
