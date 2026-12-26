"use client";

import { useEffect, useRef, useState } from "react";
import { DM_Sans } from "next/font/google";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import ColourDetail from "./colour-detail";
import { colours, type Colour } from "./colours";
import LineUpSearch from "./line-up-search";

const font = DM_Sans({ subsets: ["latin"] });

const getName = (colour: Colour) => colour.name;

export type ColourSearchProps = {
  query?: string;
  defaultQuery?: string;
  onQueryChange?: (query: string) => void;
  // The open colour's name, or null for the list.
  selected?: string | null;
  onSelectedChange?: (name: string | null) => void;
  activeKey?: string | null;
  onActiveKeyChange?: (key: string | null) => void;
  showCaret?: boolean;
};

function Meta(colour: Colour) {
  return (
    <span className="flex items-center gap-3">
      <span
        aria-hidden="true"
        className="size-[22px] rounded-full shadow-[inset_0_0_0_1px_rgba(26,24,20,0.1)]"
        style={{ background: colour.hex }}
      />
      <span className="w-[72px] text-right text-[15px] font-medium uppercase tabular-nums text-[#6b6458]">
        {colour.hex}
      </span>
    </span>
  );
}

export default function ColourSearch({
  selected,
  onSelectedChange,
  ...search
}: ColourSearchProps) {
  const reduce = useReducedMotion();
  const [own, setOwn] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  // Focus only follows a person's own choice, never a change made from outside.
  const moveFocus = useRef(false);

  const open = selected !== undefined ? selected : own;
  const colour = colours.find((entry) => entry.name === open);

  const setOpen = (name: string | null) => {
    moveFocus.current = true;
    setOwn(name);
    onSelectedChange?.(name);
  };

  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    (open ? back : input).current?.focus({ preventScroll: true });
  }, [open]);

  const rise = reduce ? 0 : 12;

  return (
    <div className={`${font.className} relative w-[760px]`}>
      <motion.div
        inert={Boolean(colour)}
        initial={false}
        animate={{ opacity: colour ? 0 : 1 }}
        transition={{ duration: 0.3 }}
      >
        <LineUpSearch
          {...search}
          items={colours}
          getLabel={getName}
          getKey={getName}
          renderMeta={Meta}
          onSelect={(entry) => setOpen(entry.name)}
          label="Find a colour"
          bandHidden={Boolean(colour)}
          inputRef={input}
        />
      </motion.div>
      <AnimatePresence>
        {colour && (
          <motion.div
            key={colour.name}
            className="absolute inset-0"
            initial={{ opacity: 0, y: rise }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, transition: { duration: 0.25 } }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            onKeyDown={(event) => event.key === "Escape" && setOpen(null)}
          >
            <ColourDetail colour={colour} onBack={() => setOpen(null)} backRef={back} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
