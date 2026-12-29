import { utils } from 'shineout';

const { color } = utils;

describe('color conversion', () => {
  it.each([
    ['#0fA', 'rgb(0, 255, 170)'],
    ['ABCDEF', 'rgb(171, 205, 239)'],
    ['#123f', 'rgba(17, 34, 51, 1)'],
    ['#ff006680', 'rgba(255, 0, 102, 0.5)'],
    ['#00000000', 'rgba(0, 0, 0, 0)'],
  ])('expands %s and preserves the alpha channel', (value, expected) => {
    expect(color.hexToRgb(value)).toBe(expected);
  });

  it('converts between hue sectors and handles grayscale', () => {
    expect(color.hslToRgb('hsl(0, 100%, 50%)')).toBe('rgb(255, 0, 0)');
    expect(color.hslToRgb('hsla(120, 100%, 50%, 0.5)')).toBe('rgba(0, 255, 0, 0.5)');
    expect(color.hslToRgb('hsl(240, 0%, 100%)')).toBe('rgb(255, 255, 255)');
    expect(color.hslToRgb('hsl(360, 100%, 25%)')).toBe('rgb(127, 0, 0)');
    expect(color.hexToHsl('#000')).toBe('hsl(0, 0, 0)');
    expect(color.hexToHsl('#ff00ff')).toBe('hsl(300, 100, 50)');
    expect(color.rgbTohsl('rgb(255,0,0)')).toBe('hsl(0, 100, 50)');
    expect(color.rgbTohsl('rgb(0,255,0)')).toBe('hsl(120, 100, 50)');
    expect(color.rgbTohsl('rgba(0,0,255,0.5)')).toBe('hsla(240, 100, 50, 0.5)');
    expect(color.rgbTohsl('rgb(255, 204, 204)')).toBe('hsl(0, 100, 90)');
  });

  it('pads individual bytes and only strips alpha when requested', () => {
    expect(color.rgbToHex('rgb(1, 2, 15)')).toBe('#01020f');
    expect(color.rgbToHex('rgba(16, 32, 255, 1)')).toBe('#1020ffff');
    expect(color.hslToHex('hsla(0, 100%, 50%, 1)')).toBe('#ff0000ff');
    expect(color.hslToHex('hsla(0, 100%, 50%, 1)', true)).toBe('#ff0000');
  });

  it('classifies equivalent shades in different notations', () => {
    for (const input of [
      '#000',
      '#000f',
      '000000',
      '#000000ff',
      'hsl(120, 0%, 0%)',
      'rgba(0,0,0,1)',
    ]) {
      expect(color.isDark(input)).toBe(true);
      expect(color.isLight(input)).toBe(false);
    }
    expect(color.isLight('hsla(0, 0%, 100%, 1)')).toBe(true);
    expect(color.isDark('rgb(255, 255, 255)')).toBe(false);
  });

  it('adjusts lightness independently of the requested opacity', () => {
    expect(color.darken('#FFF', 100)).toBe('rgba(0, 0, 0, 1)');
    expect(color.darken('#000000', '-100')).toBe('rgba(255, 255, 255, 1)');
    expect(color.darken('rgb(255,0,0)', 0)).toBe('rgba(255, 0, 0, 1)');
    expect(color.fade('rgba(255,0,0,1)', 0)).toBe('rgba(255, 0, 0, 0)');
    expect(color.fade('#00ff00ff', 0.25)).toBe('rgba(0, 255, 0, 0.25)');
    expect(color.fade('#00ff')).toBe('rgba(0, 0, 255, 1)');
    expect(color.fade('')).toBe('');
    expect(color.darken('', 10)).toBe('');
  });

  it('rejects malformed input without treating it as a valid light or dark color', () => {
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});
    try {
      expect(color.hexToHsl('#xyz')).toBe('');
      expect(color.hslToHex('rgb(0,0,0)')).toBe('');
      expect(color.rgbToHex('not a color')).toBe('');
      expect(color.rgbTohsl('')).toBe('');
      expect(color.hslToRgb('')).toBe('');
      expect(color.hexToRgb('')).toBe('');
      expect(color.judgeDark('')).toBeUndefined();
      expect(color.isDark('unknown')).toBe(false);
      expect(color.isLight('unknown')).toBe(false);
      expect(error).toHaveBeenCalledWith(
        expect.objectContaining({ message: expect.stringContaining('#xyz') }),
      );
    } finally {
      error.mockRestore();
    }
  });
});
