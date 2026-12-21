"use client";

import { useEffect, useEffectEvent, useId, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion, MotionConfig, useReducedMotion } from "motion/react";
import GooeyTabs, { GooeyTabPanel } from "./gooey-tabs";

const tabs = [
  { id: "illustrations", label: "Illustrations" },
  { id: "brand-kits", label: "Brand kits" },
  { id: "styles", label: "Styles" },
  { id: "library", label: "Library" },
];

const sets: Record<string, { name: string; tint: string }[]> = {
  illustrations: [
    { name: "Harbor at dawn", tint: "#f3d2bb" },
    { name: "Quiet hills", tint: "#d9e4d2" },
    { name: "Morning sea", tint: "#d6e6ea" },
  ],
  "brand-kits": [
    { name: "Halfmoon Coffee", tint: "#f6e3c9" },
    { name: "Lumen Yoga", tint: "#e4e0f0" },
    { name: "Tidewater", tint: "#d8e8e2" },
  ],
  styles: [
    { name: "Pocket sketch", tint: "#efe2d0" },
    { name: "Dusty flamingo", tint: "#f4d9d6" },
    { name: "Soft grain", tint: "#dfe6ef" },
  ],
  library: [
    { name: "Saved scenes", tint: "#e9efe0" },
    { name: "Characters", tint: "#f2e6d8" },
    { name: "Icons", tint: "#e3e7ee" },
  ],
};

const order = [2, 1, 3, 0];
const STEP_MS = 1700;

const WIDTH = 760;
const HEIGHT = 322;

function subscribeResize(onChange: () => void) {
  window.addEventListener("resize", onChange);
  return () => window.removeEventListener("resize", onChange);
}

// Shrinks the whole demo when the window is too small for it.
const readFit = () =>
  Math.min(1, window.innerWidth / (WIDTH + 40), window.innerHeight / (HEIGHT + 40));

type DemoProps = {
  hold?: boolean;
  playing?: boolean;
  onPrepared?: () => void;
};

type RunProps = Required<Pick<DemoProps, "hold" | "playing">> &
  Pick<DemoProps, "onPrepared"> & { fit: number };

function Run({ hold, playing, fit, onPrepared }: RunProps) {
  const id = useId();
  const reduce = useReducedMotion();
  const [selected, setSelected] = useState(tabs[0].id);
  const [touched, setTouched] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const prepared = useEffectEvent(() => onPrepared?.());

  useEffect(() => {
    let frame = 0;
    let live = true;
    // Two frames after the fonts, so the pill has been measured and drawn.
    document.fonts.ready.then(() => {
      if (!live) return;
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(prepared);
      });
    });
    return () => {
      live = false;
      cancelAnimationFrame(frame);
    };
  }, []);

  // A recording runs the order once and leaves. Otherwise it loops.
  useEffect(() => {
    if (!playing || touched || (reduce && !hold)) return;
    let step = 0;
    const timer = setInterval(() => {
      if (hold && step === order.length) {
        setLeaving(true);
        clearInterval(timer);
        return;
      }
      setSelected(tabs[order[step % order.length]].id);
      step += 1;
    }, STEP_MS);
    return () => clearInterval(timer);
  }, [hold, playing, touched, reduce]);

  const away = { opacity: 0, y: 10, scale: 0.98 };

  return (
    <motion.div
      // Motion leaves a trace of opacity behind, so force none while waiting.
      className={`w-[760px] shrink-0 ${playing ? "" : "opacity-0!"}`}
      inert={!playing}
      initial={away}
      animate={leaving || !playing ? away : { opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="flex flex-col gap-7" style={{ scale: String(fit) }}>
        <div onClick={() => setTouched(true)} onKeyDown={() => setTouched(true)}>
          <GooeyTabs
            id={id}
            items={tabs}
            value={selected}
            onValueChange={setSelected}
            size="lg"
            className="w-full"
            aria-label="Workspace"
          />
        </div>

        <div className="grid">
          <AnimatePresence initial={false}>
            <motion.div
              key={selected}
              className="col-start-1 row-start-1"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            >
              <GooeyTabPanel
                tabs={id}
                item={selected}
                className="rounded-[18px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1a1814]"
              >
                <ul className="m-0 grid list-none grid-cols-3 gap-4 p-0">
                  {sets[selected].map((card) => (
                    <li
                      key={card.name}
                      className="rounded-[18px] bg-white p-2.5 shadow-[0_1px_2px_rgba(26,24,20,0.05),0_18px_40px_rgba(26,24,20,0.07)]"
                    >
                      <span className="block h-[150px] rounded-[10px]" style={{ background: card.tint }} />
                      <span className="block px-1.5 pb-1 pt-3 text-[16px] font-medium leading-6 text-[#1a1814]">
                        {card.name}
                      </span>
                    </li>
                  ))}
                </ul>
              </GooeyTabPanel>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  );
}

// The stage always passes hold, the gallery previews never do.
export default function GooeyTabsDemo({ hold, playing = true, onPrepared }: DemoProps) {
  const fit = useSyncExternalStore(subscribeResize, readFit, () => 1);
  return (
    <MotionConfig reducedMotion="user">
      <Run
        hold={hold === true}
        // Gallery previews are scaled already.
        fit={hold === undefined ? 1 : fit}
        playing={playing}
        onPrepared={onPrepared}
      />
    </MotionConfig>
  );
}
