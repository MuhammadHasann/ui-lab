"use client";

import { useEffect, useEffectEvent, useState, useSyncExternalStore } from "react";
import { motion, MotionConfig, useReducedMotion } from "motion/react";
import ColourSearch from "./colour-search";

const WIDTH = 760;
const HEIGHT = 580;

type State = {
  query: string;
  active: string | null;
  selected: string | null;
  leaving: boolean;
};

const start: State = { query: "", active: null, selected: null, leaving: false };

// Each step waits, then applies its change.
type Step = [wait: number, change: Partial<State>];

const type = (word: string, wait: number): Step[] =>
  Array.from(word, (_, i) => [i ? 130 : wait, { query: word.slice(0, i + 1) }]);

const erase = (word: string, wait: number): Step[] =>
  Array.from(word, (_, i) => [i ? 45 : wait, { query: word.slice(0, -i - 1) }]);

const steps: Step[] = [
  ...type("blue", 1600),
  ...erase("blue", 1700),
  ...type("sea", 400),
  [950, { active: "Sea Glass" }],
  [350, { selected: "Sea Glass" }],
  [2800, { selected: null, active: null }],
  ...erase("sea", 500),
];

const LINGER_MS = 1200;

function subscribeResize(onChange: () => void) {
  window.addEventListener("resize", onChange);
  return () => window.removeEventListener("resize", onChange);
}

// On the stage the demo takes about 80% of the width.
const readFit = () =>
  Math.min((window.innerWidth * 0.8) / WIDTH, (window.innerHeight * 0.9) / HEIGHT);

type DemoProps = {
  hold?: boolean;
  playing?: boolean;
  onPrepared?: () => void;
};

type RunProps = Required<Pick<DemoProps, "hold" | "playing">> &
  Pick<DemoProps, "onPrepared"> & { fit: number };

function Run({ hold, playing, fit, onPrepared }: RunProps) {
  const reduce = useReducedMotion();
  const [state, setState] = useState(start);
  const [touched, setTouched] = useState(false);

  const prepared = useEffectEvent(() => onPrepared?.());

  useEffect(() => {
    let frame = 0;
    let live = true;
    // Two frames after the fonts, so the rows have been measured and placed.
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

  // A recording runs the steps once and leaves. Otherwise they loop.
  useEffect(() => {
    if (!playing || touched || (reduce && !hold)) return;
    let timer: ReturnType<typeof setTimeout>;
    const next = (index: number) => {
      if (index === steps.length) {
        if (hold) {
          timer = setTimeout(() => setState((s) => ({ ...s, leaving: true })), LINGER_MS);
        } else {
          next(0);
        }
        return;
      }
      const [wait, change] = steps[index];
      timer = setTimeout(() => {
        setState((s) => ({ ...s, ...change }));
        next(index + 1);
      }, wait);
    };
    next(0);
    return () => clearTimeout(timer);
  }, [hold, playing, touched, reduce]);

  const away = { opacity: 0, y: 10, scale: 0.98 };
  const stop = () => setTouched(true);

  return (
    <motion.div
      // Motion leaves a trace of opacity behind, so force none while waiting.
      className={`w-[760px] shrink-0 ${playing ? "" : "opacity-0!"}`}
      inert={!playing}
      initial={away}
      animate={state.leaving || !playing ? away : { opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
    >
      <div style={{ scale: String(fit) }} onPointerDown={stop} onKeyDown={stop}>
        <ColourSearch
          query={state.query}
          onQueryChange={(query) => {
            stop();
            setState((s) => ({ ...s, query }));
          }}
          activeKey={state.active}
          onActiveKeyChange={(active) => setState((s) => ({ ...s, active }))}
          selected={state.selected}
          onSelectedChange={(selected) => setState((s) => ({ ...s, selected }))}
          showCaret={!touched && !(reduce && !hold)}
        />
      </div>
    </motion.div>
  );
}

// The stage always passes hold, the gallery previews never do.
export default function ColourSearchDemo({ hold, playing = true, onPrepared }: DemoProps) {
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
