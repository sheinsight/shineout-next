import { resolve } from 'node:path';
import { runInNewContext } from 'node:vm';

const { transformSync } = require('@babel/core');
const optimizePalettes = require('../../../scripts/babel-theme-palettes');

const tagFile = resolve(__dirname, '../../../../theme/src/tag/tag.ts');

function compile(source: string, filename = tagFile) {
  return transformSync(source, {
    filename,
    babelrc: false,
    configFile: false,
    plugins: [optimizePalettes],
  }).code as string;
}

// An exception in the middle must retain both its value and its position.
const source = `
  const tagTokens = {
    tagRedFont: 'Red-6', tagRedFill: 'Red-1', tagRedBorder: 'Red-2',
    tagRedIcon: 'Red-5', tagRedLine: 'Neutral-1',
    tagPurpleFont: 'Purple-4', tagPurpleFill: 'Purple-1', tagPurpleBorder: 'Purple-2',
    tagPurpleIcon: 'Purple-5', tagPurpleLine: 'Neutral-1',
    tagBlueFont: 'Blue-6', tagBlueFill: 'Blue-1', tagBlueBorder: 'Blue-2',
    tagBlueIcon: 'Blue-5', tagBlueLine: 'Neutral-1',
    tagGreenFont: 'Green-6', tagGreenFill: 'Green-1', tagGreenBorder: 'Green-2',
    tagGreenIcon: 'Green-5', tagGreenLine: 'Neutral-1',
  };
  tagTokens;
`;

describe('Modern UMD palette compilation', () => {
  it('shares identical rules and keeps exceptions in declaration order', () => {
    const code = compile(source);
    expect(code).not.toContain('tagGreenFont');
    expect(code).toContain('tagPurpleFont');
    const colors = runInNewContext(
      code,
      {},
      { contextCodeGeneration: { strings: false, wasm: false } },
    );
    expect(Object.entries(colors)).toEqual([
      ['tagRedFont', 'Red-6'],
      ['tagRedFill', 'Red-1'],
      ['tagRedBorder', 'Red-2'],
      ['tagRedIcon', 'Red-5'],
      ['tagRedLine', 'Neutral-1'],
      ['tagPurpleFont', 'Purple-4'],
      ['tagPurpleFill', 'Purple-1'],
      ['tagPurpleBorder', 'Purple-2'],
      ['tagPurpleIcon', 'Purple-5'],
      ['tagPurpleLine', 'Neutral-1'],
      ['tagBlueFont', 'Blue-6'],
      ['tagBlueFill', 'Blue-1'],
      ['tagBlueBorder', 'Blue-2'],
      ['tagBlueIcon', 'Blue-5'],
      ['tagBlueLine', 'Neutral-1'],
      ['tagGreenFont', 'Green-6'],
      ['tagGreenFill', 'Green-1'],
      ['tagGreenBorder', 'Green-2'],
      ['tagGreenIcon', 'Green-5'],
      ['tagGreenLine', 'Neutral-1'],
    ]);
  });

  it('preserves the order when the same variants have a second set of rules', () => {
    const split = source.replace(
      '  };',
      `
      tagBlueSmall: 'Blue-2', tagBlueLarge: 'Blue-3', tagBlueHover: 'Blue-4',
      tagBlueMedium: 'Blue-6', tagBlueActive: 'Blue-1',
      tagGreenSmall: 'Green-2', tagGreenLarge: 'Green-3', tagGreenHover: 'Green-4',
      tagGreenMedium: 'Green-6', tagGreenActive: 'Green-1',
      tagRedSmall: 'Red-2', tagRedLarge: 'Red-3', tagRedHover: 'Red-4',
      tagRedMedium: 'Red-6', tagRedActive: 'Red-1',
    };`,
    );
    const code = compile(split);
    expect(code).not.toContain('tagGreenSmall');
    expect(code).not.toContain('tagGreenFill');
    const colors = runInNewContext(
      code,
      {},
      { contextCodeGeneration: { strings: false, wasm: false } },
    );
    expect(Object.keys(colors)).toHaveLength(35);
    expect(Object.entries(colors).slice(19, 22)).toEqual([
      ['tagGreenLine', 'Neutral-1'],
      ['tagBlueSmall', 'Blue-2'],
      ['tagBlueLarge', 'Blue-3'],
    ]);
    expect(Object.keys(colors).slice(20)).toEqual([
      'tagBlueSmall',
      'tagBlueLarge',
      'tagBlueHover',
      'tagBlueMedium',
      'tagBlueActive',
      'tagGreenSmall',
      'tagGreenLarge',
      'tagGreenHover',
      'tagGreenMedium',
      'tagGreenActive',
      'tagRedSmall',
      'tagRedLarge',
      'tagRedHover',
      'tagRedMedium',
      'tagRedActive',
    ]);
    expect(colors.tagRedActive).toBe('Red-1');
    expect(colors.tagGreenMedium).toBe('Green-6');
  });

  it('keeps explicit prototypes in token maps valid after minification', async () => {
    const input = source.replace('const tagTokens = {', 'const tagTokens = { __proto__: null,');
    const component = compile(input);
    const { code } = await require('terser').minify(
      component + '\nglobalThis.colors = tagTokens;',
      {
        ecma: 2020,
        compress: { passes: 3 },
      },
    );
    const context = { colors: {} };
    runInNewContext(code, context, { contextCodeGeneration: { strings: false, wasm: false } });
    expect(Object.getPrototypeOf(context.colors)).toBeNull();
    expect(Object.keys(context.colors)).toHaveLength(20);
    expect(context.colors).toHaveProperty('tagGreenFill', 'Green-1');
  });

  it('keeps local spreads in order when a getter replaces a later object', () => {
    const code = compile(
      `
        let later = { text: 'before' };
        const first = { get marker() { later = { text: 'after' }; return 'first'; } };
        const tagTokens = { ...first, ...later };
        tagTokens;
      `,
    );
    const result = runInNewContext(
      code,
      {},
      { contextCodeGeneration: { strings: false, wasm: false } },
    );
    expect(Object.entries(result)).toEqual([
      ['marker', 'first'],
      ['text', 'after'],
    ]);
  });

  it('leaves unrelated modules and objects containing expressions alone', () => {
    expect(compile(source, resolve(__dirname, 'tag.ts'))).toContain('tagGreenFont');
    expect(compile(source.replace(/tagTokens/g, 'other'))).toContain('tagGreenFont');
    const dynamic = source.replace("tagPurpleFont: 'Purple-4'", 'tagPurpleFont: readColor()');
    expect(compile(dynamic)).toContain('tagGreenFont');
    expect(compile(dynamic)).toContain('readColor()');
  });
});
