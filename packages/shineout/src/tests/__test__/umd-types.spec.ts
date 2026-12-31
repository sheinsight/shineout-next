/** @jest-environment node */
import { runInNewContext } from 'node:vm';

const { rollup } = require('rollup');
const minify = require('../../../scripts/minify-umd');

async function build(first = '', extra = '') {
  const modules: Record<string, string> = {
    entry: 'export * as TYPE from "types";' + extra,
    types: `
      export * as Alert from 'alert';
      export * as Table from 'table';
      export * as Tree from 'tree';
    `,
    alert: first,
    table: '',
    tree: '',
  };
  const bundle = await rollup({
    input: 'entry',
    plugins: [
      { name: 'fixture', resolveId: (id: string) => id, load: (id: string) => modules[id] },
    ],
  });
  try {
    const { output } = await bundle.generate({
      format: 'iife',
      name: 'Shineout',
      generatedCode: 'es2015',
      sourcemap: true,
    });
    const { code } = await minify(output[0], 'fixture.js');
    const lib = runInNewContext(
      code + '\nShineout;',
      {},
      {
        contextCodeGeneration: { strings: false, wasm: false },
      },
    );
    return { code: code as string, types: lib.TYPE, alias: lib.alias };
  } finally {
    await bundle.close();
  }
}

describe('Standalone UMD type namespaces', () => {
  it('shares the initializer and gives each empty namespace its own frozen identity', async () => {
    const { types, code } = await build();
    expect(code.match(/\.freeze\(/g)).toHaveLength(1);
    expect(Object.keys(types)).toEqual(['Alert', 'Table', 'Tree']);
    const entries = [types.Alert, types.Table, types.Tree];
    expect(new Set(entries).size).toBe(3);
    expect(Object.getOwnPropertyDescriptor(types, 'Table')).toEqual({
      value: entries[1],
      configurable: false,
      enumerable: true,
      writable: false,
    });
    expect(types.Table).toBe(entries[1]);
    for (const value of [types, ...entries]) {
      expect(Object.getPrototypeOf(value)).toBeNull();
      expect(Object.isFrozen(value)).toBe(true);
      expect(Object.getOwnPropertyDescriptor(value, Symbol.toStringTag)).toEqual({
        value: 'Module',
        configurable: false,
        enumerable: false,
        writable: false,
      });
    }
    for (const value of entries) expect(Reflect.ownKeys(value)).toEqual([Symbol.toStringTag]);
  });

  it('retains the same namespace when another export uses it', async () => {
    const { types, alias } = await build('', 'export * as alias from "table";');
    expect(alias).toBe(types.Table);
    expect(Object.getPrototypeOf(alias)).toBeNull();
    expect(alias).not.toBe(types.Alert);
  });

  it('preserves a real runtime export even if the surrounding interfaces are empty', async () => {
    const { types } = await build('export const label = "included";');
    expect(types.Alert.label).toBe('included');
    expect(Object.keys(types.Alert)).toEqual(['label']);
    expect(Object.keys(types.Table)).toEqual([]);
    expect(types.Table).not.toBe(types.Tree);
  });
});
