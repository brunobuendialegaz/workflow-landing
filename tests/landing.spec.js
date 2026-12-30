import { test, expect } from '@playwright/test';

// Literales a propósito: quien aprende debe romperlos y ver fallar la prueba.
const H1 = 'Un ThinkPad, siempre encendido.';
const H2 = 'Un resumen breve antes de empezar.';
const H_REQUEST = 'El encargo llega desde otro equipo.';
const H3 = 'Quien critica nunca es quien planificó.';
const H_RULES = 'Las reglas solo cambian con firma.';
const H_CARE = 'La revisión propone. Una persona aprueba.';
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

/** @param {import('@playwright/test').Page} page */
async function expectTitlesVisible(page) {
  await expect(page.locator('h1')).toBeVisible();
  await expect(page.locator('h1')).toHaveText(H1);
  for (const [selector, text] of [
    ['#summary h2', H2],
    ['#request h2', H_REQUEST],
    ['#relay h2', H3],
    ['#rules h2', H_RULES],
    ['#care h2', H_CARE],
  ]) {
    await page.locator(selector).scrollIntoViewIfNeeded();
    await expect(page.locator(selector)).toBeVisible();
    await expect(page.locator(selector)).toHaveText(text);
  }
  const opacities = await page.evaluate(() =>
    [...document.querySelectorAll('[data-scene]')].map((s) => getComputedStyle(s).opacity)
  );
  expect(opacities).toEqual(['1', '1', '1', '1', '1', '1']);
}

/** @param {import('@playwright/test').Page} page @param {{ x: number, y: number, width: number, height: number }} clip */
async function meanColor(page, clip) {
  const buffer = await page.screenshot({ clip });
  const base64 = buffer.toString('base64');
  return page.evaluate(async (url) => {
    const img = new Image();
    img.src = url;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let r = 0;
    let g = 0;
    let b = 0;
    const n = data.length / 4;
    for (let i = 0; i < data.length; i += 4) {
      r += data[i];
      g += data[i + 1];
      b += data[i + 2];
    }
    return [r / n, g / n, b / n];
  }, `data:image/png;base64,${base64}`);
}

test('carga con WebGL2', async ({ page }) => {
  // Si fallase, la web no se sirve bien bajo /workflow-landing o el motor no arranca.
  const errors = trackErrors(page);
  const response = await page.goto('./');
  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle(TAB_TITLE);
  const h1 = page.locator('h1');
  await expect(h1).toBeVisible();
  await expect(h1).toHaveText(H1);
  await expect(page.locator('canvas.stage-canvas')).toHaveCount(1);
  await expect(page.locator('html')).toHaveClass(/has-canvas/);
  await expect(page.locator('html')).toHaveClass(/is-stepped/);
  // Deja correr dos fotogramas: un error del bucle de dibujo saltaría aquí.
  await page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
  );
  expect(errors).toEqual([]);
});

test('?nowebgl=1&debug=1 cae al fallback CSS', async ({ page }) => {
  // Si fallase, el atajo sin WebGL dejaría canvas, ocultaría texto o activaría el modo pasos.
  const errors = trackErrors(page);
  await page.goto('./?nowebgl=1&debug=1');
  await expect(page.locator('.debug-hud')).toContainText('fallback CSS');
  await expect(page.locator('canvas')).toHaveCount(0);
  await expect(page.locator('html')).not.toHaveClass(/has-canvas/);
  await expect(page.locator('html')).not.toHaveClass(/is-stepped/);
  await expectTitlesVisible(page);
  expect(errors).toEqual([]);
});

test('sin WebGL2 cae al fallback CSS', async ({ page }) => {
  // Si fallase, un navegador sin WebGL2 rompería la página o dejaría un canvas vacío.
  const errors = trackErrors(page);
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      if (type === 'webgl2') return null;
      return original.call(this, type, ...args);
    };
  });
  await page.goto('./?debug=1');
  await expect(page.locator('.debug-hud')).toContainText('fallback CSS');
  await expect(page.locator('canvas')).toHaveCount(0);
  await expect(page.locator('html')).not.toHaveClass(/has-canvas/);
  await expect(page.locator('html')).not.toHaveClass(/is-stepped/);
  await expectTitlesVisible(page);
  expect(errors).toEqual([]);
});

test('rueda avanza y vuelve e ignora un gesto extra mientras dura', async ({ page }) => {
  // Si fallase, un gesto no lanzaría una sola transición.
  const errors = trackErrors(page);
  await page.goto('./?debug=1');
  const html = page.locator('html');
  const hud = page.locator('.debug-hud');
  await expect(html).toHaveClass(/is-stepped/);
  await expectIdle(page);
  await expect(hud).toContainText('forma 0.00');

  await page.mouse.move(400, 300);
  await page.mouse.wheel(0, 120);
  await expect(html).toHaveAttribute('data-busy', 'true');
  // Gesto opuesto durante la transición: se ignora sin encolar.
  await page.mouse.wheel(0, -120);
  await expect(html).toHaveAttribute('data-busy', 'false', { timeout: 6000 });
  await expect(page).toHaveURL(/#summary$/);
  await expect(hud).toContainText('forma 1.00');

  await page.waitForTimeout(250);
  await page.mouse.wheel(0, -120);
  await expect(html).toHaveAttribute('data-busy', 'true');
  await expect(html).toHaveAttribute('data-busy', 'false', { timeout: 6000 });
  await expect(page).toHaveURL(/#laptop$/);
  await expect(hud).toContainText('forma 0.00');
  expect(errors).toEqual([]);
});

test('teclado avanza, retrocede y no secuestra un botón', async ({ page }) => {
  // Si fallase, las flechas/Page/Space no moverían la escena o robarían teclas a un control.
  const errors = trackErrors(page);
  await page.goto('./?debug=1');
  const html = page.locator('html');
  const hud = page.locator('.debug-hud');
  await expectIdle(page);

  /** @param {string} key @param {string} hash @param {string} form */
  async function pressAndWait(key, hash, form) {
    await page.keyboard.press(key);
    await expect(html).toHaveAttribute('data-busy', 'true');
    await expect(html).toHaveAttribute('data-busy', 'false', { timeout: 6000 });
    await expect(page).toHaveURL(new RegExp(`${hash}$`));
    await expect(hud).toContainText(`forma ${form}`);
  }

  await pressAndWait('ArrowDown', '#summary', '1.00');
  await pressAndWait('Home', '#laptop', '0.00');
  await pressAndWait('End', '#care', '5.00');
  await pressAndWait('PageUp', '#rules', '4.00');
  await pressAndWait('Space', '#care', '5.00');

  await page.evaluate(() => {
    const button = document.createElement('button');
    button.id = 'probe';
    button.textContent = 'probe';
    document.body.append(button);
    button.focus();
  });
  const busyNow = () => page.evaluate(() => document.documentElement.dataset.busy);
  // En un botón solo se ignoran Espacio y Enter; las flechas siguen cambiando de escena.
  for (const key of ['Space', 'Enter']) {
    await page.keyboard.press(key);
    expect(await busyNow()).toBe('false');
  }
  await expect(page).toHaveURL(/#care$/);
  await expect(hud).toContainText('forma 5.00');
  await page.keyboard.press('ArrowUp');
  await expect(html).toHaveAttribute('data-busy', 'true');
  await expect(html).toHaveAttribute('data-busy', 'false', { timeout: 6000 });
  await expect(page).toHaveURL(/#rules$/);
  await expect(hud).toContainText('forma 4.00');

  // En un campo de formulario o editable no se mueve nada.
  await page.evaluate(() => {
    const input = document.createElement('input');
    input.id = 'field';
    document.body.append(input);
    input.focus();
  });
  for (const key of ['ArrowDown', 'Space', 'End', 'Home', 'Enter', 'PageDown']) {
    await page.keyboard.press(key);
    expect(await busyNow()).toBe('false');
  }
  await expect(page).toHaveURL(/#rules$/);

  await page.evaluate(() => {
    const editable = document.createElement('div');
    editable.contentEditable = 'true';
    editable.id = 'editable';
    document.body.append(editable);
    editable.focus();
  });
  for (const key of ['ArrowDown', 'Space', 'End']) {
    await page.keyboard.press(key);
    expect(await busyNow()).toBe('false');
  }
  await expect(page).toHaveURL(/#rules$/);
  expect(errors).toEqual([]);
});

test('./?debug=1#summary arranca en summary', async ({ page }) => {
  // Si fallase, el hash inicial se ignoraría o empezaría animando desde laptop.
  const errors = trackErrors(page);
  await page.goto('./?debug=1#summary');
  const html = page.locator('html');
  const hud = page.locator('.debug-hud');
  await expect(html).toHaveClass(/is-stepped/);
  await expectIdle(page);
  await expect(hud).toContainText('forma 1.00');
  await expect(page).toHaveURL(/#summary$/);
  const opacities = await page.evaluate(() =>
    [...document.querySelectorAll('[data-scene]')].map((s) => s.style.opacity)
  );
  expect(opacities).toEqual(['0', '1', '0', '0', '0', '0']);
  expect(errors).toEqual([]);
});

test.describe('con dedo', () => {
  test.use({ hasTouch: true });

  test('un deslizamiento avanza y un toque corto no', async ({ page, context }) => {
    // Si fallase, el dedo no distinguiría un gesto de un toque o cambiaría dos escenas.
    const errors = trackErrors(page);
    await page.goto('./?debug=1');
    const html = page.locator('html');
    await expect(html).toHaveClass(/is-stepped/);
    await expectIdle(page);
    const client = await context.newCDPSession(page);
    // Hora fija para cada evento: sin gráfica, el navegador de pruebas tarda y el gesto parecería lento.
    let clock = Date.now() / 1000;
    const touch = (type, points) =>
      client.send('Input.dispatchTouchEvent', { type, touchPoints: points, timestamp: (clock += 0.05) });

    await touch('touchStart', [{ x: 300, y: 400 }]);
    await touch('touchEnd', []);
    expect(await page.evaluate(() => document.documentElement.dataset.busy)).toBe('false');

    await touch('touchStart', [{ x: 300, y: 500 }]);
    await touch('touchMove', [{ x: 300, y: 420 }]);
    await touch('touchMove', [{ x: 300, y: 340 }]);
    await touch('touchEnd', []);
    await expect(html).toHaveAttribute('data-busy', 'true');
    await expect(html).toHaveAttribute('data-busy', 'false', { timeout: 6000 });
    await expect(page).toHaveURL(/#summary$/);
    expect(errors).toEqual([]);
  });
});

test.describe('con reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('de inicio: sin is-stepped y el scroll cambia la forma', async ({ page }) => {
    // Si fallase, el modo estático activaría pasos u ocultaría el texto al hacer scroll.
    const errors = trackErrors(page);
    await page.goto('./?debug=1');
    const html = page.locator('html');
    const hud = page.locator('.debug-hud');
    await expect(html).toHaveClass(/has-canvas/);
    await expect(html).not.toHaveClass(/is-stepped/);
    await expect(hud).toContainText('forma 0.00');
    await expectTitlesVisible(page);

    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expect(hud).toContainText('forma 5.00');
    await page.evaluate(() => window.scrollTo(0, document.querySelector('#summary').offsetTop));
    await expect(hud).toContainText('forma 1.00');
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(hud).toContainText('forma 0.00');
    expect(errors).toEqual([]);
  });
});

test('reduced motion en caliente quita y recupera el modo pasos', async ({ page }) => {
  // Si fallase, cambiar la preferencia en caliente dejaría el texto oculto o sin pasos.
  const errors = trackErrors(page);
  await page.goto('./?debug=1');
  const html = page.locator('html');
  const hud = page.locator('.debug-hud');
  await expect(html).toHaveClass(/is-stepped/);
  await expectIdle(page);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(html).not.toHaveClass(/is-stepped/);
  expect(await html.getAttribute('data-busy')).toBeNull();
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(hud).toContainText('forma 5.00');
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(hud).toContainText('forma 0.00');

  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(html).toHaveClass(/is-stepped/);
  await expectIdle(page);
  await expect(hud).toContainText('forma 0.00');
  expect(errors).toEqual([]);
});

test('webglcontextlost quita has-canvas e is-stepped y deja todo visible', async ({ page }) => {
  // Si fallase, perder la gráfica dejaría el texto oculto o el modo pasos colgado.
  const errors = trackErrors(page);
  await page.goto('./?debug=1');
  const html = page.locator('html');
  await expect(html).toHaveClass(/has-canvas/);
  await expect(html).toHaveClass(/is-stepped/);
  await page.evaluate(() => {
    const canvas = document.querySelector('canvas.stage-canvas');
    const gl = canvas instanceof HTMLCanvasElement ? canvas.getContext('webgl2') : null;
    const ext = gl?.getExtension('WEBGL_lose_context');
    if (ext) ext.loseContext();
    else canvas?.dispatchEvent(new Event('webglcontextlost'));
  });
  await expect(html).not.toHaveClass(/has-canvas/);
  await expect(html).not.toHaveClass(/is-stepped/);
  await expect(page.locator('canvas')).toHaveCount(0);
  await expect(page.locator('.debug-hud')).toContainText('fallback CSS');
  const state = await page.evaluate(() => ({
    busy: document.documentElement.hasAttribute('data-busy'),
    opacities: [...document.querySelectorAll('[data-scene]')].map((s) => getComputedStyle(s).opacity),
  }));
  expect(state.busy).toBe(false);
  expect(state.opacities).toEqual(['1', '1', '1', '1', '1', '1']);
  await expectTitlesVisible(page);
  expect(errors).toEqual([]);
});

test('reduced motion: los cielos de las seis escenas se distinguen', async ({ page }) => {
  // Si fallase, la paleta de la escena no llegaría al cielo o el scroll no la cambiaría.
  const errors = trackErrors(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./?debug=1');
  const hud = page.locator('.debug-hud');
  await expect(hud).toContainText('forma 0.00');
  // Margen izquierdo, abajo: sin texto ni figura, y donde más cambia el color.
  const clip = { x: 8, y: 470, width: 60, height: 48 };
  const laptop = await meanColor(page, clip);
  await page.evaluate(() => window.scrollTo(0, document.querySelector('#summary').offsetTop));
  await expect(hud).toContainText('forma 1.00');
  const summary = await meanColor(page, clip);
  await page.evaluate(() => window.scrollTo(0, document.querySelector('#request').offsetTop));
  await expect(hud).toContainText('forma 2.00');
  const request = await meanColor(page, clip);
  await page.evaluate(() => window.scrollTo(0, document.querySelector('#relay').offsetTop));
  await expect(hud).toContainText('forma 3.00');
  const relay = await meanColor(page, clip);
  await page.evaluate(() => window.scrollTo(0, document.querySelector('#rules').offsetTop));
  await expect(hud).toContainText('forma 4.00');
  const rules = await meanColor(page, clip);
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(hud).toContainText('forma 5.00');
  const care = await meanColor(page, clip);
  const diff = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  expect(diff(laptop, summary)).toBeGreaterThan(60);
  expect(diff(summary, request)).toBeGreaterThan(20);
  // Media mañana y mediodía son los dos azules: se distinguen menos que el resto.
  expect(diff(request, relay)).toBeGreaterThanOrEqual(15);
  expect(diff(summary, relay)).toBeGreaterThanOrEqual(30);
  expect(diff(relay, rules)).toBeGreaterThanOrEqual(30);
  expect(diff(rules, care)).toBeGreaterThanOrEqual(30);
  expect(errors).toEqual([]);
});

test('la marca y el enlace a GitHub están en portada y en care/, y el botón antiguo no existe', async ({ page }) => {
  const errors = trackErrors(page);
  const portfolio = 'https://bruno-buendia-dev-portfolio.vercel.app/';
  const github = 'https://github.com/brunobuendialegaz/workflow-landing';

  for (const path of ['./?debug=1#care', './care/']) {
    await page.goto(path);
    if (path.includes('debug')) await expectIdle(page);
    const home = page.locator('.brand-home');
    await expect(home).toBeVisible();
    await expect(home).toHaveText('BrunoBDev');
    await expect(home).toHaveAttribute('href', portfolio);
    await expect(home).toHaveAttribute('target', '_blank');
    await expect(home).toHaveAttribute('rel', 'noopener');

    const code = page.locator('.brand-github');
    await expect(code).toBeVisible();
    await expect(code).toHaveAttribute('href', github);
    await expect(code).toHaveAttribute('aria-label', 'Ver el código en GitHub');
    await expect(code).toHaveAttribute('target', '_blank');
    await expect(code).toHaveAttribute('rel', 'noopener');

    await expect(page.locator('.scene-link')).toHaveCount(0);
    await expect(page.locator('main')).not.toContainText('Ver el código en GitHub');
  }
  expect(errors).toEqual([]);
});
