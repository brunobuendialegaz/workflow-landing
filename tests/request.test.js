import { describe, expect, it } from 'vitest';
import { pose } from '../src/scenes/request.js';

const CASES = [
  [5000, 3],
  [14000, 7],
];

describe('figura del puente', () => {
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
});
