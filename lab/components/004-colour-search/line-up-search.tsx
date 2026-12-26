"use client";

import {
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import "./colour-search.css";

export type LineUpSearchProps<T> = {
  items: T[];
  getLabel: (item: T) => string;
  getKey: (item: T) => string;
  renderMeta?: (item: T) => ReactNode;
  onSelect?: (item: T) => void;
  label: string;
  maxVisible?: number;
  query?: string;
  defaultQuery?: string;
  onQueryChange?: (query: string) => void;
  // Set these to drive the highlighted row from outside.
  activeKey?: string | null;
  onActiveKeyChange?: (key: string | null) => void;
  // Draws a caret while the field has no focus, for scripted demos.
  showCaret?: boolean;
  bandHidden?: boolean;
  inputRef?: React.Ref<HTMLInputElement>;
};

const WIDTH = 760;
const COLUMN = 270;
const ROW = 52;
const HEADER = 84;
const GAP = 28;
const DROP = 26;
const BAND_PAD = 12;

function split(label: string, query: string) {
  const at = label.toLowerCase().indexOf(query.toLowerCase());
  if (at < 0) return null;
  return [label.slice(0, at), label.slice(at, at + query.length), label.slice(at + query.length)];
}

function fontOf(node: Element) {
  const { fontStyle, fontWeight, fontSize, fontFamily } = getComputedStyle(node);
  return `${fontStyle} ${fontWeight} ${fontSize} ${fontFamily}`;
}

export default function LineUpSearch<T>({
  items,
  getLabel,
  getKey,
  renderMeta,
  onSelect,
  label,
  maxVisible = 9,
  query,
  defaultQuery = "",
  onQueryChange,
  activeKey,
  onActiveKeyChange,
  showCaret = false,
  bandHidden = false,
  inputRef,
}: LineUpSearchProps<T>) {
  const id = useId();
  const [ownQuery, setOwnQuery] = useState(defaultQuery);
  const [ownActive, setOwnActive] = useState<string | null>(null);
  const [fonts, setFonts] = useState(0);
  const [focused, setFocused] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const band = useRef<HTMLDivElement>(null);
  const caret = useRef<HTMLSpanElement>(null);
  const placed = useRef(false);

  const text = query ?? ownQuery;
  const active = activeKey !== undefined ? activeKey : ownActive;

  const matches = items.flatMap((item) => {
    const parts = split(getLabel(item), text);
    return parts ? [{ item, key: getKey(item), parts }] : [];
  });
  const visible = matches.slice(0, maxVisible);
  const current = visible.findIndex((match) => match.key === active);

  const setActive = (key: string | null) => {
    setOwnActive(key);
    onActiveKeyChange?.(key);
  };

  const setQuery = (next: string) => {
    setOwnQuery(next);
    onQueryChange?.(next);
    setActive(null);
  };

  useImperativeHandle(inputRef, () => field.current!, []);

  useEffect(() => {
    let live = true;
    const measureAgain = () => live && setFonts((value) => value + 1);
    const nodes = [field.current, root.current?.querySelector(".lus-name")];
    Promise.all(nodes.map((node) => node && document.fonts.load(fontOf(node))))
      .then(() => document.fonts.ready)
      .then(measureAgain);
    document.fonts.addEventListener("loadingdone", measureAgain);
    return () => {
      live = false;
      document.fonts.removeEventListener("loadingdone", measureAgain);
    };
  }, []);

  // Positions depend on measured text, so they are written straight to the DOM.
  useLayoutEffect(() => {
    const node = root.current;
    const input = field.current;
    const context = document.createElement("canvas").getContext("2d");
    if (!node || !input || !context) return;
    const rows = Array.from(node.querySelectorAll<HTMLElement>(".lus-row"));
    const name = rows[0]?.querySelector(".lus-name");
    const width = (value: string, font: string) => {
      context.font = font;
      return context.measureText(value).width;
    };
    const rowFont = name ? fontOf(name) : "";
    const typed = width(text, fontOf(input));
    let widest = typed;
    const shown = new Map(
      items
        .flatMap((item) => {
          const parts = split(getLabel(item), text);
          return parts ? [{ key: getKey(item), parts }] : [];
        })
        .slice(0, maxVisible)
        .map((match, rank) => [match.key, { ...match, rank }]),
    );
    const instant: HTMLElement[] = [];
    const moves: (() => void)[] = [];

    rows.forEach((row) => {
      const target = row.firstElementChild as HTMLElement;
      const match = shown.get(row.dataset.key ?? "");
      if (!match) {
        const y = Number(row.dataset.y ?? 0);
        if (row.dataset.shown === "true") row.style.transform = `translate3d(0, ${y + DROP}px, 0)`;
        row.dataset.shown = "false";
        row.style.opacity = "0";
        return;
      }
      widest = Math.max(widest, width(match.parts[1], rowFont));
      const x = `translate3d(${COLUMN - width(match.parts[0], rowFont)}px, 0, 0)`;
      const y = match.rank * ROW;
      const move = () => {
        row.style.transform = `translate3d(0, ${y}px, 0)`;
        row.style.opacity = "1";
        target.style.transform = x;
      };
      // A row that has fully left starts just below its new place.
      const entering = row.dataset.shown !== "true" && Number(getComputedStyle(row).opacity) < 0.05;
      if (!placed.current) {
        instant.push(row, target);
        move();
      } else if (entering) {
        row.style.transition = target.style.transition = "none";
        row.style.transform = `translate3d(0, ${y + DROP}px, 0)`;
        target.style.transform = x;
        instant.push(row, target);
        moves.push(move);
      } else {
        move();
      }
      row.dataset.shown = "true";
      row.dataset.y = String(y);
    });

    instant.forEach((element) => (element.style.transition = "none"));
    void node.offsetWidth;
    instant.forEach((element) => (element.style.transition = ""));
    moves.forEach((move) => move());

    if (band.current) band.current.style.width = `${widest + BAND_PAD * 2}px`;
    if (caret.current) caret.current.style.transform = `translateX(${typed}px)`;
    placed.current = fonts > 0;
  }, [items, getLabel, getKey, maxVisible, text, fonts, showCaret, focused]);

  const select = (item: T) => {
    setActive(getKey(item));
    onSelect?.(item);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!visible.length) return;
      const down = event.key === "ArrowDown";
      const from = current < 0 ? (down ? -1 : 0) : current;
      setActive(visible[(from + (down ? 1 : -1) + visible.length) % visible.length].key);
    } else if (event.key === "Enter") {
      // Focus moves on selection, so Enter must not reach the next control.
      event.preventDefault();
      const match = visible[current] ?? (text ? visible[0] : undefined);
      if (match) select(match.item);
    } else if (event.key === "Escape") {
      event.preventDefault();
      setQuery("");
    }
  };

  const height = HEADER + 1 + GAP + maxVisible * ROW + 3;

  return (
    <div ref={root} className="relative text-[#1a1814]" style={{ width: WIDTH, height }}>
      <div className="absolute inset-x-0 h-px bg-[rgba(26,24,20,0.1)]" style={{ top: HEADER }} />
      <div
        ref={band}
        aria-hidden="true"
        className="lus-band absolute inset-y-0 rounded-[6px] bg-white shadow-[0_0_0_1px_rgba(26,24,20,0.04),0_14px_40px_rgba(26,24,20,0.07)]"
        style={{ left: COLUMN - BAND_PAD, opacity: bandHidden ? 0 : 1 }}
      />

      <label
        htmlFor={`${id}-input`}
        className="absolute left-0 flex items-center justify-end text-[16px] font-medium text-[#6b6458]"
        style={{ width: COLUMN - 22, height: HEADER }}
      >
        {label}
      </label>
      <input
        ref={field}
        id={`${id}-input`}
        role="combobox"
        aria-expanded={visible.length > 0}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-activedescendant={current >= 0 ? `${id}-${visible[current].key}` : undefined}
        autoComplete="off"
        spellCheck={false}
        value={text}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={onKeyDown}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        className="absolute m-0 h-[56px] border-0 border-b-2 border-transparent bg-transparent p-0 text-[40px] font-medium caret-[#c05a35] outline-none focus-visible:border-[#c05a35]"
        style={{ left: COLUMN, top: (HEADER - 56) / 2, width: 320 }}
      />
      {showCaret && !focused && (
        <span
          ref={caret}
          aria-hidden="true"
          className="pointer-events-none absolute h-[44px] w-[2px] bg-[#c05a35]"
          style={{ left: COLUMN, top: (HEADER - 44) / 2 }}
        />
      )}
      <p
        aria-live="polite"
        className="absolute right-0 m-0 flex items-center text-[15px] font-medium tabular-nums text-[#6b6458]"
        style={{ height: HEADER }}
      >
        {matches.length} {matches.length === 1 ? "match" : "matches"}
      </p>

      <ul
        id={`${id}-list`}
        role="listbox"
        aria-label={label}
        className="absolute inset-x-0 m-0 list-none p-0"
        style={{ top: HEADER + 1 + GAP, height: maxVisible * ROW }}
      >
        {items.map((item) => {
          const key = getKey(item);
          const rank = visible.findIndex((match) => match.key === key);
          const parts = rank < 0 ? null : visible[rank].parts;
          return (
            <li
              key={key}
              id={`${id}-${key}`}
              data-key={key}
              data-active={(rank >= 0 && rank === current) || undefined}
              role="option"
              aria-selected={rank >= 0 && rank === current}
              aria-hidden={rank < 0 || undefined}
              // Keeps focus in the field.
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => select(item)}
              className={`lus-row absolute inset-x-0 top-0 cursor-pointer opacity-0 ${rank < 0 ? "pointer-events-none" : ""}`}
              style={{ height: ROW }}
            >
              <span className="lus-name absolute left-0 top-0 whitespace-pre text-[38px] font-medium leading-[52px]">
                <Name parts={parts} label={getLabel(item)} />
              </span>
              {renderMeta && (
                <span className="absolute right-0 top-0 flex items-center" style={{ height: ROW }}>
                  {renderMeta(item)}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// A row on its way out keeps the split it last had, so its colours hold while it fades.
function Name({ parts, label }: { parts: string[] | null; label: string }) {
  const [last, setLast] = useState(parts);
  if (parts && parts.join("|") !== last?.join("|")) setLast(parts);
  const [prefix, match, suffix] = parts ?? last ?? ["", "", label];
  return (
    <>
      {/* Shaped apart, so no ligature or kerning pair straddles the measured edge. */}
      <span className="lus-dim inline-block">{prefix}</span>
      <span className="inline-block">{match}</span>
      <span className="lus-dim inline-block">{suffix}</span>
    </>
  );
}
