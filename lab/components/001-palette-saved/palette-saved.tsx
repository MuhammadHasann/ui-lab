"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import {
  motion,
  MotionConfig,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import "./palette-saved.css";

type Vars = CSSProperties & Record<`--${string}`, string>;

const swatches = [
  { name: "espresso", base: "#2a1b14", shade: "#120a06", rim: "rgba(26,24,20,0.05)", rotate: -34 },
  { name: "roast", base: "#4a3126", shade: "#2a1a13", rim: "rgba(26,24,20,0.05)", rotate: -17 },
  { name: "crust", base: "#b8451f", shade: "#7f2b10", rim: "rgba(26,24,20,0.05)", rotate: 0 },
  { name: "moon", base: "#e9b44c", shade: "#bf8522", rim: "rgba(26,24,20,0.05)", rotate: 17 },
  { name: "cream", base: "#f6efe3", shade: "#d6c8b0", rim: "rgba(26,24,20,0.12)", rotate: 34 },
];

function useDelay() {
  const reduce = useReducedMotion();
  return (seconds: number) => (reduce ? 0 : seconds);
}

function Fan() {
  const delay = useDelay();

  return (
    <span className="ps-fan">
      {swatches.map((swatch, i) => {
        const start = delay(0.5 + i * 0.06);
        return (
          <motion.span
            key={swatch.name}
            className="ps-chip"
            style={{ zIndex: i }}
            initial={{ opacity: 0, y: 40, rotate: 0 }}
            animate={{ opacity: 1, y: 0, rotate: swatch.rotate }}
            transition={{
              opacity: { duration: 0.25, delay: start },
              y: { type: "spring", stiffness: 200, damping: 24, delay: start },
              rotate: {
                type: "spring",
                stiffness: 140,
                damping: 14,
                delay: start + delay(0.1),
              },
            }}
          >
            <span
              className="ps-chip-body"
              style={{ "--sway-delay": `${delay(1.3 + i * 0.06)}s` } as Vars}
            >
              <span
                className="ps-swatch"
                style={
                  {
                    "--base": swatch.base,
                    "--shade": swatch.shade,
                    "--rim": swatch.rim,
                  } as Vars
                }
              >
                <span className="ps-sheen" />
              </span>
              <span className="mt-[7px] block text-center text-[10px] font-semibold tracking-[0.01em] text-[#1a1814]">
                {swatch.name}
              </span>
            </span>
          </motion.span>
        );
      })}
    </span>
  );
}

type FloatProps = {
  className: string;
  seconds: number;
  appear: number;
  children: ReactNode;
};

function Floating({ className, seconds, appear, children }: FloatProps) {
  const delay = useDelay();

  return (
    <span className={`absolute ${className}`}>
      <motion.span
        className="block"
        initial={{ opacity: 0, scale: 0.3 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{
          opacity: { duration: 0.3, delay: delay(appear) },
          scale: {
            type: "spring",
            stiffness: 190,
            damping: 12,
            delay: delay(appear),
          },
        }}
      >
        <span className="ps-bob" style={{ "--t": `${seconds}s` } as Vars}>
          {children}
        </span>
      </motion.span>
    </span>
  );
}

function Seal() {
  const delay = useDelay();
  // One spring drives the drop; the squash is read off its position.
  const y = useMotionValue(-26);
  const scaleX = useTransform(y, [-26, 0, 6], [0.6, 1, 1.085]);
  const scaleY = useTransform(y, [-26, 0, 6], [0.6, 1, 0.89]);

  return (
    <motion.span
      className="absolute left-[155px] top-[19px] z-[9] block h-[50px] w-[50px]"
      style={{ y, scaleX, scaleY }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        opacity: { duration: 0.12, delay: delay(1.4) },
        y: { type: "spring", stiffness: 110, damping: 9.5, delay: delay(1.4) },
      }}
    >
      <span className="ps-liquid">
        <span className="ps-flow" />
        <span className="ps-flow ps-flow-b" />
        <span className="ps-glass" />
      </span>
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="absolute left-[14px] top-[14px]"
      >
        <path
          className="ps-tick"
          d="M5 12.5l4.5 4.5L19 7.5"
          fill="none"
          stroke="#2a1b14"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </motion.span>
  );
}

function Moment({ onReplay }: { onReplay: () => void }) {
  const delay = useDelay();

  const rise = (seconds: number) => ({
    initial: { opacity: 0, y: 8 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.6, delay: delay(seconds), ease: [0.22, 1, 0.36, 1] as const },
  });

  return (
    <motion.div
      className="ps-card w-[360px] overflow-hidden rounded-[22px] bg-white text-[#1a1814]"
      initial={{ opacity: 0, y: 14, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{
        opacity: { duration: 0.4 },
        y: { type: "spring", stiffness: 260, damping: 26 },
        scale: { type: "spring", stiffness: 260, damping: 26 },
      }}
    >
      <button
        type="button"
        aria-label="Play again"
        onClick={onReplay}
        className="relative block h-[248px] w-[360px] cursor-pointer overflow-hidden border-0 bg-white p-0 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-[#1a1814]"
      >
        <span className="ps-sky" />
        <span className="ps-hero-fade" />
        <span className="ps-glow" />
        <motion.span
          className="ps-contact"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: delay(0.5) }}
        />
        <Fan />
        <Floating className="left-[292px] top-[40px]" seconds={8} appear={0.86}>
          <span className="ps-orb-far" />
        </Floating>
        <Floating className="left-[16px] top-[176px]" seconds={7.6} appear={1.1}>
          <span className="ps-orb-near" />
        </Floating>
        <span className="ps-ripples" aria-hidden="true">
          <span className="ps-ring" />
          <span className="ps-ring ps-ring-2" />
        </span>
        <Seal />
      </button>

      <div className="flex flex-col items-center px-[22px] pb-[22px] pt-[18px] text-center">
        <motion.h2 className="text-[18px] font-[650] leading-[normal] tracking-[-0.01em]" {...rise(0.25)}>
          Palette saved
        </motion.h2>
        <motion.p
          className="mt-[6px] max-w-[270px] text-[14px] leading-[1.45] text-[#6b6458]"
          {...rise(0.32)}
        >
          Five colours from Halfmoon Coffee are now in your brand kit.
        </motion.p>
        <motion.div className="mt-[18px] w-full" {...rise(0.4)}>
          <button
            type="button"
            className="h-[42px] w-full cursor-pointer rounded-[11px] border-0 bg-[#1a1814] text-[14px] font-semibold text-white transition-[transform,background-color] duration-150 hover:bg-[#2a2622] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1a1814]"
          >
            Open brand kit
          </button>
        </motion.div>
      </div>
    </motion.div>
  );
}

export default function PaletteSaved() {
  const [run, setRun] = useState(0);

  return (
    <MotionConfig reducedMotion="user">
      <Moment key={run} onReplay={() => setRun((value) => value + 1)} />
    </MotionConfig>
  );
}
