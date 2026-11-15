// Test-only transformer for ESM packages in node_modules (see jest.config.js).
// CommonJS already provides `require`, so ESM shims like
// `const require = createRequire(import.meta.url)` are dropped before Babel converts the rest.
const babelJest = require('babel-jest').default;

const babel = babelJest.createTransformer({
  babelrc: false,
  configFile: false,
  presets: [['@babel/preset-env', { targets: { node: 'current' }, modules: 'commonjs' }]],
  plugins: ['babel-plugin-transform-import-meta'],
});

const SHIM = /^\s*const require\s*=\s*(?:\w+\.)?createRequire\(import\.meta\.url\);?\s*$/gm;

module.exports = {
  ...babel,
  process(source, filename, options) {
    return babel.process(source.replace(SHIM, ''), filename, options);
  },
  getCacheKey(source, filename, options) {
    return babel.getCacheKey(source.replace(SHIM, ''), filename, options);
  },
};
