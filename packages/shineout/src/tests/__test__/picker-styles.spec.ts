import { jss } from 'react-jss';

type Styles = Required<Parameters<typeof jss.createStyleSheet>[0]>;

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

describe('Picker result styles', () => {
  it.each([
    [
      'select',
      '0 var(--soui-select-result-text-padding-x,var(--soui-spacing-4,4px))',
      -99999,
      '& $optionInner:not($optionDisabled):not($optionActive):hover',
    ],
    [
      'treeSelect',
      '0 var(--soui-tree-select-result-text-padding-x,var(--soui-spacing-4,4px))',
      0,
      '& $optionInner:hover',
    ],
    [
      'cascader',
      '0 var(--soui-cascader-result-text-padding-x,var(--soui-spacing-4,4px))',
      0,
      '& $optionInner:hover',
    ],
  ] as const)(
    'preserves %s token names, input placement and hover exceptions',
    (name, padding, left, selector) => {
      const [, rules] = sheets.find(([id]) => id === name)!;
      expect(rules.resultTextPadding).toMatchObject({ padding });
      expect(rules.inputMirror).toMatchObject({ left, top: left, visibility: 'hidden' });
      expect(Object.keys(rules.controlMouse!)).toEqual([selector]);
      expect(rules.resultTextWrapper).toHaveProperty('& > input');
      expect(rules.multipleResultWrapper).toMatchObject({ flexWrap: 'wrap' });
    },
  );

  it('keeps separate inner title and size rules for each picker', () => {
    // Check the exported objects before handleStyle clones the rules for JSS.
    const { selectStyle, treeSelectStyle, cascaderStyle } =
      require('@sheinx/shineout-style') as typeof import('@sheinx/shineout-style');
    const tags = new Set<unknown>();
    for (const rules of [selectStyle, treeSelectStyle, cascaderStyle]) {
      const wrapper = rules.wrapper as Record<string, Record<string, unknown>>;
      const inner = wrapper['&$wrapperInnerTitle'];
      expect(inner).toEqual({
        '& $placeholder,$ellipsis,$space,input': { marginTop: 0, marginBottom: 0 },
        '& $tag': {
          marginTop: 0,
          marginBottom: 'var(--soui-select-inner-title-margin-y,var(--soui-spacing-2,2px))',
          paddingTop: 0,
          paddingBottom: 0,
          border: 'none',
        },
        '&$wrapperSmall $tag': { marginBottom: 2 },
        '&$wrapperLarge $tag': { marginBottom: 2 },
      });
      expect(wrapper['&$wrapperSmall']).toMatchObject({
        '& $tag': { marginTop: 1, marginBottom: 1, border: 'none' },
        '& $placeholder,$ellipsis,$space,input': { marginTop: 0, marginBottom: 0 },
      });
      tags.add(inner['& $tag']);
    }
    expect(tags.size).toBe(3);
  });

  const sheet = (name: string) => {
    const [, rules] = sheets.find(([id]) => name === id)!;
    return jss.createStyleSheet(rules, options).toString();
  };

  it('limits the column hover background to enabled Select options', () => {
    expect(sheet('select')).toMatch(
      /\.test-columnsOption:not\(\[data-disabled\]\):hover \{[^}]*background: var\(--soui-select-option-hover-background-color,var\(--soui-neutral-fill-2,#F4F5F8\)\);/,
    );
  });
});
