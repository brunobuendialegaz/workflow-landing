import { describe, expect, it } from 'vitest';
import { frame, isSmallView, MAX_POINTS, MOBILE_POINTS } from '../src/engine/frame.js';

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
});
