import { describe, expect, it } from 'vitest';
import rules, { pose } from '../src/scenes/rules.js';
import { createRng, writeArc } from '../src/scenes/shapes.js';
import { hexToRgb } from '../src/engine/palette.js';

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
  /** Color del cielo en un punto (0..1), como sky.frag.glsl. */
  function skyColor(u, v) {
    const top = hexToRgb(rules.sky.top);
    const bottom = hexToRgb(rules.sky.bottom);
    const accent = hexToRgb(rules.sky.accent);
    const s = (a, b, x) => {
      const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
      return t * t * (3 - 2 * t);
    };
    const t = s(0, 1, Math.pow(v, 0.85));
    const color = top.map((c, i) => bottom[i] + (c - bottom[i]) * t);
    const haze = Math.exp(-((u - 0.5) ** 2 + ((v - 0.06) * 2.2) ** 2) * 3.5) * 0.16;
    const mixed = color.map((c, i) => c + (accent[i] - c) * haze);
    const vig = s(0.35, 0.95, Math.hypot(u - 0.5, v - 0.5) * 1.25);
    return mixed.map((c) => c * (1 - vig * 0.1));
  }
  /** @param {number[]} a @param {number[]} b */
  function contrast(a, b) {
    const lum = (c) => {
      const l = c.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2];
    };
    const la = lum(a);
    const lb = lum(b);
    return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
  }

  it('el texto y el acento se leen en todo el cielo', () => {
    for (const fg of [hexToRgb('#d6d2cb'), hexToRgb(rules.sky.accent)]) {
      let worst = Infinity;
      for (let v = 0; v <= 1.001; v += 0.02) {
        for (let u = 0; u <= 1.001; u += 0.02) {
          worst = Math.min(worst, contrast(skyColor(u, v), fg));
        }
      }
      expect(worst).toBeGreaterThanOrEqual(4.5);
    }
  });
});
