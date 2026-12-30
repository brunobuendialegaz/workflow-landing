import { defineConfig, devices } from '@playwright/test';

const baseURL = 'http://localhost:4322/workflow-landing/';

export default defineConfig({
  testDir: 'tests',
  // Solo *.spec.js: los *.test.js quedan para Vitest (tarea 03).
  testMatch: '**/*.spec.js',
  // WebGL2 por software ocupa mucha CPU: dos navegadores a la vez evitan tiempos agotados.
  workers: 2,
  forbidOnly: !!process.env.CI,
  webServer: {
    // --ignore-lock evita que Astro, si lo lanza un agente, mande el servidor a segundo plano
    // y Playwright lo dé por muerto. El puerto 4322 evita chocar con `npm run dev` (4321).
    command: 'npm run build && npm run preview -- --port 4322 --ignore-lock',
    url: baseURL,
    reuseExistingServer: false,
  },
  use: {
    baseURL,
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        // WebGL2 por software, para máquinas sin gráfica.
        launchOptions: {
          args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
        },
      },
    },
  ],
});
