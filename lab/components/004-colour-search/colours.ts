export type Colour = { name: string; hex: string };

export const colours: Colour[] = [
  { name: "Midnight Blue", hex: "#2c3e6b" },
  { name: "Bluebell", hex: "#8aa2d8" },
  { name: "Steel Blue", hex: "#4f7ca8" },
  { name: "Powder Blue", hex: "#b9d3e6" },
  { name: "Blueberry", hex: "#4b4f9a" },
  { name: "Ocean Blue", hex: "#2f6f9f" },
  { name: "Cornflower Blue", hex: "#6f8fd9" },
  { name: "Baby Blue", hex: "#a9cdee" },
  { name: "Prussian Blue", hex: "#223a5e" },
  { name: "Sea Glass", hex: "#9fcfc4" },
  { name: "Seafoam", hex: "#a8dcc8" },
  { name: "Deep Sea", hex: "#1f4e5f" },
  { name: "Sea Moss", hex: "#7f9b62" },
  { name: "Seashell", hex: "#f1e3d6" },
  { name: "Sea Salt", hex: "#e4ebe7" },
  { name: "Sage", hex: "#a8b894" },
  { name: "Clay", hex: "#c98b6b" },
  { name: "Terracotta", hex: "#c8603a" },
  { name: "Rosewater", hex: "#ecc8c0" },
  { name: "Sand", hex: "#e3d2b4" },
  { name: "Coral", hex: "#f08a6c" },
  { name: "Lilac", hex: "#b9a7d6" },
  { name: "Mustard", hex: "#d9a83a" },
];

// Positive mixes toward white, negative toward black.
const steps = [
  [50, 0.92],
  [100, 0.82],
  [200, 0.64],
  [300, 0.44],
  [400, 0.22],
  [500, 0],
  [600, -0.18],
  [700, -0.34],
  [800, -0.5],
  [900, -0.64],
  [950, -0.76],
] as const;

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

function mix(hex: string, amount: number) {
  const target = amount > 0 ? 255 : 0;
  return `#${channels(hex)
    .map((value) => Math.round(value + (target - value) * Math.abs(amount)))
    .map((value) => value.toString(16).padStart(2, "0"))
    .join("")}`;
}

export const tints = (hex: string) =>
  steps.map(([step, amount]) => ({ step, hex: mix(hex, amount) }));

function luminance(hex: string) {
  const [r, g, b] = channels(hex).map((value) => {
    const c = value / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// The 700 tint, or the 800 one for colours too pale to read at 700.
export function titleColour(hex: string, background: string) {
  const contrast = (colour: string) => (luminance(background) + 0.05) / (luminance(colour) + 0.05);
  const dark = mix(hex, -0.34);
  return contrast(dark) >= 3 ? dark : mix(hex, -0.5);
}
