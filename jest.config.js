/** Core music logic runs in plain Node (no React Native needed). */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/src/core', '<rootDir>/src/data'],
  testPathIgnorePatterns: ['store'],
};
