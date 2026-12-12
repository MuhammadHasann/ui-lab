import Link from "next/link";
import { items } from "@/lib/registry";
import { pad } from "@/site/format";
import ScaledPreview from "@/site/scaled-preview";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-12">
      <header className="mb-12">
        <h1 className="text-sm font-medium">ui lab</h1>
        <p className="mt-1 text-sm text-muted">
          Components, sections and pages, one at a time.
        </p>
      </header>

      {items.length === 0 ? (
        <p className="text-sm text-muted">Nothing here yet.</p>
      ) : (
        <ul className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {items.map(({ meta }) => (
            <li key={meta.slug}>
              <Link
                href={`/${meta.slug}`}
                className="group block rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none overflow-hidden rounded-xl border border-line transition-colors group-hover:border-ink/30"
                >
                  <ScaledPreview slug={meta.slug} />
                </div>
                <div className="mt-3 flex items-baseline justify-between gap-4 text-sm">
                  <span className="flex items-baseline gap-3">
                    <span className="tabular-nums text-muted">
                      {pad(meta.number)}
                    </span>
                    <span className="font-medium">{meta.title}</span>
                  </span>
                  <span className="text-xs text-muted">{meta.category}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
