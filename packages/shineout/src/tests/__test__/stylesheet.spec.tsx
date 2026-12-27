import { render } from '@testing-library/react';
import * as styles from '@sheinx/shineout-style';

function AnimationSheets() {
  styles.useCarouselStyle();
  styles.useCommonStyle();
  styles.useCheckboxStyle();
  styles.useRadioStyle();
  styles.useDatePickerStyle();
  styles.useTooltipStyle();
  styles.usePopoverStyle();
  styles.useSpinStyle();
  return null;
}

describe('Built-in styles', () => {
  let css: string;
  const declarations = (selector: string) => css.split(`${selector} {`)[1]?.split('}')[0];

  beforeAll(() => {
    const registry = new styles.SheetsRegistry();
    const view = render(
      <styles.JssProvider registry={registry}>
        <AnimationSheets />
      </styles.JssProvider>,
    );
    css = registry.toString();
    view.unmount();
  });

  it('keeps the common stylesheet and public animation collection', () => {
    expect(styles.commonStyle).toHaveProperty('highlight.color');
    expect(css.indexOf('.soui-common-highlight')).toBeGreaterThanOrEqual(0);
    expect(css.indexOf('.soui-common-highlight')).toBeLessThan(
      css.indexOf('.soui-carousel-wrapper'),
    );
    expect(styles).not.toHaveProperty('carouselAnimations');
    expect(styles).not.toHaveProperty('scaleYAnimation');
    expect(styles).not.toHaveProperty('bounceAnimation');
    expect(Object.keys(styles.animations)).toHaveLength(12);
    expect(styles.animations['@keyframes bounce-in-center']['100%'].transform).toBe(
      'translate(-50%, -50%) scale(1)',
    );
    expect(styles.animations['@keyframes scale-y-top']['0%'].transform).toBe(
      'translateY(-100%) scaleY(0)',
    );
  });

  it.each([
    ['checkbox', 'bounce-in-center', '0.2s cubic-bezier(0.22, 0.61, 0.36, 1)'],
    ['radio', 'bounce-in-center', '0.2s cubic-bezier(0.22, 0.61, 0.36, 1)'],
    ['datePicker', 'scale-y-top', '0.2s ease-in-out forwards'],
  ])('emits only the keyframes needed by %s', (component, animation, timing) => {
    const name = `soui-${component}-keyframes-${animation}`;
    expect(css.match(new RegExp(`@keyframes soui-${component}-`, 'g'))).toHaveLength(1);
    expect(css).toContain(`@keyframes ${name} {`);
    expect(css).toContain(`animation: ${name} ${timing};`);
  });

  it('retains horizontal, vertical and fade transitions for Carousel', () => {
    expect(css.match(/@keyframes soui-carousel-/g)).toHaveLength(10);
    const transitions = [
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
    ];
    for (const transition of transitions) {
      expect(css).toContain(`@keyframes soui-carousel-keyframes-${transition} {`);
      expect(css).toContain(`animation: soui-carousel-keyframes-${transition} 0.4s ease-in-out;`);
    }
  });

  it('uses four directions for Tooltip and keeps corner placements for Popover', () => {
    expect(css.match(/@keyframes soui-tooltip-/g)).toHaveLength(5);
    expect(css.match(/@keyframes soui-popover-/g)).toHaveLength(13);
    for (const direction of ['left', 'right', 'top', 'bottom']) {
      expect(css).toContain(`@keyframes soui-tooltip-keyframes-move-${direction} {`);
      expect(
        declarations(`.soui-tooltip-wrapper-open[data-soui-position^="${direction}"]`),
      ).toContain(
        `animation: soui-tooltip-keyframes-fade-in 200ms ease, soui-tooltip-keyframes-move-${direction} 200ms`,
      );
    }
    expect(css).toContain('@keyframes soui-tooltip-keyframes-fade-in {');
    const left = declarations('@keyframes soui-tooltip-keyframes-move-left');
    expect(left).toContain('transform-origin: right center;');
    expect(left).toContain('transform: var(--soui-popup-transform, rotate(0deg)) scale(0.5);');
    expect(declarations('.soui-popover-wrapper-open[data-soui-position^="right-top"]')).toContain(
      'soui-popover-keyframes-move-right-top 200ms',
    );
    expect(css).toMatch(
      /@keyframes soui-popover-keyframes-move-right-top \{[^}]*transform-origin: left top;/,
    );
  });

  it('shares Spin circle positions while preserving each SVG animation', () => {
    expect(css).not.toContain('@keyframes soui-spin-keyframes-keyframes-scale');
    expect(css).not.toContain('.soui-spin-scale-circle .soui-spin-item');
    expect(css).toMatch(
      /\.soui-spin-fading-circle \.soui-spin-item:nth-child\(12\) \{[^}]*transform: rotateZ\(330deg\);/,
    );
    expect(css).toMatch(
      /\.soui-spin-fading-circle \.soui-spin-item:nth-child\(12\) svg \{[^}]*animation-delay: -0.1s;/,
    );
    // Scale items also match the fading wrapper. Both SVG selectors have equal specificity.
    expect(css.indexOf('.soui-spin-fading-circle svg {')).toBeLessThan(
      css.indexOf('.soui-spin-scale-circle svg {'),
    );
    expect(declarations('.soui-spin-fading-circle svg')).toContain(
      'fill: var(--soui-spin-color,var(--soui-brand-6,#197AFA));',
    );
    for (const name of ['fading-circle', 'scale-circle']) {
      expect(css).toContain(`@keyframes soui-spin-keyframes-${name} {`);
      expect(declarations(`.soui-spin-${name} svg`)).toContain(
        `animation: soui-spin-keyframes-${name} 1.2s infinite ease-in-out both;`,
      );
    }
  });

  it.each([
    [
      'Menu',
      styles.menuStyle,
      ['wrapperCollapse', '&$wrapperLight', '$menuRoot > $itemActive > $itemContent'],
    ],
    ['Tabs', styles.tabsStyle, ['headerWrapper', '$tab']],
    ['Tree', styles.treeStyle, ['line', '&$sizeLarge', '']],
    ['Spin', styles.spinStyle, ['wave', '& $item', ':last-child']],
  ] as const)('omits ignored nested declarations from %s', (_, rules, path) => {
    expect(rules).toHaveProperty(path[0]);
    expect(rules).not.toHaveProperty([...path]);
  });
});
