import { describe, expect, it } from 'vitest';
import { cycleState, cloudTransition } from '../src/steps/cycle.js';

const FIX = {
  ids: ['planner', 'critic', 'writer', 'reviewer'],
  gatherDuration: 2.4,
  mergeDuration: 1.5,
  stepDurations: [2.25, 2.25, 2.25, 2.25],
  splitDuration: 2.1,
};

describe('cycleState', () => {
  it('con movimiento reducido queda quieto con la forma fija', () => {
    expect(cycleState(5, FIX, true)).toEqual({
      step: -1, rest: true, hintStep: 0, phase: 'gather', merge: 0, solo: 0,
      shapeA: 0, shapeB: 0, shapeMix: 1, activeCorner: -1, activeGain: 0, reduced: true,
    });
  });

  it('la vuelta dura 15,0 s exactos y cierra igual que empieza', () => {
    const start = cycleState(0, FIX, false);
    expect(start.phase).toBe('gather');
    expect(cycleState(15, FIX, false)).toEqual(start);
    expect(cycleState(-3, FIX, false)).toEqual(cycleState(12, FIX, false));
  });

  it('recorre gather, merge, step y split con sus pasos y pistas', () => {
    for (let i = 0; i < 4; i++) {
      const g = cycleState(i * 0.6 + 0.3, FIX, false);
      expect(g).toMatchObject({ phase: 'gather', step: i, hintStep: i, rest: false, activeCorner: i });
      expect(g.activeGain).toBeGreaterThan(0.99);
      const s = cycleState(3.9 + i * 2.25 + 0.4, FIX, false);
      expect(s).toMatchObject({ phase: 'step', step: i, hintStep: i, rest: false, activeCorner: -1 });
      expect(s).toMatchObject({ shapeA: Math.max(0, i - 1), shapeB: i });
    }
    const merge = cycleState(2.5, FIX, false);
    expect(merge).toMatchObject({ phase: 'merge', step: -1, rest: true, hintStep: 0, solo: 0 });
    expect(merge.merge).toBeGreaterThan(0);
    expect(merge.merge).toBeLessThan(0.1);
    expect(cycleState(3.6, FIX, false).merge).toBe(1);
    expect(cycleState(3.8, FIX, false).merge).toBe(1);
    expect(cycleState(3.91, FIX, false)).toMatchObject({ phase: 'step', step: 0, shapeMix: 1 });
    expect(cycleState(3.91, FIX, false).solo).toBeLessThan(0.01);
    expect(cycleState(4.5, FIX, false).solo).toBe(1);
    expect(cycleState(6.16, FIX, false)).toMatchObject({ step: 1, shapeA: 0, shapeB: 1 });
    expect(cycleState(6.16, FIX, false).shapeMix).toBeLessThan(0.05);
    expect(cycleState(6.65, FIX, false).shapeMix).toBe(1);
    const split = cycleState(12.9 + 0.7, FIX, false);
    expect(split).toMatchObject({ phase: 'split', step: -1, rest: true, hintStep: 3 });
    expect(split).toMatchObject({ shapeA: 3, shapeB: 3, shapeMix: 1 });
    expect(split.merge).toBeLessThan(1);
    expect(split.solo).toBeLessThan(1);
    expect(cycleState(14.99, FIX, false).merge).toBeLessThan(0.01);
    expect(cycleState(14.99, FIX, false).solo).toBe(0);
  });

  it('sanea duraciones extremas sin NaN ni saltos', () => {
    const configs = [
      { ...FIX, stepDurations: [0.2, 0.2, 5, 0.1] },
      { ids: ['a', 'b', 'c', 'd'], gatherDuration: 0, mergeDuration: 0, stepDurations: [0, 0, 0, 0], splitDuration: 0 },
    ];
    for (const config of configs) {
      const total = Math.max(0.05, config.gatherDuration)
        + Math.max(0.05, config.mergeDuration)
        + config.stepDurations.reduce((a, d) => a + Math.max(0.05, Number(d) || 0.05), 0)
        + Math.max(0.05, config.splitDuration);
      let prevSolo = 0, prevMix = 1, prevKey = '';
      for (let k = 0; k <= 4000; k++) {
        const state = cycleState((k / 4000) * total, config, false);
        for (const value of Object.values(state)) {
          if (typeof value === 'number') expect(Number.isFinite(value)).toBe(true);
        }
        expect(state.solo).toBeGreaterThanOrEqual(0);
        expect(state.solo).toBeLessThanOrEqual(1);
        expect(state.merge).toBeGreaterThanOrEqual(0);
        expect(state.merge).toBeLessThanOrEqual(1);
        expect(state.shapeMix).toBeGreaterThanOrEqual(0);
        expect(state.shapeMix).toBeLessThanOrEqual(1);
        expect(Math.abs(state.solo - prevSolo)).toBeLessThan(0.35);
        const key = `${state.phase}:${state.step}`;
        if (key === prevKey) expect(Math.abs(state.shapeMix - prevMix)).toBeLessThan(0.35);
        prevSolo = state.solo;
        prevMix = state.shapeMix;
        prevKey = key;
      }
    }
  });
});

describe('cloudTransition', () => {
  const base = { fromHas: false, toHas: false, busy: false, progress: 0, assembly: 1, motion: 1, ready: true, startAlpha: 0 };

  it('sin nubes en ningún lado deja la nube de partículas', () => {
    expect(cloudTransition(base)).toEqual({
      formsAlpha: 0, sunBoost: 0, absorb: [0, 0], showCloud: true,
    });
  });

  it('asentada en mediodía asienta nubes y esconde las partículas', () => {
    const settled = cloudTransition({ ...base, toHas: true });
    expect(settled).toMatchObject({ formsAlpha: 1, absorb: [0, 1], showCloud: false });
    expect(settled.sunBoost).toBeLessThan(1e-4);
    const mid = cloudTransition({ ...base, toHas: true, assembly: 0.7 });
    expect(mid.formsAlpha).toBeGreaterThan(0);
    expect(mid.formsAlpha).toBeLessThan(1);
    expect(mid.showCloud).toBe(true);
    expect(mid.formsAlpha).toBeLessThan(cloudTransition({ ...base, toHas: true, assembly: 0.95 }).formsAlpha);
    expect(cloudTransition({ ...base, toHas: true, assembly: 0.45 }).sunBoost).toBeGreaterThan(0.7);
  });

  it('con poco movimiento en mediodía pinta las nubes y no el sol boost', () => {
    expect(cloudTransition({ ...base, toHas: true, motion: 0, assembly: 0 })).toEqual({
      formsAlpha: 1, sunBoost: 0, absorb: [0, 1], showCloud: false,
    });
  });

  it('entrando aparece al final del viaje y sale desde la última alpha', () => {
    const enter = cloudTransition({ ...base, toHas: true, busy: true, progress: 0.8 });
    expect(enter.formsAlpha).toBeGreaterThan(0);
    expect(enter.formsAlpha).toBeLessThan(1);
    expect(enter.showCloud).toBe(true);
    expect(enter.absorb).toEqual([0, 1]);
    expect(cloudTransition({ ...base, toHas: true, busy: true, progress: 0.5 }).formsAlpha).toBe(0);
    expect(cloudTransition({ ...base, toHas: true, busy: true, progress: 0.72 }).sunBoost).toBeCloseTo(0.85, 5);

    const exit = cloudTransition({ ...base, fromHas: true, busy: true, progress: 0.1, startAlpha: 0.8 });
    expect(exit.formsAlpha).toBeGreaterThan(0);
    expect(exit.formsAlpha).toBeLessThan(0.8);
    expect(exit.absorb).toEqual([1, 0]);
    expect(exit.showCloud).toBe(true);
    expect(cloudTransition({ ...base, fromHas: true, busy: true, progress: 0.18, startAlpha: 1 }).sunBoost).toBeCloseTo(0.65, 5);
    expect(cloudTransition({ ...base, fromHas: true, busy: true, progress: 0.42, startAlpha: 1 }).formsAlpha).toBe(0);
  });

  it('sin mapas listos no enseña las nubes', () => {
    expect(cloudTransition({ ...base, toHas: true, ready: false }).formsAlpha).toBe(0);
    expect(cloudTransition({ ...base, toHas: true, busy: true, progress: 1, ready: false }).formsAlpha).toBe(0);
  });
});
