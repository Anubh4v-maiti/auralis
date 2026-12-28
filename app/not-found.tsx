import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <p className="label-mono text-vermilion">Error 404</p>
      <h1 className="mt-3 font-serif text-5xl leading-none tracking-tight text-ink">
        This track skipped.
      </h1>
      <p className="mt-3 max-w-sm text-sm text-ink-soft">
        We couldn&apos;t find that page. It may have been moved or the playlist
        was deleted.
      </p>
      <Link href="/" className="btn-accent mt-6">
        Back to Auralis
      </Link>
    </div>
  );
}
