/**
 * The few rules that the text layer of pdf.js needs, from its pdf_viewer.css (Apache-2.0). They put
 * every piece of text above its picture, at the size that `--total-scale-factor` gives.
 */
export const TEXT_LAYER_CSS = `
.pdf-text {
  position: absolute;
  inset: 0;
  overflow: clip;
  line-height: 1;
  text-align: initial;
  -webkit-text-size-adjust: none;
  text-size-adjust: none;
  forced-color-adjust: none;
  transform-origin: 0 0;
  --scale-round-x: 1px;
  --scale-round-y: 1px;
  --min-font-size: 1;
  --text-scale-factor: calc(var(--total-scale-factor) * var(--min-font-size));
  --min-font-size-inv: calc(1 / var(--min-font-size));
}
.pdf-text[data-main-rotation='90'] { transform: rotate(90deg) translateY(-100%); }
.pdf-text[data-main-rotation='180'] { transform: rotate(180deg) translate(-100%, -100%); }
.pdf-text[data-main-rotation='270'] { transform: rotate(270deg) translateX(-100%); }
.pdf-text :is(span, br) {
  position: absolute;
  color: transparent;
  white-space: pre;
  transform-origin: 0% 0%;
}
.pdf-text > span {
  --font-height: 0;
  --scale-x: 1;
  --rotate: 0deg;
  font-size: calc(var(--text-scale-factor) * var(--font-height));
  transform: rotate(var(--rotate)) scaleX(var(--scale-x)) scale(var(--min-font-size-inv));
}`;
