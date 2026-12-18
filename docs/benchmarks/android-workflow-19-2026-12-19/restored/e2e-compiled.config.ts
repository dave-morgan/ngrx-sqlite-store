import { defineConfig } from '@playwright/test';
import path from 'node:path';
import base from '../../../playwright.config';

const ports = { classic: 4315, sqlite: 4316 };

export default defineConfig(base, {
  testDir: path.resolve('projects/harness/e2e'),
  outputDir: path.resolve('.tmp/phase19b/restored/e2e-compiled-results'),
  use: { ...base.use, trace: 'retain-on-failure' },
  projects: base.projects!.map((project) => ({
    ...project,
    use: { ...project.use, baseURL: `http://127.0.0.1:${ports[project.name as keyof typeof ports]}`,
      trace: 'retain-on-failure' },
  })),
  webServer: Object.entries(ports).map(([name, port]) => ({
    cwd: path.resolve('.'),
    command: `node .tmp/phase19b/restored/static-e2e-server.cjs ${name} ${port}`,
    url: `http://127.0.0.1:${port}`,
    reuseExistingServer: false,
    timeout: 180_000,
  })),
});
