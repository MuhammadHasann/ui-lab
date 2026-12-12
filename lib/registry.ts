import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import { meta as paletteSaved } from "@/lab/components/001-palette-saved/meta";

export type Category = "components" | "blocks" | "landing" | "screens";

export type ItemMeta = {
  number: number;
  slug: string;
  title: string;
  category: Category;
  date: string;
  colors: string[];
  stage: { background: string };
  tweet: string;
};

export type Item = {
  meta: ItemMeta;
  Component: ComponentType;
  load: () => Promise<unknown>;
};

// Pass the import as a literal arrow function so each item gets its own chunk.
export function defineItem(
  meta: ItemMeta,
  load: () => Promise<{ default: ComponentType }>,
): Item {
  return { meta, Component: dynamic(load), load };
}

const entries: Item[] = [
  defineItem(paletteSaved, () => import("@/lab/components/001-palette-saved/palette-saved")),
];

export const items: Item[] = [...entries].sort(
  (a, b) => b.meta.number - a.meta.number,
);

export function getItem(slug: string): Item | undefined {
  return items.find((item) => item.meta.slug === slug);
}

export function nextNumber(): number {
  return items.reduce((max, item) => Math.max(max, item.meta.number), 0) + 1;
}
