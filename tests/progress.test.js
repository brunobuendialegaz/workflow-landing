import { describe, expect, it } from 'vitest';
import { HOLD, computeProgress } from '../src/scroll/progress.js';

/** @param {number} scrollY @param {number} viewHeight @param {import('../src/scroll/progress.js').Section[]} sections */
function pos(scrollY, viewHeight, sections) {
  const p = computeProgress(scrollY, viewHeight, sections);
  return p.poseA + (p.poseB - p.poseA) * p.mix;
}

describe('computeProgress', () => {
  it('exporta HOLD = 0.12', () => {
    expect(HOLD).toBe(0.12);
  });

  it('lista vacía devuelve ceros', () => {
    expect(computeProgress(300, 700, [])).toEqual({ scene: 0, poseA: 0, poseB: 0, mix: 0 });
  });

  it('inicio, final, rebote negativo y pasado el final', () => {
    const sections = [
      { top: 0, height: 800, poseCount: 1 },
      { top: 800, height: 800, poseCount: 1 },
    ];
    expect(computeProgress(0, 800, sections)).toEqual({ scene: 0, poseA: 0, poseB: 0, mix: 0 });
    expect(computeProgress(-40, 800, sections)).toEqual({ scene: 0, poseA: 0, poseB: 0, mix: 0 });
    expect(computeProgress(800, 800, sections)).toEqual({ scene: 1, poseA: 1, poseB: 1, mix: 0 });
    expect(computeProgress(5000, 800, sections)).toEqual({ scene: 1, poseA: 1, poseB: 1, mix: 0 });
  });

  it('una sola escena no cambia al hacer scroll', () => {
    const sections = [{ top: 0, height: 1500, poseCount: 1 }];
    for (const y of [0, 300, 900, 1400]) {
      expect(computeProgress(y, 700, sections)).toEqual({ scene: 0, poseA: 0, poseB: 0, mix: 0 });
    }
  });

  it('secciones de distinta altura', () => {
    const sections = [
      { top: 0, height: 1200, poseCount: 1 },
      { top: 1200, height: 400, poseCount: 1 },
    ];
    const viewHeight = 600;
    expect(computeProgress(599, viewHeight, sections)).toEqual({ scene: 0, poseA: 0, poseB: 0, mix: 0 });
    expect(computeProgress(600, viewHeight, sections)).toEqual({ scene: 0, poseA: 0, poseB: 0, mix: 0 });
    const mid = computeProgress(900, viewHeight, sections);
    expect(mid.poseA).toBe(0);
    expect(mid.poseB).toBe(1);
    expect(mid.mix).toBeGreaterThan(0);
    expect(mid.mix).toBeLessThan(1);
    expect(computeProgress(1200, viewHeight, sections)).toEqual({ scene: 1, poseA: 1, poseB: 1, mix: 0 });
  });

  it('sección más alta que la pantalla: la figura no se mueve hasta que se acaba', () => {
    const sections = [
      { top: 0, height: 1600, poseCount: 1 },
      { top: 1600, height: 600, poseCount: 1 },
    ];
    const viewHeight = 600;
    expect(computeProgress(0, viewHeight, sections)).toEqual({ scene: 0, poseA: 0, poseB: 0, mix: 0 });
    expect(computeProgress(999, viewHeight, sections)).toEqual({ scene: 0, poseA: 0, poseB: 0, mix: 0 });
    expect(computeProgress(1000, viewHeight, sections)).toEqual({ scene: 0, poseA: 0, poseB: 0, mix: 0 });
    const moving = computeProgress(1120, viewHeight, sections);
    expect(moving.poseA).toBe(0);
    expect(moving.poseB).toBe(1);
    expect(moving.mix).toBeGreaterThan(0);
  });

  it('última escena con scrollY 56 px antes de su top: la mezcla ya es 1', () => {
    const sections = [
      { top: 0, height: 700, poseCount: 1 },
      { top: 700, height: 700, poseCount: 1 },
    ];
    const p = computeProgress(700 - 56, 700, sections);
    expect(p.poseA).toBe(0);
    expect(p.poseB).toBe(1);
    expect(p.mix).toBe(1);
  });

  it('barras del móvil escondidas: al fondo de la página la mezcla llega a 1', () => {
    const sections = [
      { top: 0, height: 700, poseCount: 1 },
      { top: 700, height: 700, poseCount: 1 },
    ];
    // Con 850 px visibles, el navegador no deja pasar de 1400 - 850.
    expect(pos(550, 850, sections)).toBe(1);
  });

  it('varias poses en escena intermedia y última con height = 2 * viewHeight', () => {
    const viewHeight = 500;
    const sections = [
      { top: 0, height: 1000, poseCount: 1 },
      { top: 1000, height: 1000, poseCount: 3 },
      { top: 2000, height: 1000, poseCount: 2 },
    ];
    expect(computeProgress(0, viewHeight, sections)).toEqual({ scene: 0, poseA: 0, poseB: 0, mix: 0 });
    expect(computeProgress(500, viewHeight, sections)).toEqual({ scene: 0, poseA: 0, poseB: 0, mix: 0 });
    const first = computeProgress(600, viewHeight, sections);
    expect([first.poseA, first.poseB]).toEqual([0, 1]);

    expect(computeProgress(1000, viewHeight, sections)).toEqual({ scene: 1, poseA: 1, poseB: 1, mix: 0 });
    const second = computeProgress(1100, viewHeight, sections);
    expect([second.poseA, second.poseB]).toEqual([1, 2]);
    expect(second.scene).toBe(1);
    expect(computeProgress(1250, viewHeight, sections)).toEqual({ scene: 1, poseA: 2, poseB: 2, mix: 0 });
    const third = computeProgress(1300, viewHeight, sections);
    expect([third.poseA, third.poseB]).toEqual([2, 3]);

    expect(computeProgress(1500, viewHeight, sections)).toEqual({ scene: 1, poseA: 3, poseB: 3, mix: 0 });
    const between = computeProgress(1600, viewHeight, sections);
    expect([between.poseA, between.poseB]).toEqual([3, 4]);
    expect(computeProgress(2000, viewHeight, sections)).toEqual({ scene: 2, poseA: 4, poseB: 4, mix: 0 });
    const last = computeProgress(2100, viewHeight, sections);
    expect([last.poseA, last.poseB]).toEqual([4, 5]);
    expect(last.scene).toBe(2);
    expect(computeProgress(2500, viewHeight, sections)).toEqual({ scene: 2, poseA: 5, poseB: 5, mix: 0 });
  });

  it('viewHeight mayor que height no divide por cero', () => {
    const sections = [{ top: 0, height: 300, poseCount: 2 }];
    const atTop = computeProgress(0, 800, sections);
    expect(Number.isFinite(atTop.mix)).toBe(true);
    expect(atTop).toEqual({ scene: 0, poseA: 1, poseB: 1, mix: 0 });
    expect(computeProgress(-10, 800, sections)).toEqual({ scene: 0, poseA: 0, poseB: 0, mix: 0 });
  });

  it('recorrer el scroll en pasos pequeños es monótono, sin saltos y reversible', () => {
    const viewHeight = 500;
    const sections = [
      { top: 0, height: 1000, poseCount: 1 },
      { top: 1000, height: 1000, poseCount: 3 },
      { top: 2000, height: 1000, poseCount: 2 },
    ];
    const maxScroll = 2500;
    const step = 4;
    /** @type {number[]} */
    const down = [];
    for (let y = 0; y <= maxScroll; y += step) {
      const value = pos(y, viewHeight, sections);
      expect(Number.isFinite(value)).toBe(true);
      if (down.length > 0) {
        const delta = value - down[down.length - 1];
        expect(delta).toBeGreaterThanOrEqual(0);
        expect(delta).toBeLessThan(0.04);
      }
      down.push(value);
    }
    expect(down[0]).toBe(0);
    expect(down[down.length - 1]).toBe(5);

    /** @type {number[]} */
    const up = [];
    for (let y = maxScroll; y >= 0; y -= step) {
      const value = pos(y, viewHeight, sections);
      if (up.length > 0) {
        const delta = value - up[up.length - 1];
        expect(delta).toBeLessThanOrEqual(0);
      }
      up.push(value);
    }
    for (let i = 0; i < down.length; i++) {
      expect(up[up.length - 1 - i]).toBeCloseTo(down[i], 10);
    }
  });
});
