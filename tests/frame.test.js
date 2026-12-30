import { describe, expect, it } from 'vitest';
import { frame, captionPosition, isSmallView, MAX_POINTS, MOBILE_POINTS } from '../src/engine/frame.js';

const BOX = { x: 0, y: 0, width: 400, height: 300 };

describe('isSmallView y frame en los límites', () => {
  it('marca como pequeña cualquier vista con ancho < 768 o alto < 500', () => {
    expect(isSmallView({ width: 767, height: 500 })).toBe(true);
    expect(isSmallView({ width: 768, height: 500 })).toBe(false);
    expect(isSmallView({ width: 844, height: 499 })).toBe(true);
    expect(isSmallView({ width: 1024, height: 500 })).toBe(false);
  });

  it('frame usa 5000 puntos en vista pequeña y 14000 en escritorio', () => {
    expect(frame(BOX, { width: 767, height: 500 }).count).toBe(MOBILE_POINTS);
    expect(frame(BOX, { width: 768, height: 500 }).count).toBe(MAX_POINTS);
    expect(frame(BOX, { width: 844, height: 499 }).count).toBe(MOBILE_POINTS);
    expect(frame(BOX, { width: 1024, height: 500 }).count).toBe(MAX_POINTS);
  });

  it('con ancla centra en el sol y la composición ±1,08×±0,92 cabe en la caja', () => {
    const view = { width: 1280, height: 720 };
    const box = { x: 572, y: 48, width: 631, height: 596 };
    const anchor = [0.66, 0.68];
    const fitted = frame(box, view, anchor);
    const cx = anchor[0] * view.width;
    const cy = (1 - anchor[1]) * view.height;
    expect(fitted.offset[0]).toBeCloseTo((cx / view.width) * 2 - 1, 8);
    expect(fitted.offset[1]).toBeCloseTo(1 - (cy / view.height) * 2, 8);
    const unit = (fitted.scale[0] * view.width) / 2;
    expect(Math.abs(fitted.scale[0] * view.width)).toBeCloseTo(Math.abs(fitted.scale[1] * view.height), 6);
    expect(cx - 1.08 * unit).toBeGreaterThanOrEqual(box.x);
    expect(cx + 1.08 * unit).toBeLessThanOrEqual(box.x + box.width);
    expect(cy - 0.92 * unit).toBeGreaterThanOrEqual(box.y);
    expect(cy + 0.92 * unit).toBeLessThanOrEqual(box.y + box.height);
    expect(unit).toBeLessThanOrEqual(340);
    const cap = captionPosition(fitted, view, false);
    const capReduced = captionPosition(fitted, view, true);
    expect(Number.isFinite(cap.x) && Number.isFinite(cap.y)).toBe(true);
    expect(cap.x).toBeLessThan(capReduced.x);
    expect(cap.y).toBeGreaterThan(capReduced.y);
  });
});
