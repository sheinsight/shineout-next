import { util } from '@sheinx/hooks';
import { isOne, isPercent } from './is';

const { devUseWarning } = util;

type RGB = string | number;
type HSL = string | number;

const CSS_INTEGER = '[-\\+]?\\d+%?';

// <http://www.w3.org/TR/css3-values/#number-value>
const CSS_NUMBER = '[-\\+]?\\d*\\.\\d+%?';

const CSS_UNIT = `(?:${CSS_NUMBER})|(?:${CSS_INTEGER})`;

const PERMISSIVE_MATCH3 = `[\\s|\\(]+(${CSS_UNIT})[,|\\s]+(${CSS_UNIT})[,|\\s]+(${CSS_UNIT})\\s*\\)?`;
const PERMISSIVE_MATCH4 = `[\\s|\\(]+(${CSS_UNIT})[,|\\s]+(${CSS_UNIT})[,|\\s]+(${CSS_UNIT})[,|\\s]+(${CSS_UNIT})\\s*\\)?`;

const { floor } = Math;

// all color RegExp
const MATCH = {
  rgb: new RegExp(`rgb${PERMISSIVE_MATCH3}`),
  rgba: new RegExp(`rgba${PERMISSIVE_MATCH4}`),
  hsl: new RegExp(`hsl${PERMISSIVE_MATCH3}`),
  hsla: new RegExp(`hsla${PERMISSIVE_MATCH4}`),
  shortHex: /^#?([a-f0-9])([a-f0-9])([a-f0-9])([a-f0-9])?$/i,
  longHex: /^#?([a-f0-9]{2})([a-f0-9]{2})([a-f0-9]{2})([a-f0-9]{2})?$/i,
};

function parseHex(input: string) {
  const match = MATCH.shortHex.exec(input) || MATCH.longHex.exec(input);
  if (!match) return;
  // A single digit is repeated in shorthand, e.g. 0xa * 17 === 0xaa.
  const scale = match[1].length === 1 ? 17 : 1;
  const channel = (digits: string) => parseInt(digits, 16) * scale;
  return {
    r: channel(match[1]),
    g: channel(match[2]),
    b: channel(match[3]),
    a: match[4] ? channel(match[4]) / 255 : undefined,
  };
}

function matchRgb(input: string) {
  return MATCH.rgb.exec(input) || MATCH.rgba.exec(input);
}

const toRGB = (input: string) => {
  if (!input || typeof input !== 'string') return '';
  const color = input.toLowerCase();
  const match = matchRgb(color);
  const channels = match ? { r: match[1], g: match[2], b: match[3], a: match[4] } : parseHex(color);
  if (!channels) return '';
  // Keep full alpha precision for darken and fade.
  const { r, g, b, a } = channels;
  return a ? `rgba(${r},${g},${b},${a})` : `rgb(${r},${g},${b})`;
};

const isString = (string: string) => {
  if (!string) {
    devUseWarning.error('the color is empty');
    return false;
  }

  if (typeof string !== 'string') {
    devUseWarning.error(`the color is get a ${typeof string}, expect string`);
    return false;
  }
  return true;
};

const dealPointZero = (string: number) => {
  const num = string.toFixed(1);
  const reg = /\.0*$/;
  if (reg.test(num)) return floor(Number(num));
  return num;
};

const toBound01 = (input: number | string, max: number) => {
  const source = isOne(input) ? '100%' : input;
  const processPercent = isPercent(source);
  let val = Math.min(max, Math.max(0, parseInt(String(source), 10)));

  // Automatically convert percentage into number
  if (processPercent) {
    val = parseInt(String(val * max), 10) / 100;
  }

  // Handle floating point rounding errors
  if (Math.abs(val - max) < 0.000001) {
    return 1;
  }

  // Convert into [0, 1] range if it isn't already
  return (val % max) / parseInt(String(max), 10);
};

const hueToRgb = (p: number, q: number, hue: number) => {
  const t = hue < 0 ? hue + 1 : hue > 1 ? hue - 1 : hue;
  if (t < 1 / 6) return p + (q - p) * 6 * t;
  if (t < 1 / 2) return q;
  if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
  return p;
};

const translateHsl = (matchs: RegExpExecArray, a?: string | number) => {
  let [, h, s, l]: HSL[] = matchs;

  let r: RGB;
  let g: RGB;
  let b: RGB;

  h = toBound01(h, 360);
  s = toBound01(s, 100);
  l = toBound01(l, 100);

  if (s === 0) {
    r = l;
    g = l;
    b = l;
  } else {
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    r = hueToRgb(p, q, h + 1 / 3);
    g = hueToRgb(p, q, h);
    b = hueToRgb(p, q, h - 1 / 3);
  }

  r = floor(r * 255);
  g = floor(g * 255);
  b = floor(b * 255);

  return a ? `rgba(${r}, ${g}, ${b}, ${a})` : `rgb(${r}, ${g}, ${b})`;
};

const isDarkRgb = (color: string) => {
  const matchs = matchRgb(color);
  if (matchs) {
    const [, r, g, b]: RGB[] = matchs;
    return Number(r) * 0.299 + Number(g) * 0.578 + Number(b) * 0.114 < 192;
  }

  devUseWarning.error(`the string '${color}' is not a legal color`);
  return undefined;
};

function hexChannel(value: string) {
  const digits = floor(Number(value)).toString(16);
  return digits.length === 2 ? digits : `0${digits}`;
}

const toHex = (rgb: RegExpExecArray, noAlpha?: boolean, alpha?: number) => {
  const suffix = !noAlpha && alpha ? floor(alpha * 255).toString(16) : '';
  return `#${hexChannel(rgb[1])}${hexChannel(rgb[2])}${hexChannel(rgb[3])}${suffix}`;
};

const toHsl = (rgb: RegExpExecArray, _: boolean | undefined, a?: number) => {
  const r = toBound01(rgb[1], 255);
  const g = toBound01(rgb[2], 255);
  const b = toBound01(rgb[3], 255);

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h: number;
  let s: number;
  let l = (max + min) / 2;

  if (max === min) {
    h = 0;
    s = 0; // achromatic
  } else {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
      default:
        h = 0;
        break;
    }

    h /= 6;
  }

  h = floor(h * 360);
  s = floor(s * 100);
  l = floor(l * 100);

  return a ? `hsla(${h}, ${s}, ${l}, ${a})` : `hsl(${h}, ${s}, ${l})`;
};

const translateRgb = (target: typeof toHex) => (rgb: string, noAlpha?: boolean) => {
  if (!isString(rgb)) return '';
  const match = matchRgb(rgb);
  if (match) return target(match, noAlpha, match[4] ? Number(match[4]) : undefined);
  devUseWarning.error(`the string '${rgb}' is not a rgb color`);
  return '';
};

export function hexToRgb(hex: string) {
  if (!isString(hex)) return '';
  const color = parseHex(hex);
  if (!color) {
    devUseWarning.error(`the string '${hex}' is not a hex color`);
    return '';
  }
  const { r, g, b, a } = color;
  return a === undefined ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${dealPointZero(a)})`;
}

export function hslToRgb(hsl: string) {
  if (!isString(hsl)) return '';
  const match = MATCH.hsl.exec(hsl) || MATCH.hsla.exec(hsl);
  if (match) return translateHsl(match, match[4]);
  devUseWarning.error(`the string '${hsl}' is not a hsl color`);
  return '';
}

export const rgbToHex = translateRgb(toHex);
export const rgbTohsl = translateRgb(toHsl);

export function hexToHsl(hex: string) {
  const temp = hexToRgb(hex);
  if (!temp) return '';
  return rgbTohsl(temp);
}

export function hslToHex(hsl: string, noAlpha?: boolean) {
  const temp = hslToRgb(hsl);
  if (!temp) return '';
  return rgbToHex(temp, noAlpha);
}

// dark or light

export function judgeDark(color: string) {
  if (!isString(color)) return undefined;

  let rgbString = color;

  if (MATCH.hsl.test(color) || MATCH.hsla.test(color)) {
    rgbString = hslToRgb(color);
  }

  if (MATCH.shortHex.test(color) || MATCH.longHex.test(color)) {
    rgbString = hexToRgb(color);
  }

  return isDarkRgb(rgbString);
}

export function isDark(color: string) {
  const result = judgeDark(color);
  if (result === undefined) return false;
  return result;
}

export function isLight(color: string) {
  const result = judgeDark(color);
  if (result === undefined) return false;
  return !result;
}

/**
 * get hsla h s l a
 * @param color hsl
 */
function getHSLA(color: string) {
  const hslReg = new RegExp(/hsla?\((\d{1,3}), (\d{1,3}), (\d{1,3})(, (\d{1,3}))?\)$/);
  hslReg.test(color);
  const h = RegExp.$1;
  const s = RegExp.$2;
  const l = RegExp.$3;
  const a = RegExp.$5.length ? RegExp.$5 : 1;
  return { h, s, l: parseInt(l, 10), a };
}

/**
 * darken color
 * @param color format rgb | rgba
 * @param value -100 ~ 100
 */
export function darken(color: string, value: string | number) {
  if (!color) return '';
  const amount = parseInt(String(value || 0), 10);
  const hsl = rgbTohsl(toRGB(color));
  const { h, s, l, a } = getHSLA(hsl);
  return hslToRgb(`hsla(${h},${s}%,${l - amount}%,${a})`);
}

/**
 * fade color
 * @param color format rgb
 * @param alpha 0-1
 */
export function fade(color: string, alpha = 1) {
  if (!color) return '';
  const hsl = rgbTohsl(toRGB(color));
  const { h, s, l } = getHSLA(hsl);
  return hslToRgb(`hsla(${h},${s}%,${l}%,${alpha})`);
}
