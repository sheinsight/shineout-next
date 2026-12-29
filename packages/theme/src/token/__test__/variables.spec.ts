import { tokenToVars } from '..';
import { setConfig, getConfig } from '../../config';
import Tokens, { CommonTokenMap, ComponentTokenMap, DarkTokens, useToken } from '../..';
import { createVariables } from '../variables';

describe('theme runtime', () => {
  test('component styles and aliases work without the design metadata', () => {
    jest.doMock('../figma.js', () => {
      throw new Error('Design metadata should only be needed during generation');
    });
    try {
      jest.isolateModules(() => {
        const theme = require('../..');
        expect(theme.default.buttonPrimaryBackgroundColor).toBe(
          'var(--soui-button-primary-background-color,var(--soui-brand-6,#197AFA))',
        );
        expect(theme.useToken().token.backgroundPopup).toBe(
          'var(--soui-background-popup,var(--soui-neutral-fill-1,#FFFFFF))',
        );
      });
    } finally {
      jest.dontMock('../figma.js');
    }
  });

  test('successive groups keep the first position of a key and its last value', () => {
    const first = { panelWidth: '10px', panelFill: 'Brand-6' };
    const second = { icon: 'transparent', panelWidth: '14px' };
    const base = { custom: 'base', panelWidth: '8px' };
    const result = createVariables<typeof first & typeof second>(base, [first, second]);
    expect(base).toEqual({ custom: 'base', panelWidth: '8px' });
    expect(Object.entries(result)).toEqual([
      ['custom', 'base'],
      ['panelWidth', '14px'],
      ['panelFill', 'var(--soui-panel-fill,var(--soui-brand-6,#197AFA))'],
      ['icon', 'var(--soui-icon,var(--soui-transparent,transparent))'],
    ]);
    expect(first.panelWidth).toBe('10px');
    expect(second.icon).toBe('transparent');
  });

  test('keeps the public component map separate from the resolved variables', () => {
    const names = Object.keys(ComponentTokenMap);
    expect(names[0]).toBe('alertInfoBackgroundColor');
    expect(names[names.length - 1]).toBe('uploadFontSize');
    expect(Object.keys(Tokens)).toEqual([...Object.keys(CommonTokenMap), ...names]);
    expect(Object.getPrototypeOf(ComponentTokenMap)).toBe(Object.prototype);
    expect(ComponentTokenMap.buttonPrimaryBackgroundColor).toBe('Brand-6');
    expect(ComponentTokenMap.tagMagentaFillBackgroundColor).toBe('Magenta-6');
    expect(Tokens.tagMagentaFillBackgroundColor).toBe(
      'var(--soui-tag-magenta-fill-background-color,var(--soui-magenta-6,#D84293))',
    );
  });

  test('resolves disabled tree backgrounds and keeps the dark tree selection override', () => {
    expect(ComponentTokenMap.treeContentDisabledBackgroundColor).toBe('Transparent');
    expect(ComponentTokenMap.treeSelectContentDisabledBackgroundColor).toBe('Transparent');
    expect(Tokens.treeContentDisabledBackgroundColor).toBe(
      'var(--soui-tree-content-disabled-background-color,var(--soui-transparent,transparent))',
    );
    expect(Tokens.treeSelectContentDisabledBackgroundColor).toBe(
      'var(--soui-tree-select-content-disabled-background-color,var(--soui-transparent,transparent))',
    );
    expect(DarkTokens).not.toHaveProperty('treeContentDisabledBackgroundColor');
    expect(DarkTokens.treeSelectContentDisabledBackgroundColor).toBe('Neutral-fill-2');
  });

  test('overrides preserve named colors and use the current prefix', () => {
    const { prefix } = getConfig();
    try {
      setConfig({ prefix: 'sample' });
      const { token } = useToken({ token: { colorPrimary: '#010203' } });
      expect(token.colorPrimary).toBe('#010203');
      expect(token.colorPrimaryHover).toBe('var(--sample-brand-5,#429AFF)');
      expect(token).not.toHaveProperty('brand_6');
      expect(useToken().token.brand_6).toBe('var(--sample-brand-6)');
    } finally {
      setConfig({ prefix });
    }
  });

  test('custom token metadata still resolves aliases and literal values', () => {
    const meta = { name: '', type: '', describe: '' };
    const styles = tokenToVars(
      { panelFill: 'Surface', panelWidth: '14px', panelBorder: 'transparent' },
      {
        Size: { ...meta, value: '2px' },
        Surface: { ...meta, value: 'Accent' },
        Accent: { ...meta, value: '#ABCDEF' },
      },
    );
    expect(styles).toEqual({
      panelFill: 'var(--soui-panel-fill,var(--soui-surface,var(--soui-accent,#ABCDEF)))',
      panelWidth: '14px',
      panelBorder: 'var(--soui-panel-border,var(--soui-transparent,transparent))',
    });
  });
});
