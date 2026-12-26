import { defineJestConfig } from '@nx/jest';

export default defineJestConfig({
  globalTeardown: '<rootDir>/platform/test-teardown.ts',
  testEnvironment: 'node',
  testMatch: ['<rootDir>/platform/**/*.spec.ts'],
  transform: {
    '^.+\.ts$': 'ts-jest',
  },
  testTimeout: 10000,
  verbose: true,
});