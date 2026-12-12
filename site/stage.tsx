"use client";

import { useEffect, useState } from "react";
import { getItem } from "@/lib/registry";

export default function Stage({ slug }: { slug: string }) {
  const [run, setRun] = useState(0);
  const item = getItem(slug);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key.toLowerCase() !== "r") return;
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable]")) return;
      setRun((value) => value + 1);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  if (!item) return null;
  const { Component, meta } = item;

  return (
    <div
      className="fixed inset-0 flex items-center justify-center overflow-hidden"
      style={{ background: meta.stage.background }}
      onClick={(event) => {
        if (event.target === event.currentTarget) setRun(run + 1);
      }}
    >
      <Component key={run} />
    </div>
  );
}
