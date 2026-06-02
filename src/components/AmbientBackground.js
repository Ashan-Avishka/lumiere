/**
 * Fixed, non-interactive ambient gradient blobs that drift behind the page.
 * Purely decorative — hidden from assistive tech.
 */
export default function AmbientBackground() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 overflow-hidden pointer-events-none z-0"
    >
      <div className="absolute w-[600px] h-[600px] -top-20 -left-20 rounded-full blur-[100px] ambient-blob-1 animate-ambient-1 opacity-60" />
      <div className="absolute w-[500px] h-[500px] top-1/2 left-1/3 -translate-x-1/2 -translate-y-1/2 rounded-full blur-[90px] ambient-blob-2 animate-ambient-2 opacity-40" />
      <div className="absolute w-[600px] h-[600px] top-1/2 left-2/3 -translate-x-1/2 -translate-y-1/2 rounded-full blur-[110px] ambient-blob-3 animate-ambient-3 opacity-30" />
      <div className="absolute w-[700px] h-[700px] -bottom-40 -right-20 rounded-full blur-[120px] ambient-blob-1 animate-ambient-1 opacity-50" />
    </div>
  );
}
