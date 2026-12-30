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
      progress: 0,
      mix: 0,
      skyMix: 0,
      seed: 0,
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

  it('el texto se va al empezar y vuelve al final en la escena destino', () => {
    const stepper = createStepper(2, 0);
    stepper.step(1);
    expect(stepper.snapshot().textOpacity).toBe(1);

    stepper.advance(TIMING.textOut + 0.01);
    let snap = stepper.snapshot();
    expect(snap.textOpacity).toBe(0);
    expect(snap.textScene).toBe(0);

    stepper.advance(DERIVED.textInStart - TIMING.textOut - 0.01 + TIMING.textIn / 3);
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

  it('la figura y el cielo avanzan sin retroceder', () => {
    const stepper = createStepper(2, 0);
    stepper.step(1);
    let prev = { progress: 0, mix: 0, skyMix: 0 };
    let sawMiddle = false;
    for (let i = 0; i < DERIVED.total * 100 + 5; i++) {
      stepper.advance(0.01);
      const snap = stepper.snapshot();
      if (!snap.busy) break;
      expect(snap.progress).toBeGreaterThanOrEqual(prev.progress);
      expect(snap.mix).toBeGreaterThanOrEqual(prev.mix);
      expect(snap.skyMix).toBeGreaterThanOrEqual(prev.skyMix);
      if (snap.progress > 0 && snap.progress < 1) sawMiddle = true;
      prev = snap;
    }
    expect(sawMiddle).toBe(true);
    expect(prev.progress).toBeCloseTo(1, 5);
    expect(prev.skyMix).toBeCloseTo(1, 5);
    expect(stepper.snapshot().busy).toBe(false);
  });

  it('cada paso cambia la semilla del dibujo', () => {
    const stepper = createStepper(2, 0);
    stepper.step(1);
    const first = stepper.snapshot().seed;
    stepper.advance(10);
    stepper.step(-1);
    expect(stepper.snapshot().seed).not.toBe(first);
  });

  it('jumpTo corta la transición y respeta límites', () => {
    const stepper = createStepper(3, 0);
    stepper.step(1);
    stepper.advance(0.5);
    stepper.jumpTo(2);
    expect(stepper.snapshot()).toEqual({
      from: 2,
      to: 2,
      progress: 0,
      mix: 0,
      skyMix: 0,
      seed: 1,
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
});

describe('mixPalette', () => {
  const a = toPalette({
    front: 'dew',
    top: '#000000', mid: '#000000', bottom: '#000000', accent: '#000000',
    glow: ['#000000', '#000000', '#000000'],
    sun: { x: 0, power: 0, color: '#000000' }, clouds: 0, stars: 0, cloudShape: { scale: [1, 1], cover: 0.5, soft: 0.1, tilt: 0, speed: 0 },
  });
  const b = toPalette({
    front: 'dust',
    top: '#ffffff', mid: '#808080', bottom: '#808080', accent: '#ffffff',
    glow: ['#ffffff', '#ffffff', '#ffffff'],
    sun: { x: 1, power: 1, color: '#ffffff' }, clouds: 1, stars: 1, cloudShape: { scale: [1, 1], cover: 0.5, soft: 0.1, tilt: 0, speed: 0 },
  });

  it('en los extremos devuelve la paleta original', () => {
    expect(mixPalette(a, b, 0)).toBe(a);
    expect(mixPalette(a, b, -1)).toBe(a);
    expect(mixPalette(a, b, 1)).toBe(b);
    expect(mixPalette(a, b, 2)).toBe(b);
  });

  it('interpola colores, glow, sol, nubes y estrellas', () => {
    const mid = mixPalette(a, b, 0.5);
    expect(mid.top[0]).toBeCloseTo(0.5);
    expect(mid.mid[0]).toBeCloseTo(0.5 * (128 / 255));
    expect(mid.bottom[0]).toBeCloseTo(0.5 * (128 / 255));
    expect(mid.accent[0]).toBeCloseTo(0.5);
    expect(mid.glow[2][0]).toBeCloseTo(0.5);
    expect(mid.sunX).toBeCloseTo(0.5);
    expect(mid.sunPower).toBeCloseTo(0.5);
    expect(mid.sunColor[0]).toBeCloseTo(0.5);
    expect(mid.clouds).toBeCloseTo(0.5);
    expect(mid.stars).toBeCloseTo(0.5);
  });

  it('toPalette convierte todos los datos del cielo', () => {
    expect(a.clouds).toBe(0);
    expect(b.clouds).toBe(1);
    expect(b.sunX).toBe(1);
    expect(b.stars).toBe(1);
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
