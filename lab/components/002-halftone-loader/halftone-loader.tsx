"use client";

import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from "react";
import { AnimatePresence, motion } from "motion/react";
import { createField, type Field, type FieldOptions } from "./field";
import "./halftone-loader.css";

export type HalftoneLoaderProps = {
  // Has to be same-origin or served with CORS headers.
  src?: string;
  ready?: boolean;
  steps?: string[];
  doneLabel?: string;
  theme?: "dark" | "light";
  dotSize?: number;
  radius?: number;
  padding?: number;
  speed?: number;
  minLoadingMs?: number;
  // Sets up the field but holds the sequence until this is false.
  paused?: boolean;
  // Fires once the image is on the GPU and a first frame has been drawn.
  onPrepared?: () => void;
  onReveal?: () => void;
  className?: string;
  style?: CSSProperties;
};

const defaultSteps = [
  "Sketching the composition",
  "Matching your house style",
  "Adding the final details",
];

const STEP_MS = 1600;

const motionQuery = "(prefers-reduced-motion: reduce)";

function subscribeMotion(onChange: () => void) {
  const query = window.matchMedia(motionQuery);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function useStillness() {
  return useSyncExternalStore(
    subscribeMotion,
    () => window.matchMedia(motionQuery).matches,
    () => false,
  );
}

// The loader fills its parent, so give it one with a set size.
// To load another image after a reveal, remount it with a new key.
export default function HalftoneLoader({
  src,
  ready = false,
  steps = defaultSteps,
  doneLabel = "Ready",
  theme = "dark",
  dotSize = 5,
  radius = 36,
  padding = 3,
  speed = 1,
  minLoadingMs = 2400,
  paused = false,
  onPrepared,
  onReveal,
  className = "",
  style,
}: HalftoneLoaderProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const field = useRef<Field | null>(null);
  const still = useStillness();

  const [flat, setFlat] = useState(false);
  const [image, setImage] = useState<{ src: string; element: HTMLImageElement } | null>(null);
  const [waited, setWaited] = useState(false);
  const [revealing, setRevealing] = useState(false);
  const [done, setDone] = useState(false);
  const [step, setStep] = useState(0);

  const loaded = image !== null && image.src === src;
  if (!revealing && ready && loaded && waited) setRevealing(true);

  const options: FieldOptions = {
    dotSize,
    radius,
    padding,
    speed,
    dark: theme === "dark",
    still,
    paused,
  };
  const startField = useEffectEvent((node: HTMLCanvasElement) =>
    createField(node, options, () => setFlat(true)),
  );

  useEffect(() => {
    const node = canvas.current;
    if (!node) return;
    field.current = startField(node);
    // Reported on the next frame so the effect itself does not set state.
    const fallback = field.current
      ? 0
      : requestAnimationFrame(() => setFlat(true));
    return () => {
      cancelAnimationFrame(fallback);
      field.current?.destroy();
      field.current = null;
    };
  }, []);

  useEffect(() => {
    field.current?.update({
      dotSize,
      radius,
      padding,
      speed,
      dark: theme === "dark",
      still,
      paused,
    });
  }, [dotSize, radius, padding, speed, theme, still, paused]);

  useEffect(() => {
    if (!src) return;
    const element = new Image();
    element.crossOrigin = "anonymous";
    element.onload = () => setImage({ src, element });
    element.src = src;
    return () => {
      element.onload = null;
    };
  }, [src]);

  const prepared = useEffectEvent(() => {
    field.current?.flush();
    onPrepared?.();
  });

  useEffect(() => {
    if (!image) return;
    field.current?.setImage(image.element);
    // Two frames, so the canvas has been laid out and drawn.
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(prepared);
    });
    return () => cancelAnimationFrame(frame);
  }, [image]);

  useEffect(() => {
    if (paused) return;
    const timer = setTimeout(() => setWaited(true), minLoadingMs);
    return () => clearTimeout(timer);
  }, [minLoadingMs, paused]);

  useEffect(() => {
    if (paused || revealing) return;
    const timer = setInterval(
      () => setStep((value) => Math.min(value + 1, steps.length - 1)),
      STEP_MS,
    );
    return () => clearInterval(timer);
  }, [paused, revealing, steps.length]);

  const finish = useEffectEvent(() => onReveal?.());

  useEffect(() => {
    if (!revealing) return;
    field.current?.reveal();
    // Without the field animation the image just crossfades in.
    const quick = still || flat;
    const status = setTimeout(() => setDone(true), quick ? 0 : 1100);
    const end = setTimeout(finish, quick ? 600 : 1650);
    return () => {
      clearTimeout(status);
      clearTimeout(end);
    };
  }, [revealing, still, flat]);

  const label = done ? doneLabel : (steps[step] ?? "");
  // The image sits on top whenever the field cannot draw the reveal itself.
  const overlay = (still || flat) && image !== null && loaded;

  return (
    <div
      className={`hl flex h-full w-full flex-col gap-(--hl-gap,14px) ${className}`}
      data-done={done || undefined}
      data-still={still || undefined}
      style={style}
    >
      <div
        className="flex h-(--hl-row,20px) shrink-0 items-center gap-[calc(8px*var(--hl-icon-scale,1))] px-1 text-[length:var(--hl-text,14px)] font-medium leading-(--hl-row,20px)"
        aria-live="polite"
      >
        <span className="relative block size-[calc(16px*var(--hl-icon-scale,1))] shrink-0" aria-hidden="true">
          {/* Drawn at 16px and scaled, so the dot paths grow with the icon. */}
          <span className="absolute left-0 top-0 block size-4 origin-top-left scale-(--hl-icon-scale,1)">
            {done ? (
              <svg className="hl-check" width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path
                  d="M3 8.5l3.25 3.25L13 4.75"
                  pathLength="1"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            ) : (
              <>
                <span className="hl-dot" />
                <span className="hl-dot" />
                <span className="hl-dot" />
              </>
            )}
          </span>
        </span>
        <span className="grid min-w-0 flex-1">
          <AnimatePresence initial={false}>
            <motion.span
              key={label}
              className="col-start-1 row-start-1 truncate"
              initial={{ opacity: 0, y: still ? 0 : 5, filter: still ? "blur(0px)" : "blur(4px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)", transitionEnd: { filter: "none" } }}
              exit={{ opacity: 0, y: still ? 0 : 5, filter: still ? "blur(0px)" : "blur(4px)" }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            >
              <span className={done ? "hl-label" : "hl-shimmer"}>{label}</span>
            </motion.span>
          </AnimatePresence>
        </span>
      </div>

      <div
        className="hl-panel relative min-h-0 flex-1"
        role="img"
        aria-label={label}
        aria-busy={!done}
        data-theme={theme}
        style={{ borderRadius: radius }}
      >
        <canvas ref={canvas} className="absolute inset-0 block h-full w-full" />
        {flat && !revealing && <span className="hl-pulse" />}
        {overlay && (
          // A plain img keeps the component usable outside Next.js.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={image.src}
            alt=""
            crossOrigin="anonymous"
            className="hl-image"
            data-shown={revealing || undefined}
          />
        )}
        {revealing && !still && <span className="hl-sheen" />}
      </div>
    </div>
  );
}
