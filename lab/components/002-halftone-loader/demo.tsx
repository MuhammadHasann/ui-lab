"use client";

import { useEffect, useState } from "react";
import { motion, MotionConfig } from "motion/react";
import HalftoneLoader from "./halftone-loader";

const image = "/lab/halftone-loader/harbor-at-dawn.svg";

const READY_MS = 4600;
// How long the finished image stays before the loader leaves.
const LINGER_MS = 2300;

function Run({ hold, onReplay }: { hold: boolean; onReplay: () => void }) {
  const [ready, setReady] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setReady(true), READY_MS);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!hold || !revealed) return;
    const timer = setTimeout(() => setLeaving(true), LINGER_MS);
    return () => clearTimeout(timer);
  }, [hold, revealed]);

  const away = { opacity: 0, y: 10, scale: 0.98 };

  return (
    <motion.div
      className="relative h-[474px] w-[440px] max-w-full"
      initial={away}
      animate={leaving ? away : { opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
    >
      <HalftoneLoader src={image} ready={ready} onReveal={() => setRevealed(true)} />
      <button
        type="button"
        aria-label="Play again"
        onClick={onReplay}
        className="absolute inset-x-0 bottom-0 h-[440px] cursor-pointer rounded-[36px] border-0 bg-transparent focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1a1814]"
      />
    </motion.div>
  );
}

// With hold set, the loader leaves at the end so a recording finishes empty.
export default function HalftoneLoaderDemo({ hold = false }: { hold?: boolean }) {
  const [run, setRun] = useState(0);

  return (
    <MotionConfig reducedMotion="user">
      <Run key={run} hold={hold} onReplay={() => setRun((value) => value + 1)} />
    </MotionConfig>
  );
}
