import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { pwaOptions } from './pwaConfig';

it('precache inclui as fontes woff2', () => {
  expect(pwaOptions.workbox?.globPatterns?.[0]).toMatch(/woff2/);
});
it('main importa só o subset latin das duas fontes', () => {
  const main = readFileSync('src/main.tsx', 'utf-8');
  expect(main).toMatch(/@fontsource\/nunito\/latin-500\.css/);
  expect(main).toMatch(/@fontsource\/nunito\/latin-700\.css/);
  expect(main).toMatch(/@fontsource\/nunito\/latin-800\.css/);
  expect(main).toMatch(/@fontsource\/baloo-2\/latin-700\.css/);
  expect(main).toMatch(/@fontsource\/baloo-2\/latin-800\.css/);
  expect(main).not.toMatch(/fonts\.googleapis/);
});
