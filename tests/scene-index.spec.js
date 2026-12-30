import { test, expect } from '@playwright/test';

const H2 = 'Un resumen breve antes de empezar.';
const H3 = 'Quien critica nunca es quien planificó.';
const TAB_TITLE = 'Un día con mi asistente de IA';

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

/** @param {import('@playwright/test').Page} page @param {string} id */
async function expectMarkAt(page, id) {
  const delta = await page.evaluate((slot) => {
    const mark = document.querySelector('.index-mark');
    const item = document.querySelector(`[data-slot="${slot}"]`);
    if (!(mark instanceof HTMLElement) || !(item instanceof HTMLElement)) return null;
    const a = mark.getBoundingClientRect();
    const b = item.getBoundingClientRect();
    return {
      left: Math.abs(a.left - b.left),
      top: Math.abs(a.top - b.top),
      width: Math.abs(a.width - b.width),
      height: Math.abs(a.height - b.height),
    };
  }, id);
  expect(delta).not.toBeNull();
  expect(delta?.left).toBeLessThan(1.5);
  expect(delta?.top).toBeLessThan(1.5);
  expect(delta?.width).toBeLessThan(1.5);
  expect(delta?.height).toBeLessThan(1.5);
}

test('la barra tiene seis franjas, seis enlaces y ninguna apagada', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('./?debug=1');
  const nav = page.locator('[data-scene-index]');
  await expect(nav.locator('.index-item')).toHaveCount(6);
  await expect(nav.locator('.index-link')).toHaveCount(6);
  await expect(nav.locator('.index-empty')).toHaveCount(0);
  await expect(nav.locator('.index-label')).toHaveText([
    'Alba', 'Mañana', 'Media mañana', 'Mediodía', 'Tarde', 'Noche',
  ]);
  expect(errors).toEqual([]);
});

test('pulsar Mañana lleva a #summary, la marca lo sigue y ArrowUp vuelve', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('./?debug=1');
  await expect(page.locator('html')).toHaveClass(/is-stepped/);
  await expectIdle(page);
  const laptop = page.locator('.index-link[href="#laptop"]');
  const summary = page.locator('.index-link[href="#summary"]');
  await expect(laptop).toHaveAttribute('aria-current', 'location');

  await summary.click();
  await expect(page.locator('html')).toHaveAttribute('data-busy', 'true');
  const during = await page.evaluate(() => {
    const bar = document.querySelector('.scene-index');
    const mark = document.querySelector('.index-mark');
    if (!(bar instanceof HTMLElement) || !(mark instanceof HTMLElement)) return null;
    const rect = bar.getBoundingClientRect();
    return {
      barOpacity: Number(getComputedStyle(bar).opacity),
      markOpacity: Number(getComputedStyle(mark).opacity),
      barHeight: rect.height,
    };
  });
  expect(during?.barOpacity).toBe(1);
  expect(during?.markOpacity).toBeGreaterThan(0);
  expect(during?.barHeight).toBeGreaterThan(0);

  await expect(page.locator('html')).toHaveAttribute('data-busy', 'false', { timeout: 6000 });
  await expect(page).toHaveURL(/#summary$/);
  await expect(summary).toHaveAttribute('aria-current', 'location');
  await expect(laptop).not.toHaveAttribute('aria-current', 'location');
  await expectMarkAt(page, 'summary');

  await summary.focus();
  await page.keyboard.press('ArrowUp');
  await expect(page.locator('html')).toHaveAttribute('data-busy', 'true');
  await expect(page.locator('html')).toHaveAttribute('data-busy', 'false', { timeout: 6000 });
  await expect(page).toHaveURL(/#laptop$/);
  await expect(laptop).toHaveAttribute('aria-current', 'location');
  await expectMarkAt(page, 'laptop');
  expect(errors).toEqual([]);
});

test('la escena inactiva queda inert y su «Más información» no recibe foco', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('./?debug=1');
  await expectIdle(page);
  await expect(page.locator('#summary')).toHaveJSProperty('inert', true);
  await expect(page.locator('#request')).toHaveJSProperty('inert', true);
  await expect(page.locator('#relay')).toHaveJSProperty('inert', true);
  await expect(page.locator('#rules')).toHaveJSProperty('inert', true);
  await expect(page.locator('#care')).toHaveJSProperty('inert', true);
  await expect(page.locator('#laptop')).toHaveJSProperty('inert', false);
  const focused = await page.evaluate(() => {
    const more = document.querySelector('#summary .scene-more');
    if (more instanceof HTMLElement) more.focus();
    const moreFocused = document.activeElement === more;
    const careMore = document.querySelector('#care .scene-more');
    if (careMore instanceof HTMLElement) careMore.focus();
    return {
      found: Boolean(more && careMore),
      moreFocused,
      careFocused: document.activeElement === careMore,
    };
  });
  expect(focused.found).toBe(true);
  expect(focused.moreFocused).toBe(false);
  expect(focused.careFocused).toBe(false);
  expect(errors).toEqual([]);
});

test('«Más información» abre /summary/ y «Volver» regresa a #summary', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('./?debug=1#summary');
  await expectIdle(page);
  const more = page.locator('#summary .scene-more');
  await expect(more).toHaveAttribute('href', /\/workflow-landing\/summary\/$/);
  await more.click();
  await expect(page).toHaveURL(/\/summary\/$/);
  await expect(page).toHaveTitle(`Mañana · ${TAB_TITLE}`);
  await expect(page.locator('h1')).toHaveText(H2);
  await expect(page.locator('canvas')).toHaveCount(0);
  await expect(page.locator('html')).not.toHaveClass(/is-stepped/);

  await page.locator('.scene-back').click();
  await expect(page).toHaveURL(/#summary$/);
  await expect(page.locator('html')).toHaveClass(/is-stepped/);
  await expectIdle(page);
  await expect(page.locator('.index-link[href="#summary"]')).toHaveAttribute('aria-current', 'location');
  await expectMarkAt(page, 'summary');
  expect(errors).toEqual([]);
});

test('page.goBack desde /summary/ vuelve a summary', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('./?debug=1#summary');
  await expectIdle(page);
  await page.locator('#summary .scene-more').click();
  await expect(page).toHaveURL(/\/summary\/$/);
  await page.goBack();
  await expect(page).toHaveURL(/#summary$/);
  await expect(page.locator('html')).toHaveClass(/is-stepped/);
  await expectIdle(page);
  await expect(page.locator('.index-link[href="#summary"]')).toHaveAttribute('aria-current', 'location');
  await expectMarkAt(page, 'summary');
  expect(errors).toEqual([]);
});

test('pulsar Mediodía lleva a #relay y su «Más información» abre /relay/', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('./?debug=1');
  await expectIdle(page);
  await page.locator('.index-link[href="#relay"]').click();
  await expect(page.locator('html')).toHaveAttribute('data-busy', 'true');
  await expect(page.locator('html')).toHaveAttribute('data-busy', 'false', { timeout: 6000 });
  await expect(page).toHaveURL(/#relay$/);
  const relay = page.locator('.index-link[href="#relay"]');
  await expect(relay).toHaveAttribute('aria-current', 'location');
  await expectMarkAt(page, 'relay');

  const more = page.locator('#relay .scene-more');
  await expect(more).toHaveAttribute('href', /\/workflow-landing\/relay\/$/);
  await more.click();
  await expect(page).toHaveURL(/\/relay\/$/);
  await expect(page).toHaveTitle(`Mediodía · ${TAB_TITLE}`);
  await expect(page.locator('h1')).toHaveText(H3);
  await expect(page.locator('.scene-steps li')).toHaveCount(4);
  await expect(page.locator('canvas')).toHaveCount(0);
  await expect(page.locator('html')).not.toHaveClass(/is-stepped/);

  await page.locator('.scene-back').click();
  await expect(page).toHaveURL(/#relay$/);
  await expect(page.locator('html')).toHaveClass(/is-stepped/);
  await expectIdle(page);
  await expect(relay).toHaveAttribute('aria-current', 'location');
  await expectMarkAt(page, 'relay');
  expect(errors).toEqual([]);
});

test('?nowebgl=1: el scroll mueve aria-current', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('./?nowebgl=1');
  await expect(page.locator('html')).not.toHaveClass(/is-stepped/);
  const laptop = page.locator('.index-link[href="#laptop"]');
  const summary = page.locator('.index-link[href="#summary"]');
  const relay = page.locator('.index-link[href="#relay"]');
  await expect(laptop).toHaveAttribute('aria-current', 'location');
  await page.evaluate(() => window.scrollTo(0, document.querySelector('#summary').offsetTop));
  await expect(summary).toHaveAttribute('aria-current', 'location');
  await page.evaluate(() => window.scrollTo(0, document.querySelector('#relay').offsetTop));
  await expect(relay).toHaveAttribute('aria-current', 'location');
  await page.evaluate(() => window.scrollTo(0, document.querySelector('#rules').offsetTop));
  await expect(page.locator('.index-link[href="#rules"]')).toHaveAttribute('aria-current', 'location');
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(page.locator('.index-link[href="#care"]')).toHaveAttribute('aria-current', 'location');
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(laptop).toHaveAttribute('aria-current', 'location');
  expect(errors).toEqual([]);
});

test('con reduced motion el scroll mueve aria-current', async ({ page }) => {
  const errors = trackErrors(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./?debug=1');
  await expect(page.locator('html')).not.toHaveClass(/is-stepped/);
  const laptop = page.locator('.index-link[href="#laptop"]');
  const summary = page.locator('.index-link[href="#summary"]');
  const relay = page.locator('.index-link[href="#relay"]');
  await expect(laptop).toHaveAttribute('aria-current', 'location');
  await page.evaluate(() => window.scrollTo(0, document.querySelector('#summary').offsetTop));
  await expect(summary).toHaveAttribute('aria-current', 'location');
  await page.evaluate(() => window.scrollTo(0, document.querySelector('#relay').offsetTop));
  await expect(relay).toHaveAttribute('aria-current', 'location');
  await page.evaluate(() => window.scrollTo(0, document.querySelector('#rules').offsetTop));
  await expect(page.locator('.index-link[href="#rules"]')).toHaveAttribute('aria-current', 'location');
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(page.locator('.index-link[href="#care"]')).toHaveAttribute('aria-current', 'location');
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(laptop).toHaveAttribute('aria-current', 'location');
  expect(errors).toEqual([]);
});

test('sin WebGL2, ./#summary se queda en summary', async ({ page }) => {
  const errors = trackErrors(page);
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      if (type === 'webgl2') return null;
      return original.call(this, type, ...args);
    };
  });
  await page.goto('./#summary');
  await expect(page).toHaveURL(/#summary$/);
  await expect(page.locator('html')).not.toHaveClass(/is-stepped/);
  await expect(page.locator('#summary')).toBeInViewport();
  await expect(page.locator('#summary')).toHaveJSProperty('inert', false);
  await expect(page.locator('.index-link[href="#summary"]')).toHaveAttribute('aria-current', 'location');
  await expectMarkAt(page, 'summary');
  expect(errors).toEqual([]);
});

test('móvil 390×844: etiquetas ocultas y contenido por encima de la barra', async ({ page }) => {
  const errors = trackErrors(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./?debug=1');
  await expect(page.locator('html')).toHaveClass(/is-stepped/);
  await expectIdle(page);
  const layout = await page.evaluate(() => {
    const labels = [...document.querySelectorAll('.index-label')].map((el) => {
      const rect = el.getBoundingClientRect();
      return { width: rect.width, height: rect.height };
    });
    const bar = document.querySelector('.scene-index')?.getBoundingClientRect();
    const more = document.querySelector('#laptop .scene-more')?.getBoundingClientRect();
    const figure = document.querySelector('#laptop [data-figure]')?.getBoundingClientRect();
    return {
      labels,
      barTop: bar?.top ?? 0,
      moreBottom: more?.bottom ?? 0,
      figureBottom: figure?.bottom ?? 0,
    };
  });
  expect(layout.labels).toHaveLength(6);
  for (const label of layout.labels) {
    expect(label.width).toBeLessThanOrEqual(1);
    expect(label.height).toBeLessThanOrEqual(1);
  }
  // Cada franja enseña su punto: con las etiquetas ocultas, es lo único que se ve.
  const dots = await page.evaluate(() =>
    [...document.querySelectorAll('.index-link, .index-empty')].map((el) =>
      parseFloat(getComputedStyle(el, '::before').width)
    )
  );
  expect(dots).toHaveLength(6);
  for (const width of dots) expect(width).toBeGreaterThan(4);
  expect(layout.moreBottom).toBeLessThanOrEqual(layout.barTop + 0.5);
  expect(layout.figureBottom).toBeLessThanOrEqual(layout.barTop + 0.5);
  expect(errors).toEqual([]);
});
