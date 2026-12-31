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

describe('Component animation sheets', () => {
  it.each(['tooltip', 'popover'])(
    'keeps the %s animation origins and transform fallbacks',
    (name) => {
      const [, rules] = sheets.find(([id]) => id === name)!;
      expect(rules['@keyframes moveRight']).toEqual({
        '0%': {
          transformOrigin: 'left center',
          transform: 'var(--soui-popup-transform) scale(0.5)',
        },
        '100%': {
          transformOrigin: 'left center',
          transform: 'var(--soui-popup-transform) scale(1)',
        },
      });
      expect(rules.wrapperOpen).toMatchObject({
        '&[data-soui-position^="top"]': {
          animation: '$fadeIn 200ms ease, $moveTop 200ms cubic-bezier(0.22, 0.61, 0.36, 1);',
        },
      });
    },
  );

  it('keeps tooltip fills and popover error text separate from arrow shadows', () => {
    const [, tooltip] = sheets.find(([id]) => id === 'tooltip')!;
    const [, popover] = sheets.find(([id]) => id === 'popover')!;
    const fill = 'var(--soui-tooltip-danger-background-color,var(--soui-danger-1,#FCE6E6))';
    expect(tooltip.wrapper).toMatchObject({
      '&[data-soui-type^="danger"]': {
        backgroundColor: fill,
        '--tooltip-background-color': fill,
        color: 'var(--soui-tooltip-danger-color,var(--soui-danger-7,#CC2C29))',
      },
    });
    const border = 'var(--soui-popover-error-border-color,var(--soui-danger-1,#FCE6E6))';
    const background = 'var(--soui-popover-error-background-color,var(--soui-danger-1,#FCE6E6))';
    expect(popover.wrapper).toMatchObject({
      '&[data-soui-type="error"]': {
        borderColor: border,
        backgroundColor: background,
        '& $content': {
          color: 'var(--soui-popover-error-font-color,var(--soui-danger-7,#CC2C29))',
        },
        '& > $arrow': {
          filter:
            `drop-shadow(0 1px 0 ${border}) drop-shadow(0 -1px 0 ${border}) ` +
            `drop-shadow(1px 0 0 ${border}) drop-shadow(-1px 0 0 ${border})`,
        },
        '& > $arrow::before': { backgroundColor: background },
      },
    });
    expect(popover.wrapperOpen).toMatchObject({
      '&[data-soui-position^="bottom-left"]': {
        animation: '$fadeIn 200ms ease, $moveBottomLeft 200ms cubic-bezier(0.22, 0.61, 0.36, 1)',
      },
    });
  });

  const sheet = (name: string) => {
    const [, rules] = sheets.find(([id]) => name === id)!;
    return jss.createStyleSheet(rules, options).toString();
  };

  it('uses the corner keyframes only for Popover placements', () => {
    const [, rules] = sheets.find(([id]) => id === 'popover')!;
    expect(rules['@keyframes moveRightTop']).toEqual({
      '0%': { transformOrigin: 'left top', transform: 'var(--soui-popup-transform) scale(0.5)' },
      '100%': { transformOrigin: 'left top', transform: 'var(--soui-popup-transform) scale(1)' },
    });
    expect(rules['@keyframes moveLeftBottom']).toEqual({
      '0%': {
        transformOrigin: 'right bottom',
        transform: 'var(--soui-popup-transform, rotate(0deg)) scale(0.5)',
      },
      '100%': {
        transformOrigin: 'right bottom',
        transform: 'var(--soui-popup-transform, rotate(0deg)) scale(1)',
      },
    });
    const tooltip = sheet('tooltip');
    expect(tooltip.match(/@keyframes test-keyframes-\w+/g)).toEqual([
      '@keyframes test-keyframes-fadeIn',
      '@keyframes test-keyframes-moveRight',
      '@keyframes test-keyframes-moveLeft',
      '@keyframes test-keyframes-moveTop',
      '@keyframes test-keyframes-moveBottom',
    ]);
    expect(sheet('popover')).toContain('test-keyframes-moveRightTop 200ms');
  });

  it.each([
    ['checkbox', 'bounce-in-center', '0.2s cubic-bezier(0.22, 0.61, 0.36, 1)'],
    ['radio', 'bounce-in-center', '0.2s cubic-bezier(0.22, 0.61, 0.36, 1)'],
    ['datePicker', 'scale-y-top', '0.2s ease-in-out forwards'],
  ])('emits only the animation used by %s', (name, animation, timing) => {
    const css = sheet(name);
    expect(css.match(/@keyframes /g)).toHaveLength(1);
    expect(css).toContain(`@keyframes test-keyframes-${animation} {`);
    expect(css).toContain(`animation: test-keyframes-${animation} ${timing};`);
  });

  it('registers the common sheet before components that import its animations', () => {
    const order = sheets.map(([name]) => name);
    expect(order).toContain('common');
    expect(order.indexOf('common')).toBeLessThan(order.indexOf('carousel'));
  });

  it('keeps carousel transitions and the full public animation collection', () => {
    const css = sheet('carousel');
    const styles = require('@sheinx/shineout-style');
    expect(styles.commonStyle).toHaveProperty('highlight.color');
    expect(typeof styles.useCommonStyle).toBe('function');
    expect(styles).not.toHaveProperty('bounceAnimation');
    expect(styles).not.toHaveProperty('scaleYAnimation');
    expect(styles).not.toHaveProperty('carouselAnimations');
    const { animations } = styles;
    expect(Object.keys(animations)).toHaveLength(12);
    expect(animations['@keyframes bounce-in-center']['100%'].transform).toBe(
      'translate(-50%, -50%) scale(1)',
    );
    expect(animations['@keyframes scale-y-top']['0%'].transform).toBe(
      'translateY(-100%) scaleY(0)',
    );
    expect(css.match(/@keyframes /g)).toHaveLength(10);
    for (const name of [
      'r2c',
      'c2r',
      'l2c',
      'c2l',
      't2c',
      'c2t',
      'b2c',
      'c2b',
      'fade-in',
      'fade-out',
    ]) {
      expect(css).toContain(`@keyframes test-keyframes-${name} {`);
      expect(css).toContain(`animation: test-keyframes-${name} 0.4s ease-in-out;`);
    }
  });

  it('positions both Spin circles from their shared wrapper and animates the SVGs', () => {
    const css = sheet('spin');
    expect(css).toMatch(
      /\.test-fadingCircle \.test-item:nth-child\(12\) \{\s*transform: rotateZ\(330deg\);/,
    );
    expect(css).toMatch(
      /\.test-fadingCircle \.test-item:nth-child\(12\) svg \{\s*animation-delay: -0.1s;/,
    );
    expect(css).toMatch(
      /\.test-fadingCircle svg \{[^}]*animation: test-keyframes-fading-circle 1.2s infinite ease-in-out both;/,
    );
    expect(css).toMatch(
      /\.test-scaleCircle svg \{[^}]*animation: test-keyframes-scale-circle 1.2s infinite ease-in-out both;/,
    );
    expect(css).not.toContain('.test-scaleCircle .test-item');
    expect(css).not.toContain('keyframesScale');
  });

  it.each([
    ['menu', ['wrapperCollapse', '&$wrapperLight', '$menuRoot > $itemActive > $itemContent']],
    ['tabs', ['headerWrapper', '$tab']],
    ['tree', ['line', '&$sizeLarge', '']],
    ['spin', ['wave', '& $item', ':last-child']],
  ] as const)('omits ignored nested declarations from %s', (name, path) => {
    const [, rules] = sheets.find(([id]) => id === name)!;
    expect(rules).toHaveProperty(path[0]);
    expect(rules).not.toHaveProperty([...path]);
  });
});
