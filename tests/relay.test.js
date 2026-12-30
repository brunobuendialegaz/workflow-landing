import { describe, expect, it } from 'vitest';
import { cycleState } from '../src/steps/cycle.js';
import relay, { figure, pose } from '../src/scenes/relay.js';
import { LOGOS } from '../src/scenes/relay-logos.js';
import { hexToRgb } from '../src/engine/palette.js';
import { contrastRatio, limitColor, maxSkyLum, CONTRAST } from '../src/engine/legibility.js';

const CYCLE = relay.cycle;
const BUFFER = new Float32Array(2048 * 4);

/** @param {Float32Array} points */
function pointsOf(points) {
  const out = [];
  for (let i = 0; i < points.length; i += 4) out.push([points[i], points[i + 1], points[i + 2], points[i + 3]]);
  return out;
}

describe('figura del Cisne', () => {
  it('ordena los 4 nodos en sentido horario y sin solapes ni estrellas dentro del anillo', () => {
    expect(CYCLE.ids).toEqual(figure.nodes.map((node) => node.id));
    expect(CYCLE.ids).toEqual(['planner', 'critic', 'writer', 'reviewer']);
    const logos = [{ center: figure.hub.center, radius: figure.hub.radius }, ...figure.nodes];
    for (let i = 0; i < logos.length; i++) {
      for (let j = i + 1; j < logos.length; j++) {
        const a = logos[i];
        const b = logos[j];
        const d = Math.hypot(a.center[0] - b.center[0], a.center[1] - b.center[1]);
        expect(d).toBeGreaterThan(a.radius + b.radius);
      }
    }
    const intermediate = { eta: [72, 64], gie: [39, 68], zet: [21, 81], del: [80, 29], iot: [87, 10] };
    for (const [rawX, rawY] of Object.values(intermediate)) {
      const x = (rawX - 49.5) * 0.0167;
      const y = (44.5 - rawY) * 0.0167;
      for (const node of figure.nodes) {
        expect(Math.hypot(x - node.center[0], y - node.center[1])).toBeGreaterThan(figure.ringRadius);
      }
    }
  });

  it('todas las rutas salen del centro y terminan en su nodo; sus tramos únicos son 9 hilos', () => {
    const links = new Set();
    for (const node of figure.nodes) {
      expect(node.route[0]).toEqual(figure.hub.center);
      expect(node.route[node.route.length - 1]).toEqual(node.center);
      for (let i = 0; i < node.route.length - 1; i++) {
        const a = node.route[i].join(',');
        const b = node.route[i + 1].join(',');
        links.add(a < b ? `${a}|${b}` : `${b}|${a}`);
      }
    }
    expect(links.size).toBe(9);
  });

  it('pose es determinista, sin NaN, con logos en z = 0 y tono 0.50–0.68', () => {
    const a = pose(14000, 7);
    const b = pose(14000, 7);
    expect(a).toHaveLength(14000 * 4);
    expect(Array.from(a)).toEqual(Array.from(b));
    const points = pointsOf(a);
    expect(points.every((p) => p.every(Number.isFinite))).toBe(true);
    const logoPoints = points.filter((p) => p[2] === 0 && p[3] >= 0.5 && p[3] < 0.68);
    expect(logoPoints.length).toBe(4270);
    for (const [x, y, , tone] of points) {
      expect(Math.abs(x)).toBeLessThanOrEqual(1.1);
      expect(Math.abs(y)).toBeLessThanOrEqual(1.1);
      expect(tone).toBeGreaterThanOrEqual(0);
      expect(tone).toBeLessThanOrEqual(1);
    }
  });

  it('Vía Láctea, hilos y nubes respetan el hueco de los logos', () => {
    const zones = [
      { center: figure.hub.center, radius: figure.hub.radius },
      ...figure.nodes.map((node) => ({ center: node.center, radius: node.radius })),
    ];
    for (const [x, y, , tone] of pointsOf(pose(14000, 7))) {
      if (tone > 0.45) continue;
      for (const zone of zones) {
        expect(Math.hypot(x - zone.center[0], y - zone.center[1])).toBeGreaterThanOrEqual(zone.radius - 1e-4);
      }
    }
  });

  it('los logos generados conservan sus huecos (evenodd)', () => {
    const opencode = LOGOS.opencode;
    const claudecode = LOGOS.claudecode;
    for (let i = 0; i < opencode.length; i += 2) {
      expect(Math.abs(opencode[i]) <= 333 && Math.abs(opencode[i + 1]) <= 500).toBe(false);
    }
    for (let i = 0; i < claudecode.length; i += 2) {
      const x = claudecode[i];
      const y = claudecode[i + 1];
      const inLeftEye = x >= -500 && x <= -376 && y >= 88 && y <= 324;
      expect(inLeftEye).toBe(false);
    }
  });
});

describe('relay.live', () => {
  it('en reposo enciende todo dentro del presupuesto y es determinista', () => {
    const state = cycleState(13, CYCLE, false);
    const n = relay.live(BUFFER, { cycle: state, mobile: false });
    expect(n).toBeGreaterThan(1200);
    expect(n).toBeLessThanOrEqual(1640);
    const first = Array.from(BUFFER.subarray(0, n * 4));
    expect(relay.live(BUFFER, { cycle: state, mobile: false })).toBe(n);
    expect(Array.from(BUFFER.subarray(0, n * 4))).toEqual(first);
    expect(first.every(Number.isFinite)).toBe(true);
    for (let i = 0; i < n * 4; i += 4) {
      expect(first[i + 3]).toBeGreaterThanOrEqual(0);
      expect(first[i + 3]).toBeLessThanOrEqual(1);
    }
    const mobile = relay.live(BUFFER, { cycle: state, mobile: true });
    expect(mobile).toBeLessThanOrEqual(770);
  });

  it('en paso activo dibuja brillo, ruta, cometa y anillo; reduce en móvil', () => {
    const state = cycleState(0.75, CYCLE, false);
    const n = relay.live(BUFFER, { cycle: state, mobile: false });
    expect(n).toBeLessThanOrEqual(1640);
    const mobile = relay.live(BUFFER, { cycle: state, mobile: true });
    expect(mobile).toBeLessThanOrEqual(770);
    expect(mobile).toBeLessThan(n);

    const atNode = cycleState(1.5, CYCLE, false);
    const count = relay.live(BUFFER, { cycle: atNode, mobile: false });
    const node = figure.nodes[0];
    let onRing = 0;
    for (let i = 0; i < count * 4; i += 4) {
      const d = Math.hypot(BUFFER[i] - node.center[0], BUFFER[i + 1] - node.center[1]);
      if (Math.abs(d - figure.ringRadius) < 1e-4 && BUFFER[i + 3] > 0.6) onRing++;
    }
    expect(onRing).toBe(48);
  });

  it('con movimiento reducido pinta lo mismo que el reposo encendido', () => {
    const reduced = cycleState(0, CYCLE, true);
    const n = relay.live(BUFFER, { cycle: reduced, mobile: false });
    expect(n).toBe(1640);
    expect(Array.from(BUFFER.subarray(0, n * 4)).every(Number.isFinite)).toBe(true);
    for (let i = 0; i < n * 4; i += 4) {
      expect(Math.abs(BUFFER[i])).toBeLessThanOrEqual(1.1);
      expect(Math.abs(BUFFER[i + 1])).toBeLessThanOrEqual(1.1);
    }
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

  it('el cielo de mediodía es más claro arriba que la mañana y el límite deja leer el texto', () => {
    expect(relay.sky.glow).toEqual(['#fff18a', '#c8f0ff', '#7ce2f5']);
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
