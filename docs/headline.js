import { prepareWithSegments, measureNaturalWidth } from "./vendor/pretext-1.0.0.js";

const headline = document.querySelector("h1");

// Measure the roman and italic runs once, in ems, after the web fonts settle.
await document.fonts.ready;
const widths = Array.from(headline.children, (run) => {
  const style = getComputedStyle(run);
  const scale = 100 / parseFloat(style.fontSize);
  const font = `${style.fontStyle} 100px ${style.fontFamily}`;
  const text = prepareWithSegments(run.textContent, font, {
    letterSpacing: parseFloat(style.letterSpacing) * scale,
  });
  return measureNaturalWidth(text) / 100;
});

new ResizeObserver(([entry]) => {
  const style = getComputedStyle(headline);
  const stacked = style.flexDirection === "column";
  const gap = parseFloat(style.columnGap) / parseFloat(style.fontSize);
  const measure = stacked ? Math.max(...widths) : widths[0] + gap + widths[1];
  const size = entry.contentRect.width * (stacked ? .84 : .9) / measure;
  headline.style.setProperty("--size", `${size.toFixed(2)}px`);
}).observe(headline);
