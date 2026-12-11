import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

import { cardTitle, visual, wrap } from "./card-text";
import { num } from "./format";
import { bandSvg, rosetteSvg, wedge } from "./guilloche";

export const CARD_SIZE = { width: 1200, height: 630 };

const font = (file: string) => readFile(join(process.cwd(), "assets/fonts", file));
const alef = font("Alef-Bold.ttf");
const frank = font("FrankRuhlLibre-Black.ttf");

const GROUND = "#143b3e";
const PAPER = "#f3f5f0";
const SOFT = "#b4ccc6";
const TEAL = "#1f4f52";
const MUTED = "#4a585b";
const RED = "#b3261e";
const CORAL = "#ff9b85";
const SEAL = 470;

const img = (svg: string) => `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
const bold = (svg: string, width: number) => svg.replace(/stroke-width="[\d.]+"/, `stroke-width="${width}"`);
const wave = img(bandSvg(1200, 130, 9, SOFT));
const rosette = img(bold(rosetteSvg(600, TEAL), 0.9));

export type CardStat = { value: number; label: string; accent?: boolean };
type Card = {
  kicker: string;
  /** The largest thing on the card: a number, above the title. */
  figure?: number;
  title: string;
  stats?: CardStat[];
  /** The number in the seal; `share` draws a red sliver to scale. */
  seal: CardStat & { share?: number };
};

/**
 * A preview card: a paper seal on a dark engraved ground, text right-aligned by hand with rows in
 * row-reverse (see card-text.ts). The top right corner stays empty: chat apps put a button on it.
 */
export async function card({ kicker, figure, title, stats = [], seal }: Card) {
  const parts = title.split("\n").map(cardTitle);
  const big = parts.join(" ").length <= 44;
  const lines = parts.flatMap((p) => wrap(p, big ? 20 : 25, 4)).map(visual);
  const sealNumber = num(seal.value);
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: GROUND, color: PAPER, fontFamily: "Alef" }}>
      <img src={wave} width={1200} height={130} style={{ position: "absolute", top: -65, left: 0, opacity: 0.45 }} />
      <img src={wave} width={1200} height={130} style={{ position: "absolute", bottom: -65, left: 0, opacity: 0.45 }} />
      <div
        style={{
          position: "absolute",
          left: 56,
          top: (CARD_SIZE.height - SEAL) / 2,
          width: SEAL,
          height: SEAL,
          borderRadius: SEAL,
          background: PAPER,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <img src={rosette} width={SEAL - 20} height={SEAL - 20} style={{ position: "absolute", top: 10, left: 10 }} />
        {seal.share ? (
          <svg width={SEAL} height={SEAL} style={{ position: "absolute", top: 0, left: 0 }}>
            <path d={wedge(SEAL / 2, 112, SEAL / 2 - 11, seal.share)} fill={RED} />
          </svg>
        ) : null}
        <div style={{ fontFamily: "Frank", fontSize: sealNumber.length > 4 ? 64 : 92, lineHeight: 1, color: seal.accent ? RED : TEAL }}>{sealNumber}</div>
        <div style={{ fontSize: seal.label.length > 13 ? 20 : 25, color: MUTED, marginTop: 6, whiteSpace: "pre" }}>{visual(seal.label)}</div>
      </div>
      <div
        style={{
          position: "absolute",
          right: 64,
          top: 0,
          width: 590,
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-end",
          justifyContent: "center",
        }}
      >
        <div style={{ fontSize: 30, color: SOFT, whiteSpace: "pre" }}>{visual(kicker)}</div>
        {figure === undefined ? null : (
          <div style={{ fontFamily: "Frank", fontSize: 196, lineHeight: 1, color: CORAL, marginTop: 4 }}>{num(figure)}</div>
        )}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", marginTop: 14 }}>
          {lines.map((line) => (
            <div key={line} style={{ fontFamily: "Frank", fontSize: big ? 62 : 48, lineHeight: 1.15, whiteSpace: "pre" }}>
              {line}
            </div>
          ))}
        </div>
        {stats.length ? (
          <div style={{ display: "flex", flexDirection: "row-reverse", gap: 48, marginTop: 34 }}>
            {stats.map((s) => (
              <div key={s.label} style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
                <div style={{ fontFamily: "Frank", fontSize: 54, lineHeight: 1, color: s.accent ? CORAL : PAPER }}>{num(s.value)}</div>
                <div style={{ fontSize: 26, color: SOFT, marginTop: 6, whiteSpace: "pre" }}>{visual(s.label)}</div>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </div>,
    {
      ...CARD_SIZE,
      fonts: [
        { name: "Alef", data: await alef, weight: 700, style: "normal" },
        { name: "Frank", data: await frank, weight: 900, style: "normal" },
      ],
    },
  );
}
