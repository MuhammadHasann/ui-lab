"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type KeyboardEvent,
} from "react";
import "./gooey-tabs.css";

export type GooeyTabItem = { id: string; label: string };

export type GooeyTabsProps = {
  items: GooeyTabItem[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  color?: string;
  activeTextColor?: string;
  textColor?: string;
  size?: "md" | "lg";
  // Set this to link the tabs to GooeyTabPanel.
  id?: string;
  className?: string;
  style?: CSSProperties;
  "aria-label"?: string;
};

type Layout = { width: number; tabs: { left: number; width: number }[] };

const sizes = {
  md: { height: 56, text: 16, padding: 28 },
  lg: { height: 64, text: 18, padding: 32 },
};

const ease = "cubic-bezier(.65,0,.2,1)";

// The leading edge of the pill is quicker than the trailing one.
const LEAD = 0.42;
const TAIL = 0.66;

// Diameters are for the md height and scale with the size.
const drops = [
  { diameter: 38, duration: 0.74, delay: 0.04 },
  { diameter: 26, duration: 0.84, delay: 0.08 },
];

function sameLayout(a: Layout | null, b: Layout) {
  return (
    a !== null &&
    a.width === b.width &&
    a.tabs.length === b.tabs.length &&
    a.tabs.every((tab, i) => tab.left === b.tabs[i].left && tab.width === b.tabs[i].width)
  );
}

export default function GooeyTabs({
  items,
  value,
  defaultValue,
  onValueChange,
  color = "#1a1814",
  activeTextColor = "#ffffff",
  textColor = "#6b6458",
  size = "md",
  id,
  className = "",
  style,
  "aria-label": label,
}: GooeyTabsProps) {
  const filter = `gooey-${useId().replace(/[^\w-]/g, "")}`;
  const list = useRef<HTMLDivElement>(null);
  const [own, setOwn] = useState(defaultValue ?? items[0]?.id);
  const [layout, setLayout] = useState<Layout | null>(null);

  const selected = value ?? own;
  const index = items.findIndex((item) => item.id === selected);

  // The pill only glides when the selection changes. After a resize or a font
  // swap it jumps straight to the new measurements.
  const [move, setMove] = useState({ index, layout, forward: true, glide: false });
  if (move.index !== index || move.layout !== layout) {
    setMove({
      index,
      layout,
      forward: move.index === index ? move.forward : index > move.index,
      glide: move.layout === layout,
    });
  }

  const signature = items.map((item) => `${item.id}:${item.label}`).join("|");

  useEffect(() => {
    const row = list.current;
    if (!row) return;
    let live = true;
    const tabs = Array.from(row.querySelectorAll<HTMLElement>('[role="tab"]'));
    const measure = () => {
      if (!live || row.offsetWidth === 0) return;
      const next = {
        width: row.offsetWidth,
        tabs: tabs.map((tab) => ({ left: tab.offsetLeft, width: tab.offsetWidth })),
      };
      setLayout((previous) => (sameLayout(previous, next) ? previous : next));
    };
    const observer = new ResizeObserver(measure);
    [row, ...tabs].forEach((node) => observer.observe(node));
    document.fonts.ready.then(measure);
    return () => {
      live = false;
      observer.disconnect();
    };
  }, [signature]);

  const select = (next: string) => {
    if (next === selected) return;
    if (value === undefined) setOwn(next);
    onValueChange?.(next);
  };

  // Arrows only move focus. Enter, Space or a click selects.
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const tabs = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]'));
    const from = tabs.indexOf(event.target as HTMLElement);
    if (from < 0) return;
    const to = {
      ArrowLeft: (from - 1 + tabs.length) % tabs.length,
      ArrowRight: (from + 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    tabs[to].focus();
  };

  const { height, text, padding } = sizes[size];
  const tab = layout?.tabs[index];
  const edges = layout && tab && { left: tab.left, right: layout.width - tab.left - tab.width };
  const leftTime = move.forward ? TAIL : LEAD;
  const rightTime = move.forward ? LEAD : TAIL;
  const glide = (property: string, seconds: number) =>
    move.glide ? `${property} ${seconds}s ${ease}` : "none";
  const pill = edges && (
    <span
      className="gt-blob absolute top-0 h-(--gt-height) rounded-full"
      style={{
        ...edges,
        transition: move.glide ? `${glide("left", leftTime)}, ${glide("right", rightTime)}` : "none",
      }}
    />
  );
  const round = `round ${height / 2}px`;
  // Shared by the buttons and their copy, so the two sets of labels line up.
  const cell = "h-(--gt-height) flex-[1_0_auto] whitespace-nowrap px-(--gt-pad) font-medium";

  return (
    <div
      className={`gt inline-flex rounded-full bg-white p-2 ${className}`}
      data-measured={tab ? true : undefined}
      style={
        {
          "--gt-color": color,
          "--gt-active": activeTextColor,
          "--gt-text": textColor,
          "--gt-height": `${height}px`,
          "--gt-pad": `${padding}px`,
          fontSize: text,
          ...style,
        } as CSSProperties
      }
    >
      <svg width="0" height="0" aria-hidden="true" className="absolute">
        <filter id={filter} x="-20%" y="-60%" width="140%" height="220%" colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceGraphic" stdDeviation="9" result="b" />
          <feColorMatrix
            in="b"
            mode="matrix"
            values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -12"
          />
        </filter>
      </svg>

      <div className="relative flex w-full">
        {tab && (
          <div className="gt-liquid pointer-events-none absolute inset-0" aria-hidden="true">
            <div className="absolute inset-0" style={{ filter: `url(#${filter})` }}>
              {pill}
              {drops.map((drop) => {
                const diameter = (drop.diameter * height) / sizes.md.height;
                return (
                  <span
                    key={drop.diameter}
                    className="gt-blob gt-drop absolute rounded-full"
                    style={{
                      width: diameter,
                      height: diameter,
                      top: (height - diameter) / 2,
                      left: tab.left + (tab.width - diameter) / 2,
                      transition: move.glide ? `left ${drop.duration}s ${ease} ${drop.delay}s` : "none",
                    }}
                  />
                );
              })}
            </div>
            {/* The filter rounds off the pill's ends, so a sharp copy covers it. */}
            {pill}
          </div>
        )}

        <div ref={list} role="tablist" aria-label={label} className="relative flex w-full" onKeyDown={onKeyDown}>
          {items.map((item, i) => {
            const active = i === index;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                id={id ? `${id}-tab-${item.id}` : undefined}
                aria-selected={active}
                aria-controls={id && active ? `${id}-panel-${item.id}` : undefined}
                tabIndex={active || (index < 0 && i === 0) ? 0 : -1}
                onClick={() => select(item.id)}
                className={`gt-tab cursor-pointer rounded-full border-0 bg-transparent ${cell}`}
              >
                <span className="relative">{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* One clip per edge, so each can have its own timing. They overlap in the pill's shape. */}
        {edges && (
          <div
            className="gt-ink pointer-events-none absolute inset-0 select-none"
            aria-hidden="true"
            style={{
              clipPath: `inset(0 0 0 ${edges.left}px ${round})`,
              transition: glide("clip-path", leftTime),
            }}
          >
            <div
              className="gt-ink flex"
              style={{
                clipPath: `inset(0 ${edges.right}px 0 0 ${round})`,
                transition: glide("clip-path", rightTime),
              }}
            >
              {items.map((item) => (
                <span key={item.id} className={`flex items-center justify-center ${cell}`}>
                  {item.label}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

type PanelProps = HTMLAttributes<HTMLDivElement> & {
  // The id given to GooeyTabs, and the id of the item this panel belongs to.
  tabs: string;
  item: string;
};

export function GooeyTabPanel({ tabs, item, ...props }: PanelProps) {
  return (
    <div
      role="tabpanel"
      id={`${tabs}-panel-${item}`}
      aria-labelledby={`${tabs}-tab-${item}`}
      tabIndex={0}
      {...props}
    />
  );
}
