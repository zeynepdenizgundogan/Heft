/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  moduleNameMapper: {
    '^@content$': '<rootDir>/content/index.ts',
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  testMatch: ['**/*.test.ts', '**/*.test.tsx'],
  testPathIgnorePatterns: ['/node_modules/', '/\\.claude/', '/dist/'],
  modulePathIgnorePatterns: ['<rootDir>/\\.claude/', '<rootDir>/dist/'],
};
