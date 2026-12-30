import { test, expect } from '@playwright/test';
import { isNarrowLayout, sunAt } from '../src/engine/sky-arc.js';
import { LOGOS } from '../src/scenes/relay-logos.js';

/** @param {import('@playwright/test').Page} page */
function trackErrors(page) {
  /** @type {string[]} */
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  return errors;
}

/** @param {import('@playwright/test').Page} page */
async function expectIdle(page) {
  await expect(page.locator('html')).toHaveAttribute('data-busy', 'false');
}

/** @param {import('@playwright/test').Page} page */
function activeStep(page) {
  return page.evaluate(() =>
    [...document.querySelectorAll('#relay [data-cycle-steps] li')]
      .findIndex((li) => li.hasAttribute('data-active'))
  );
}

/**
 * @param {import('@playwright/test').Page} page
 * @returns {Promise<string[]>}
 */
function cardOpacities(page) {
  return page.evaluate(() =>
    [...document.querySelectorAll('#relay [data-cycle-steps] li')].map(
      (li) => getComputedStyle(li).opacity
    )
  );
}

/**
 * @param {import('@playwright/test').Page} page
 * @param {{ x: number, y: number, width: number, height: number }} clip
 */
async function meanLum(page, clip) {
  const buffer = await page.screenshot();
  return page.evaluate(async ({ url, clip }) => {
    const img = new Image();
    img.src = url;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const data = ctx.getImageData(clip.x, clip.y, clip.width, clip.height).data;
    let sum = 0;
    for (let i = 0; i < data.length; i += 4) {
      const lin = (c) => {
        const v = c / 255;
        return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
      };
      sum += 0.2126 * lin(data[i]) + 0.7152 * lin(data[i + 1]) + 0.0722 * lin(data[i + 2]);
    }
    return sum / (data.length / 4);
  }, { url: `data:image/png;base64,${buffer.toString('base64')}`, clip });
}

test('el ciclo cambia de paso; la pausa congela paso y píxeles y sigue al cambiar de escena', async ({ page }) => {
  test.setTimeout(180000);
  const errors = trackErrors(page);
  // En móvil la figura lleva menos puntos: el ciclo avanza más rápido con gráfica por software.
  await page.setViewportSize({ width: 390, height: 700 });
  await page.goto('./?debug=1#relay');
  const html = page.locator('html');
  const steps = page.locator('#relay [data-cycle-steps] li');
  const pause = page.locator('#relay [data-cycle-pause]');
  await expectIdle(page);
  await expect(steps).toHaveCount(4);
  await expect(steps.nth(0)).toHaveAttribute('data-active', 'true', { timeout: 3000 });
  await expect(pause).toBeVisible();
  await expect(pause).toHaveAttribute('aria-label', 'Pausar animación');
  await expect(pause).toHaveAttribute('title', 'Pausar animación');
  await expect(pause).toHaveAttribute('aria-pressed', 'false');

  // El paso 1 llega ya en la fase de recoger las nubes (0,6 s tras el montaje).
  await expect(steps.nth(1)).toHaveAttribute('data-active', 'true', { timeout: 30000 });
  await expect(steps.nth(0)).not.toHaveAttribute('data-active', 'true');

  await pause.click();
  await expect(pause).toHaveAttribute('aria-pressed', 'true');
  const frozen = await activeStep(page);
  await page.evaluate(() => {
    const hud = document.querySelector('.debug-hud');
    if (hud instanceof HTMLElement) hud.style.visibility = 'hidden';
  });
  await page.waitForTimeout(1500);
  let settled = await page.screenshot();
  await expect
    .poll(
      async () => {
        await page.waitForTimeout(250);
        const next = await page.screenshot();
        const same = next.equals(settled);
        settled = next;
        return same;
      },
      // El mar termina de seguir al ratón por fotogramas: con gráfica por software tarda.
      { timeout: 60000 }
    )
    .toBe(true);
  await page.waitForTimeout(2500);
  expect(await activeStep(page)).toBe(frozen);
  await expect(page).toHaveURL(/#relay$/);

  // Espacio en el botón pausa y reanuda sin cambiar de escena.
  await pause.focus();
  await page.keyboard.press('Space');
  await expect(pause).toHaveAttribute('aria-pressed', 'false');
  expect(await page.evaluate(() => document.documentElement.dataset.busy)).toBe('false');
  await page.keyboard.press('Space');
  await expect(pause).toHaveAttribute('aria-pressed', 'true');

  // La pausa sobrevive al cambio de escena; al volver el ciclo empieza en Planificar.
  await page.keyboard.press('ArrowUp');
  await expect(html).toHaveAttribute('data-busy', 'true');
  await expect(html).toHaveAttribute('data-busy', 'false', { timeout: 25000 });
  await expect(page).toHaveURL(/#request$/);
  await expect(page.locator('#request [data-cycle-pause]')).toHaveAttribute('aria-pressed', 'true');
  await expect(pause).toHaveAttribute('aria-pressed', 'true');
  await page.locator('.index-link[href="#relay"]').click();
  await expect(html).toHaveAttribute('data-busy', 'true');
  await expect(html).toHaveAttribute('data-busy', 'false', { timeout: 25000 });
  await expect(page).toHaveURL(/#relay$/);
  await expect(pause).toHaveAttribute('aria-pressed', 'true');
  await expect(steps.nth(0)).toHaveAttribute('data-active', 'true');
  expect(await activeStep(page)).toBe(0);
  await pause.click();
  await expect(pause).toHaveAttribute('aria-pressed', 'false');
  expect(errors).toEqual([]);
});

test('Path2D + evenodd conservan los huecos de opencode y los ojos de Claude Code', async ({ page }) => {
  await page.goto('./?debug=1&t=1#relay');
  const result = await page.evaluate(({ opencode, claudecode }) => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const hit = (d, x, y) => {
      if (!ctx) return null;
      return ctx.isPointInPath(new Path2D(d), x, y, 'evenodd');
    };
    return {
      opencodeHole: hit(opencode, 12, 12),
      opencodeFrame: hit(opencode, 12, 4),
      codeEye: hit(claudecode, 6.8, 9.5),
      codeHead: hit(claudecode, 12, 8),
    };
  }, { opencode: LOGOS.opencode, claudecode: LOGOS.claudecode });
  expect(result).toEqual({ opencodeHole: false, opencodeFrame: true, codeEye: false, codeHead: true });
});

test.describe('con reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('de inicio: nubes pintadas, «Coordina» visible, figura fija y cuatro tarjetas sin pausa', async ({ page }) => {
    const errors = trackErrors(page);
    await page.setViewportSize({ width: 390, height: 700 });
    await page.goto('./?debug=1#relay');
    const html = page.locator('html');
    await expect(html).toHaveClass(/has-canvas/);
    await expect(html).not.toHaveClass(/is-stepped/);
    await expect(html).toHaveAttribute('data-cloud-ready', 'true');
    await expect(page.locator('#relay [data-cycle-pause]')).toBeHidden();
    await expect(page.locator('.debug-hud')).toContainText('estático');
    await expect(page.locator('.debug-hud')).toContainText('forma 3.00');
    const info = await page.evaluate(() =>
      [...document.querySelectorAll('#relay [data-cycle-steps] li')].map((li) => ({
        opacity: getComputedStyle(li).opacity,
        active: li.hasAttribute('data-active'),
        top: li.getBoundingClientRect().top,
      }))
    );
    expect(info).toHaveLength(4);
    for (const item of info) {
      expect(item.opacity).toBe('1');
      expect(item.active).toBe(false);
    }
    expect(new Set(info.map((item) => item.top)).size).toBe(4);
    await expect(page.locator('#relay h2')).toBeVisible();
    const caption = page.locator('#relay [data-cloud-caption]');
    await expect(caption).toHaveText('Coordina');
    await expect(caption).toHaveAttribute('data-visible', '');
    await expect(caption).toHaveCSS('opacity', '1');

    await page.evaluate(() => {
      for (const el of document.querySelectorAll('.scene-text, .brand, .scene-index, .debug-hud, .cloud-caption')) {
        if (el instanceof HTMLElement) el.style.visibility = 'hidden';
      }
    });
    await page.waitForTimeout(250);
    const narrow = isNarrowLayout(390, 700);
    const [u, v] = sunAt(0.66, narrow);
    const sx = u * 390;
    const sy = (1 - v) * 700;
    const cloud = await meanLum(page, { x: Math.max(0, sx - 30), y: Math.max(0, sy - 30), width: 60, height: 60 });
    const sky = await meanLum(page, { x: 8, y: 320, width: 60, height: 60 });
    expect(cloud - sky).toBeGreaterThan(0.15);
    expect(errors).toEqual([]);
  });
});

test('reduced motion en caliente quita y recupera los pasos y la pausa', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('./?debug=1#relay');
  const html = page.locator('html');
  const pause = page.locator('#relay [data-cycle-pause]');
  await expectIdle(page);
  await expect(pause).toBeVisible();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(html).not.toHaveClass(/is-stepped/);
  await expect(pause).toBeHidden();
  await expect.poll(() => cardOpacities(page)).toEqual(['1', '1', '1', '1']);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(html).toHaveClass(/is-stepped/);
  await expectIdle(page);
  await expect(pause).toBeVisible();
  await expect(page.locator('#relay [data-cycle-steps] li[data-active]')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('?debug=1&t=5#relay muestra «Coordina» y t=1 lo oculta', async ({ page }) => {
  await page.goto('./?debug=1&t=5#relay');
  await expect(page.locator('html')).toHaveAttribute('data-cloud-ready', 'true');
  await expect(page.locator('#relay [data-cloud-caption]')).toHaveAttribute('data-visible', '');
  await page.goto('./?debug=1&t=1#relay');
  await expect(page.locator('html')).toHaveAttribute('data-cloud-ready', 'true');
  await expect(page.locator('#relay [data-cloud-caption]')).not.toHaveAttribute('data-visible', '');
});

test('?nowebgl=1#relay: sin pasos, sin pausa, sin «Coordina» y los cuatro textos legibles', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('./?nowebgl=1#relay');
  const html = page.locator('html');
  await expect(html).not.toHaveClass(/is-stepped/);
  await expect(page.locator('canvas')).toHaveCount(0);
  await expect(page.locator('#relay [data-cycle-pause]')).toBeHidden();
  await expect(page.locator('#relay [data-cloud-caption]')).toBeHidden();
  await expect(page.locator('#relay [data-cycle-steps] li')).toHaveCount(4);
  await expect(page.locator('#relay h2')).toHaveText('Quien critica nunca es quien planificó.');
  expect(await cardOpacities(page)).toEqual(['1', '1', '1', '1']);
  expect(errors).toEqual([]);
});

test('webglcontextlost en relay deja los cuatro pasos visibles y sin pausa ni rótulo', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('./?debug=1&t=5#relay');
  const html = page.locator('html');
  const pause = page.locator('#relay [data-cycle-pause]');
  await expect(page.locator('html')).toHaveAttribute('data-cloud-ready', 'true');
  await expect(page.locator('#relay [data-cloud-caption]')).toHaveAttribute('data-visible', '');
  await page.evaluate(() => {
    const canvas = document.querySelector('canvas.stage-canvas');
    const gl = canvas instanceof HTMLCanvasElement ? canvas.getContext('webgl2') : null;
    const ext = gl?.getExtension('WEBGL_lose_context');
    if (ext) ext.loseContext();
    else canvas?.dispatchEvent(new Event('webglcontextlost'));
  });
  await expect(html).not.toHaveClass(/has-canvas/);
  await expect(html).not.toHaveClass(/is-stepped/);
  await expect(pause).toBeHidden();
  await expect(page.locator('#relay [data-cloud-caption]')).toBeHidden();
  await expect(page.locator('#relay [data-cycle-steps] li[data-active]')).toHaveCount(0);
  await expect.poll(() => cardOpacities(page)).toEqual(['1', '1', '1', '1']);
  expect(errors).toEqual([]);
});
