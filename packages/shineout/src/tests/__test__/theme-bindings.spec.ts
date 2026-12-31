import { SourceMap } from 'node:module';
import { runInNewContext } from 'node:vm';

const { transformSync } = require('@babel/core');
const bindTheme = require('../../../scripts/babel-theme-bindings');

function compile(body: string, palettes = new Map<string, string[]>(), extra = '') {
  const source = `
    var Shineout = (function(exports) {
      const trace = [];
      function createVariableStore(base, lookup) {
        const variables = { ...base };
        const set = (key, value) => {
          trace.push(key);
          variables[key] = 'var-' + (lookup(value) || value);
          return variables[key];
        };
        const add = group => Object.keys(group).forEach(key => set(key, group[key]));
        return { variables, set, add };
      }
      function getTokenValue(alias) {
        return alias === 'accent' ? 'orange' : undefined;
      }
      function createVariables(base, groups, lookup = getTokenValue) {
        const { variables, add } = createVariableStore(base, lookup);
        groups.forEach(add);
        ${extra}
        return variables;
      }
      const Token = { base: 'base' };
      const _css_title = 'outer';
      ${body}
      exports.Tokens = Tokens;
      return { trace, variables: exports.Tokens, style, read: () => Tokens.title };
    })({});
    Shineout;
  `;
  const result = transformSync(source, {
    configFile: false,
    babelrc: false,
    sourceType: 'script',
    plugins: [[bindTheme, { palettes }]],
  });
  return {
    source,
    count: result.metadata.themeBindings,
    code: result.code as string,
    value: runInNewContext(
      result.code,
      {},
      { contextCodeGeneration: { strings: false, wasm: false } },
    ),
  };
}

const initializer = `
  const first = { title: 'red', border: 'blue' };
  const last = { gap: 'small', title: 'green' };
  const componentGroups = [first, last];
  const Tokens = createVariables(Token, componentGroups);
`;

describe('standalone theme bindings', () => {
  it('uses the last value and first position, while later reads stay live', () => {
    const { code, count, value } = compile(
      initializer +
        `
      const style = { caption: Tokens.title, edge: Tokens.border, outer: _css_title };
    `,
    );
    expect(count).toBe(2);
    expect(code).not.toContain('caption: Tokens.title');
    expect(value.trace).toEqual(['title', 'border', 'gap', 'title']);
    expect(Object.entries(value.variables)).toEqual([
      ['base', 'base'],
      ['title', 'var-green'],
      ['border', 'var-blue'],
      ['gap', 'var-small'],
    ]);
    expect(value.style).toEqual({ caption: 'var-green', edge: 'var-blue', outer: 'outer' });
    value.variables.title = 'changed';
    expect(value.read()).toBe('changed');
    expect(value.style.caption).toBe('var-green');
  });

  it('keeps conditional reads in callbacks live without disabling static bindings', () => {
    const { count, value } = compile(
      initializer +
        `
      const style = {
        initial: Tokens.title,
        color: (active) => active ? Tokens.title : Tokens.border,
      };
    `,
    );
    expect(count).toBe(1);
    expect(value.style.initial).toBe('var-green');
    expect(value.style.color(true)).toBe('var-green');
    expect(value.style.color(false)).toBe('var-blue');
    value.variables.title = 'updated';
    value.variables.border = 'idle';
    expect(value.style.color(true)).toBe('updated');
    expect(value.style.color(false)).toBe('idle');
    expect(value.style.initial).toBe('var-green');
  });

  it('binds conditional values at initialization and only evaluates the selected branch', () => {
    const { count, value } = compile(
      initializer +
        `
      const style = {
        title: Tokens.title ? Tokens.title : missing(),
        edge: false ? missing() : Tokens.border,
      };
    `,
    );
    expect(count).toBe(2);
    expect(value.style).toEqual({ title: 'var-green', edge: 'var-blue' });
  });

  it('passes the same lookup into the variable store without a second default', () => {
    const { value, count } = compile(
      initializer.replace("gap: 'small'", "gap: 'accent'") + 'const style = {gap: Tokens.gap};',
    );
    expect(count).toBe(1);
    expect(value.style.gap).toBe('var-orange');
    expect(value.variables.gap).toBe('var-orange');
  });

  it('retains a palette overwrite and does not capture a shadowed name', () => {
    const { value, count } = compile(
      initializer.replace(
        'const componentGroups = [first, last];',
        "const tagTokens = { ...{title:'pink'} }; const componentGroups = [first, last, tagTokens];",
      ) +
        `
      function local(Tokens) { return Tokens.border; }
      const style = { title: Tokens.title, edge: Tokens.border, nested: local({border:'purple'}) };
    `,
      new Map([['tagTokens', ['title']]]),
    );
    expect(count).toBe(1);
    expect(value.style).toEqual({ title: 'var-pink', edge: 'var-blue', nested: 'purple' });
    expect(value.trace).toEqual(['title', 'border', 'gap', 'title', 'title']);
  });

  it.each([
    ["{ get title() { return 'gold'; } }", 'var-gold'],
    ["{ title: 'red', title: 'gold' }", 'var-gold'],
    ["{ ['title']: 'silver' }", 'var-silver'],
    ["{ ...{ title: 'gray' } }", 'var-gray'],
  ])('keeps nonliteral or duplicate declarations in %s', (group, expected) => {
    const { value, count } = compile(
      initializer.replace("{ gap: 'small', title: 'green' }", group) +
        'const style = {caption: Tokens.title};',
    );
    expect(count).toBeUndefined();
    expect(value.style.caption).toBe(expected);
    expect(value.trace).toEqual(['title', 'border', 'title']);
  });

  it('preserves the temporal dead zone of a later group declaration', () => {
    expect(() =>
      compile(
        initializer.replace('const componentGroups = [first, last];', '') +
          'const style = { title: Tokens.title }; const componentGroups = [first, last];',
      ),
    ).toThrow(/before initialization/);
  });

  it('reads only the groups selected by a destructuring pattern', () => {
    const { value } = compile(
      initializer.replace(
        'const componentGroups = [first, last];',
        'const [ignored, ...componentGroups] = [first, last];',
      ) + 'const style = {title: Tokens.title};',
    );
    expect(value.trace).toEqual(['gap', 'title']);
    expect(value.variables.border).toBeUndefined();
  });

  it('keeps extra processing in a modified theme factory', () => {
    const { value, count } = compile(
      initializer + 'const style = {title: Tokens.title};',
      new Map(),
      "variables.title = 'postprocessed';",
    );
    expect(value.style.title).toBe('postprocessed');
    expect(count).toBeUndefined();
  });

  it('does not replace a reassigned factory', () => {
    const { value } = compile(
      initializer.replace(
        'const Tokens =',
        "createVariables = () => ({title:'other'}); const Tokens =",
      ) + 'const style = { title: Tokens.title };',
    );
    expect(value.style.title).toBe('other');
  });

  it.each([
    "Tokens.title = 'new';",
    "for (Tokens.title of ['new']) {}",
    'for (Tokens.title in {new: true}) {}',
    "Object.assign(Tokens, {title: 'new'});",
    "({title: Tokens.title} = {title: 'new'});",
    "exports.Tokens = Tokens; exports.Tokens.title = 'new';",
  ])('leaves writes and escaping references intact for %s', (write) => {
    const { value } = compile(initializer + write + 'const style = {caption: Tokens.title};');
    expect(value.style.caption).toBe('new');
    expect(value.read()).toBe('new');
  });
});

it('maps a production binding to its own theme declaration and each style read', async () => {
  const minify = require('../../../scripts/minify-umd');
  const palettes = new Map([['colors', ['title']]]);
  const { source } = compile(
    `
    const first = {
      title: 'red',
      border: 'blue'
    };
    const colors = { ...{ title: 'green' } };
    const groups = [first, colors];
    const Tokens = createVariables(Token, groups);
    const style = {
      title: Tokens.title,
      edge: Tokens.border,
      other: Tokens.border
    };
  `,
    palettes,
  );
  const input = transformSync(source, {
    sourceMaps: true,
    sourceFileName: 'theme.js',
    configFile: false,
    babelrc: false,
  });
  const output = await minify(
    { code: input.code, map: JSON.stringify(input.map) },
    'out.js',
    palettes,
  );
  const map = new SourceMap(JSON.parse(output.map));
  const lines = source.split('\n');
  const locations: string[] = [];
  const code = output.code.split('\n')[0];
  for (let i = 0; i < code.length; i++) {
    const entry = map.findEntry(0, i);
    if (entry.generatedColumn === i && 'name' in entry && entry.name === '_css_border') {
      locations.push(lines[entry.originalLine].slice(entry.originalColumn));
    }
  }
  expect(locations).toEqual(["border: 'blue'", 'Tokens.border,', 'Tokens.border']);
});
