import { describe, expect, it } from 'vitest';
import care, { pose, starGap, clipLine } from '../src/scenes/care.js';
import { STARS, LINES } from '../src/scenes/care-stars.js';
import { hexToRgb } from '../src/engine/palette.js';
import { sceneLink } from '../src/content/link.js';

const CASES = [
  [5000, 3],
  [14000, 7],
];

describe('figura de la constelación', () => {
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

  // Solo lo que cualquier constelación debe cumplir: quien aprende puede redibujarla.
  it('las estrellas no se repiten y las líneas unen estrellas que existen', () => {
    const ids = new Set(STARS.map((star) => star.id));
    expect(ids.size).toBe(STARS.length);
    for (const line of LINES) {
      expect(ids.has(line.from)).toBe(true);
      expect(ids.has(line.to)).toBe(true);
    }
  });

  it('las líneas dejan hueco antes de tocar las estrellas', () => {
    const byId = new Map(STARS.map((star) => [star.id, star]));
    for (const line of LINES) {
      const from = byId.get(line.from);
      const to = byId.get(line.to);
      if (!from || !to) throw new Error('Línea con estrella inexistente');
      const span = clipLine(from, to);
      if (!span) continue;
      const startDist = Math.hypot(span.start[0] - from.x, span.start[1] - from.y, span.start[2] - from.z);
      const endDist = Math.hypot(span.end[0] - to.x, span.end[1] - to.y, span.end[2] - to.z);
      expect(startDist).toBeCloseTo(starGap(from), 6);
      expect(endDist).toBeCloseTo(starGap(to), 6);
      expect(span.length).toBeGreaterThan(0);
    }
  });

  it('omite líneas entre estrellas demasiado juntas sin romper el total', () => {
    const close = [
      { id: 'approval', x: 0, y: 0, z: 0, radius: 0.105, tone: 1 },
      { id: 'a', x: 0.1, y: 0, z: 0, radius: 0.06, tone: 0.85 },
      { id: 'b', x: 0.12, y: 0, z: 0, radius: 0.06, tone: 0.85 },
    ];
    expect(clipLine(close[1], close[2])).toBeNull();
    const points = pose(1200, 9, close, [
      { from: 'approval', to: 'a', tone: 0.2 },
      { from: 'a', to: 'b', tone: 0.3 },
    ]);
    expect(points).toHaveLength(1200 * 4);
    for (let i = 0; i < points.length; i++) expect(Number.isFinite(points[i])).toBe(true);
  });

  it('lanza un error claro si una línea nombra un id inexistente', () => {
    expect(() =>
      pose(100, 1, STARS, [{ from: 'approval', to: 'fantasma', tone: 0.2 }])
    ).toThrow(/fantasma/);
    expect(() =>
      pose(100, 1, STARS, [{ from: 'fantasma', to: 'approval', tone: 0.2 }])
    ).toThrow(/fantasma/);
  });

  it('no tiene ciclo ni luz viva', () => {
    expect(care.id).toBe('care');
    expect(care.cycle).toBeUndefined();
    expect(care.live).toBeUndefined();
    expect(care.sky.sparkle).toBeUndefined();
  });
});

describe('cielo y contraste de care', () => {
  /** Color del cielo en un punto (0..1), como sky.frag.glsl. */
  function skyColor(u, v) {
    const top = hexToRgb(care.sky.top);
    const bottom = hexToRgb(care.sky.bottom);
    const accent = hexToRgb(care.sky.accent);
    const s = (a, b, x) => {
      const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
      return t * t * (3 - 2 * t);
    };
    const t = s(0, 1, Math.pow(v, 0.85));
    const color = top.map((c, i) => bottom[i] + (c - bottom[i]) * t);
    const sparkle = care.sky.sparkle ?? 0;
    const haze = Math.exp(-((u - 0.5) ** 2 + ((v - 0.06) * 2.2) ** 2) * 3.5) * (0.16 + 0.26 * sparkle);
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

  it('el texto y el acento se leen en todo el cielo', () => {
    for (const fg of [hexToRgb('#d6d2cb'), hexToRgb(care.sky.accent)]) {
      let worst = Infinity;
      for (let v = 0; v <= 1.001; v += 0.02) {
        for (let u = 0; u <= 1.001; u += 0.02) {
          worst = Math.min(worst, contrast(skyColor(u, v), fg));
        }
      }
      expect(worst).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe('enlace de escena', () => {
  const href = 'https://github.com/brunobuendialegaz/workflow-landing';

  it('devuelve el enlace válido o null si no hay link', () => {
    expect(sceneLink('care', { link: { label: 'Ver el código en GitHub', href } })).toEqual({
      label: 'Ver el código en GitHub',
      href,
    });
    expect(sceneLink('laptop', { title: 'Hola', body: 'Mundo' })).toBeNull();
  });

  it('falla con link que no es objeto', () => {
    for (const link of ['https://ejemplo.com', 42, null, []]) {
      expect(() => sceneLink('care', { link })).toThrow(/link/);
    }
  });

  it('falla con label o href que no son cadenas no vacías', () => {
    for (const label of [undefined, 3, '', '   ']) {
      expect(() => sceneLink('care', { link: { label, href } })).toThrow(/label/);
    }
    for (const badHref of [undefined, 3, '', '   ']) {
      expect(() => sceneLink('care', { link: { label: 'GitHub', href: badHref } })).toThrow(/href/);
    }
  });

  it('falla con URL inválida, sin https o sin dominio', () => {
    for (const badHref of ['no-es-url', '/relativa', 'https://', 'http://ejemplo.com', 'mailto:a@b.c']) {
      expect(() => sceneLink('care', { link: { label: 'GitHub', href: badHref } })).toThrow(/href/);
    }
  });
});
