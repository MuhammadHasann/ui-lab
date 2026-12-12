import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getItem, items } from "@/lib/registry";
import { formatDate, pad } from "@/site/format";
import Playground from "@/site/playground";
import { readSource } from "@/site/source";

export const dynamicParams = false;

export function generateStaticParams() {
  return items.map(({ meta }) => ({ slug: meta.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const item = getItem(slug);
  return { title: item ? `${item.meta.title} · ui lab` : "ui lab" };
}

export default async function ItemPage({ params }: PageProps<"/[slug]">) {
  const { slug } = await params;
  const item = getItem(slug);
  if (!item) notFound();

  const { meta } = item;
  const files = await readSource(meta);

  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-12">
      <Link
        href="/"
        className="text-sm text-muted transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
      >
        ui lab
      </Link>

      <header className="mb-8 mt-8 flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <span className="text-sm tabular-nums text-muted">{pad(meta.number)}</span>
        <h1 className="text-xl font-medium tracking-tight">{meta.title}</h1>
        <span className="text-sm text-muted">
          {meta.category} · {formatDate(meta.date)}
        </span>
      </header>

      <Playground slug={meta.slug} />

      {files.length > 0 && (
        <section className="mt-16">
          <h2 className="mb-4 text-sm font-medium">Source</h2>
          <div className="space-y-6">
            {files.map((file) => (
              <div key={file.path}>
                <p className="mb-2 font-mono text-xs text-muted">{file.path}</p>
                <div
                  className="overflow-hidden rounded-xl border border-line text-[13px] leading-relaxed [&_pre]:overflow-x-auto [&_pre]:p-4"
                  dangerouslySetInnerHTML={{ __html: file.html }}
                />
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
