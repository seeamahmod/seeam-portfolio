export type Paint = (ctx: CanvasRenderingContext2D, width: number, height: number) => void;

const FACE = '"League Gothic Variable"';
/** The font's width axis, wide to narrow. */
const WIDTHS = ["normal", "semi-condensed", "condensed"];
const NARROWEST = "condensed";

/** Must be loaded before anything is painted, a canvas does not wait for fonts. */
export const loadLettering = () => document.fonts.load(`condensed 100px ${FACE}`, "LET’S TALK");

type Box = { x: number; y: number; width: number; maxHeight: number; align: "left" | "right" };

function measure(ctx: CanvasRenderingContext2D, text: string, stretch: string) {
  ctx.font = `${stretch} 100px ${FACE}`;
  const m = ctx.measureText(text);
  return { left: m.actualBoundingBoxLeft, width: m.actualBoundingBoxLeft + m.actualBoundingBoxRight, cap: ctx.measureText("H").actualBoundingBoxAscent };
}

/** Fits one word into a box with the widest letters that still reach the full height. Returns the height it used. */
function word(ctx: CanvasRenderingContext2D, text: string, { x, y, width, maxHeight, align }: Box) {
  const reaches = (stretch: string) => {
    const m = measure(ctx, text, stretch);
    return (width / m.width) * m.cap >= maxHeight * 0.96;
  };
  const stretch = WIDTHS.find(reaches) ?? NARROWEST;
  const m = measure(ctx, text, stretch);
  const scale = Math.min(width / m.width, maxHeight / m.cap);
  ctx.font = `${stretch} ${100 * scale}px ${FACE}`;
  const left = align === "left" ? x : x + width - m.width * scale;
  ctx.fillText(text, left + m.left * scale, y + m.cap * scale);
  return m.cap * scale;
}

/** Two lines for tall screens: the first starts at the left edge, the second ends at the right edge. */
function twoLines(ctx: CanvasRenderingContext2D, [first, second]: [string, string], box: Omit<Box, "align">) {
  const used = word(ctx, first, { ...box, align: "left" });
  word(ctx, second, { ...box, y: box.y + used + 14, align: "right" });
}

/** One line from edge to edge, at full height. Takes the widest cut that fits, stretches it a little, then moves the letters apart. */
function fullLine(ctx: CanvasRenderingContext2D, text: string, { x, y, width, maxHeight }: Omit<Box, "align">) {
  const natural = (stretch: string) => {
    const m = measure(ctx, text, stretch);
    return { ...m, scale: maxHeight / m.cap, wide: (m.width * maxHeight) / m.cap };
  };
  const stretch = WIDTHS.find((s) => natural(s).wide <= width);
  if (!stretch) return word(ctx, text, { x, y, width, maxHeight, align: "left" });
  const { left, scale, wide } = natural(stretch);
  const wider = Math.min(width / wide, 1.25);
  ctx.save();
  ctx.font = `${stretch} ${100 * scale}px ${FACE}`;
  ctx.letterSpacing = `${(width / wider - wide) / (text.length - 1)}px`;
  ctx.translate(x, y + maxHeight);
  ctx.scale(wider, 1);
  ctx.fillText(text, left * scale, 0);
  ctx.restore();
  return maxHeight;
}

const edgeOf = (w: number) => (w < 768 ? 16 : 28);
const isWide = (w: number, h: number) => w / h > 1.05;

export const paintTalk: Paint = (ctx, w, h) => {
  const edge = edgeOf(w);
  const width = w - edge * 2;
  if (isWide(w, h)) fullLine(ctx, "LET’S TALK", { x: edge, y: h * 0.12, width, maxHeight: Math.min(h * 0.6, h * 0.88 - 180) });
  // Short phones: leave room for the contact details below.
  else twoLines(ctx, ["LET’S", "TALK"], { x: edge, y: 84, width, maxHeight: Math.min(h * 0.24, (h - 434) / 2) });
};
