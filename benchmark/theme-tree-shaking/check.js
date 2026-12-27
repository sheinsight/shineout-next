// Run after pnpm build:pkg with node benchmark/theme-tree-shaking/check.js.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { gzipSync } = require('node:zlib');
const webpack = require('webpack');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'theme-bundle-'));
process.once('exit', () => fs.rmSync(dir, { recursive: true, force: true }));

const packages = path.resolve(__dirname, '../../packages');
// The published style package has esm/ at its root. Recreate that layout so its
// sideEffects globs keep normalize.js and the JSS insertion point in the bundle.
const style = path.join(packages, 'shineout-style');
const stagedStyle = path.join(dir, 'style');
fs.cpSync(path.join(style, 'dist/esm'), path.join(stagedStyle, 'esm'), { recursive: true });
const { sideEffects } = require('../../packages/shineout-style/package.json');
fs.writeFileSync(path.join(stagedStyle, 'package.json'), JSON.stringify({ sideEffects }));

const entries = ['Button', 'Divider', 'Spin', 'Tokens'];
const entry = {};
for (const name of entries) {
  entry[name] = path.join(dir, name + '.mjs');
  fs.writeFileSync(entry[name], `import { ${name} } from 'shineout'; window.demo = ${name};`);
}

const config = {
  mode: 'production',
  entry,
  devtool: false,
  externals: { react: 'React', 'react-dom': 'ReactDOM' },
  resolve: {
    modules: ['node_modules', path.join(style, 'node_modules')],
    alias: {
      '@sheinx/shineout-style': path.join(stagedStyle, 'esm/index.js'),
      shineout: path.join(packages, 'shineout'),
      '@sheinx/base': path.join(packages, 'base'),
    },
  },
  optimization: { splitChunks: false },
  output: { path: dir, filename: '[name].js' },
};

webpack(config, (error, stats) => {
  if (error) throw error;
  if (stats.hasErrors()) throw new Error(stats.toString('errors-only'));

  const bundles = {};
  for (const name of entries) {
    const js = fs.readFileSync(path.join(dir, name + '.js'));
    console.log(name, js.length, 'bytes, gzip', gzipSync(js).length, 'bytes');
    bundles[name] = js.toString();
  }

  // Check the emitted code, not the list of modules parsed by webpack.
  const markers = {
    'shineout-next-normalize__': ['Button', 'Divider', 'Spin'],
    'shineout-next-jss-insertion-point__': ['Button', 'Divider', 'Spin'],
    buttonPrimaryBackgroundColor: ['Button', 'Tokens'],
    lineHeightDynamic: ['Button', 'Tokens'],
    spinColor: ['Button', 'Spin', 'Tokens'],
    dividerBorderColor: ['Divider', 'Tokens'],
    tableCellPaddingX: ['Tokens'],
    tagDefaultFontColor: ['Tokens'],
  };
  for (const [key, consumers] of Object.entries(markers)) {
    for (const name of entries) {
      assert.equal(bundles[name].includes(key), consumers.includes(name), name + ' / ' + key);
    }
  }
});
