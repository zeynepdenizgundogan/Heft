/** Checks that the project's own lint rules really catch what CLAUDE.md forbids. */
import { execFileSync } from 'node:child_process';

const cases = {
  fetch: ['src/features/words/x.ts', `export const load = () => fetch('x');`],
  helperFetch: ['src/data/podcastHelper/podcastHelper.ts', `export const load = () => fetch('x');`],
  fetchNextToHelper: ['src/data/podcastHelper/x.ts', `export const load = () => fetch('x');`],
  windowFetch: ['src/shared/lib/x.ts', `export const load = () => window.fetch('x');`],
  xhr: ['src/data/x.ts', `export const x = new XMLHttpRequest();`],
  webSocket: ['src/app/x.tsx', `export const x = new WebSocket('x');`],
  expoFetch: ['src/data/x.ts', `import { fetch as f } from 'expo/fetch';\nexport const x = f;`],
  deepAlias: ['src/features/today/x.ts', `export * from '@/features/words/model/savedWord';`],
  relativePath: ['src/features/today/hooks/x.ts', `export * from '../../words';`],
  routeToInternals: ['src/app/x.tsx', `export * from '@/features/words/hooks/x';`],
  dataToFeature: ['src/data/x.ts', `export * from '@/features/words';`],
  sharedToFeature: ['src/shared/ui/x.ts', `export * from '../../features/words';`],
  allowedImports: [
    'src/features/today/hooks/x.ts',
    `export * from '@/features/words';\nexport * from '../model/continueReading';`,
  ],
} as const;

// ESLint loads its config with import(), which Jest cannot run, so it gets its own process.
const LINT_ALL = `
  const { ESLint } = require('eslint');
  const eslint = new ESLint();
  const entries = Object.entries(JSON.parse(process.argv[1]));
  Promise.all(entries.map(async ([name, [filePath, code]]) => {
    const [result] = await eslint.lintText(code, { filePath });
    return [name, result.messages.map((message) => message.ruleId)];
  })).then((all) => console.log(JSON.stringify(Object.fromEntries(all))));`;

let hits: Record<keyof typeof cases, string[]>;
beforeAll(() => {
  const args = ['-e', LINT_ALL, JSON.stringify(cases)];
  hits = JSON.parse(execFileSync('node', args, { encoding: 'utf8' }));
}, 60_000);

it('bans every way to reach the network', () => {
  expect(hits.fetch).toContain('no-restricted-globals');
  expect(hits.windowFetch).toContain('no-restricted-properties');
  expect(hits.xhr).toContain('no-restricted-globals');
  expect(hits.webSocket).toContain('no-restricted-globals');
  expect(hits.expoFetch).toContain('no-restricted-imports');
});

it('lets only the podcast helper module use fetch', () => {
  expect(hits.helperFetch).toEqual([]);
  expect(hits.fetchNextToHelper).toContain('no-restricted-globals');
});

it('blocks imports across a boundary', () => {
  expect(hits.deepAlias).toContain('no-restricted-imports');
  expect(hits.relativePath).toContain('no-restricted-imports');
  expect(hits.routeToInternals).toContain('no-restricted-imports');
  expect(hits.dataToFeature).toContain('no-restricted-imports');
  expect(hits.sharedToFeature).toContain('no-restricted-imports');
});

it('allows a feature to use the index of another feature and its own files', () => {
  expect(hits.allowedImports).not.toContain('no-restricted-imports');
});
