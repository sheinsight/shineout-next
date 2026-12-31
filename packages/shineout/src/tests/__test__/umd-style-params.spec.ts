/** @jest-environment node */
import { runInNewContext } from 'node:vm';

const minifyUmd = require('../../../scripts/minify-umd');
const { parseSync, transformSync, types } = require('@babel/core');
const share = require('../../../scripts/babel-umd-constants');

const tokens = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'];
function build(extra = '', rule = '', before = '') {
  const source = `
  var Shineout = (function(exports) {
    'use strict';
    const steps = [];
    function set(key) { steps.push(key); return key.toUpperCase() }
    function styled(sheet) { steps.push('styled'); return sheet }
    ${before}
    const a = set('a'), b = set('b');
    set('skip'), set('next');
    const c = set('c'), d = set('d'), e = set('e'), f = set('f'),
          g = set('g'), h = set('h'), i = set('i');
    steps.push('ready');
    const late = { get label(){steps.push('read');return 'later'} };
    const result = styled({a,b,c,d,e,f,g,h,i, label: late.label, ${rule}});
    ${extra}
    return {result, steps, exports};
  })({});
  `;
  const { code, metadata } = transformSync(source, {
    configFile: false,
    babelrc: false,
    sourceType: 'script',
    plugins: [[share, { theme: { names: new Set(tokens), set: 'set' } }]],
  });
  const value = runInNewContext(
    code + '\nShineout;',
    {},
    {
      contextCodeGeneration: { strings: false, wasm: false },
    },
  );
  return { ...value, count: metadata.styleParams, grouped: metadata.sheetHelpers?.size };
}

describe('Modern UMD style parameters', () => {
  it('keeps token writes in place and defers sheet reads until registration', () => {
    const { result, steps, count } = build();
    expect(count).toBe(9);
    expect(steps).toEqual([
      'a',
      'b',
      'skip',
      'next',
      'c',
      'd',
      'e',
      'f',
      'g',
      'h',
      'i',
      'ready',
      'read',
      'styled',
    ]);
    expect(result).toEqual({
      a: 'A',
      b: 'B',
      c: 'C',
      d: 'D',
      e: 'E',
      f: 'F',
      g: 'G',
      h: 'H',
      i: 'I',
      label: 'later',
    });
  });

  it('leaves a shared token accessible outside the sheet', () => {
    const { result, exports: api, count } = build('exports.read = () => a;');
    expect(count).toBe(8);
    expect(api.read()).toBe('A');
    expect(result.a).toBe('A');
  });

  it('does not read a delayed sheet at an earlier registration before its tokens exist', () => {
    const shared = Array.from({ length: 100 }, (_, n) => `prop${n}: "common-${n}"`).join(',');
    const { result, steps, count, grouped } = build(
      '',
      shared,
      `
      const first = styled({${shared}});
      const space = "${'x'.repeat(46000)}";
    `,
    );
    expect(grouped).toBe(1);
    expect(count).toBe(0);
    expect(result.i).toBe('I');
    expect(steps.slice(0, 3)).toEqual(['styled', 'a', 'b']);
    expect(steps.slice(-3)).toEqual(['ready', 'read', 'styled']);
  });

  it('carries the generated token bindings through the complete minifier', async () => {
    const source = `
      var Shineout = (function(exports) {
        'use strict';
        const writes = [];
        function createVariableStore(base, lookup) {
          const variables = {...base};
          const set = (key, value) => {
            writes.push(key);
            return variables[key] = lookup(value);
          };
          const add = group => Object.keys(group).forEach(key => set(key, group[key]));
          return {variables, set, add};
        }
        function createVariables(base, groups, lookup = getTokenValue) {
          const { variables, add } = createVariableStore(base, lookup);
          groups.forEach(add);
          return variables;
        }
        function getTokenValue(value) { return 'var-' + value; }
        function styled(sheet) { writes.push('registered'); return sheet; }
        const base = {};
        const fields = {ink:'blue', shadow:'black', fill:'white', size:'small', weight:'bold'};
        const groups = [fields];
        const Tokens = createVariables(base, groups);
        writes.push('ready');
        const style = styled({color:Tokens.ink, shadow:Tokens.shadow, background:Tokens.fill,
          fontSize:Tokens.size, fontWeight:Tokens.weight});
        exports.Tokens = Tokens;
        return {writes, style, styled, read: () => Tokens.ink, tokens: exports.Tokens};
      })({});
    `;
    const map = JSON.stringify({
      version: 3,
      sources: ['style.js'],
      sourcesContent: [source],
      names: [],
      mappings: 'AAAA',
    });
    const { code } = await minifyUmd({ code: source, map }, 'output.js');
    const ast = parseSync(code, { configFile: false, babelrc: false });
    const params: number[] = [];
    types.traverseFast(ast, (node: { type: string; params: unknown[] }) => {
      if (node.type === 'FunctionDeclaration') params.push(node.params.length);
    });
    expect(params).toContain(5);
    const value = runInNewContext(
      code + '\nShineout;',
      {},
      {
        contextCodeGeneration: { strings: false, wasm: false },
      },
    );
    expect(value.writes).toEqual([
      'ink',
      'shadow',
      'fill',
      'size',
      'weight',
      'ready',
      'registered',
    ]);
    value.tokens.ink = 'new';
    expect(value.read()).toBe('new');
    expect(value.style).toEqual({
      color: 'var-blue',
      shadow: 'var-black',
      background: 'var-white',
      fontSize: 'var-small',
      fontWeight: 'var-bold',
    });
  });

  it('keeps lexical arguments and avoids shadowing generated names', () => {
    const inherited = build('', 'same: arguments[0] === exports');
    expect(inherited.count).toBe(0);
    expect(inherited.result.same).toBe(true);
    const collision = build('', 'value: _style', 'const _style = 42;');
    expect(collision.count).toBe(9);
    expect(collision.result.value).toBe(42);
  });
});
