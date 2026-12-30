import { describe, expect, it } from 'vitest';
import rules, { pose } from '../src/scenes/rules.js';
import { createRng, writeArc } from '../src/scenes/shapes.js';
import { hexToRgb } from '../src/engine/palette.js';
import { contrastRatio, limitColor, maxSkyLum, CONTRAST } from '../src/engine/legibility.js';

const CASES = [
  [5000, 3],
  [14000, 7],
];

describe('figura del candado', () => {
  it('total exacto, determinista y sin NaN', () => {
    for (const [count, seed] of CASES) {
      const points = pose(count, seed);
      expect(points).toHaveLength(count * 4);
      expect(Array.from(points)).toEqual(Array.from(pose(count, seed)));
      for (let i = 0; i < points.length; i += 4) {
        for (let k = 0; k < 4; k++) expect(Number.isFinite(points[i + k])).toBe(true);
        expect(points[i + 3]).toBeGreaterThanOrEqual(0);
        expect(points[i + 3]).toBeLessThanOrEqual(1);
      }
    }
  });

  it('la estructura cabe en ±0,85×±0,68 y el halo solo sobresale un poco', () => {
    for (const [count, seed] of CASES) {
      const points = pose(count, seed);
      for (let i = 0; i < points.length; i += 4) {
        const x = points[i];
        const y = points[i + 1];
        const tone = points[i + 3];
        if (tone > 0.11) {
          expect(Math.abs(x)).toBeLessThanOrEqual(0.85 + 1e-4);
          expect(Math.abs(y)).toBeLessThanOrEqual(0.68 + 1e-4);
        }
        expect(Math.abs(x)).toBeLessThanOrEqual(0.96);
        expect(Math.abs(y)).toBeLessThanOrEqual(0.73);
      }
    }
  });

  it('writeArc de 0 a PI con radio 1 y sin jitter deja y >= 0', () => {
    const out = new Float32Array(200 * 4);
    const rng = createRng(11);
    writeArc(out, 0, 200, [0, 0, 0], [1, 0, 0], [0, 1, 0], 0, Math.PI, 0, [0.5, 0.5], rng);
    for (let i = 0; i < out.length; i += 4) expect(out[i + 1]).toBeGreaterThanOrEqual(0);
  });
});

describe('cielo y contraste de rules', () => {
  const INK = hexToRgb('#f2efe9');
  const MUTED = hexToRgb('#d6d2cb');
  const ACCENT = hexToRgb(rules.sky.accent);
  const maxLum = maxSkyLum([INK, MUTED, ACCENT], Boolean(rules.cycle));

  /** Color del degradado del cielo (sin nubes ni sol) en un punto (u, v). */
  function skyColor(u, v) {
    const top = hexToRgb(rules.sky.top);
    const mid = hexToRgb(rules.sky.mid);
    const bottom = hexToRgb(rules.sky.bottom);
    const s = (a, b, x) => {
      const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
      return t * t * (3 - 2 * t);
    };
    const upper = mid.map((c, i) => c + (top[i] - c) * s(0.45, 1, v));
    return bottom.map((c, i) => c + (upper[i] - c) * s(-0.05, 0.55, v));
  }

  it('el límite del cielo deja leer el texto y el acento', () => {
    for (let v = 0; v <= 1.001; v += 0.02) {
      for (let u = 0; u <= 1.001; u += 0.02) {
        const bg = limitColor(skyColor(u, v), maxLum);
        for (const fg of [INK, MUTED, ACCENT]) {
          expect(contrastRatio(bg, fg)).toBeGreaterThanOrEqual(CONTRAST);
        }
      }
    }
  });
});
