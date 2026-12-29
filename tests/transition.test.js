import { describe, expect, it } from 'vitest';
import { DERIVED, TIMING, createStepper } from '../src/steps/transition.js';
import { createWheelGate } from '../src/steps/wheel.js';
import { mixPalette, toPalette } from '../src/engine/palette.js';

describe('createStepper', () => {
  it('en reposo devuelve el estado inicial', () => {
    const stepper = createStepper(2, 0);
    expect(stepper.snapshot()).toEqual({
      from: 0,
      to: 0,
      dir: 1,
      mix: 0,
      skyMix: 0,
      spread: 0,
      turn: 0,
      textScene: 0,
      textOpacity: 1,
      busy: false,
    });
  });

  it('ignora límites y gestos mientras está ocupado', () => {
    const stepper = createStepper(2, 0);
    expect(stepper.step(-1)).toBe(false);
    expect(stepper.goTo(0)).toBe(false);
    expect(stepper.goTo(-1)).toBe(false);
    expect(stepper.goTo(2)).toBe(false);
    expect(stepper.snapshot().busy).toBe(false);

    expect(stepper.step(1)).toBe(true);
    expect(stepper.snapshot().busy).toBe(true);
    expect(stepper.step(1)).toBe(false);
    expect(stepper.step(-1)).toBe(false);
    expect(stepper.goTo(0)).toBe(false);

    stepper.advance(10);
    expect(stepper.snapshot().busy).toBe(false);
    expect(stepper.snapshot().to).toBe(1);
    expect(stepper.step(1)).toBe(false);
    expect(stepper.goTo(1)).toBe(false);
  });

  it('texto fuera antes del pico y aparece al final en la escena destino', () => {
    const stepper = createStepper(2, 0);
    stepper.step(1);
    expect(stepper.snapshot().textOpacity).toBe(1);

    const first = TIMING.textOut + 0.01;
    stepper.advance(first);
    let snap = stepper.snapshot();
    expect(snap.spread).toBeGreaterThan(0);
    expect(snap.textOpacity).toBe(0);
    expect(snap.textScene).toBe(0);

    stepper.advance(DERIVED.peak - first);
    snap = stepper.snapshot();
    expect(snap.spread).toBeCloseTo(1, 5);
    expect(snap.textOpacity).toBe(0);
    expect(snap.textScene).toBe(0);

    stepper.advance(DERIVED.textInStart - DERIVED.peak + 1e-6);
    snap = stepper.snapshot();
    expect(snap.textScene).toBe(1);
    expect(snap.textOpacity).toBeCloseTo(0, 5);

    stepper.advance(TIMING.textIn / 3);
    snap = stepper.snapshot();
    expect(snap.textScene).toBe(1);
    expect(snap.textOpacity).toBeGreaterThan(0);
    expect(snap.textOpacity).toBeLessThan(1);

    stepper.advance(10);
    snap = stepper.snapshot();
    expect(snap.busy).toBe(false);
    expect(snap.textScene).toBe(1);
    expect(snap.textOpacity).toBe(1);
  });

  it('turn solo crece y spread vuelve a 0 en los extremos', () => {
    const stepper = createStepper(2, 0);
    stepper.step(1);
    expect(stepper.snapshot().spread).toBe(0);
    let prevTurn = -1;
    let maxSpread = 0;
    let sawMidMix = false;
    for (let i = 0; i < DERIVED.total * 100 + 5; i++) {
      stepper.advance(0.01);
      const snap = stepper.snapshot();
      if (!snap.busy) break;
      expect(snap.turn).toBeGreaterThanOrEqual(prevTurn);
      prevTurn = snap.turn;
      maxSpread = Math.max(maxSpread, snap.spread);
      if (snap.mix > 0 && snap.mix < 1) sawMidMix = true;
    }
    expect(maxSpread).toBeGreaterThan(0.9);
    expect(sawMidMix).toBe(true);
    const rest = stepper.snapshot();
    expect(rest.spread).toBe(0);
    expect(rest.mix).toBe(0);
    expect(rest.turn).toBe(0);
    expect(rest.busy).toBe(false);
  });

  it('dir es 1 al avanzar y -1 al retroceder', () => {
    const stepper = createStepper(2, 0);
    stepper.step(1);
    expect(stepper.snapshot().dir).toBe(1);
    stepper.advance(10);
    expect(stepper.step(-1)).toBe(true);
    expect(stepper.snapshot().dir).toBe(-1);
    stepper.advance(10);

    const jump = createStepper(3, 0);
    expect(jump.goTo(2)).toBe(true);
    expect(jump.snapshot().dir).toBe(1);
    jump.jumpTo(0);
    expect(jump.step(-1)).toBe(false);
    expect(jump.step(1)).toBe(true);
  });

  it('jumpTo corta la transición y respeta límites', () => {
    const stepper = createStepper(3, 0);
    stepper.step(1);
    stepper.advance(0.5);
    stepper.jumpTo(2);
    expect(stepper.snapshot()).toEqual({
      from: 2,
      to: 2,
      dir: 1,
      mix: 0,
      skyMix: 0,
      spread: 0,
      turn: 0,
      textScene: 2,
      textOpacity: 1,
      busy: false,
    });
    stepper.jumpTo(-5);
    expect(stepper.snapshot().to).toBe(0);
    stepper.jumpTo(99);
    expect(stepper.snapshot().to).toBe(2);
  });

  it('con una sola escena no hay pasos', () => {
    const stepper = createStepper(1, 0);
    expect(stepper.step(1)).toBe(false);
    expect(stepper.step(-1)).toBe(false);
    expect(stepper.goTo(0)).toBe(false);
    expect(stepper.snapshot().busy).toBe(false);
  });

  it('mix y skyMix se mueven en sus tramos', () => {
    const stepper = createStepper(2, 0);
    stepper.step(1);
    stepper.advance(DERIVED.outStart);
    expect(stepper.snapshot().skyMix).toBeCloseTo(0, 5);
    expect(stepper.snapshot().mix).toBe(0);
    stepper.advance(DERIVED.peak - DERIVED.outStart);
    expect(stepper.snapshot().mix).toBeGreaterThan(0);
    expect(stepper.snapshot().mix).toBeLessThan(1);
    expect(stepper.snapshot().skyMix).toBeGreaterThan(0);
    stepper.advance(DERIVED.settle - DERIVED.peak);
    expect(stepper.snapshot().skyMix).toBeCloseTo(1, 5);
    expect(stepper.snapshot().spread).toBeCloseTo(0, 5);
  });
});

describe('mixPalette', () => {
  const a = toPalette({
    top: '#000000',
    bottom: '#000000',
    accent: '#000000',
    glow: ['#000000', '#000000', '#000000'],
  });
  const b = toPalette({
    top: '#ffffff',
    bottom: '#808080',
    accent: '#ffffff',
    glow: ['#ffffff', '#ffffff', '#ffffff'],
    sparkle: 1,
  });

  it('en los extremos devuelve la paleta original', () => {
    expect(mixPalette(a, b, 0)).toBe(a);
    expect(mixPalette(a, b, -1)).toBe(a);
    expect(mixPalette(a, b, 1)).toBe(b);
    expect(mixPalette(a, b, 2)).toBe(b);
  });

  it('interpola colores, glow y sparkle', () => {
    const mid = mixPalette(a, b, 0.5);
    expect(mid.top[0]).toBeCloseTo(0.5);
    expect(mid.bottom[0]).toBeCloseTo(0.5 * (128 / 255));
    expect(mid.accent[0]).toBeCloseTo(0.5);
    expect(mid.glow[2][0]).toBeCloseTo(0.5);
    expect(mid.sparkle).toBeCloseTo(0.5);
  });

  it('toPalette usa sparkle 0 si la escena no lo define', () => {
    expect(a.sparkle).toBe(0);
    expect(b.sparkle).toBe(1);
  });
});

describe('createWheelGate', () => {
  it('una muesca suelta avanza y bloquea el resto', () => {
    const gate = createWheelGate();
    expect(gate.feed(100, 0, false)).toBe(1);
    expect(gate.feed(100, 16, false)).toBe(0);
  });

  it('cola de inercia de 2 s a 16 ms no da un segundo paso aunque acabe busy', () => {
    const gate = createWheelGate();
    expect(gate.feed(100, 0, false)).toBe(1);
    for (let t = 16; t <= 2000; t += 16) {
      const busy = t < 900;
      expect(gate.feed(80, t, busy)).toBe(0);
    }
  });

  it('un tirón aislado de 100 ms dentro de la cola tampoco avanza', () => {
    const gate = createWheelGate();
    expect(gate.feed(100, 0, false)).toBe(1);
    expect(gate.feed(100, 16, false)).toBe(0);
    expect(gate.feed(100, 116, false)).toBe(0);
    expect(gate.feed(100, 132, false)).toBe(0);
  });

  it('deltas de 2 px acumulados avanzan', () => {
    const gate = createWheelGate();
    for (let i = 0; i < 14; i++) {
      expect(gate.feed(2, i * 16, false)).toBe(0);
    }
    expect(gate.feed(2, 14 * 16, false)).toBe(1);
    expect(gate.feed(2, 15 * 16, false)).toBe(0);
  });

  it('muescas cada 150 ms avanzan de nuevo al acabar busy', () => {
    const gate = createWheelGate();
    expect(gate.feed(100, 0, false)).toBe(1);
    expect(gate.feed(100, 150, true)).toBe(0);
    expect(gate.feed(100, 300, true)).toBe(0);
    expect(gate.feed(100, 450, false)).toBe(1);
  });

  it('silencio de más de 200 ms limpia el acumulado', () => {
    const gate = createWheelGate();
    expect(gate.feed(20, 0, false)).toBe(0);
    expect(gate.feed(20, 300, false)).toBe(0);
    expect(gate.feed(10, 316, false)).toBe(1);
  });

  it('un cambio de sentido desbloquea y avanza al revés', () => {
    const gate = createWheelGate();
    expect(gate.feed(100, 0, false)).toBe(1);
    expect(gate.feed(-10, 16, false)).toBe(0);
    expect(gate.feed(-100, 32, false)).toBe(-1);
  });

  it('block marca bloqueado y actualiza el último tiempo', () => {
    const gate = createWheelGate();
    expect(gate.feed(2, 0, false)).toBe(0);
    gate.block(100, 100);
    expect(gate.feed(100, 116, false)).toBe(0);
    expect(gate.feed(100, 400, false)).toBe(1);
  });

  it('subir por el texto no hereda el sentido anterior: la inercia no cambia de escena', () => {
    const gate = createWheelGate();
    expect(gate.feed(100, 0, false)).toBe(1);
    gate.block(-20, 1000);
    gate.block(-20, 1016);
    expect(gate.feed(-40, 1032, false)).toBe(0);
  });
});
