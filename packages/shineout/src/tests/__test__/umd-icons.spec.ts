import { resolve } from 'node:path';

const { transformSync } = require('@babel/core');
const optimizeIcons = require('../../../scripts/babel-optimize-icons');

const icons = resolve(__dirname, '../../../../base/src/icons/icons.tsx');

function compile(source: string, filename = icons) {
  return transformSync(source, {
    filename,
    configFile: false,
    babelrc: false,
    parserOpts: { plugins: ['jsx'] },
    plugins: [optimizeIcons],
  }).code as string;
}

const curve =
  'M1.234 2.345C1.357 2.579 1.579 2.691 1.801 2.913S2.023 3.147 2.245 3.369L4.567 5.678Z';
const longPath = curve.repeat(8);

describe('Modern UMD icon paths', () => {
  it('shortens cubic controls but keeps endpoints, straight lines and subpaths on the original grid', () => {
    const code = compile(`const paths = ['${longPath}'];`);
    const segment = 'c.12.23.35.35.567.568s.22.23.444.456l2.322 2.309Z';
    expect(code).toContain(`"M1.234 2.345${segment}${('m0 0' + segment).repeat(7)}"`);
  });

  it('does not flatten, reverse or displace tangents when rounding adjacent controls', () => {
    const subpath =
      'M1.234 2.345c.004-.003.567.565.567.568s.444.452.444.456.723.668.412.666l2.322 2.309Z';
    const code = compile(`const shape = <path d="${subpath.repeat(8)}" />;`);
    // The first handle stays off zero. The second stays aligned in x and below
    // .568 in y. The last smooth curve has room to round both coordinates.
    const segment = 'c.004-.003.567.565.567.568s.444.45.444.456.72.67.412.666l2.322 2.309Z';
    expect(code).toContain(`d="M1.234 2.345${segment}${('m0 0' + segment).repeat(7)}"`);
  });

  it('keeps a narrow closed curve from collapsing into a retraced line', () => {
    const loops = 'M1 1C2.001 2 2.004 2 1 1Z'.repeat(24);
    const code = compile(`const paths = ['${loops}'];`);
    expect(code).toContain(`"M1 1c1.001 1 1.004 1 0 0${'m0 0c1.001 1 1.004 1 0 0'.repeat(23)}"`);
  });

  it('keeps a curved edge from becoming the straight line that closes its subpath', () => {
    const edge = 'M1 1 C2.003 2 3.003 3 4 4 Z'.repeat(24);
    const code = compile(`const paths = ['${edge}'];`);
    expect(code).toContain(`"M1 1c1.003 1 2.003 2 3 3Zm0 0c1.003 1 2.003 2 3 3Z`);
    expect(code.match(/c1\.003 1 2\.003 2 3 3Z/g)).toHaveLength(24);
  });

  it('preserves a straight smooth curve when its control point is already on the chord', () => {
    const straight = 'M1 1 H4 S6.003 5.006 7 7 Z'.repeat(24);
    const code = compile(`const paths = ['${straight}'];`);
    expect(code).toContain(`"M1 1h3s2.003 4.006 3 6Z${'m0 0h3s2.003 4.006 3 6Z'.repeat(23)}"`);
  });

  it('keeps a reflected handle when rounding would flatten the following smooth curve', () => {
    const edge = 'M1 1 C1.223 2.123 2.997 1.997 4 4 S6.003 8.001 7 10 Z'.repeat(12);
    const code = compile(`const paths = ['${edge}'];`);
    expect(code).toContain('M1 1c.223 1.123 1.997.997 3 3s2.003 4.001 3 6Z');
  });

  it('leaves a straight cubic alone while still shortening independent curves', () => {
    const pair = 'M1 1 c.027-.027.027-.027.054-.054 c.123.234.345.346.567.568 Z'.repeat(12);
    const code = compile(`const paths = ['${pair}'];`);
    expect(code).toContain('c.027-.027.027-.027.054-.054.12.23.35.35.567.568Z');
  });

  it('preserves three decimal places for medium paths such as close icons', () => {
    const code = compile(`const paths = ['${curve.repeat(6)}'];`);
    const segment = 'c.123.234.345.346.567.568s.222.234.444.456l2.322 2.309Z';
    expect(code).toContain(`"M1.234 2.345${segment}${('m0 0' + segment).repeat(5)}"`);
  });

  it('preserves extra precision for small details and does not edit unrelated attributes', () => {
    const code = compile(`const shape = <path d="${curve}" title="${longPath}" />;`);
    expect(code).toContain(
      'd="M1.234 2.345c.123.234.345.346.567.568s.222.234.444.456l2.322 2.309Z"',
    );
    expect(code).toContain(`title="${longPath}"`);
    expect(compile(`const path = ['${longPath}'];`, 'other.tsx')).toContain(longPath);
  });
});
