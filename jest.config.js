/** @type {import('ts-jest').JestConfigWithTsJest} */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  testMatch: ['**/__tests__/**/*.test.ts'],
  moduleNameMapper: {
    // Allow tests to import from 'sfkit' as if it were the installed package
    '^sfkit$': '<rootDir>/src/index.ts',
  },
};
