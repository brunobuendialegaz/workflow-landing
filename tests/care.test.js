import { describe, expect, it } from 'vitest';
import care, { pose, starGap, clipLine } from '../src/scenes/care.js';
import { STARS, LINES } from '../src/scenes/care-stars.js';
import { hexToRgb } from '../src/engine/palette.js';
import { contrastRatio, limitColor, maxSkyLum, CONTRAST } from '../src/engine/legibility.js';

const CASES = [
  [5000, 3],
  [14000, 7],
];

describe('figura de la constelación', () => {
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

  // Solo lo que cualquier constelación debe cumplir: quien aprende puede redibujarla.
  it('las estrellas no se repiten y las líneas unen estrellas que existen', () => {
    const ids = new Set(STARS.map((star) => star.id));
    expect(ids.size).toBe(STARS.length);
    for (const line of LINES) {
      expect(ids.has(line.from)).toBe(true);
      expect(ids.has(line.to)).toBe(true);
    }
  });

  it('las líneas dejan hueco antes de tocar las estrellas', () => {
    const byId = new Map(STARS.map((star) => [star.id, star]));
    for (const line of LINES) {
      const from = byId.get(line.from);
      const to = byId.get(line.to);
      if (!from || !to) throw new Error('Línea con estrella inexistente');
      const span = clipLine(from, to);
      if (!span) continue;
      const startDist = Math.hypot(span.start[0] - from.x, span.start[1] - from.y, span.start[2] - from.z);
      const endDist = Math.hypot(span.end[0] - to.x, span.end[1] - to.y, span.end[2] - to.z);
      expect(startDist).toBeCloseTo(starGap(from), 6);
      expect(endDist).toBeCloseTo(starGap(to), 6);
      expect(span.length).toBeGreaterThan(0);
    }
  });

  it('omite líneas entre estrellas demasiado juntas sin romper el total', () => {
    const close = [
      { id: 'approval', x: 0, y: 0, z: 0, radius: 0.105, tone: 1 },
      { id: 'a', x: 0.1, y: 0, z: 0, radius: 0.06, tone: 0.85 },
      { id: 'b', x: 0.12, y: 0, z: 0, radius: 0.06, tone: 0.85 },
    ];
    expect(clipLine(close[1], close[2])).toBeNull();
    const points = pose(1200, 9, close, [
      { from: 'approval', to: 'a', tone: 0.2 },
      { from: 'a', to: 'b', tone: 0.3 },
    ]);
    expect(points).toHaveLength(1200 * 4);
    for (let i = 0; i < points.length; i++) expect(Number.isFinite(points[i])).toBe(true);
  });

  it('lanza un error claro si una línea nombra un id inexistente', () => {
    expect(() =>
      pose(100, 1, STARS, [{ from: 'approval', to: 'fantasma', tone: 0.2 }])
    ).toThrow(/fantasma/);
    expect(() =>
      pose(100, 1, STARS, [{ from: 'fantasma', to: 'approval', tone: 0.2 }])
    ).toThrow(/fantasma/);
  });

  it('no tiene ciclo ni nubes de mediodía', () => {
    expect(care.id).toBe('care');
    expect(care.cycle).toBeUndefined();
    expect(care.cloudForms).toBeUndefined();
    expect(care.sky.sparkle).toBeUndefined();
    expect(care.sky.stars).toBe(1);
  });
});

describe('cielo y contraste de care', () => {
  const INK = hexToRgb('#f2efe9');
  const MUTED = hexToRgb('#d6d2cb');
  const ACCENT = hexToRgb(care.sky.accent);
  const maxLum = maxSkyLum([INK, MUTED, ACCENT], Boolean(care.cycle));

  /** Color del degradado del cielo (sin nubes ni sol) en un punto (u, v). */
  function skyColor(u, v) {
    const top = hexToRgb(care.sky.top);
    const mid = hexToRgb(care.sky.mid);
    const bottom = hexToRgb(care.sky.bottom);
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
