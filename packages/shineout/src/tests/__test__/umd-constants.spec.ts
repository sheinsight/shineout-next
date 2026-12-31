import { SourceMap } from 'node:module';
import { runInNewContext } from 'node:vm';

const { transformSync } = require('@babel/core');
const shareConstants = require('../../../scripts/babel-umd-constants');
const minifyUmd = require('../../../scripts/minify-umd');

const values = Array(20).fill('"caption"').join(',');
const source = `
  var Shineout = (function(exports) {
    'use strict';
    const _string0 = 'module';
    const caption = 'label';
    const repeated = [${values}];
    const data = { caption, ['value']: 3, 'caption': 'last' };
    function render(_string1, obj) {
      const { caption, ...rest } = obj;
      return { caption, rest, local: _string1, outer: _string0, key: 'caption' };
    }
    exports.read = (obj) => obj?.caption?.('caption');
    exports.render = render;
    exports.data = data;
    exports.first = repeated[0];
    exports.values = repeated;
    return exports;
  })({});
`;

function compile(code: string) {
  return transformSync(code, {
    configFile: false,
    babelrc: false,
    sourceType: 'script',
    plugins: [shareConstants],
  }).code as string;
}

function bundle(code: string) {
  const map = {
    version: 3,
    sources: ['input.js'],
    sourcesContent: [code],
    names: [],
    mappings: 'AAAA',
  };
  return minifyUmd({ code, map: JSON.stringify(map) }, 'output.js');
}

function evaluate(code: string) {
  return runInNewContext(
    code + '\nShineout;',
    {},
    {
      contextCodeGeneration: { strings: false, wasm: false },
    },
  );
}

describe('Standalone UMD constants', () => {
  it('shares frequent literals without changing prop keys, order, rest or local bindings', () => {
    const code = compile(source);
    expect(code.match(/"caption"/g)).toHaveLength(1);
    // Render-time props and destructuring must keep static property names.
    expect(code).toMatch(/return \{\s*caption,/);
    expect(code).toMatch(/const \{\s*caption,\s*\.\.\.rest/);
    const lib = evaluate(code);
    expect(lib.first).toBe('caption');
    expect(Object.entries(lib.data)).toEqual([
      ['caption', 'last'],
      ['value', 3],
    ]);
    expect(lib.render('scope', { caption: 42, size: 12 })).toEqual({
      caption: 42,
      rest: { size: 12 },
      local: 'scope',
      outer: 'module',
      key: 'caption',
    });
  });

  it('shares primitive values without confusing them with strings or shadowed bindings', () => {
    const code = compile(`
      var Shineout = (function () {
        'use strict';
        const repeated = [${Array(20).fill('null, void 0, !0, !1, ""').join(',')}];
        return function (_string0, undefined, value = void 0) {
          const obj = { "": "empty", null: "literal" };
          return [
            repeated.length, _string0, undefined, value,
            null, void 0, !0, !1, "", "null", "undefined", "true", "false", obj[""], obj[null]
          ];
        };
      })();
    `);
    expect(code.match(/\bvoid 0\b/g)).toHaveLength(1);
    expect(code.match(/!0/g)).toHaveLength(1);
    expect(code.match(/!1/g)).toHaveLength(1);
    // The static empty key remains a literal.
    expect(code.match(/""/g)).toHaveLength(2);
    expect(evaluate(code)('local', 'shadow')).toEqual([
      100,
      'local',
      'shadow',
      undefined,
      null,
      undefined,
      true,
      false,
      '',
      'null',
      'undefined',
      'true',
      'false',
      'empty',
      'literal',
    ]);
  });

  it('leaves literal null prototypes in place when sharing other nulls', () => {
    const code = compile(`
      var Shineout = (function () {
        'use strict';
        const list = [${Array(20).fill('null').join(',')}];
        return [{ __proto__: null }, { "__proto__": null }, list];
      })();
    `);
    expect(code).toContain('__proto__: null');
    expect(code).toContain('"__proto__": null');
    expect(code.match(/\bnull\b/g)).toHaveLength(3);
    const [first, second, list] = evaluate(code);
    expect(Object.getPrototypeOf(first)).toBeNull();
    expect(Object.getPrototypeOf(second)).toBeNull();
    expect(list).toEqual(Array(20).fill(null));
  });

  it('preserves effects and exceptions in unary operands and skips delete targets', () => {
    const code = compile(`
      var Shineout = (function () {
        'use strict';
        const repeated = [${Array(20).fill('null, void 0, !0, !1, ""').join(',')}];
        return fn => [void fn(), !fn(), delete null, delete (void 0), delete "", repeated[0]];
      })();
    `);
    const fn = jest.fn().mockReturnValueOnce(1).mockReturnValueOnce(0);
    const run = evaluate(code);
    expect(run(fn)).toEqual([undefined, true, true, true, true, null]);
    expect(fn).toHaveBeenCalledTimes(2);
    expect(() =>
      run(() => {
        throw new Error('operand');
      }),
    ).toThrow('operand');
  });

  it('shares short string values without turning short method names into computed reads', () => {
    const code = compile(`
      var Shineout = (function() {
        const tags = [${Array(20).fill('"li", "div"').join(',')}];
        const props = { li: 1 };
        return (data) => [tags[0], tags[39], props.li, ${Array(20).fill('data.div()').join(',')}];
      })();
    `);
    expect(code.match(/"li"/g)).toHaveLength(1);
    expect(code.match(/"div"/g)).toHaveLength(1);
    expect(code).toMatch(/\bli: 1/);
    expect(code.match(/data\.div\(\)/g)).toHaveLength(20);
    expect(evaluate(code)({ div: () => 7 })).toEqual(['li', 'div', 1, ...Array(20).fill(7)]);
  });

  it('shares long names across distant reads while leaving a dense group of reads alone', () => {
    const gap = ' '.repeat(60000);
    const code = compile(`
      var Shineout = (function() {
        return data => [
          ${Array(4)
            .fill('data.longCaption, data.longCaption, data.longCaption')
            .join(',' + gap)}
          , ${Array(12).fill('data.nearCaption').join(',')}
        ];
      })();
    `);
    expect(code.match(/"longCaption"/g)).toHaveLength(1);
    expect(code.match(/data\.nearCaption/g)).toHaveLength(12);
    let count = 0;
    const read = evaluate(code);
    expect(
      read({
        get longCaption() {
          return ++count;
        },
        nearCaption: 'near',
      }),
    ).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, ...Array(12).fill('near')]);
  });

  it('declares the most used constants first without reordering any reads', () => {
    const code = compile(`
      var Shineout = (function() {
        const keys = [${values}, ${Array(24).fill('"message"').join(',')}];
        return [keys[0], keys[19], keys[20], keys[43]];
      })();
    `);
    expect(code.match(/"message"|"caption"/g)).toEqual(['"message"', '"caption"']);
    expect(evaluate(code)).toEqual(['caption', 'caption', 'message', 'message']);
  });

  it('balances frequency and capture only within the remaining single-character names', () => {
    // 51 parameters leave three names. The lower-frequency outside literal
    // must not displace current, even though it is local to the factory.
    const params = Array.from({ length: 51 }, (_, index) => 'p' + index);
    const code = compile(`
      var Shineout = (function(${params.join(',')}) {
        const keys = [${values}, ${Array(19).fill('"outside"').join(',')}];
        function first(obj) { return [${Array(12).fill('obj.current').join(',')}]; }
        function second(obj) { return [${Array(12).fill('obj.current').join(',')}]; }
        function message() { return [${Array(48).fill('"message"').join(',')}]; }
        return [first({ current: 1 })[0], second({ current: 2 })[11], keys[19], keys[20], message()[47]];
      })();
    `);
    expect(code.match(/"caption"|"current"|"outside"|"message"/g)).toEqual([
      '"message"',
      '"caption"',
      '"current"',
      '"outside"',
    ]);
    expect(evaluate(code)).toEqual([1, 2, 'caption', 'outside', 'message']);
  });

  it('keeps optional calls short-circuiting and reads the receiver once', () => {
    const lib = evaluate(compile(source));
    const read = jest.fn(
      () =>
        function (this: { id: number }, key: string) {
          return [this.id, key];
        },
    );
    const obj = {
      id: 7,
      get caption() {
        return read();
      },
    };
    expect(lib.read(null)).toBeUndefined();
    expect(lib.read({})).toBeUndefined();
    expect(lib.read(obj)).toEqual([7, 'caption']);
    expect(read).toHaveBeenCalledTimes(1);
  });

  it('keeps keys static for objects built in a loop or for each instance', () => {
    const code = compile(`
      var Shineout = (function() {
        const repeated = [${values}];
        class Cell { props = { caption: repeated[0] } }
        const list = [];
        for (let i = 0; i < 2; i++) list.push({ caption: i });
        return [new Cell().props, ...list];
      })();
    `);
    expect(code.match(/caption:/g)).toHaveLength(2);
    expect(evaluate(code)).toEqual([{ caption: 'caption' }, { caption: 0 }, { caption: 1 }]);
  });

  it('does not convert a prototype setter to an own property', () => {
    const code = compile(`
      var Shineout = (function() {
        const repeated = [${Array(20).fill('"__proto__"').join(',')}];
        return { __proto__: { inherited: 'yes' }, own: repeated[0] };
      })();
    `);
    const obj = evaluate(code);
    expect(obj.inherited).toBe('yes');
    expect(Object.entries(obj)).toEqual([['own', '__proto__']]);
  });

  it('leaves parameter defaults outside the body scope', () => {
    const code = compile(`
      var Shineout = (function(label = "caption") {
        return [label, [${values}].length];
      })();
    `);
    expect(evaluate(code)).toEqual(['caption', 20]);
  });

  it('keeps common props in shorthand form across nested scopes', async () => {
    const result = await bundle(`
      var Shineout = (function() {
        return (jssStyle, semClass, semStyle, size, onChange, keygen, mode, disabled) => ({
          props: { jssStyle, semClass, semStyle, size, onChange, keygen, mode, disabled },
          read: (size) => [size, keygen, onChange(size)],
        });
      })();
    `);
    expect(result.code).toContain(
      '{jssStyle,semClass,semStyle,size,onChange,keygen,mode,disabled}',
    );
    const onChange = (value: number) => value + 1;
    const view = evaluate(result.code)('a', 'b', 'c', 12, onChange, 'id', 'row', true);
    expect(view.read(7)).toEqual([7, 'id', 8]);
    expect(view.props).toEqual({
      jssStyle: 'a',
      semClass: 'b',
      semStyle: 'c',
      size: 12,
      onChange,
      keygen: 'id',
      mode: 'row',
      disabled: true,
    });
  });

  it('preserves notices before dropping dead code and ignores comment lookalikes in strings', async () => {
    const code = `
      /*! banner */
      /* ! Speed optimisation */
      /*! helper @param {string} title */
      /** @license Example */
      if (false) throw new Error('discarded');
      /* ! Copyright Example */
      /*! @preserve example @param x */
      ${source}
      Shineout.marker = "/* @license in a string */";
    `;
    const result = await bundle(code);
    expect(result.code).toContain('/*! banner */');
    expect(result.code).toContain('/** @license Example */');
    expect(result.code).toContain('/* ! Copyright Example */');
    expect(result.code).toContain('/*! @preserve example @param x */');
    expect(result.code).not.toMatch(/Speed optimisation|helper @param|discarded/);
    expect(result.code.match(/@license in a string/g)).toHaveLength(1);
    expect(result.code).toContain('//# sourceMappingURL=output.js.map');
    const lib = evaluate(result.code);
    expect(lib.marker).toBe('/* @license in a string */');
    expect(lib.values).toHaveLength(20);
    expect(lib.values[19]).toBe('caption');
    expect(result.code.match(/"caption"/g)).toHaveLength(1);
  });
});

describe('Local UMD shorthand names', () => {
  const input = `
    (function(root, factory) { root.Shineout = factory(); })(globalThis, function() {
      'use strict';
      var Shineout = (function(exports) {
        exports.create = function() {
          return {
            copy(data) {
              const { caption = 'blank', nested: { width }, ...rest } = data;
              return { caption, width, rest, read: () => caption };
            },
            edit(caption) {
              return [caption + 1, caption + 2, caption + 3, caption + 4, caption + 5, {caption}];
            }
          };
        };
        return exports;
      })({});
      return Shineout;
    });
  `;

  it('keeps shorthand on a local binding without reserving the same name in another function', async () => {
    const { code } = await bundle(input);
    expect(code).toContain('{caption,width,rest,read:');
    expect(code).toMatch(/\{caption:[a-zA-Z$_]\}/);
    const lib = evaluate(code).create();
    const visits: string[] = [];
    const item = lib.copy({
      get caption() {
        visits.push('caption');
        return 'A';
      },
      get nested() {
        visits.push('nested');
        return { width: 80 };
      },
      extra: 17,
    });
    expect(visits).toEqual(['caption', 'nested']);
    expect(item.read()).toBe('A');
    expect(item.width).toBe(80);
    expect(item.rest).toEqual({ extra: 17 });
    expect(lib.copy({ nested: { width: 0 } }).caption).toBe('blank');
    expect(lib.edit(3)).toEqual([4, 5, 6, 7, 8, { caption: 3 }]);
  });

  it('maps shorthand declarations and default values to the identifier line', async () => {
    const code = [
      'var Shineout = function(host){',
      '  return function make(){',
      '    return function copy(data) {',
      '      const {',
      'caption,',
      'width=0',
      '      } = data;',
      '      return {',
      'caption,',
      'width',
      '      };',
      '    };',
      '  };',
      '};',
    ].join('\n');
    const map = JSON.stringify({
      version: 3,
      sources: ['input.js'],
      sourcesContent: [code],
      names: [],
      mappings: 'AAAA' + ';AACA'.repeat(13),
    });
    const output: { code: string; map: string } = await minifyUmd({ code, map }, 'out.js');
    expect(output.code).toContain('{caption,width=0}');
    expect(output.code).toContain('{caption,width}');
    const source = new SourceMap(JSON.parse(output.map));
    const hits = Array.from(output.code.matchAll(/caption|width/g));
    expect(hits).toHaveLength(4);
    [4, 5, 8, 9].forEach((line, i) => {
      expect(source.findEntry(0, hits[i].index!)).toMatchObject({
        originalSource: 'input.js',
        originalLine: line,
        originalColumn: 0,
      });
    });
  });

  it('excludes a retained spelling from short names even in an enclosing function', async () => {
    const ids = require('../../../scripts/umd-identifiers');
    const get = ids.get;
    const spy = jest
      .spyOn(ids, 'get')
      .mockImplementation((i: unknown) => (i === 0 ? 'caption' : get(Number(i) - 1)));
    try {
      const { code } = await bundle(`
        (function(root, factory) { root.Shineout = factory(); })(globalThis, function() {
          'use strict';
          var Shineout = (function(exports) {
            exports.create = function(outer) {
              return function read({ caption = 'blank' }) {
                return { caption, first: outer, both: () => [outer, caption] };
              };
            };
            return exports;
          })({});
          return Shineout;
        });
      `);
      expect(spy).toHaveBeenCalledWith(0);
      expect(code).toContain('{caption,first:');
      const read = evaluate(code).create('outside');
      expect(read({ caption: 'inside' }).both()).toEqual(['outside', 'inside']);
      expect(read({}).first).toBe('outside');
    } finally {
      spy.mockRestore();
    }
  });
});

it('assigns distinct identifier candidates when crossing length boundaries', () => {
  const identifiers = require('../../../scripts/umd-identifiers');
  const names = Array.from({ length: 75000 }, (_, i) => identifiers.get(i));
  expect(names.slice(52, 56)).toEqual(['$', '_', 'ee', 'te']);
  expect(names.slice(1204, 1208)).toEqual(['g9', 'y9', 'eee', 'tee']);
  expect(names.slice(1214, 1218)).toEqual(['cee', 'lee', 'ete', 'tte']);
  expect(names.slice(1304, 1308)).toEqual(['cle', 'lle', 'eet', 'tet']);
  expect(names.slice(7604, 7608)).toEqual(['cl9', 'll9', 'eeee', 'teee']);
  expect([417204, 417205, 417206, 417207].map((i) => identifiers.get(i))).toEqual([
    'cl99',
    'll99',
    'eeeee',
    'teeee',
  ]);
  expect(identifiers.get(26631605)).toBe('ll999');
  expect(identifiers.get(26631606)).toBe('eeeeee');
  expect(identifiers.get(Number.MAX_SAFE_INTEGER)).toBe('acaIGioBRb');
  expect(new Set(names).size).toBe(75000);
  expect(names.every((name) => /^[a-zA-Z$_][a-zA-Z$_0-9]*$/.test(name))).toBe(true);
});

it('keeps captured variables distinct when assigning longer names', async () => {
  const params = Array.from({ length: 128 }, (_, i) => 'input' + i);
  const result = await bundle(`
    var Shineout = (function () {
      return function (${params.join(',')}) {
        return [${params.join(',')}, function (input0) { return [input0, input127]; }];
      };
    })();
  `);
  // Two-character candidates start with one of the first 18 letters.
  const signature = result.code.match(/function\(([^)]*)\)/);
  expect(signature).not.toBeNull();
  const names = signature![1].split(',');
  expect(new Set(names).size).toBe(128);
  expect(names.slice(54).every((name: string) => /^[etnroaisclupdfhmgy]/.test(name))).toBe(true);
  const values = evaluate(result.code)(...Array.from({ length: 128 }, (_, i) => i));
  expect(values.slice(52, 57)).toEqual([52, 53, 54, 55, 56]);
  expect(values[128]('inner')).toEqual(['inner', 127]);
});

it('keeps late parameters distinct from reserved words and captured values', async () => {
  // The generator emits 'let' at index 1315. Terser must skip it in strict code.
  expect(require('../../../scripts/umd-identifiers').get(1315)).toBe('let');
  const params = Array.from({ length: 1400 }, (_, i) => 'value' + i);
  const result = await bundle(`
    var Shineout = (function () {
      return function (${params.join(',')}) {
        'use strict';
        return [${params.join(',')}, function (value0) { return [value0, value1206, value1399]; }];
      };
    })();
  `);
  const signature = result.code.match(/function\(([^)]*)\)/);
  expect(signature).not.toBeNull();
  const names = signature![1].split(',');
  expect(new Set(names).size).toBe(1400);
  expect(names).not.toContain('let');
  expect(
    names.slice(-100).every((name: string) => /^[etnroaiscl]{2}[a-zA-Z$_0-9]$/.test(name)),
  ).toBe(true);
  const values = evaluate(result.code)(...Array.from({ length: 1400 }, (_, i) => i));
  expect(values.slice(1204, 1209)).toEqual([1204, 1205, 1206, 1207, 1208]);
  expect(values[1400]('inner')).toEqual(['inner', 1206, 1399]);
});

describe('Standalone UMD style order', () => {
  const gap = '!'.repeat(50000);
  const shared =
    "marginLeft: 2, padding: 7, transform: 'translateX(2px)', fontSize: 12, display: 'flex', alignItems: 'center'";

  it('places similar sheets together without reordering reads or registrations', () => {
    const code = compile(`
      var Shineout = (function(label) {
        'use strict';
        const calls = [];
        function styled(rule, name) {
          calls.push(name);
          return rule;
        }
        const record = name => (calls.push(name), name);
        const _sheet = 'kept', late = 'initial';
        const left = styled({
          leftRule: { color: record('left-color'), ${shared} },
        }, 'left');
        const separate = styled({
          otherRule: { fontSize: record('text'), fontFamily: '${gap}' }
        }, 'other');
        const mark = record('before-right');
        const right = styled({
          rightRule: { color: record('right-color'), ${shared} },
          [record('key')]: mark,
          ...{ last: late },
          first: _sheet, arg: arguments[0], owner: this
        }, 'right');
        const again = styled(right, 'again');
        return { calls, left, right, again, separate };
      })('arg');
    `);
    expect(code.match(/\b(?:leftRule|otherRule|rightRule)\b/g)).toEqual([
      'rightRule',
      'leftRule',
      'otherRule',
    ]);
    const lib = evaluate(code);
    expect(lib.calls).toEqual([
      'left-color',
      'left',
      'text',
      'other',
      'before-right',
      'right-color',
      'key',
      'right',
      'again',
    ]);
    expect(lib.right.first).toBe('kept');
    expect(lib.right.arg).toBe('arg');
    expect(lib.right.owner).toBeUndefined();
    expect(Object.keys(lib.right)).toEqual(['rightRule', 'key', 'last', 'first', 'arg', 'owner']);
    expect(lib.right.key).toBe('before-right');
    expect(lib.right.last).toBe('initial');
    expect(lib.again).toBe(lib.right);
    expect(lib.right.rightRule).not.toBe(lib.left.leftRule);
  });

  it('only moves distant matches and keeps overlapping groups together', () => {
    const common = `${shared}, paddingLeft: 18, gridTemplateRows: 'auto 1fr', marginBottom: 1, maxHeight: 30, overflowY: 'auto'`;
    const different =
      "position: 'absolute', borderRadius: 5, outline: 'none', flexShrink: 1, whiteSpace: 'nowrap', cursor: 'pointer'";
    const code = compile(`
      var Shineout = (function() {
        'use strict';
        const calls = [];
        function styled(rule) { calls.push(Object.keys(rule)[0]); return rule; }
        function read() { return 14; }
        const first = styled({ firstRule: read(), ${common} });
        const near = styled({ nearRule: read(), ${common} });
        const middle = '${gap}';
        const both = styled({ bothRule: read(), ${common}, ${different} });
        const rest = '${gap}';
        const last = styled({ lastRule: read(), ${different} });
        const unique = styled({ uniqueRule: read() });
        const foreign = read({ foreignRule: read(), ${common} });
        const indirect = styled(Object.freeze({ indirectRule: read(), ${common} }));
        return calls;
      })();
    `);
    expect(code.match(/\b\w+Rule\b/g)).toEqual([
      'bothRule',
      'lastRule',
      'firstRule',
      'nearRule',
      'uniqueRule',
      'foreignRule',
      'indirectRule',
    ]);
    expect(evaluate(code)).toEqual([
      'firstRule',
      'nearRule',
      'bothRule',
      'lastRule',
      'uniqueRule',
      'indirectRule',
    ]);
  });

  it('maps a moved sheet and its call to the original object literal', async () => {
    const source = `(function(root, factory) {
    if (typeof define === 'function') define(factory);
    else root.Shineout = factory();
  })(globalThis, function() {
  'use strict';
  var Shineout = (function() {
  'use strict';
  function styled(x) { events.push(x); return x; }
  function read(x) { events.push(x); return x; }
  const a = styled({ left: { color: read(1), ${shared} } });
  const b = styled({ other: { fontFamily: '${gap}' } });
  const c = styled({ right: { color: read(3), ${shared} } });
  const otherArrow = () => ({ outside: 17 });
  return { a, b, c, styled, read, otherArrow, keep: otherArrow, list: () => [a, b, c] };
})();
if (globalThis.debug) globalThis.latest = Shineout;
return Shineout;
});`;
    const input = transformSync(source, {
      sourceMaps: true,
      sourceFileName: 'rules.js',
      configFile: false,
      babelrc: false,
    });
    const { code, map } = await minifyUmd(
      { code: input.code, map: JSON.stringify(input.map) },
      'out.js',
    );
    const trace = new SourceMap(JSON.parse(map));
    const helper = /([\w$]+)=\(\(\)=>\(\{right:/.exec(code)!;
    expect(helper).not.toBeNull();
    expect(code).toContain('=()=>({outside:17})');
    const call = code.indexOf(helper[1] + '()', helper.index);
    expect(call).toBeGreaterThan(helper.index);
    for (const column of [helper.index, code.indexOf('{right:'), call]) {
      expect(trace.findEntry(0, column)).toMatchObject({
        originalSource: 'rules.js',
        originalLine: 11,
        originalColumn: 19,
      });
    }
  });

  it('keeps await and yield in the original style initializer', async () => {
    const load = (keyword: string, value: string) =>
      compile(`
      var Shineout = (${keyword}() {
        'use strict';
        const styled = rule => rule;
        const read = () => 7;
        const a = styled({ color: read(), ${shared} });
        const filler = "${gap}";
        const b = styled({ color: ${value}, ${shared} });
        return [b.color, a.color];
      })();
    `);
    await expect(evaluate(load('async function', 'await read()'))).resolves.toEqual([7, 7]);
    const iterator = evaluate(load('function*', 'yield read()'));
    expect(iterator.next()).toEqual({ done: false, value: 7 });
    expect(iterator.next('next')).toEqual({ done: true, value: ['next', 7] });
  });

  it('preserves the temporal dead zone at each definition and stops when a sheet throws', () => {
    const code = compile(`
      var Shineout = (function() {
        'use strict';
        function styled(rule) { events.push(rule.value); return rule; }
        function read() { try { return next; } catch (err) { return err.name; } }
        const first = styled({ value: read(), ${shared} });
        const filler = "${gap}";
        const next = 7;
        const second = styled({ value: read(), ${shared} });
        const run = () => { throw new Error('stop'); };
        const third = styled({ value: run(), ${shared} });
        const fourth = styled({ value: 9 });
        return [first, second, third, fourth];
      })();
    `);
    const events: unknown[] = [];
    expect(() =>
      runInNewContext(code, { events }, { contextCodeGeneration: { strings: false, wasm: false } }),
    ).toThrow('stop');
    expect(events).toEqual(['ReferenceError', 7]);
  });
});

describe('Standalone UMD function order', () => {
  it('places related functions together without running initializers or defaults early', () => {
    const code = compile(`
      var Shineout = (function () {
        'use strict';
        const events = [];
        function first(item) { return item.caption + item.title; }
        const mark = value => (events.push(value), value);
        const left = mark("left"), unrelated = list => list.reverse(), right = mark("right");
        const second = (item, suffix = mark("suffix")) => item.caption + item.title + suffix;
        return { events, first, second, unrelated, left, right };
      })();
    `);
    expect(code).toMatch(/return item\.caption \+ item\.title;\s*\}\s*const second =/);
    const lib = evaluate(code);
    expect(lib.events).toEqual(['left', 'right']);
    expect(lib.first({ caption: 'a', title: 'b' })).toBe('ab');
    expect(lib.second({ caption: 'c', title: 'd' })).toBe('cdsuffix');
    expect(lib.events).toEqual(['left', 'right', 'suffix']);
    expect(lib.unrelated([1, 2])).toEqual([2, 1]);
  });

  it('prefers a nearby match once a long function separates related declarations', () => {
    const compileWithGap = (n: number) =>
      compile(`
      var Shineout = (function () {
        'use strict';
        function first(row) { return row.account.balance + row.account.tax + row.account.credit + row.account.adjustment + row.account.discount + row.fees.adjustment + row.fees.amount; }
        const bridge = row => [row.account.balance + row.account.tax + row.account.credit + row.account.adjustment + row.account.discount, row.finalTotalValue, "${'x'.repeat(
          n,
        )}"];
        const nearby = item => item.finalTotalValue + 1;
        const fees = data => data.fees.adjustment + data.fees.amount;
        return { first, bridge, fees, nearby };
      })();
    `);
    const short = compileWithGap(100);
    const long = compileWithGap(70000);
    const names = /\b(?:first|bridge|nearby|fees)(?=\s*[=(])/g;
    expect(short.match(names)).toEqual(['first', 'bridge', 'fees', 'nearby']);
    expect(long.match(names)).toEqual(['first', 'bridge', 'nearby', 'fees']);
    const lib = evaluate(long);
    expect(lib.fees({ fees: { adjustment: 3, amount: 8 } })).toBe(11);
    expect(lib.nearby({ finalTotalValue: 14 })).toBe(15);
  });

  it('keeps early reads in the temporal dead zone through cycles and hoisted functions', () => {
    const code = compile(`
      var Shineout = (function () {
        'use strict';
        const events = [];
        function probe(get) {
          try { events.push(get()); } catch (error) { events.push(error.name); }
        }
        probe(() => typeof direct);
        const direct = () => "direct";
        const enter = (n = 1) => n ? relay(n - 1) : late();
        probe(enter);
        const a = probe(outer), late = () => "ready", b = probe(enter);
        function relay(n) { return enter(n); }
        function outer(fn = () => separate()) { return fn(); }
        const separate = () => "separate";
        return [events, outer()];
      })();
    `);
    expect(evaluate(code)).toEqual([
      ['ReferenceError', 'ReferenceError', 'ReferenceError', 'ready'],
      'separate',
    ]);
  });

  it('checks all hops when a caller is declared after its dependencies', () => {
    const code = compile(`
      var Shineout = (function () {
        'use strict';
        const events = [];
        function read() { return late(); }
        function middle() { return read(); }
        function start() { return middle(); }
        try { events.push(start()); } catch (error) { events.push(error.name); }
        const late = () => "ready";
        return [events, start()];
      })();
    `);
    expect(evaluate(code)).toEqual([['ReferenceError'], 'ready']);
  });

  it.each(['late()', 'late = 1'])(
    'keeps the outer binding in a switch discriminant closure containing %s',
    async (access) => {
      const result = await bundle(`
      var Shineout = (function (exports) {
        'use strict';
        function read() { return late(); }
        try {
          switch ((() => ${access})()) {
            case 1:
              const late = Number(exports.x);
              exports.value = String(late);
              break;
            case 2: exports.value = 2; break;
            default:
              exports.value = 0;
          }
        } catch (error) { exports.value = error.name; }
        const late = () => 1;
        exports.read = read;
        exports.again = read;
        exports.late = late;
        return exports;
      })({});
    `);
      const lib = evaluate(result.code);
      expect(lib.value).toBe('ReferenceError');
      expect(lib.read()).toBe(1);
      expect(lib.again).toBe(lib.read);
    },
  );

  it('preserves a read through a reassigned hoisted declaration', () => {
    const code = compile(`
      var Shineout = (function () {
        'use strict';
        const events = [];
        try { read(); } catch (error) { events.push(error.name); }
        const late = () => "too soon", report = () => events;
        function read() { events.push(late()); }
        read = report;
        return read();
      })();
    `);
    expect(evaluate(code)).toEqual(['ReferenceError']);
  });

  it('keeps the last of two declarations with the same name', () => {
    const code = compile(`
      var Shineout = (function () {
        'use strict';
        function first(item) { return item.caption + item.title; }
        function read() { return 1; }
        function read(item) { return item.caption + item.title; }
        return read({ caption: 'a', title: 'b' });
      })();
    `);
    expect(evaluate(code)).toBe('ab');
  });

  it('maps split declaration keywords to their own initializers', async () => {
    const source = `var Shineout = (function (exports) {
      'use strict';
      function first(item) { return item.caption + item.title; }
      exports.start = String(exports.x);
      const second = item => item.caption + item.title,
        flag = Number(exports.y);
      return { first, second, flag, again: second, repeat: first, count: flag };
    })({});`;
    const input = transformSync(source, {
      sourceMaps: true,
      sourceFileName: 'entry.js',
      configFile: false,
      babelrc: false,
    });
    const out = await minifyUmd({ code: input.code, map: JSON.stringify(input.map) }, 'out.js');
    const map = new SourceMap(JSON.parse(out.map));
    const locations: string[] = [];
    const code: string = out.code.split('\n')[0];
    for (const match of Array.from(code.matchAll(/\bconst\b/g))) {
      const entry = map.findEntry(0, match.index!);
      if ('originalLine' in entry) {
        locations.push(source.split('\n')[entry.originalLine].slice(entry.originalColumn));
      }
    }
    expect(locations).toEqual([
      'second = item => item.caption + item.title,',
      'flag = Number(exports.y);',
    ]);
  });

  it('does not move assignments, classes, function calls or destructuring across reads', () => {
    const code = compile(`
      var Shineout = (function () {
        'use strict';
        const events = [];
        const log = text => events.push(text);
        try { changed = null; } catch (error) { log(error.name); }
        const changed = () => 42;
        const { read } = { get read() { log("get"); return changed; } };
        class Cell { static value = log("class"); }
        const value = read();
        return [events, value, Cell.value];
      })();
    `);
    expect(evaluate(code)).toEqual([['ReferenceError', 'get', 'class'], 42, 3]);
  });
});

describe('Standalone UMD local names', () => {
  it('gives a frequently read local a short name without moving its getter', async () => {
    // Use aliases so the 60 other bindings still compete for short names.
    // Shorthand properties could otherwise leave every short name to hotValue.
    const locals = Array.from({ length: 60 }, (_, i) => 'item' + i);
    const fields = locals.map((name, i) => 'field' + i + ':' + name).join(',');
    const { code } = await bundle(`
      (function(root, factory) { root.Shineout = factory(root.host); })(globalThis, function(host) {
        'use strict';
        var Shineout = (function(exports, host) {
          exports.read = function(data) {
            const { ${fields}, hotValue } = data;
            return [[${locals.join(',')}], hotValue, hotValue, hotValue, hotValue];
          };
          return exports;
        })({}, host);
        return Shineout;
      });
    `);
    const order: string[] = [];
    const data = {
      get hotValue() {
        order.push('hot');
        return 83;
      },
    };
    for (let i = 0; i < 60; i++) {
      Object.defineProperty(data, 'field' + i, {
        get() {
          order.push(String(i));
          return i + 100;
        },
      });
    }
    const result = evaluate(code).read(data);
    const indices = Array.from({ length: 60 }, (_, i) => i);
    expect(order).toEqual([...indices.map(String), 'hot']);
    expect(result).toEqual([indices.map((i) => i + 100), 83, 83, 83, 83]);
    // The first three fields follow arguments and data, ahead of hotValue.
    expect(code).toContain('field0:t,field1:n,field2:r,field3:a');
    expect(code).toContain('hotValue:o');
  });

  it('shares short names between early and frequently used factory bindings', async () => {
    const fields = Array.from({ length: 64 }, (_, i) => 'field' + i).join(',');
    const { code } = await bundle(`
      (function(root, factory) {
        if (typeof define === 'function') define(factory);
        else root.Shineout = factory(root.host);
      })(globalThis, function(host) {
        'use strict';
        var Shineout = (function(exports, host) {
          const { ${fields}, hotValue } = host;
          exports.read = () => [[${fields}], [${Array(60).fill('hotValue').join(',')}]];
          return exports;
        })({}, host);
        return Shineout;
      });
    `);
    const seen: string[] = [];
    const host = {
      get hotValue() {
        seen.push('hot');
        return 77;
      },
      get field0() {
        seen.push('first');
        return 41;
      },
      get field63() {
        seen.push('last');
        return 73;
      },
    };
    const lib = runInNewContext(
      code + '\nShineout;',
      { host },
      { contextCodeGeneration: { strings: false, wasm: false } },
    );
    const [values, hot] = lib.read();
    expect(seen).toEqual(['first', 'last', 'hot']);
    expect(values[0]).toBe(41);
    expect(values[63]).toBe(73);
    expect(hot).toEqual(Array(60).fill(77));
    expect(code).toContain('field0:n,field1:r,field2:o,field3:a');
    expect(code).toContain('field40:G');
    expect(code).toMatch(/hotValue:[a-zA-Z$_]\}/);
  });

  it.each(['true', 'false', 'undefined', 'null', '""'])(
    'maps each shared %s back to its own line',
    async (literal) => {
      const code = [
        'var Shineout = (function(exports) {',
        '"use strict";',
        'exports.read = () => [',
        ...Array(20).fill(literal + ','),
        ']; return exports; })({});',
      ].join('\n');
      const map = JSON.stringify({
        version: 3,
        sources: ['values.ts'],
        sourcesContent: [code],
        names: [],
        mappings: 'AAAA' + ';AACA'.repeat(23),
      });
      const output: { code: string; map: string } = await minifyUmd({ code, map }, 'output.js');
      const source = new SourceMap(JSON.parse(output.map));
      const reads = Array.from(
        output.code.matchAll(/(?:\[|,)[\w$]+(?=,|\])/g),
        (hit) => hit.index! + 1,
      );
      expect(reads).toHaveLength(20);
      reads.forEach((column, i) => {
        expect(source.findEntry(0, column)).toMatchObject({
          originalSource: 'values.ts',
          originalLine: 3 + i,
          originalColumn: 0,
        });
      });
    },
  );

  it('maps each shared property read to the original name and column', async () => {
    const pair = 'data.longCaption,\ndata.longCaption';
    const gap = ',\n"' + 'a'.repeat(51000) + '",\n';
    const code = [
      'var Shineout = (function(exports) {',
      'exports.read = data => [',
      Array(4).fill(pair).join(gap),
      ']; return exports; })({});',
    ].join('\n');
    const map = JSON.stringify({
      version: 3,
      sources: ['props.ts'],
      sourcesContent: [code],
      names: [],
      // Each pair maps data at column 0 and longCaption at column 5.
      // The following spacer or closing line starts at column 0 again.
      mappings: 'AAAA;AACA' + ';AACA,KAAK;AACL,KAAK;AACL'.repeat(4),
    });
    const output: { code: string; map: string } = await minifyUmd({ code, map }, 'output.js');
    const source = new SourceMap(JSON.parse(output.map));
    const reads = Array.from(output.code.matchAll(/\[[\w$]+\]/g), (hit) => hit.index! + 1);
    expect(reads).toHaveLength(8);
    [2, 3, 5, 6, 8, 9, 11, 12].forEach((line, i) => {
      expect(source.findEntry(0, reads[i])).toMatchObject({
        originalSource: 'props.ts',
        originalLine: line,
        originalColumn: 5,
        name: 'longCaption',
      });
    });
  });

  it('matches source text by path after dropping an unused middle file', async () => {
    const chunk = {
      code: 'var size=1, first={size:\nsize\n}; var last=first;',
      map: JSON.stringify({
        version: 3,
        sources: ['first.ts', 'unused.ts', 'last.ts'],
        sourcesContent: ['var size=1, first={size:', 'size', '}; var last=first;'],
        names: [],
        mappings: 'AAAA;ACAA;ACAA',
      }),
    };
    const { code, map } = await minifyUmd(chunk, 'output.js');
    const parsed = JSON.parse(map);
    expect(parsed.sources).toEqual(['first.ts', 'last.ts']);
    expect(parsed.sourcesContent).toEqual(['var size=1, first={size:', '}; var last=first;']);
    expect(new SourceMap(parsed).findEntry(0, code.indexOf('last'))).toMatchObject({
      originalSource: 'last.ts',
      originalLine: 0,
      originalColumn: 0,
    });
  });

  it('resolves a default closure outside the body of a function with a shadowing local', async () => {
    const { code } = await bundle(`
      (function(root, factory) { root.Shineout = factory(root.env); })(globalThis, function(env) {
        'use strict';
        var Shineout = (function(exports, env) {
          exports.make = function(data) {
            const { a, b, c, d, e, f, value } = data;
            function child(get = () => value) {
              let { g, h, i, j, k, value } = data.inner;
              return [g, h, i, j, k, get(), ++value, ++value, get()];
            }
            return [a, b, c, d, e, f, value, child(), child(() => 777)];
          };
          return exports;
        })({}, env);
        return Shineout;
      });
    `);
    const result = evaluate(code).make({
      a: 1,
      b: 2,
      c: 3,
      d: 4,
      e: 5,
      f: 6,
      value: 42,
      inner: { g: 7, h: 8, i: 9, j: 10, k: 11, value: 99 },
    });
    expect(result).toEqual([
      1,
      2,
      3,
      4,
      5,
      6,
      42,
      [7, 8, 9, 10, 11, 42, 100, 101, 42],
      [7, 8, 9, 10, 11, 777, 100, 101, 777],
    ]);
  });

  it('keeps captured values, default arguments and catch bindings separate', async () => {
    const { code } = await bundle(`
      (function(root, factory) { root.Shineout = factory(root.host); })(globalThis, function(host) {
        'use strict';
        var Shineout = (function(exports, host) {
          exports.make = function(data) {
            let { first, second, third, fourth, fifth, sixth, value, size } = data;
            return function update(delta = value) {
              const prev = value;
              try {
                if (delta < 0) throw delta;
                return [first, second, third, fourth, fifth, sixth, size, value += delta];
              } catch (value) {
                return [prev, value, size];
              }
            };
          };
          return exports;
        })({}, host);
        return Shineout;
      });
    `);
    const { make } = evaluate(code);
    const read = make({
      first: 1,
      second: 2,
      third: 3,
      fourth: 4,
      fifth: 5,
      sixth: 6,
      size: 7,
      value: 8,
    });
    const other = make({ value: 20, size: 11 });
    expect(read()).toEqual([1, 2, 3, 4, 5, 6, 7, 16]);
    expect(other(-3)).toEqual([20, -3, 11]);
    expect(read(-2)).toEqual([16, -2, 7]);
    expect(read(3)).toEqual([1, 2, 3, 4, 5, 6, 7, 19]);
  });

  it('preserves per-function bindings when recurring names occupy different positions', async () => {
    const readers = Array.from({ length: 12 }, (_, index) => {
      const fields = index === 0 ? 'caption, total, item' : 'item, caption, total';
      return `
        exports.read${index} = function (data) {
          const { a, b, c, d, ${fields}, label, count } = data;
          return (input = caption) => [a, b, c, d, input, item, label, total + count, ${index}];
        };
      `;
    });
    const { code } = await bundle(`
      (function(root, factory) { root.Shineout = factory(); })(globalThis, function() {
        'use strict';
        var Shineout = (function(exports) {
          // Keep the readers nested even when Terser inlines the outer IIFE.
          exports.make = function () {
            const exports = {};
            ${readers.join('\n')}
            return exports;
          };
          return exports;
        })({});
        return Shineout;
      });
    `);
    const lib = evaluate(code).make();
    const data = {
      a: 7,
      b: 9,
      c: 1,
      d: 2,
      caption: 'red',
      item: 'blue',
      label: 'first',
      total: 8,
      count: 5,
    };
    const first = lib.read0(data);
    const last = lib.read11({ ...data, caption: 'green', total: 12, label: 'last' });
    expect(first()).toEqual([7, 9, 1, 2, 'red', 'blue', 'first', 13, 0]);
    expect(last()).toEqual([7, 9, 1, 2, 'green', 'blue', 'last', 17, 11]);
    expect(first('local')).toEqual([7, 9, 1, 2, 'local', 'blue', 'first', 13, 0]);
  });
});
