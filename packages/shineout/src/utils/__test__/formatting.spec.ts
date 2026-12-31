import { utils } from 'shineout';
import { util } from '@sheinx/hooks';

describe.each([
  ['public', utils.number],
  ['input', util],
] as const)('%s decimal input', (_, numbers) => {
  it('recognizes partial decimal edits without accepting malformed numbers', () => {
    for (const input of ['0.', '-.5', '  -20.25  ', 0]) {
      expect(numbers.validateNumber(input)).toBe(true);
    }
    for (const input of ['', '5..4', '-', NaN]) {
      expect(numbers.validateNumber(input)).toBe(false);
    }
    expect(numbers.getNumberPrecision('0.0100')).toBe(4);
    expect(numbers.getNumberPrecision('1.25e-7')).toBe(9);
    expect(numbers.getNumberPrecision('1.x')).toBe(0);
    expect(numbers.toPrecision(0.1 + 0.2)).toBe(0.3);
    expect(numbers.range(3, -1)).toEqual([-1, 0, 1, 2]);
    expect(numbers.range(0)).toEqual([]);
  });

  it('steps fractional values and saturates at the safe integer limits', () => {
    expect(numbers.sub(0.3, -0.1)).toBe(0.2);
    expect(numbers.sub(0.1, 0.2)).toBe(0.3);
    expect(numbers.sub(Number.MAX_SAFE_INTEGER, 2)).toBe(Number.MAX_SAFE_INTEGER);
    expect(numbers.sub(Number.MIN_SAFE_INTEGER, -2)).toBe(Number.MIN_SAFE_INTEGER);
    expect(numbers.sub(NaN, 2)).toBeNaN();
  });
});

it('preserves significant digits for long decimal strings and intermediate edits', () => {
  expect(util.preciseString('111111111111111.888', 2)).toBe('111111111111111.89');
  expect(util.preciseString('20.455', 2)).toBe('20.46');
  expect(util.preciseString('-1.234', 2)).toBe('-1.23');
  expect(util.preciseString('47.2', 0)).toBe('47');
  expect(util.preciseString('1', 3)).toBe('1.000');
  expect(util.preciseString('1.')).toBe('1.');
  expect(util.preciseString('0.001')).toBe('0.001');
  expect(util.toNum('15.5px')).toBe(15.5);
  expect(util.toNum('auto')).toBe(0);
});

it('formats message placeholders including escapes, missing values and falsy input', () => {
  const { substitute, capitalize } = utils.string;
  expect(substitute('Use \\{id} {id} {name}/{empty}', { id: 0, name: false })).toBe(
    'Use {id} 0 false/',
  );
  expect(substitute('Plain text', {})).toBe('Plain text');
  expect(substitute(({ name }: { name: string }) => 'Hello ' + name, { name: 'Ada' })).toBe(
    'Hello Ada',
  );
  expect(capitalize('hello')).toBe('Hello');
  expect(capitalize('')).toBe('');
});

it('removes only HTTP protocols and preserves escapes, queries and fragments', () => {
  const { removeProtocol } = utils.string;
  expect(removeProtocol('https://example.org/a%20b?x=%2F#preview')).toBe(
    '//example.org/a%20b?x=%2F#preview',
  );
  expect(removeProtocol('http://example.org')).toBe('//example.org/');
  expect(removeProtocol('/a/b')).toBe('/a/b');
  expect(removeProtocol('http://')).toBe('http://');
});

it('mirrors directional placements and arrows while retaining vertical alignment', () => {
  const { getRTLPosition, getDirectionIconName } = utils.string;
  expect(getRTLPosition('left-top')).toBe('right-top');
  expect(getRTLPosition('bottom-right')).toBe('bottom-left');
  expect(getRTLPosition('bottom')).toBe('bottom');
  expect(getDirectionIconName()).toBe('AngleRight');
  expect(getDirectionIconName('right')).toBe('AngleLeft');
  expect(getDirectionIconName('right', true)).toBe('ArrowLeftDouble');
});

it('honors shallow, skipped and deeply compared fields independently', () => {
  const { shallowEqual } = utils;
  const row = { id: 1, updated: 1, meta: { name: 'A' } };
  const next = { id: 1, updated: 2, meta: { name: 'A' } };
  expect(shallowEqual(row, next, { skip: 'updated' })).toBe(false);
  expect(shallowEqual(row, next, { skip: ['updated'], deep: 'meta' })).toBe(true);
  expect(
    shallowEqual(row, { ...next, meta: { name: 'B' } }, { skip: 'updated', deep: ['meta'] }),
  ).toBe(false);
  expect(shallowEqual(row, null)).toBe(false);
  expect(shallowEqual(row, { id: 1 })).toBe(false);
  expect(shallowEqual({ error: new Error('a') }, { error: new Error('a') })).toBe(true);
  expect(shallowEqual({ error: new Error('a') }, { error: new Error('b') })).toBe(false);
  expect(shallowEqual(NaN, NaN)).toBe(true);
  expect(shallowEqual(0, -0)).toBe(false);
});
