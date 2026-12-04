import { Link } from "@/i18n/navigation";

export default function LocaleNotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-xl items-center justify-center px-4 py-16">
      <div className="glass-card w-full p-8 text-center">
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#FF4D1C]">
          404 // NOT FOUND
        </p>
        <h1 className="mt-3 font-display text-3xl font-semibold tracking-[-0.03em] text-[#F5F7FA]">
          Page Not Found
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[#949BA6]">
          The page or article you are looking for is unavailable or has moved.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link href="/" className="btn-primary">
            Back to Home
          </Link>
          <Link href="/blog" className="btn-secondary">
            Insights
          </Link>
        </div>
      </div>
    </div>
  );
}
