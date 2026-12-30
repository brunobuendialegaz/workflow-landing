import { describe, expect, it } from 'vitest';
import { cycleState } from '../src/steps/cycle.js';
import relay, { STEP_DURATIONS, pose } from '../src/scenes/relay.js';
import { LOGOS } from '../src/scenes/relay-logos.js';
import { edt2d, maskToSdf } from '../src/engine/sdf.js';
import { hexToRgb } from '../src/engine/palette.js';
import { contrastRatio, limitColor, maxSkyLum, CONTRAST } from '../src/engine/legibility.js';

const CYCLE = relay.cycle;

describe('relay en nubes', () => {
  it('pose es una esfera solar compacta, determinista, sin NaN y barajada', () => {
    const a = pose(14000, 7);
    const b = pose(14000, 7);
    expect(a).toHaveLength(14000 * 4);
    expect(Array.from(a)).toEqual(Array.from(b));
    for (let i = 0; i < a.length; i += 4) {
      for (let k = 0; k < 4; k++) expect(Number.isFinite(a[i + k])).toBe(true);
      const r = Math.hypot(a[i], a[i + 1], a[i + 2]);
      expect(r).toBeLessThanOrEqual(0.22 + 1e-5);
      expect(a[i + 3]).toBeGreaterThanOrEqual(0.35);
      expect(a[i + 3]).toBeLessThanOrEqual(0.65);
    }
    const xs = [];
    for (let i = 0; i < 40; i += 4) xs.push(a[i]);
    expect(xs.some((v, i) => i > 0 && v > xs[i - 1])).toBe(true);
    expect(xs.some((v, i) => i > 0 && v < xs[i - 1])).toBe(true);
  });

  it('los logos son los cuatro trazos SVG no vacíos', () => {
    expect(Object.keys(LOGOS).sort()).toEqual(['antigravity', 'claude', 'claudecode', 'opencode']);
    for (const d of Object.values(LOGOS)) {
      expect(typeof d).toBe('string');
      expect(d.startsWith('M')).toBe(true);
      expect(d.length).toBeGreaterThan(20);
    }
  });

  it('SDF sintético: cuadrado hueco y círculo (dentro negativo, fuera positivo)', () => {
    const n = 64;
    const ring = new Uint8Array(n * n);
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const outer = x >= 16 && x < 48 && y >= 16 && y < 48;
        const hole = x >= 24 && x < 40 && y >= 24 && y < 40;
        ring[y * n + x] = outer && !hole ? 1 : 0;
      }
    }
    const sdf = maskToSdf(ring, n, 0.75);
    expect(sdf).toBeInstanceOf(Float32Array);
    expect(sdf).toHaveLength(n * n);
    expect(sdf[20 * n + 32]).toBeLessThan(-0.05);
    expect(sdf[32 * n + 32]).toBeGreaterThan(0.1);
    expect(sdf[2 * n + 2]).toBeGreaterThan(0.2);

    // Un píxel a medio cubrir queda justo en el contorno.
    const half = new Float32Array(n * n).fill(0);
    half.fill(1, 0, 32 * n);
    half.fill(0.5, 32 * n, 33 * n);
    expect(maskToSdf(half, n, 0.75)[32 * n + 10]).toBeCloseTo(0, 5);

    const circle = new Uint8Array(n * n);
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        circle[y * n + x] = Math.hypot(x - 32, y - 32) <= 20 ? 1 : 0;
      }
    }
    const csdf = maskToSdf(circle, n, 0.75);
    expect(csdf[32 * n + 32]).toBeLessThan(-0.4);
    expect(csdf[32 * n + 60]).toBeGreaterThan(0.2);

    const dot = new Uint8Array(25);
    dot[2 * 5 + 2] = 1;
    const dist = edt2d(dot, 5);
    expect(dist[2 * 5 + 2]).toBe(0);
    expect(dist[2 * 5 + 3]).toBe(1);
    expect(dist[4 * 5 + 2]).toBe(4);
    expect(dist[0]).toBe(8);
  });

  it('el ciclo, los pasos y las formas de las nubes cuadran', () => {
    expect(CYCLE.ids).toEqual(['planner', 'critic', 'writer', 'reviewer']);
    expect(STEP_DURATIONS).toHaveLength(4);
    const total = CYCLE.gatherDuration + CYCLE.mergeDuration
      + CYCLE.stepDurations.reduce((a, b) => a + b, 0) + CYCLE.splitDuration;
    // Sin fijar la cifra: el reto de la tarea consiste en cambiar las duraciones.
    expect(total).toBeGreaterThan(0);
    expect(cycleState(0, CYCLE, false)).toEqual(cycleState(total, CYCLE, false));
    expect(relay.cloudForms.shapes).toHaveLength(4);
    expect(relay.cloudForms.coordinator).toBeGreaterThanOrEqual(0);
    expect(relay.cloudForms.coordinator).toBeLessThan(4);
    for (const list of [relay.cloudForms.corners, relay.cloudForms.steps]) {
      expect(list).toHaveLength(4);
      for (const id of list) {
        expect(Number.isInteger(id)).toBe(true);
        expect(id).toBeGreaterThanOrEqual(0);
        expect(id).toBeLessThan(4);
      }
    }
    expect(relay.cloudForms.corners).toEqual([0, 1, 2, 0]);
    expect(relay.cloudForms.steps).toEqual([0, 1, 2, 0]);
  });
});

describe('cielo y encaje', () => {
  const INK = hexToRgb('#f2efe9');
  const MUTED = hexToRgb('#d6d2cb');
  const ACCENT = hexToRgb(relay.sky.accent);
  const maxLum = maxSkyLum([INK, MUTED, ACCENT], Boolean(relay.cycle));

  /** Color del degradado del cielo (sin nubes ni sol) en un punto (u, v). */
  function skyColor(u, v) {
    const top = hexToRgb(relay.sky.top);
    const mid = hexToRgb(relay.sky.mid);
    const bottom = hexToRgb(relay.sky.bottom);
    const s = (a, b, x) => {
      const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
      return t * t * (3 - 2 * t);
    };
    const upper = mid.map((c, i) => c + (top[i] - c) * s(0.45, 1, v));
    return bottom.map((c, i) => c + (upper[i] - c) * s(-0.05, 0.55, v));
  }

  it('el cielo de mediodía mantiene suave el sol y deja leer el texto', () => {
    expect(relay.sky.glow).toEqual(['#fff18a', '#c8f0ff', '#7ce2f5']);
    expect(relay.sky.sun.power).toBe(0.5);
    const topRelay = hexToRgb(relay.sky.top).reduce((a, b) => a + b, 0);
    const topSummary = hexToRgb('#193f75').reduce((a, b) => a + b, 0);
    expect(topRelay).toBeGreaterThan(topSummary);
    for (let v = 0; v <= 1.001; v += 0.02) {
      for (let u = 0; u <= 1.001; u += 0.02) {
        const bg = limitColor(skyColor(u, v), maxLum);
        for (const fg of [INK, MUTED, ACCENT]) {
          expect(contrastRatio(bg, fg)).toBeGreaterThanOrEqual(CONTRAST);
        }
        const card = bg.map((c, i) => c + (INK[i] - c) * 0.75);
        expect(contrastRatio(card, bg)).toBeGreaterThanOrEqual(CONTRAST);
      }
    }
  });
});
