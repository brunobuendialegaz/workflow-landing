import { describe, expect, it } from 'vitest';
import { FRONTS, frontWeights } from '../src/engine/fronts.js';
import { mixPalette, toPalette } from '../src/engine/palette.js';
import { scenes } from '../src/scenes/index.js';

/** @param {string} front */
const sky = (front) => ({
  front,
  top: '#000000', mid: '#000000', bottom: '#000000', accent: '#000000',
  glow: ['#000000', '#000000', '#000000'],
  sun: { x: 0, power: 0, color: '#000000' },
  clouds: 0, stars: 0,
  cloudShape: { scale: [1, 1], cover: 0.5, soft: 0.1, tilt: 0, speed: 0 },
});

describe('primeros planos', () => {
  it('mantiene el orden de referencia', () => {
    expect(FRONTS).toEqual(['dew', 'dust', 'seeds', 'flare', 'birds', 'fireflies']);
  });

  it('da un 1 en su posición y 0 en el resto', () => {
    for (let i = 0; i < FRONTS.length; i++) {
      const weights = frontWeights(FRONTS[i]);
      expect(weights).toHaveLength(FRONTS.length);
      expect(weights.reduce((a, b) => a + b, 0)).toBe(1);
      expect(weights[i]).toBe(1);
      weights.forEach((w, j) => { if (j !== i) expect(w).toBe(0); });
    }
  });

  it('falla si falta o es desconocido', () => {
    expect(() => frontWeights('nubes')).toThrow();
    expect(() => frontWeights(undefined)).toThrow();
    expect(() => frontWeights('')).toThrow();
  });

  it('a mitad de mezcla los pesos suman 1', () => {
    const mid = mixPalette(toPalette(sky('dew')), toPalette(sky('dust')), 0.5);
    expect(mid.front.reduce((a, b) => a + b, 0)).toBeCloseTo(1);
    expect(mid.front[0]).toBeCloseTo(0.5);
    expect(mid.front[1]).toBeCloseTo(0.5);
    expect(mid.front[2]).toBeCloseTo(0);
  });

  it('cada escena tiene un primer plano válido y distinto', () => {
    const fronts = scenes.map((s) => s.sky.front);
    for (const front of fronts) {
      expect(FRONTS).toContain(front);
      expect(() => frontWeights(front)).not.toThrow();
    }
    expect(new Set(fronts).size).toBe(fronts.length);
  });
});
