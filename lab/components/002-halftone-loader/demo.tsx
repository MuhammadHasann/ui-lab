"use client";

import { useEffect, useState } from "react";
import { motion, MotionConfig } from "motion/react";
import HalftoneLoader from "./halftone-loader";

const image = "/lab/halftone-loader/harbor-at-dawn.svg";

const READY_MS = 4600;
// How long the finished image stays before the loader leaves.
const LINGER_MS = 2300;

type DemoProps = {
  hold?: boolean;
  playing?: boolean;
  onPrepared?: () => void;
};

type RunProps = Required<Pick<DemoProps, "hold" | "playing">> &
  Pick<DemoProps, "onPrepared"> & { large: boolean; onReplay: () => void };

// The stage shows a larger panel than the gallery previews, with about the same
// dots across for a recording. It shrinks to stay square in a small window.
const sizes = {
  regular: {
    frame: "h-[474px] w-[440px] max-w-full",
    button: "h-[440px] rounded-[36px]",
    loader: "",
    field: {},
  },
  large: {
    frame:
      "[--side:min(640px,100vw,100dvh_-_42px)] h-[calc(var(--side)+42px)] w-(--side)",
    button: "h-(--side) rounded-[48px]",
    loader: "[--hl-text:18px] [--hl-row:26px] [--hl-icon-scale:1.25] [--hl-gap:16px]",
    field: { dotSize: 7, radius: 48 },
  },
};

function Run({ hold, playing, large, onPrepared, onReplay }: RunProps) {
  const [ready, setReady] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => setReady(true), READY_MS);
    return () => clearTimeout(timer);
  }, [playing]);

  useEffect(() => {
    if (!hold || !revealed) return;
    const timer = setTimeout(() => setLeaving(true), LINGER_MS);
    return () => clearTimeout(timer);
  }, [hold, revealed]);

  const away = { opacity: 0, y: 10, scale: 0.98 };
  const size = large ? sizes.large : sizes.regular;

  return (
    <motion.div
      // Motion leaves a trace of opacity behind, so force none while waiting.
      className={`relative ${size.frame} ${playing ? "" : "opacity-0!"}`}
      inert={!playing}
      initial={away}
      animate={leaving || !playing ? away : { opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
    >
      <HalftoneLoader
        {...size.field}
        className={size.loader}
        src={image}
        ready={ready}
        paused={!playing}
        onPrepared={onPrepared}
        onReveal={() => setRevealed(true)}
      />
      <button
        type="button"
        aria-label="Play again"
        onClick={onReplay}
        className={`absolute inset-x-0 bottom-0 ${size.button} cursor-pointer border-0 bg-transparent focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1a1814]`}
      />
    </motion.div>
  );
}

// The stage always passes hold, the gallery previews never do.
// With hold set, the loader leaves at the end so a recording finishes empty.
// While not playing it is laid out and drawn, but invisible.
export default function HalftoneLoaderDemo({
  hold,
  playing = true,
  onPrepared,
}: DemoProps) {
  const [run, setRun] = useState(0);

  return (
    <MotionConfig reducedMotion="user">
      <Run
        key={run}
        hold={hold === true}
        large={hold !== undefined}
        playing={playing}
        onPrepared={onPrepared}
        onReplay={() => setRun((value) => value + 1)}
      />
    </MotionConfig>
  );
}
