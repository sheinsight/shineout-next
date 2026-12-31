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

describe('Built-in control styles', () => {
  const sheet = (name: string) => {
    const [, rules] = sheets.find(([id]) => name === id)!;
    return jss.createStyleSheet(rules, options).toString();
  };

  it('keeps size-specific tab tokens and the legacy radius fallback', () => {
    const [, rules] = sheets.find(([id]) => id === 'tabs')!;
    expect(rules.small).toMatchObject({
      '& $headerWrapper $prev svg, & $headerWrapper $next svg, & $collapsible svg': {
        width: 'var(--soui-tabs-small-arrow-font-size,var(--soui-font-12,12px))',
      },
      '& $lineInner': {
        borderRadius:
          'var(--soui-tabs-small-tab-inner-border-radius, var(--soui-tabs-tab-inner-border-radius, var(--soui-tabs-tab-border-radius,var(--soui-radius-default,4px))))',
      },
    });
    const outerRadius =
      'var(--soui-tabs-large-tab-border-radius, var(--soui-tabs-tab-border-radius,var(--soui-radius-default,4px)))';
    expect(rules.large).toMatchObject({
      '& $fillInner': {
        borderRadius:
          'var(--soui-tabs-large-tab-inner-border-radius, var(--soui-tabs-tab-inner-border-radius, var(--soui-tabs-tab-border-radius,var(--soui-radius-default,4px))))',
      },
      '& $headerWrapper': {
        '&[data-soui-shape="fill"] $header $tab:first-child': {
          '&[dir=ltr]': { borderRadius: `${outerRadius} 0 0 ${outerRadius}` },
        },
      },
      '& $headerWrapper[data-soui-shape="fill"] $header $tab': {
        '&:first-child': {
          '@supports (margin-inline-start: 1px)': {
            paddingInlineStart: 'var(--soui-tabs-large-fill-padding-x,var(--soui-spacing-4,4px))',
          },
          '@supports not (margin-inline-start: 1px)': {
            paddingLeft: 'var(--soui-tabs-large-fill-padding-x,var(--soui-spacing-4,4px))',
          },
        },
      },
      '& $headerWrapper[data-soui-shape="card"] $header $tab': {
        '&[data-soui-state="active"]': {
          fontSize: 'var(--soui-tabs-large-card-checked-font-size,var(--soui-font-16,16px))',
        },
      },
      '& $headerWrapper[data-soui-shape="line"] $header $tab': {
        padding:
          'var(--soui-tabs-large-line-padding-top,var(--soui-spacing-8,8px)) var(--soui-tabs-large-line-padding-x,var(--soui-spacing-12,12px)) var(--soui-tabs-large-line-padding-bottom,var(--soui-spacing-8,8px))',
      },
      '& $headerWrapper[data-soui-shape="dash"] $header $tab': {
        '&[data-soui-state="active"]': {
          fontSize: 'var(--soui-tabs-large-dash-active-font-size,var(--soui-font-16,16px))',
        },
      },
    });
  });

  it('preserves custom scrollbar widths when reserving the table header and footer gutters', () => {
    const css = sheet('table');
    expect(css).toMatch(
      /\.test-scrollY\.test-headWrapper, \.test-scrollY\.test-footWrapper \{[^}]*overflow: hidden scroll;/,
    );
    // A non-auto scrollbar-color overrides ::-webkit-scrollbar sizing in Chromium.
    expect(css).not.toContain('scrollbar-color:');
    expect(css).toMatch(
      /\.test-scrollY\.test-overlayScrollbar\.test-headWrapper, \.test-scrollY\.test-overlayScrollbar\.test-footWrapper \{[^}]*overflow: hidden;/,
    );
    expect(css).toMatch(
      /\.test-scrollY\.test-footWrapper::-webkit-scrollbar \{[^}]*background: transparent;/,
    );
  });

  it('keeps the fill tab padding with only the fill background', () => {
    const blocks = sheet('tabs').match(
      /^ *\.test-headerWrapper\[data-soui-shape="fill"\] \.test-header \.test-tab \{[^}]+\}/gm,
    );
    const css = blocks?.join('\n') || '';
    expect(css).toContain('padding: var(--soui-tabs-fill-padding-y,var(--soui-spacing-3,3px)) 0;');
    expect(css).toContain(
      'background: var(--soui-tabs-fill-background-color,var(--soui-neutral-fill-2,#F4F5F8));',
    );
    expect(css.match(/background:/g)).toHaveLength(1);
  });

  it('uses the upload error text token as a color', () => {
    expect(sheet('upload')).toMatch(
      /\.test-imageResultTip \{[^}]*\scolor: var\(--soui-upload-image-result-error-font-color,var\(--soui-danger-6,#EB4242\)\);/,
    );
  });

  it('keeps error and hover selectors only for states supported by each field', () => {
    const area = sheet('editableArea');
    expect(area).toContain('.test-wrapperError:not(.test-wrapperDisabled):hover');
    expect(area).not.toContain('wrapperFocus');
    const input = sheet('input');
    expect(input).toContain('.test-wrapperError:not(.test-wrapperDisabled).test-wrapperFocus');
    expect(input).toContain('.test-groupError:not(.test-groupDisabled).test-groupFocus');
    expect(input).toContain('.test-wrapperPaddingBox');
    const [, rules] = sheets.find(([id]) => id === 'input')!;
    expect(Object.keys(rules).filter((key) => key.startsWith('group'))).toEqual([
      'group',
      'groupSeparate',
      'groupSmall',
      'groupLarge',
      'groupFocus',
      'groupError',
      'groupDisabled',
    ]);
  });

  it.each(['input', 'textarea'])(
    'keeps the %s field transparent with one background declaration',
    (name) => {
      const [, rules] = sheets.find(([id]) => id === name)!;
      expect(rules[name]).toHaveProperty('background', 'transparent');
      expect(rules[name]).not.toHaveProperty('backgroundColor');
      expect(rules.wrapper).toHaveProperty('boxSizing', 'border-box');
    },
  );

  const declarationsFor = (css: string, selector: string) => {
    const matches = css.split('}').filter((rule) => rule.trim().startsWith(selector + ' {'));
    expect(matches).toHaveLength(1);
    return matches[0].split('{')[1];
  };

  it('keeps dashed separators out of the solid button hover rules', () => {
    const css = sheet('button-group');
    expect(css).not.toMatch(/:not\(\.soui-button-dashed\)[^\s,{]*\.soui-button-dashed:hover/);
    for (const variant of ['dashed', 'outline']) {
      const selector = `.test-group .soui-button-${variant}.soui-button-primary:not(:disabled):hover::before`;
      expect(declarationsFor(css, selector)).toContain(
        'background: var(--soui-button-primary-outline-hover-border-color,var(--soui-brand-5,#429AFF));',
      );
    }
  });

  it('shares box sizing between table header and body cells', () => {
    const css = sheet('table');
    expect(css).toMatch(
      /\.test-wrapper table th, \.test-wrapper table td \{[^}]*box-sizing: border-box;/,
    );
    expect(css).not.toMatch(/\.test-wrapper table th \{[^}]*box-sizing:/);
  });

  it('applies the upload hover colors once to the handler and its icon', () => {
    const hover = '.test-wrapperDrop:not(.test-wrapperDisabled) .test-handler:hover';
    const css = sheet('upload');
    expect(css).not.toContain(`${hover}, ${hover} {`);
    const colors = declarationsFor(css, `${hover}, ${hover} svg`);
    expect(colors).toContain(
      'color: var(--soui-upload-image-handler-hover-font-color,var(--soui-brand-5,#429AFF));',
    );
    expect(colors).toContain(
      'border-color: var(--soui-upload-image-handler-hover-border-color,var(--soui-brand-5,#429AFF));',
    );
  });

  it('keeps the drag indicator color above the default SVG color without hover', () => {
    const css = sheet('upload');
    const item = 'span.test-dropItem[data-soui-dragover="true"]';
    const icons = `${item} .test-handler *, ${item} .test-imageHandler *, ${item} .test-imageResult *`;
    expect(declarationsFor(css, icons)).toContain(
      'color: var(--soui-upload-image-handler-hover-font-color,var(--soui-brand-5,#429AFF));',
    );
    const normal = '.test-wrapperDrop:not(.test-wrapperDisabled) .test-handler svg {';
    expect(css).toContain(normal);
    expect(css.indexOf(icons)).toBeGreaterThan(css.indexOf(normal));
    expect(css).not.toContain(':not(wrapperDisabled)');
  });

  it('uses the outline separator on secondary buttons and preserves its position', () => {
    const css = sheet('button-group');
    const rule = css.match(/\.soui-button-secondary::before \{[^}]+\}/g);
    const separator = rule?.find((item) => item.includes('transition: none;'));
    expect(separator).toContain(
      'background: var(--soui-button-splitline-outline-background-color,var(--soui-neutral-border-2,#CCCFD7));',
    );
    expect(separator).toContain('top: var(--button-before-line-top, calc(25% + 1px));');
    expect(css).toContain(
      'background: var(--soui-button-splitline-full-background-color,var(--soui-neutral-fill-1,#FFFFFF));',
    );
  });

  it('keeps opacity keyframes without numeric transforms', () => {
    const [, rules] = sheets.find(([id]) => id === 'form-item')!;
    expect(rules['@keyframes appear']).toEqual({
      '25%': { opacity: 0.5 },
      '50%': { opacity: 1 },
      '75%': { opacity: 0.5 },
    });
  });

  it('omits invalid badge animation and icon smoothing declarations', () => {
    const badge = sheet('badge');
    expect(badge).toContain('animationProgressing');
    expect(badge).not.toContain('animation-direction: 0.3');
    const icon = sheet('icon');
    expect(icon).toContain('font-style: normal;');
    expect(icon).not.toMatch(/\s(?:webkit|moz-osx)-font-smoothing:/);
  });
});
