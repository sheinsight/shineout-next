/** @jest-environment node */
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { runInNewContext } from 'node:vm';

const { transformSync } = require('@babel/core');
const { nodeResolve } = require('@rollup/plugin-node-resolve');
const { rollup } = require('rollup');
const minify = require('../../../scripts/minify-umd');

const picker = resolve(__dirname, '../../../../hooks/src/components/use-datepicker/util.ts');

async function build(extra = '') {
  const bundle = await rollup({
    input: picker,
    plugins: [
      {
        name: 'date-picker-fixture',
        resolveId(id: string) {
          if (id === '../../utils/warning') return 'warning';
          if (id.startsWith('dayjs'))
            return require.resolve(id.replace(/^dayjs/, 'dayjs/esm'), { paths: [dirname(picker)] });
        },
        load(id: string) {
          if (id === 'warning') return 'export const devUseWarning = { warn() {}, error() {} };';
          if (id !== picker) return;
          return transformSync(readFileSync(picker, 'utf8') + extra, {
            filename: picker,
            configFile: false,
            babelrc: false,
            presets: [require('@babel/preset-typescript').default],
          }).code;
        },
      },
      nodeResolve(),
    ],
  });
  try {
    const { output } = await bundle.generate({
      format: 'iife',
      name: 'Shineout',
      exports: 'named',
      generatedCode: 'es2015',
      sourcemap: true,
    });
    const { code, map } = await minify(output[0], 'fixture.js');
    const api = runInNewContext(
      code + '\nShineout;',
      { Date },
      {
        contextCodeGeneration: { strings: false, wasm: false },
      },
    );
    return { code, api, names: JSON.parse(map).names as string[] };
  } finally {
    await bundle.close();
  }
}

describe('Standalone DatePicker', () => {
  it('uses only week differences and preserves calendar and ISO boundaries', async () => {
    const { code, api, names } = await build();
    expect(names).not.toContain('monthDiff');
    expect(names).toContain('zoneDelta');
    expect(code).not.toMatch(/\.isAfter\b|\.isSame\b|\.unix\b|\.weeks\b/);
    const dates = api.default;
    const options = { weekStartsOn: 1 };
    const sunday = new Date(2021, 0, 3, 12);
    expect(dates.format(sunday, 'GGGG-WW', options)).toBe('2020-53');
    expect(dates.format(sunday, 'gggg-ww', options)).toBe('2020-53');
    expect(dates.format(sunday, 'gggg-ww', { weekStartsOn: 0 })).toBe('2021-02');
    expect(dates.format(new Date(2021, 0, 4), 'GGGG-WW', options)).toBe('2021-01');
    expect(dates.format(new Date(2024, 3, 1), 'GGGG-WW gggg-ww', options)).toBe('2024-14 2024-14');
    expect(dates.format(new Date(2024, 1, 29), 'MMMM Do YYYY', options)).toBe('February 29th 2024');
    expect(dates.format(new Date(2024, 9, 1), 'YYYY [Q]Q', options)).toBe('2024 Q4');
    expect(dates.changeDate(sunday, 'weekday', 0, options)).toEqual(new Date(2020, 11, 28, 12));
  });

  it('keeps the full implementation when the factory is exported', async () => {
    const { api, names } = await build('export { dayjs };');
    expect(names).toContain('monthDiff');
    const a = api.dayjs('2024-02-29');
    expect(a.diff('2024-01-31', 'month')).toBe(1);
    expect(a.isAfter('2024-02-28')).toBe(true);
    expect(api.dayjs.unix(1).valueOf()).toBe(1000);
  });

  it('keeps other units if the picker uses a stored date for another difference', async () => {
    const { api } = await build(`
      const date = dayjs('2024-02-29');
      export const days = date.diff('2024-02-01', 'day');
    `);
    expect(api.days).toBe(28);
  });

  it('keeps the factory returned by plugin registration', async () => {
    const { api } = await build(`
      const factory = dayjs.extend(isoWeek);
      export const days = factory('2024-01-22').diff('2024-01-01', 'day');
    `);
    expect(api.days).toBe(21);
  });

  it.each([
    "dayjs.locale(locale); export const text = dayjs('2024-01-22').format('MMMM');",
    "export const text = dayjs('2024-01-22').locale(locale).format('MMMM');",
  ])('retains methods available to a locale callback in %s', async (usage) => {
    const { api } = await build(`
      const locale = { name: 'custom', months: d => String(d.diff('2024-01-01', 'day')) };
      ${usage}
    `);
    expect(api.text).toBe('21');
  });

  it.each([
    "dayjs('2024-01-22', { locale })",
    "dayjs('2024-01-22', fmt)",
    "dayjs('2024-01-22', 'YYYY-MM-DD', locale)",
    "dayjs(...['2024-01-22', { locale }])",
  ])('does not specialize dates configured with %s', async (constructor) => {
    const { api } = await build(`
      const locale = { name: 'custom', months: d => String(d.diff('2024-01-01', 'day')) };
      const fmt = { locale };
      export const text = ${constructor}.format('MMMM');
    `);
    expect(api.text).toBe('21');
  });

  it('retains methods when the base locale is shared with a caller', async () => {
    const { api } = await build(`
      export const english = enLocale;
      export const render = () => dayjs('2024-01-22').format('MMMM');
    `);
    api.english.months = (date: { unix: () => number }) => String(typeof date.unix);
    expect(api.render()).toBe('function');
  });

  it('distinguishes a nested function from the picker DateMode helpers', async () => {
    const { api } = await build(`
      export function read() {
        function getDateInfo(type) { return dayjs(1000)[type](); }
        return getDateInfo('unix');
      }
    `);
    expect(api.read()).toBe(1);
  });

  it('keeps methods on instances returned to a caller', async () => {
    const { api } = await build("export const create = () => dayjs('2024-02-01').add(1, 'day');");
    expect(api.create().isSame('2024-02-02')).toBe(true);
  });
});
