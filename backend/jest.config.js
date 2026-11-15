// NestJS 12 ships as ES modules. The app runs them natively (Node 24 require(esm)),
// but Jest's CommonJS runtime cannot, so those packages are transpiled for tests only.
const esmPackages = ['@nestjs'].join('|');

module.exports = {
  moduleFileExtensions: ['js', 'json', 'ts'],
  rootDir: 'src',
  testRegex: '.*\\.spec\\.ts$',
  transform: {
    '^.+\\.ts$': 'ts-jest',
    // ESM -> CommonJS for the packages listed above (import.meta and require shims handled).
    '^.+\\.js$': '<rootDir>/../jest.esm-transform.js',
  },
  transformIgnorePatterns: [`node_modules/(?!(${esmPackages})/)`],
  collectCoverageFrom: ['**/*.(t|j)s'],
  coverageDirectory: '../coverage',
  testEnvironment: 'node',
};
