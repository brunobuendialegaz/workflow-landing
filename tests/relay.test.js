import { describe, expect, it } from 'vitest';
import { cycleState } from '../src/steps/cycle.js';
import relay, { figure, pose } from '../src/scenes/relay.js';
import { LOGOS } from '../src/scenes/relay-logos.js';
import { hexToRgb } from '../src/engine/palette.js';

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
  /** Color del cielo en un punto (0..1), como sky.frag.glsl. */
  function skyColor(u, v) {
    const top = hexToRgb(relay.sky.top);
    const bottom = hexToRgb(relay.sky.bottom);
    const accent = hexToRgb(relay.sky.accent);
    const s = (a, b, x) => {
      const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
      return t * t * (3 - 2 * t);
    };
    const t = s(0, 1, Math.pow(v, 0.85));
    const color = top.map((c, i) => bottom[i] + (c - bottom[i]) * t);
    const haze = Math.exp(-((u - 0.5) ** 2 + ((v - 0.06) * 2.2) ** 2) * 3.5) * 0.16;
    const mixed = color.map((c, i) => c + (accent[i] - c) * haze);
    const vig = s(0.35, 0.95, Math.hypot(u - 0.5, v - 0.5) * 1.25);
    return mixed.map((c) => c * (1 - vig * 0.1));
  }
  /** @param {number[]} a @param {number[]} b */
  function contrast(a, b) {
    const lum = (c) => {
      const l = c.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2];
    };
    const la = lum(a);
    const lb = lum(b);
    return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
  }

  it('el cielo de mediodía es más claro arriba que la mañana y deja leer el texto', () => {
    expect(relay.sky.glow).toEqual(['#fff18a', '#c8f0ff', '#7ce2f5']);
    const topRelay = hexToRgb(relay.sky.top).reduce((a, b) => a + b, 0);
    const topSummary = hexToRgb('#193f75').reduce((a, b) => a + b, 0);
    expect(topRelay).toBeGreaterThan(topSummary);
    const muted = hexToRgb('#d6d2cb');
    let worst = Infinity;
    for (let v = 0; v <= 1.001; v += 0.02) {
      for (let u = 0; u <= 1.001; u += 0.02) {
        worst = Math.min(worst, contrast(skyColor(u, v), muted));
      }
    }
    expect(worst).toBeGreaterThanOrEqual(4.5);
  });
});
