import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import { meta as paletteSaved } from "@/lab/components/001-palette-saved/meta";
import { meta as halftoneLoader } from "@/lab/components/002-halftone-loader/meta";
import { meta as gooeyTabs } from "@/lab/components/003-gooey-tabs/meta";
import { meta as colourSearch } from "@/lab/components/004-colour-search/meta";

export type Category = "components" | "blocks" | "landing" | "screens";

export type ItemMeta = {
  number: number;
  slug: string;
  title: string;
  category: Category;
  date: string;
  colors: string[];
  // warmUp: mount the item out of sight before a recording starts.
  stage: { background: string; warmUp?: boolean };
  tweet: string;
};

// What the gallery passes to an item. hold is set while recording.
// playing and onPrepared are only used by items that warm up.
export type ItemProps = {
  hold?: boolean;
  playing?: boolean;
  onPrepared?: () => void;
};

export type Item = {
  meta: ItemMeta;
  Component: ComponentType<ItemProps>;
  load: () => Promise<unknown>;
};

// Pass the import as a literal arrow function so each item gets its own chunk.
export function defineItem(
  meta: ItemMeta,
  load: () => Promise<{ default: ComponentType<ItemProps> }>,
): Item {
  return { meta, Component: dynamic(load), load };
}

const entries: Item[] = [
  defineItem(paletteSaved, () => import("@/lab/components/001-palette-saved/palette-saved")),
  defineItem(halftoneLoader, () => import("@/lab/components/002-halftone-loader/demo")),
  defineItem(gooeyTabs, () => import("@/lab/components/003-gooey-tabs/demo")),
  defineItem(colourSearch, () => import("@/lab/components/004-colour-search/demo")),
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
