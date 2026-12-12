import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getItem, items } from "@/lib/registry";
import Stage from "@/site/stage";

export const dynamicParams = false;

export function generateStaticParams() {
  return items.map(({ meta }) => ({ slug: meta.slug }));
}

export const metadata: Metadata = { title: "ui lab" };

export default async function StagePage({
  params,
}: PageProps<"/stage/[slug]">) {
  const { slug } = await params;
  if (!getItem(slug)) notFound();

  return <Stage slug={slug} />;
}
