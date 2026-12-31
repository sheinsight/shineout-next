import { create, getDynamicStyles, Styles } from 'jss';
import { jss } from 'react-jss';

const preset = require('../../../scripts/static-jss-preset').default;
const compact = create(preset());
const sheets: [string, Styles][] = [];

// Capture the inputs to JSS after the library's gap and logical-property fallbacks.
jest.isolateModules(() => {
  jest.doMock('react-jss', () => ({
    ...jest.requireActual('react-jss'),
    createUseStyles: (rules: Styles, { name }: { name: string }) => {
      sheets.push([name, rules]);
      return () => ({});
    },
  }));
  require('@sheinx/shineout-style');
  jest.dontMock('react-jss');
});

const options = {
  meta: 'built-in style',
  generateId: (rule: { key: string }) => 'test-' + rule.key,
};

describe('Modern UMD styles', () => {
  it('handles CSS units, custom properties, invalid values and nested rules', () => {
    const css = compact
      .createStyleSheet(
        {
          item: {
            width: 24,
            fontWeight: 700,
            lineHeight: 1.5,
            '--customColor': 'red',
            '&:hover': { paddingTop: 3 },
            bogus: { foo: 2 },
            empty: '',
          },
        },
        options,
      )
      .toString();

    expect(css).toContain('width: 24px;');
    expect(css).toContain('font-weight: 700;');
    expect(css).toContain('line-height: 1.5;');
    expect(css).toContain('--customColor: red;');
    expect(css).toContain('.test-item:hover {');
    expect(css).toContain('padding-top: 3px;');
    expect(css).not.toMatch(/bogus|object Object|empty:/);
  });

  it('includes all built-in style sheets', () => {
    expect(sheets.length).toBeGreaterThanOrEqual(58);
    const [, rules] = sheets.find(([name]) => name === 'table')!;
    const table = compact.createStyleSheet(rules, options).toString();
    expect(table).toContain('body[data-soui-table-selection]');
    expect(table).toContain('@supports (margin-inline-start: 1px)');
    expect(table).toContain('@supports not (margin-inline-start: 1px)');
  });

  it('preserves keyframe and logical border prefixes in browser and server CSS', () => {
    const cssFor = (probe: Record<string, string> | null) =>
      create(preset(probe))
        .createStyleSheet(
          {
            '@keyframes spin': { to: { transform: 'rotate(360deg)' } },
            box: {
              userSelect: 'none',
              borderInlineStart: '1px solid red',
              borderInlineEnd: '2px solid blue',
              maskImage: 'none',
              backdropFilter: 'blur(2px)',
            },
          },
          options,
        )
        .toString();

    const webkit = cssFor({
      WebkitTransform: '',
      WebkitBorderStart: '',
      WebkitBorderEnd: '',
      WebkitMaskImage: '',
      WebkitBackdropFilter: '',
      '-apple-trailing-word': '',
    });
    expect(webkit).toContain('@-webkit-keyframes test-keyframes-spin');
    expect(webkit).toContain('-webkit-user-select: none;');
    expect(webkit).toContain('-webkit-border-start: 1px solid red;');
    expect(webkit).toContain('-webkit-border-end: 2px solid blue;');
    expect(webkit).toContain('-webkit-mask-image: none;');
    expect(webkit).toContain('-webkit-backdrop-filter: blur(2px);');
    const moz = cssFor({ MozTransform: '', WebkitTransform: '', WebkitBorderStart: '' });
    expect(moz).toContain('@-moz-keyframes test-keyframes-spin');
    expect(moz).toContain('-moz-user-select: none;');
    expect(moz).toContain('border-inline-start: 1px solid red;');
    expect(moz).not.toContain('-webkit-');
    const server = cssFor(null);
    expect(server).toContain('@keyframes test-keyframes-spin');
    expect(server).toContain('border-inline-end: 2px solid blue;');
    expect(server).not.toMatch(/-moz-|-webkit-/);
  });

  it.each(sheets)('matches the default JSS output for %s', (name, rules) => {
    expect(typeof rules).toBe('object');
    expect(getDynamicStyles(rules)).toBeNull();
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const config = { ...options, meta: name };
      const regular = jss.createStyleSheet(rules, config);
      const expectedWarnings = warn.mock.calls.slice();
      warn.mockClear();
      const modern = compact.createStyleSheet(rules, config);
      expect(warn.mock.calls).toEqual(expectedWarnings);
      expect(modern.classes).toEqual(regular.classes);
      expect(modern.toString()).toBe(regular.toString());
    } finally {
      warn.mockRestore();
    }
  });
});
