import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

import { cardTitle, visual, wrap } from "./card-text";

export const CARD_SIZE = { width: 1200, height: 630 };

const font = readFile(join(process.cwd(), "assets/fonts/Alef-Bold.ttf"));
const INK = "#1c2427";
const MUTED = "#4a585b";
const ACCENT = "#b3261e";

export type CardStat = { value: number; label: string; accent?: boolean };

/**
 * A preview card. The renderer has no right-to-left support, so every line is wrapped
 * here, put into display order, right-aligned by hand, and rows run with row-reverse.
 * Alef Bold averages about 0.52 em per Hebrew letter; the line budgets leave a margin.
 */
export async function card(kicker: string, title: string, stats: CardStat[]) {
  const t = cardTitle(title);
  const big = t.length <= 56;
  const lines = wrap(t, big ? 28 : 34, 3).map(visual);
  return new ImageResponse(
    <div
      style={{
        width: CARD_SIZE.width,
        height: CARD_SIZE.height,
        boxSizing: "border-box",
        padding: "64px 72px",
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-end",
        justifyContent: "space-between",
        background: "#f3f5f0",
        color: INK,
        fontFamily: "Alef",
        borderTop: "14px solid #1f4f52",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
        <div style={{ fontSize: 30, color: MUTED }}>{visual(kicker)}</div>
        <div style={{ marginTop: 18, display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
          {lines.map((line) => (
            <div key={line} style={{ fontSize: big ? 68 : 56, lineHeight: 1.2, whiteSpace: "pre" }}>
              {line}
            </div>
          ))}
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "row-reverse", gap: 64 }}>
        {stats.map((s) => (
          <div key={s.label} style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
            <div style={{ fontSize: 64, lineHeight: 1, color: s.accent ? ACCENT : INK }}>
              {s.value.toLocaleString("en-US")}
            </div>
            <div style={{ fontSize: 28, color: MUTED, marginTop: 8 }}>{visual(s.label)}</div>
          </div>
        ))}
      </div>
    </div>,
    { ...CARD_SIZE, fonts: [{ name: "Alef", data: await font, weight: 700, style: "normal" }] },
  );
}
