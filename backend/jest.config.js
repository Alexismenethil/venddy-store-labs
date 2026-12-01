const transform = {
  '^.+\\.ts$': [
    '@swc/jest',
    {
      jsc: { parser: { syntax: 'typescript' }, target: 'es2022' },
      module: { type: 'commonjs' },
    },
  ],
};

const proyecto = (nombre, extra = {}) => ({
  displayName: nombre,
  testEnvironment: 'node',
  testMatch: [`<rootDir>/tests/${nombre}/**/*.test.ts`],
  transform,
  ...extra,
});

/** @type {import('jest').Config} */
module.exports = {
  testTimeout: 20_000,
  projects: [
    proyecto('unidad'),
    proyecto('integracion', {
      globalSetup: '<rootDir>/tests/ayuda/preparar-base-de-pruebas.ts',
      setupFiles: ['<rootDir>/tests/ayuda/exigir-base-de-pruebas.ts'],
    }),
    proyecto('arquitectura'),
  ],
  collectCoverageFrom: ['src/**/*.ts', '!src/generated/**'],
  coverageProvider: 'v8',
  coverageReporters: ['text', 'text-summary', 'lcov', 'html', 'json-summary'],
  coverageThreshold: {
    global: { branches: 80, functions: 80, lines: 80, statements: 80 },
  },
};
