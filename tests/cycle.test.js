import { describe, expect, it } from 'vitest';
import { cycleState } from '../src/steps/cycle.js';
import relay from '../src/scenes/relay.js';

const CYCLE = relay.cycle;

describe('cycleState', () => {
  it('con movimiento reducido queda quieto y todo encendido', () => {
    const state = cycleState(5, CYCLE, true);
    expect(state).toEqual({
      step: -1, rest: true, phase: 'rest', travel: 0, direction: 1,
      comet: 0, ring: 0, ringAngle: 0, nodeGain: 1,
    });
  });

  it('recorre los 4 pasos, ida y vuelta y reposo, y vuelve a empezar', () => {
    expect(cycleState(0, CYCLE, false)).toMatchObject({ step: 0, rest: false, phase: 'out', travel: 0, comet: 0 });
    const out = cycleState(0.4, CYCLE, false);
    expect(out.travel).toBeGreaterThan(0);
    expect(out.comet).toBeGreaterThan(0);
    const atNode = cycleState(1.5, CYCLE, false);
    expect(atNode).toMatchObject({ step: 0, rest: false, phase: 'back', travel: 1, direction: -1 });
    expect(atNode.nodeGain).toBe(1);
    expect(atNode.ring).toBe(1);
    expect(cycleState(3.2, CYCLE, false).step).toBe(1);
    expect(cycleState(9.2, CYCLE, false).step).toBe(3);
    const rest = cycleState(12, CYCLE, false);
    expect(rest).toMatchObject({ step: -1, rest: true, comet: 0, ring: 0 });
    expect(rest.nodeGain).toBe(0);
    expect(cycleState(13, CYCLE, false).nodeGain).toBeCloseTo(1, 5);
    expect(cycleState(14, CYCLE, false)).toMatchObject({ step: 0, rest: false, phase: 'out' });
    expect(cycleState(3.1, CYCLE, false)).toMatchObject({ step: 1, rest: false });
  });

  it('usa la longitud de ids, no un número fijo de pasos', () => {
    const short = { ids: ['a', 'b'], stepDuration: 3, restDuration: 2 };
    expect(cycleState(2.9, short, false).step).toBe(0);
    expect(cycleState(3.1, short, false).step).toBe(1);
    expect(cycleState(6, short, false)).toMatchObject({ step: -1, rest: true });
  });
});
