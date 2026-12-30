import { describe, expect, it } from 'vitest';
import { isNarrowLayout, sunAt } from '../src/engine/sky-arc.js';
import { hexToRgb, mixPalette, toPalette } from '../src/engine/palette.js';
import { contrastRatio, limitColor, maxSkyLum, relativeLuminance, srgbToLinear, CONTRAST } from '../src/engine/legibility.js';
import { scenes } from '../src/scenes/index.js';

describe('arco del sol', () => {
  it('decide el diseño estrecho como las dos columnas de scenes.css', () => {
    expect(isNarrowLayout(390, 844)).toBe(true);
    expect(isNarrowLayout(639, 800)).toBe(true);
    expect(isNarrowLayout(640, 900)).toBe(true);
    expect(isNarrowLayout(1280, 720)).toBe(false);
    expect(isNarrowLayout(640, 640)).toBe(false);
    expect(isNarrowLayout(844, 390)).toBe(false);
  });

  it('junto: u crece con x y la cima queda cerca de mediodía', () => {
    let prevU = -Infinity;
    let prevV = -Infinity;
    let peakX = 0;
    let peakV = -Infinity;
    for (let i = 0; i <= 70; i++) {
      const x = -0.2 + i * 0.02;
      const [u, v] = sunAt(x, false);
      expect(u).toBeGreaterThan(prevU);
      prevU = u;
      if (x > 0.2 && x < 0.56) {
        expect(v).toBeGreaterThan(prevV);
        prevV = v;
      }
      if (v > peakV) {
        peakV = v;
        peakX = x;
      }
    }
    expect(peakX).toBeCloseTo(0.58, 1);
    expect(sunAt(0.66, false)[1]).toBeGreaterThan(sunAt(0.08, false)[1]);
    expect(sunAt(0.66, false)[1]).toBeGreaterThan(sunAt(0.93, false)[1]);
  });

  it('estrecho: u crece con x y la cima queda cerca de .52', () => {
    let prevU = -Infinity;
    let peakU = 0;
    let peakV = -Infinity;
    for (let i = 0; i <= 70; i++) {
      const x = -0.2 + i * 0.02;
      const [u, v] = sunAt(x, true);
      expect(u).toBeGreaterThan(prevU);
      prevU = u;
      if (v > peakV) {
        peakV = v;
        peakU = u;
      }
    }
    expect(peakU).toBeCloseTo(0.52, 1);
    const [uu, vv] = sunAt(0.66, true);
    expect(uu).toBeCloseTo(0.52, 1);
    expect(vv).toBeGreaterThan(0.7);
  });
});

describe('paleta del cielo', () => {
  const sky = (v, color) => ({
    front: 'dew',
    top: color, mid: color, bottom: color, accent: color,
    glow: [color, color, color],
    sun: { x: v, power: v, color },
    clouds: v, stars: v, cloudShape: { scale: [1, 1], cover: 0.5, soft: 0.1, tilt: 0, speed: 0 },
  });

  it('dos extremos se devuelven intactos', () => {
    const a = toPalette(sky(0, '#000000'));
    const b = toPalette(sky(1, '#ffffff'));
    expect(mixPalette(a, b, 0)).toBe(a);
    expect(mixPalette(a, b, -1)).toBe(a);
    expect(mixPalette(a, b, 1)).toBe(b);
    expect(mixPalette(a, b, 2)).toBe(b);
  });

  it('mezcla colores, sol, nubes y estrellas con el mismo skyMix', () => {
    const mid = mixPalette(toPalette(sky(0, '#000000')), toPalette(sky(1, '#ffffff')), 0.5);
    expect(mid.top[0]).toBeCloseTo(0.5);
    expect(mid.mid[0]).toBeCloseTo(0.5);
    expect(mid.bottom[0]).toBeCloseTo(0.5);
    expect(mid.accent[0]).toBeCloseTo(0.5);
    expect(mid.glow[1][0]).toBeCloseTo(0.5);
    expect(mid.sunX).toBeCloseTo(0.5);
    expect(mid.sunPower).toBeCloseTo(0.5);
    expect(mid.sunColor[0]).toBeCloseTo(0.5);
    expect(mid.clouds).toBeCloseTo(0.5);
    expect(mid.stars).toBeCloseTo(0.5);
  });
});

describe('legibilidad', () => {
  it('limitColor baja el brillo sin cambiar el tono y deja intacto lo oscuro', () => {
    const dark = /** @type {[number, number, number]} */ ([0.05, 0.06, 0.1]);
    expect(limitColor(dark, 0.2)).toBe(dark);
    const bright = /** @type {[number, number, number]} */ ([0.8, 0.4, 0.2]);
    const limited = limitColor(bright, 0.1);
    expect(relativeLuminance(limited)).toBeCloseTo(0.1, 4);
    expect(srgbToLinear(limited[0]) / srgbToLinear(limited[2])).toBeCloseTo(
      srgbToLinear(bright[0]) / srgbToLinear(bright[2]),
      4
    );
  });

  it('maxSkyLum da contraste ≥ CONTRAST con cada color de texto de cada escena', () => {
    const ink = hexToRgb('#f2efe9');
    const muted = hexToRgb('#d6d2cb');
    const backgrounds = [
      [1, 0, 0], [0, 1, 0], [0, 0, 1], [1, 1, 1],
      [0.8, 0.4, 0.2], [0.2, 0.2, 0.9], [0, 1, 0.6], [0.5, 0.5, 0.5],
    ];
    for (const scene of scenes) {
      const accent = hexToRgb(scene.sky.accent);
      const maxLum = maxSkyLum([ink, muted, accent], Boolean(scene.cycle));
      expect(maxLum).toBeGreaterThan(0);
      for (const raw of backgrounds) {
        const bg = limitColor(/** @type {[number, number, number]} */ (raw), maxLum);
        expect(contrastRatio(bg, ink), `${scene.id} ink`).toBeGreaterThanOrEqual(CONTRAST);
        expect(contrastRatio(bg, muted), `${scene.id} muted`).toBeGreaterThanOrEqual(CONTRAST);
        expect(contrastRatio(bg, accent), `${scene.id} accent`).toBeGreaterThanOrEqual(CONTRAST);
        if (scene.cycle) {
          const card = bg.map((c, i) => c + (ink[i] - c) * 0.75);
          expect(contrastRatio(card, bg), `${scene.id} tarjetas`).toBeGreaterThanOrEqual(CONTRAST);
        }
      }
    }
  });

  it('las tarjetas con cycle bajan el límite', () => {
    const ink = hexToRgb('#f2efe9');
    const muted = hexToRgb('#d6d2cb');
    const accent = hexToRgb('#ffe6a0');
    expect(maxSkyLum([ink, muted, accent], true)).toBeLessThan(maxSkyLum([ink, muted, accent], false));
  });
});
