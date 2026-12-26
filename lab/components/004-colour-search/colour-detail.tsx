"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { titleColour, tints, type Colour } from "./colours";

const focus = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1a1814]";

type Props = {
  colour: Colour;
  onBack: () => void;
  backRef?: React.Ref<HTMLButtonElement>;
};

export default function ColourDetail({ colour, onBack, backRef }: Props) {
  const [copied, setCopied] = useState<number | null>(null);
  const title = useRef<HTMLHeadingElement>(null);

  // Long names shrink to stay on one line.
  useLayoutEffect(() => {
    const node = title.current;
    if (!node) return;
    const fit = () => {
      node.style.fontSize = "104px";
      if (node.scrollWidth > node.clientWidth) {
        node.style.fontSize = `${(104 * node.clientWidth) / node.scrollWidth}px`;
      }
    };
    fit();
    document.fonts.ready.then(fit);
  }, [colour.name]);

  useEffect(() => {
    if (copied === null) return;
    const timer = setTimeout(() => setCopied(null), 1200);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = (step: number, hex: string) => {
    navigator.clipboard?.writeText(hex.toUpperCase()).then(
      () => setCopied(step),
      () => {},
    );
  };

  return (
    <div className="flex h-full flex-col justify-center text-[#1a1814]">
      <button
        ref={backRef}
        type="button"
        onClick={onBack}
        className={`cursor-pointer self-start border-0 bg-transparent p-0 text-[15px] font-medium underline underline-offset-4 ${focus}`}
      >
        Back
      </button>
      <h2
        ref={title}
        className="m-0 mt-4 overflow-hidden whitespace-nowrap text-[104px] font-semibold leading-[1.2] tracking-[-0.02em]"
        style={{ color: titleColour(colour.hex, "#f4f1ea") }}
      >
        {colour.name}
      </h2>

      <ul className="m-0 mt-6 grid list-none grid-cols-11 gap-2 p-0">
        {tints(colour.hex).map(({ step, hex }) => (
          <li key={step} className="flex flex-col items-center">
            <button
              type="button"
              aria-label={`Copy ${step}, ${hex.toUpperCase()}`}
              onClick={() => copy(step, hex)}
              className={`h-[170px] w-full cursor-pointer rounded-[10px] border-0 p-0 ${focus}`}
              style={{
                background: hex,
                boxShadow: step === 500 ? "0 0 0 3px #f4f1ea, 0 0 0 5px #1a1814" : undefined,
              }}
            />
            <span className="mt-3 text-[13px] font-medium tabular-nums text-[#6b6458]">{step}</span>
            <span role="status" className="h-5 text-[13px] font-medium">
              {copied === step ? "Copied" : ""}
            </span>
          </li>
        ))}
      </ul>

      <div className="mt-6 flex items-end justify-between gap-6">
        <div>
          <p className="m-0 text-[56px] font-semibold uppercase leading-[1.1]">{colour.hex}</p>
          <p className="m-0 mt-1 text-[15px] font-medium text-[#6b6458]">
            Base tone 500, with ten tints and shades
          </p>
        </div>
        <button
          type="button"
          className={`cursor-pointer rounded-full border-0 bg-[#1a1814] px-6 py-3.5 text-[15px] font-medium text-white ${focus}`}
        >
          Add to palette
        </button>
      </div>
    </div>
  );
}
