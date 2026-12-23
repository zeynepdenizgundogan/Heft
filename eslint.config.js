const { readdirSync } = require('node:fs');
const { join } = require('node:path');

const { defineConfig, globalIgnores } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

const FEATURES = readdirSync(join(__dirname, 'src/features')).join('|');
const OFFLINE = 'Only the podcast helper module may use the network (CLAUDE.md, rule 1).';
const NETWORK_GLOBALS = ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource'];

const networkImports = {
  regex: '^(expo/fetch|axios|ky|got|node:https?|https?)$',
  message: OFFLINE,
};
const featureInternals = {
  regex: '^@/features/[^/]+/.+',
  message: "Import a feature only through its index.ts, for example '@/features/words'.",
};
const relativeFeature = {
  regex: `^(\\.\\./)+(features/)?(${FEATURES})(/.*)?$`,
  message: "Reach other features through '@/features/<name>', not a relative path.",
};
const upwardImports = {
  regex: '^(@/(features|app)|(\\.\\./)+(features|app))(/.*)?$',
  message: 'data/ and shared/ must not depend on features or routes.',
};

const restrictImports = (...patterns) => ({
  'no-restricted-imports': ['error', { patterns }],
});

module.exports = defineConfig([
  globalIgnores(['.claude/**', 'dist/**', '.expo/**', 'expo-env.d.ts']),
  expoConfig,
  { files: ['tools/service-worker.js'], languageOptions: { globals: { caches: 'readonly', self: 'readonly' } } },
  {
    // The server has its own packages, which are not installed when lint runs. Its own type check
    // and tests find a wrong import.
    files: ['worker/**'],
    rules: { 'import/no-unresolved': 'off' },
  },
  { files: ['eslint.config.js'], languageOptions: { globals: { __dirname: 'readonly' } } },
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      ...restrictImports(networkImports, featureInternals, relativeFeature),
      'max-lines': ['error', { max: 200, skipBlankLines: true, skipComments: true }],
      'no-restricted-globals': [
        'error',
        ...NETWORK_GLOBALS.map((name) => ({ name, message: OFFLINE })),
      ],
      'no-restricted-properties': [
        'error',
        ...['window', 'globalThis', 'global', 'self'].flatMap((object) =>
          NETWORK_GLOBALS.map((property) => ({ object, property, message: OFFLINE })),
        ),
        { object: 'navigator', property: 'sendBeacon', message: OFFLINE },
      ],
    },
  },
  {
    files: ['src/data/**/*.{ts,tsx}', 'src/shared/**/*.{ts,tsx}'],
    rules: restrictImports(networkImports, upwardImports),
  },
  {
    // The one exception to rule 1 so far: finding and preparing a podcast episode.
    files: ['src/data/podcastHelper/podcastHelper.ts'],
    rules: { 'no-restricted-globals': 'off' },
  },
]);
