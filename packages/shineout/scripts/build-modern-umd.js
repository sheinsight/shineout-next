const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { gunzipSync, gzipSync } = require('node:zlib');
const { transformAsync } = require('@babel/core');
const { gzipAsync } = require('@gfx/zopfli');
const commonjs = require('@rollup/plugin-commonjs');
const { nodeResolve } = require('@rollup/plugin-node-resolve');
const replace = require('@rollup/plugin-replace');
const { rollup } = require('rollup');
const minifyUmd = require('./minify-umd');
const localNames = require('./umd-local-names');
const checkModernUmd = require('./check-modern-umd');
const hookImports = require('./babel-hook-imports');
const utilityImports = require('./umd-utilities');

const packages = path.resolve(__dirname, '../..');
const file = path.resolve(__dirname, '../dist/dist/shineout.modern.min.js');
const filename = path.basename(file);
const staticPreset = path.join(__dirname, 'static-jss-preset.js');
const staticReactJss = path.join(__dirname, 'static-react-jss.js');
const styleHook = require.resolve('react-jss/src/createUseStyles');
const jssEntry = require.resolve('react-jss/src/jss');
const dateUtils = path.join(packages, 'hooks/src/components/use-datepicker/util.ts');
const styleEntry = path.join(packages, 'shineout-style/src/jss-style/index.tsx');

// Use the pinned JSS modules before legacy transforms expand classes and
// object rest/spread. Keep one copy of the engine for the hook and provider.
const jssSources = new Map(
  ['jss', 'jss-plugin-global', 'jss-plugin-nested', 'jss-plugin-props-sort'].map((name) => [
    name,
    require.resolve(`${name}/src/index.js`),
  ]),
);
const jssVersion = require('jss/package.json').version;
const input = path.join(packages, 'shineout/src/index.ts');
const workspace = new Map([['shineout', input]]);
for (const name of ['base', 'hooks', 'shineout-style', 'theme']) {
  workspace.set(`@sheinx/${name}`, path.join(packages, name, 'src/index.ts'));
}

// Compile the workspace sources together, before the legacy transforms add helpers.
const palettes = new Map();
const sources = {
  name: 'shineout-sources',
  resolveId(id, importer) {
    // Resolve the core, locale and plugins together from hooks' installed
    // Day.js. Its ES modules share one locale and avoid nested UMD wrappers.
    if (importer === dateUtils && (id === 'dayjs' || id.startsWith('dayjs/'))) {
      return require.resolve(id.replace(/^dayjs/, 'dayjs/esm'), {
        paths: [path.dirname(importer)],
      });
    }
    if (id === 'react-jss' && importer === styleEntry) return staticReactJss;
    if (jssSources.has(id)) return jssSources.get(id);
    if (id === 'jss-preset-default' && importer === jssEntry) {
      return staticPreset;
    }
    if (id === 'shineout-runtime') return '\0jsx-runtime';
    return workspace.get(id);
  },
  load(id) {
    // Use the host's element factory, including its own key, ref and default
    // prop handling. A bundled JSX runtime depends on a specific React version.
    if (id === '\0jsx-runtime') {
      return 'import * as React from "react"; export const { createElement, Fragment } = React;';
    }
  },
  async transform(code, id) {
    const vendor =
      /\/node_modules\/(?:react-jss|jss(?:-plugin-(?:global|nested|props-sort))?)\/src\/.*\.js$/.test(
        id.split(path.sep).join('/'),
      );
    if (!vendor && (!id.startsWith(packages + path.sep) || !/\.tsx?$/.test(id))) return;
    const jsx = !vendor && id.endsWith('.tsx');
    if (jsx) {
      assert.doesNotMatch(
        code,
        /__shineout(CreateElement|Fragment)\b/,
        'Reserved JSX binding in ' + id,
      );
    }
    const result = await transformAsync(code, {
      filename: id,
      assumptions: vendor ? { setPublicClassFields: true } : {},
      configFile: false,
      babelrc: false,
      sourceMaps: true,
      sourceFileName: id,
      presets: [
        [
          '@babel/preset-env',
          {
            targets: { chrome: '80', edge: '80', firefox: '83', safari: '14' },
            modules: false,
            bugfixes: true,
          },
        ],
        [
          '@babel/preset-react',
          {
            runtime: 'classic',
            useSpread: true,
            ...(jsx && { pragma: '__shineoutCreateElement', pragmaFrag: '__shineoutFragment' }),
          },
        ],
        '@babel/preset-typescript',
      ],
      plugins: [require('./babel-optimize-icons'), require('./babel-theme-palettes'), hookImports],
    });
    const palette = result.metadata.themePalette;
    if (palette) palettes.set(palette.name, palette.keys);
    // Append the import after TypeScript's unused-import pass so source map
    // positions are unchanged and Rollup can remove unused bindings.
    if (jsx) {
      result.code +=
        '\nimport { createElement as __shineoutCreateElement, Fragment as __shineoutFragment } from "shineout-runtime";';
    }
    return { code: result.code, map: result.map };
  },
};

// Keep the existing UMD contract, including AMD's two dependencies and the
// exports-only CommonJS fallback. All four branches return the same namespace.
const banner = `(function(root, factory) {
  if (typeof exports === 'object' && typeof module === 'object')
    module.exports = factory(require('react'), require('react-dom'));
  else if (typeof define === 'function' && define.amd) define(['react', 'react-dom'], factory);
  else if (typeof exports === 'object') exports.Shineout = factory(require('react'), require('react-dom'));
  else root.Shineout = factory(root.React, root.ReactDOM);
})(globalThis, function(React, ReactDOM) { 'use strict';`;

async function build() {
  const bundle = await rollup({
    input,
    external: ['react', 'react-dom'],
    onwarn(warning, report) {
      if (warning.code === 'MODULE_LEVEL_DIRECTIVE' && warning.message.includes('use client'))
        return;
      if (warning.code === 'UNRESOLVED_IMPORT') throw new Error(warning.message);
      report(warning);
    },
    plugins: [
      utilityImports(packages),
      sources,
      replace({
        preventAssignment: true,
        'process.env.NODE_ENV': JSON.stringify('production'),
        __SHINEOUT_STANDALONE__: 'true',
      }),
      replace({
        preventAssignment: true,
        include: /\/jss\/src\/Jss\.js$/,
        'process.env.VERSION': JSON.stringify(jssVersion),
      }),
      // These ES2015 built-ins are already required by the modern bundle.
      // Match complete probes in the two comparison modules only. Keep their
      // cross-realm, custom tag and DOM checks, which depend on the input.
      // Leave the first Promise probe intact. Rollup attaches the license
      // notice to that declaration and drops it with the unused binding.
      replace({
        include: [/\/deep-eql\/index\.js$/, /\/type-detect\/type-detect\.js$/],
        preventAssignment: true,
        "typeof WeakMap === 'function'": 'true',
        "typeof Symbol !== 'undefined'": 'true',
        "typeof Symbol.iterator !== 'undefined'": 'true',
        "typeof Symbol.toStringTag !== 'undefined'": 'true',
        "typeof Set !== 'undefined'": 'true',
        "typeof Map !== 'undefined'": 'true',
        "typeof WeakMap !== 'undefined'": 'true',
        "typeof WeakSet !== 'undefined'": 'true',
        "typeof DataView !== 'undefined'": 'true',
        "typeof Set.prototype.entries === 'function'": 'true',
        "typeof Map.prototype.entries === 'function'": 'true',
        "typeof Array.prototype[Symbol.iterator] === 'function'": 'true',
        "typeof String.prototype[Symbol.iterator] === 'function'": 'true',
        // Preserve the self check in type-detect. Its CommonJS global fallback
        // would otherwise probe window, global and self a second time.
        "typeof self === 'object' ? self : global": "typeof self === 'object' ? self : globalThis",
      }),
      // ES2020 provides globalThis, including in environments that disallow eval.
      replace({
        preventAssignment: true,
        include: [/\/jss\/src\/utils\/globalThis\.js$/, /\/symbol-observable\/es\/index\.js$/],
        "typeof globalThis !== 'undefined'": 'true',
        "Function('return this')()": 'globalThis',
      }),
      // Only the equality polyfill is redundant. React 16 and 17 still need
      // the subscription shim itself, including its server snapshot path.
      replace({
        preventAssignment: true,
        include: /\/use-sync-external-store\/cjs\/use-sync-external-store-shim\.production\.js$/,
        '"function" === typeof Object.is': 'true',
      }),
      // The bundled classnames entry always receives CommonJS exports. Its
      // own global and AMD branches must never run in the host page.
      replace({
        preventAssignment: true,
        include: /\/classnames\/index\.js$/,
        "typeof module !== 'undefined' && module.exports": 'true',
      }),
      nodeResolve({ extensions: ['.mjs', '.js', '.ts', '.tsx', '.json'], browser: true }),
      // Keep lazy wrappers for conditional requires and CommonJS cycles.
      commonjs({ transformMixedEsModules: true, strictRequires: 'auto' }),
    ],
  });
  try {
    const { output } = await bundle.generate({
      file,
      format: 'iife',
      name: 'Shineout',
      exports: 'named',
      globals: { react: 'React', 'react-dom': 'ReactDOM' },
      interop: 'auto',
      externalLiveBindings: false,
      generatedCode: 'es2015',
      sourcemap: true,
      banner,
      footer: 'return Shineout; });',
    });
    const chunks = output.filter((item) => item.type === 'chunk');
    assert.equal(chunks.length, 1);
    assert.ok(output.every((item) => item.type === 'chunk' || item.fileName === filename + '.map'));
    const [chunk] = chunks;
    assert.deepEqual(chunk.imports.slice().sort(), ['react', 'react-dom']);
    assert.deepEqual(chunk.dynamicImports, []);
    assert.ok(chunk.modules['\0jsx-runtime'], 'Expected the external React element factory');
    hookImports.checkNamespace(chunk.modules, path.join(packages, 'hooks/src/utils/index.ts'));
    assert.ok(chunk.modules[staticReactJss], 'Expected the static style hook');
    assert.ok(!chunk.modules[styleHook], 'Unexpected dynamic react-jss hook');
    assert.ok(chunk.modules[staticPreset], 'Expected the static JSS preset');
    const { code: minified, map } = await minifyUmd(chunk, filename, palettes);
    const code = await localNames(minified);
    checkModernUmd(code);
    const source = Buffer.from(code);
    // Let Zopfli choose block boundaries across the whole file.
    const compressed = await gzipAsync(source, { numiterations: 100, blocksplittingmax: 0 });
    assert.ok(gunzipSync(compressed).equals(source));
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file + '.map', map);
    await fs.writeFile(file + '.gz', compressed);
    await fs.writeFile(file, source);
    console.log(
      `${filename}: ${source.length} bytes, gzip: ${gzipSync(source).length}, precompressed: ${
        compressed.length
      }`,
    );
  } finally {
    await bundle.close();
  }
}

build().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
