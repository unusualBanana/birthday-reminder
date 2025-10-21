module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/tests/infrastructure'],
  testMatch: ['**/infrastructure/**/*.test.ts'],
  collectCoverageFrom: [
    'src/infrastructure/**/*.ts',
    '!src/infrastructure/**/*.d.ts',
    '!src/infrastructure/**/__tests__/**',
  ],
  coverageThreshold: {
    global: {
      branches: 80,
      functions: 80,
      lines: 80,
      statements: 80,
    },
  },
  setupFilesAfterEnv: ['<rootDir>/tests/infrastructure/setup/jest-setup.ts'],
  testTimeout: 60000, // Infrastructure tests may take longer
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '^@/domain/(.*)$': '<rootDir>/src/domain/$1',
    '^@/application/(.*)$': '<rootDir>/src/application/$1',
    '^@/infrastructure/(.*)$': '<rootDir>/src/infrastructure/$1',
    '^@/presentation/(.*)$': '<rootDir>/src/presentation/$1',
  },
  transform: {
    '^.+\\.ts$': 'ts-jest',
  },
  moduleFileExtensions: ['ts', 'js', 'json'],
  verbose: true,
  // Run infrastructure tests serially to avoid conflicts
  maxWorkers: 1,
  // Detect open handles for cleanup verification
  detectOpenHandles: true,
  forceExit: true,
};
