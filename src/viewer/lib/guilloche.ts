// Guilloche linework, the engraved curves of security printing, as SVG path data.
// Pure geometry, computed before build into static files.

const f = (n: number) => n.toFixed(1);

/**
 * Interfering sine lines across a band, their amplitude swelling and narrowing.
 * `stretch` lets CSS scale the band to any height while the lines keep their weight.
 */
export function bandSvg(width: number, height: number, lines: number, stroke: string, stretch = false): string {
  const paths: string[] = [];
  for (let i = 0; i < lines; i++) {
    const phase = (i / lines) * Math.PI * 2;
    let d = "";
    for (let x = 0; x <= width; x += 6) {
      const swell = 0.55 + 0.45 * Math.cos((x / width) * Math.PI * 4 + phase / 2);
      const y = height / 2 + (height / 2 - 1) * swell * Math.sin((x / 90) * Math.PI + phase);
      d += `${x === 0 ? "M" : "L"}${f(x)} ${f(y)}`;
    }
    paths.push(stretch ? `<path vector-effect="non-scaling-stroke" d="${d}"/>` : `<path d="${d}"/>`);
  }
  return svg(width, height, stroke, 0.6, 0.7, paths, stretch ? ' preserveAspectRatio="none"' : "");
}

/** A rosette of hypotrochoids, the ground behind a denomination numeral. */
export function rosetteSvg(size: number, stroke: string): string {
  const c = size / 2;
  const paths: string[] = [];
  // R and r share no factor, so each curve closes after r turns
  for (const [R, r, k] of [
    [36, 11, 0.98],
    [36, 11, 0.8],
    [40, 13, 0.62],
    [40, 13, 0.44],
  ] as const) {
    const scale = (c - 2) / (R - r + r * k);
    let d = "";
    const steps = r * 90;
    for (let s = 0; s <= steps; s++) {
      const t = (s / steps) * Math.PI * 2 * r;
      const x = (R - r) * Math.cos(t) + r * k * Math.cos(((R - r) / r) * t);
      const y = (R - r) * Math.sin(t) - r * k * Math.sin(((R - r) / r) * t);
      d += `${s === 0 ? "M" : "L"}${f(c + x * scale)} ${f(c + y * scale)}`;
    }
    paths.push(`<path d="${d}Z"/>`);
  }
  return svg(size, size, stroke, 0.55, 0.6, paths);
}

function svg(w: number, h: number, stroke: string, width: number, opacity: number, paths: string[], extra = ""): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"${extra} fill="none" stroke="${stroke}" stroke-width="${width}" stroke-opacity="${opacity}">${paths.join("")}</svg>`;
}
