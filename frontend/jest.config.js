const nextJest = require('next/jest');

const crearConfiguracion = nextJest({ dir: './' });

/** @type {import('jest').Config} */
module.exports = crearConfiguracion({
  testEnvironment: 'jsdom',
  testMatch: ['<rootDir>/tests/**/*.test.{ts,tsx}'],
  setupFilesAfterEnv: ['<rootDir>/tests/preparar.ts'],
  moduleNameMapper: { '^@/(.*)$': '<rootDir>/src/$1' },
  collectCoverageFrom: ['src/**/*.{ts,tsx}', '!src/lib/tipos-api.ts'],
  coverageProvider: 'v8',
  coverageReporters: ['text-summary', 'lcov', 'json-summary'],
  coverageThreshold: { global: { lines: 80, statements: 80, branches: 80 } },
});
