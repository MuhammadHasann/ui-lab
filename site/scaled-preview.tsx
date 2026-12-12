"use client";

import { useEffect, useRef, useState } from "react";
import { getItem } from "@/lib/registry";

type Props = {
  slug: string;
  // Width of the canvas the item is laid out on before it is scaled to fit.
  width?: number;
  maxScale?: number;
  replayKey?: number;
  className?: string;
};

const RATIO = 0.625;

export default function ScaledPreview({
  slug,
  width = 1280,
  maxScale = Infinity,
  replayKey = 0,
  className = "",
}: Props) {
  const frame = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  const item = getItem(slug);

  useEffect(() => {
    const node = frame.current;
    if (!node) return;
    const update = () =>
      setScale(Math.min(maxScale, node.clientWidth / width));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, [width, maxScale]);

  if (!item) return null;
  const { Component, meta } = item;

  return (
    <div
      ref={frame}
      className={`relative aspect-[16/10] overflow-hidden ${className}`}
      style={{ background: meta.stage.background }}
    >
      <div
        className="absolute left-1/2 top-1/2 flex items-center justify-center"
        style={{
          width,
          height: width * RATIO,
          transform: `translate(-50%, -50%) scale(${scale})`,
          visibility: scale ? "visible" : "hidden",
        }}
      >
        <Component key={replayKey} />
      </div>
    </div>
  );
}
