"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { getItem } from "@/lib/registry";

const subscribe = () => () => {};

// ?hold=1 keeps the stage empty until the first replay. The server cannot know
// the query, so it renders the background only and reports null.
const readHold = () =>
  new URLSearchParams(window.location.search).get("hold") === "1";
const serverHold = () => null;

export default function Stage({ slug }: { slug: string }) {
  const [run, setRun] = useState(0);
  const [ready, setReady] = useState(false);
  const [prepared, setPrepared] = useState(false);
  const hold = useSyncExternalStore(subscribe, readHold, serverHold);
  const item = getItem(slug);

  // Fetch the item's code and CSS up front so a held item mounts without delay.
  useEffect(() => {
    item?.load().then(() => setReady(true));
  }, [item]);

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
  // A held item that warms up is mounted early and told to wait. Its key stays
  // the same when it starts, so nothing it prepared is thrown away.
  const warms = hold === true && meta.stage.warmUp === true;
  const mounted = hold === false || run > 0 || warms;

  return (
    <div
      data-ready={(ready && (!warms || prepared)) || undefined}
      className="fixed inset-0 flex items-center justify-center overflow-hidden"
      style={{ background: meta.stage.background }}
      onClick={(event) => {
        if (event.target === event.currentTarget) setRun(run + 1);
      }}
    >
      {mounted && (
        <Component
          key={warms ? Math.max(run, 1) : run}
          hold={hold === true}
          playing={!warms || run > 0}
          onPrepared={() => setPrepared(true)}
        />
      )}
    </div>
  );
}
