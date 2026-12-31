/** @jest-environment node */

import { runInNewContext } from 'node:vm';

const { transformSync } = require('@babel/core');
const { rollup } = require('rollup');
const hookImports = require('../../../scripts/babel-hook-imports');

function compile(code: string) {
  return transformSync(code, { babelrc: false, configFile: false, plugins: [hookImports] })
    .code as string;
}

async function bundleEntry(entry: string) {
  const modules: Record<string, string> = {
    entry: compile(entry),
    '@sheinx/hooks': 'import * as util from "helpers"; export { util };',
    helpers: 'export * from "functions";',
    functions: `
      export const isNumber = value => typeof value === "number";
      export function label() { return this === undefined ? 'detached' : 'bound' }
      export const unused = () => "unused-helper";
    `,
  };
  const bundle = await rollup({
    input: 'entry',
    plugins: [
      { name: 'fixture', resolveId: (id: string) => id, load: (id: string) => modules[id] },
    ],
  });
  try {
    const { output } = await bundle.generate({ format: 'cjs' });
    return output[0];
  } finally {
    await bundle.close();
  }
}

describe('Modern UMD hooks imports', () => {
  it('retains the requested functions without including the whole namespace', async () => {
    const { code, modules } = await bundleEntry(`
      import { util as tools } from '@sheinx/hooks';
      const { isNumber: numeric, label } = tools;
      export const result = [numeric(42), numeric("42"), label()];
    `);
    const context = { exports: { result: [] } };
    runInNewContext(code, context, { contextCodeGeneration: { strings: false, wasm: false } });
    expect(context.exports.result).toEqual([true, false, 'detached']);
    expect(code).not.toContain('unused-helper');
    expect(modules).not.toHaveProperty('helpers');
    expect(() => hookImports.checkNamespace(modules, 'helpers')).not.toThrow();
  });

  it('detects a namespace even when the re-export file has no code of its own', async () => {
    const { code, modules } = await bundleEntry(`
      import { util } from '@sheinx/hooks';
      export const result = util;
    `);
    expect(code).toContain('unused-helper');
    expect(modules.helpers.renderedLength).toBe(0);
    expect(() => hookImports.checkNamespace(modules, 'helpers')).toThrow(
      'Unexpected hooks utility namespace',
    );
  });

  it('leaves defaults, computed keys, rest, shadowed values and unrelated imports intact', () => {
    const code = compile(`
      import { util } from '@sheinx/hooks';
      import { util as other } from 'other';
      const { a = 1 } = util;
      const { [name]: b } = util;
      const { c, ...rest } = util;
      const { d } = other;
      function example(util) { const { e } = util; return e; }
    `);
    expect(code.match(/\}\s*=\s*util;/g)).toHaveLength(4);
    expect(code).toMatch(/\}\s*=\s*other;/);
  });
});
