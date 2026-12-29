// Classic scripts also work when opening docs/index.html via file://.
document.fonts.ready.then(() => {
  if (!window.Pretext) return;
  const title = document.querySelector("h1");
  const words = title.querySelectorAll("span, em");
  const widths = Array.from(words, word => {
    const style = getComputedStyle(word);
    const font = `${style.fontStyle} 100px ${style.fontFamily}`;
    const letterSpacing = 100 * parseFloat(style.letterSpacing) / parseFloat(style.fontSize);
    const text = Pretext.prepareWithSegments(word.textContent, font, { letterSpacing });
    return Pretext.measureNaturalWidth(text) / 100;
  });

  // The engraving and both gaps scale with the type.
  const style = getComputedStyle(title);
  const ornament = parseFloat(style.getPropertyValue("--orbit")) + 2 * parseFloat(style.columnGap) / parseFloat(style.fontSize);
  const measure = widths[0] + ornament + widths[1];
  new ResizeObserver(([entry]) => {
    title.style.setProperty("--fit", `${(entry.contentRect.width / measure).toFixed(2)}px`);
  }).observe(title);
});
