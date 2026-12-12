"use client";

import Link from "next/link";
import { useState } from "react";
import ScaledPreview from "./scaled-preview";

const action =
  "rounded-md border border-line px-3 py-1.5 text-xs text-ink transition-colors hover:bg-black/[0.03] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

export default function Playground({ slug }: { slug: string }) {
  const [run, setRun] = useState(0);

  return (
    <div>
      <ScaledPreview
        slug={slug}
        width={1100}
        maxScale={1}
        replayKey={run}
        className="rounded-xl border border-line"
      />
      <div className="mt-3 flex items-center gap-2">
        <button type="button" className={action} onClick={() => setRun(run + 1)}>
          Replay
        </button>
        <Link href={`/stage/${slug}`} className={action}>
          Open stage
        </Link>
      </div>
    </div>
  );
}
