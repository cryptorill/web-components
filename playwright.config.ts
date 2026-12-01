import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './src/components',
  testMatch: '**/*.e2e.ts',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 1,
  workers: process.env.CI ? 1 : undefined,
  // A single navigation occasionally stalls on a cold/contended server. Give
  // each test enough headroom so a slow page load does not fail the suite.
  timeout: 60_000,
  reporter: 'html',
  use: {
    baseURL: 'http://localhost:3333',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: {
    // Serve the pre-built static `www` output instead of the Stencil dev
    // server. `stencil build --dev --watch --serve` compiles on demand and
    // intermittently stalls under parallel workers, which made `page.goto`
    // exceed the test timeout. A static server is deterministic and fast.
    command: 'bun run build && bun run serve:www',
    url: 'http://localhost:3333',
    reuseExistingServer: !process.env.CI,
    timeout: 180 * 1000,
  },
});
