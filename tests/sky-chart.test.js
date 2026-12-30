import { describe, expect, it } from 'vitest';
import { BEARS } from '../src/scenes/care-bears.js';
import { layoutChart, mixChart, projectChart } from '../src/engine/sky-chart.js';
import { FIGURE_REACH_X, FIGURE_REACH_Y, skySlot } from '../src/engine/sky-slot.js';
import { frame } from '../src/engine/frame.js';

const VIEW = { width: 1280, height: 720 };

describe('datos de las Osas', () => {
  it('tiene 14 estrellas con ids únicos y enlaces y span válidos', () => {
    expect(BEARS.stars).toHaveLength(14);
    const ids = new Set(BEARS.stars.map((star) => star.id));
    expect(ids.size).toBe(14);
    expect(BEARS.links).toHaveLength(14);
    for (const [from, to] of BEARS.links) {
      expect(ids.has(from)).toBe(true);
      expect(ids.has(to)).toBe(true);
    }
    for (const id of BEARS.span) expect(ids.has(id)).toBe(true);
  });
});

describe('proyección del cielo', () => {
  it('girar 6 h rota 90° y no cambia el tamaño', () => {
    const before = projectChart(BEARS.stars, BEARS.hours.columns);
    const after = projectChart(BEARS.stars, BEARS.hours.columns + 6);
    for (const star of BEARS.stars) {
      const a = before.get(star.id);
      const b = after.get(star.id);
      expect(a).toBeDefined();
      expect(b).toBeDefined();
      if (!a || !b) throw new Error(`Falta ${star.id}`);
      expect(b.x).toBeCloseTo(a.y, 6);
      expect(b.y).toBeCloseTo(-a.x, 6);
      expect(Math.hypot(b.x, b.y)).toBeCloseTo(Math.hypot(a.x, a.y), 6);
    }
  });
});

describe('encaje del dibujo del cielo', () => {
  const SLOT = { x: 1000, y: 90, width: 250, height: 500, align: 0.5 };
  const HALOS = BEARS.stars.filter((star) => star.mag < 2.5).length;

  /** @param {Float32Array} points @param {number} index */
  function pointPx(points, index) {
    const px = ((points[index] + 1) / 2) * VIEW.width;
    const py = ((1 - points[index + 1]) / 2) * VIEW.height;
    return [px, py];
  }

  it('deja puntos y extremos dentro de la caja y la Osa Mayor entre minPx y maxPx', () => {
    const chart = layoutChart(BEARS, SLOT, VIEW, false);
    expect(chart).not.toBeNull();
    if (!chart) throw new Error('Sin dibujo');
    expect(chart.points).toHaveLength((BEARS.stars.length + HALOS) * 4);
    expect(chart.lines).toHaveLength(BEARS.links.length * 4);
    for (let i = 0; i < chart.points.length; i += 4) {
      const [x, y] = pointPx(chart.points, i);
      expect(x).toBeGreaterThanOrEqual(SLOT.x - 1e-3);
      expect(x).toBeLessThanOrEqual(SLOT.x + SLOT.width + 1e-3);
      expect(y).toBeGreaterThanOrEqual(SLOT.y - 1e-3);
      expect(y).toBeLessThanOrEqual(SLOT.y + SLOT.height + 1e-3);
    }
    for (let i = 0; i < chart.lines.length; i += 4) {
      const [ax, ay] = pointPx(chart.lines, i);
      const [bx, by] = pointPx(chart.lines, i + 2);
      for (const [x, y] of [[ax, ay], [bx, by]]) {
        expect(x).toBeGreaterThanOrEqual(SLOT.x - 1e-3);
        expect(x).toBeLessThanOrEqual(SLOT.x + SLOT.width + 1e-3);
        expect(y).toBeGreaterThanOrEqual(SLOT.y - 1e-3);
        expect(y).toBeLessThanOrEqual(SLOT.y + SLOT.height + 1e-3);
      }
    }
    const mer = BEARS.stars.findIndex((star) => star.id === BEARS.span[0]);
    const alk = BEARS.stars.findIndex((star) => star.id === BEARS.span[1]);
    const [mx, my] = pointPx(chart.points, (HALOS + mer) * 4);
    const [ax, ay] = pointPx(chart.points, (HALOS + alk) * 4);
    const spanPx = Math.hypot(ax - mx, ay - my);
    expect(spanPx).toBeGreaterThanOrEqual(BEARS.minPx);
    expect(spanPx).toBeLessThanOrEqual(BEARS.maxPx + 1e-3);
  });

  it('devuelve null sin caja o con una caja demasiado pequeña', () => {
    expect(layoutChart(BEARS, null, VIEW, false)).toBeNull();
    expect(layoutChart(BEARS, { x: 0, y: 0, width: 20, height: 20, align: 0.5 }, VIEW, false)).toBeNull();
    expect(layoutChart(BEARS, { x: 0, y: 0, width: 60, height: 60, align: 0 }, VIEW, false)).toBeNull();
  });

  it('lanza un error claro si un enlace o el span nombran una estrella que no existe', () => {
    const badLink = { ...BEARS, links: [['dub', 'fantasma']] };
    expect(() => layoutChart(badLink, SLOT, VIEW, false)).toThrow(/fantasma/);
    const badSpan = { ...BEARS, span: ['fantasma', 'alk'] };
    expect(() => layoutChart(badSpan, SLOT, VIEW, false)).toThrow(/fantasma/);
  });
});

describe('caja libre del cielo', () => {
  it('en columnas queda a la derecha de la figura y entre marca y barra', () => {
    const figureBox = { x: 600, y: 40, width: 600, height: 560 };
    const figureFrame = frame(figureBox, VIEW);
    const brand = { left: 1100, top: 8, bottom: 52 };
    const slot = skySlot({ figureBox, figureFrame, view: VIEW, narrow: false, brand, barTop: 664, scrollable: true });
    expect(slot).not.toBeNull();
    if (!slot) return;
    const cx = ((figureFrame.offset[0] + 1) / 2) * VIEW.width;
    const drawnRight = cx + (FIGURE_REACH_X * figureFrame.scale[0] * VIEW.width) / 2;
    expect(slot.align).toBe(0.5);
    expect(slot.x).toBeCloseTo(drawnRight + 14);
    expect(slot.x + slot.width).toBeCloseTo(VIEW.width - 8);
    expect(slot.y).toBeCloseTo(brand.bottom + 8);
    expect(slot.y + slot.height).toBeCloseTo(664 - 12);
  });

  it('en vertical queda a la izquierda de la marca y sobre la figura', () => {
    const view = { width: 390, height: 844 };
    const figureBox = { x: 24, y: 48, width: 342, height: 400 };
    const figureFrame = frame(figureBox, view);
    const brand = { left: 250, top: 4, bottom: 48 };
    const slot = skySlot({ figureBox, figureFrame, view, narrow: true, brand, barTop: 788, scrollable: false });
    expect(slot).not.toBeNull();
    if (!slot) return;
    const cy = ((1 - figureFrame.offset[1]) / 2) * view.height;
    const drawnTop = cy - (FIGURE_REACH_Y * figureFrame.scale[1] * view.height) / 2;
    expect(slot.align).toBe(0);
    expect(slot.x).toBe(figureBox.x);
    expect(slot.x + slot.width).toBeCloseTo(brand.left - 8);
    expect(slot.y).toBeCloseTo(brand.top + 4);
    expect(slot.y + slot.height).toBeCloseTo(drawnTop - 4);
    expect(slot.y + slot.height).toBeLessThan(cy);
  });

  it('en vertical devuelve null si la sección se desplaza o la caja no tiene tamaño', () => {
    const view = { width: 390, height: 844 };
    const figureBox = { x: 24, y: 48, width: 342, height: 400 };
    const figureFrame = frame(figureBox, view);
    const brand = { left: 250, top: 4, bottom: 48 };
    expect(
      skySlot({ figureBox, figureFrame, view, narrow: true, brand, barTop: 788, scrollable: true })
    ).toBeNull();
    expect(
      skySlot({ figureBox, figureFrame, view, narrow: false, brand, barTop: 60, scrollable: false })
    ).toBeNull();
  });
});

describe('mezcla del dibujo del cielo', () => {
  const chart = { points: new Float32Array(4), lines: new Float32Array(4) };

  it('entra, sale y se queda quieto con la opacidad que toca', () => {
    expect(mixChart([null, chart], 0, 1, 0.25)).toEqual({ chart, alpha: 0.25 });
    expect(mixChart([chart, null], 0, 1, 0.25)).toEqual({ chart, alpha: 0.75 });
    expect(mixChart([chart, null], 0, 0, 0.25)).toEqual({ chart, alpha: 1 });
    expect(mixChart([null, null], 0, 1, 0.25)).toEqual({ chart: null, alpha: 0 });
  });
});
