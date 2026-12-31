import { utils } from 'shineout';

const { color } = utils;

describe('Color utility exports', () => {
  it.each([
    ['#abc', 'rgb(170, 187, 204)'],
    ['fa6', 'rgb(255, 170, 102)'],
    ['#A1b2C3', 'rgb(161, 178, 195)'],
    ['abcd', 'rgba(170, 187, 204, 0.9)'],
    ['#fff0', 'rgba(255, 255, 255, 0)'],
    ['#0AfF', 'rgba(0, 170, 255, 1)'],
    ['ff000080', 'rgba(255, 0, 0, 0.5)'],
    ['#0080ff01', 'rgba(0, 128, 255, 0)'],
    ['#aabbccff', 'rgba(170, 187, 204, 1)'],
  ])('expands %s with the public spacing and alpha precision', (input, expected) => {
    expect(color.hexToRgb(input)).toBe(expected);
  });

  it('keeps alpha conversion and the optional omission of the hex alpha channel', () => {
    expect(color.hexToHsl('#abc')).toBe('hsl(210, 25, 73)');
    expect(color.hexToHsl('ff000080')).toBe('hsla(0, 100, 50, 0.5)');
    expect(color.hslToRgb('hsla(0, 100%, 50%, 0)')).toBe('rgba(255, 0, 0, 0)');
    expect(color.hslToHex('hsla(0, 100%, 50%, 0.5)')).toBe('#ff00007f');
    expect(color.hslToHex('hsla(0, 100%, 50%, 0.5)', true)).toBe('#ff0000');
    expect(color.rgbToHex('rgb(0, 50, 255)')).toBe('#0032ff');
    expect(color.rgbToHex('rgba(1,2,3,0)')).toBe('#010203');
    expect(color.rgbTohsl('rgb(0, 50, 255)')).toBe('hsl(228, 100, 50)');
  });

  it('uses the same lightness threshold with and without alpha', () => {
    expect(color.judgeDark('#c0c0c0')).toBe(true);
    expect(color.judgeDark('#c2c2c200')).toBe(false);
    expect(color.isDark('hsl(0, 100%, 50%)')).toBe(true);
    expect(color.isLight('fff0')).toBe(true);
    expect(color.isDark('rgb(194,194,194)')).toBe(false);
  });

  it('keeps the unrounded input for the adjustment helpers', () => {
    expect(color.darken('#aabbcc00', 5)).toBe('rgba(153, 173, 193, 1)');
    // The legacy adjustment differs from 00 even when hexToRgb rounds both to 0.
    expect(color.hexToRgb('#aabbcc01')).toBe('rgba(170, 187, 204, 0)');
    expect(color.darken('#aabbcc01', 5)).toBe('rgba(255, 255, 255, 1)');
    expect(color.fade('#fa6', 0.2)).toBe('rgba(255, 168, 101, 0.2)');
    expect(color.fade('RGB(200,0,1)', 0.2)).toBe('rgba(198, 0, 3, 0.2)');
  });

  it('reports each invalid format once and accepts the next valid color', () => {
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});
    try {
      expect(color.hexToRgb('12345')).toBe('');
      expect(color.judgeDark('12345')).toBeUndefined();
      expect(color.hexToRgb('12345')).toBe('');
      expect(color.judgeDark('12345')).toBeUndefined();
      expect(color.rgbToHex('12345')).toBe('');
      expect(color.rgbTohsl('12345')).toBe('');
      expect(color.hslToRgb('12345')).toBe('');
      expect(color.hslToHex('12345')).toBe('');
      expect(error.mock.calls.map(([failure]) => failure.message)).toEqual([
        "[shineout] the string '12345' is not a hex color",
        "[shineout] the string '12345' is not a legal color",
        "[shineout] the string '12345' is not a rgb color",
        "[shineout] the string '12345' is not a hsl color",
      ]);
      for (const input of ['#ab', '##abc', '1234567', '123456789', '#aag', 'abc ']) {
        expect(color.hexToRgb(input)).toBe('');
        expect(color.judgeDark(input)).toBeUndefined();
      }
      expect(color.isLight('no-color')).toBe(false);
      expect(color.isDark('no-color')).toBe(false);
      expect(color.hexToRgb('#001122')).toBe('rgb(0, 17, 34)');
    } finally {
      error.mockRestore();
    }
  });
});
