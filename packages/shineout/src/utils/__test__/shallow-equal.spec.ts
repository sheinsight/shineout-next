import { util } from '@sheinx/hooks';
import { utils } from 'shineout';

describe.each([
  ['Shineout', utils.shallowEqual],
  ['hooks', util.shallowEqual],
] as const)('%s shallow comparison', (_, equal) => {
  it('compares own keys, references, special numbers and error messages', () => {
    expect(equal(NaN, NaN)).toBe(true);
    expect(equal(-0, 0)).toBe(false);
    expect(equal(null, {})).toBe(false);
    expect(equal([NaN, -0], [NaN, 0])).toBe(false);
    expect(equal([NaN], [NaN])).toBe(true);
    expect(equal({ a: 1 }, Object.assign(Object.create({ a: 1 }), { b: 1 }))).toBe(false);
    expect(equal({ nested: {} }, { nested: {} })).toBe(false);
    expect(equal({ error: new Error('x') }, { error: new TypeError('x') })).toBe(true);
    expect(equal({ error: new Error('x') }, { error: new Error('y') })).toBe(false);
  });

  it('respects skip before deep, key count and deep comparison order', () => {
    const row = { id: 1, data: { label: 'a' }, layout: 1 };
    const next = { id: 1, data: { label: 'a' }, layout: 2 };
    expect(equal(row, next, { skip: 'layout', deep: 'data' })).toBe(true);
    expect(equal(row, next, { skip: ['layout'], deep: ['layout', 'data'] })).toBe(true);
    expect(equal(row, next, { skip: 'layout' })).toBe(false);
    expect(equal(row, { ...next, id: 2 }, { skip: ['data', 'layout'] })).toBe(false);
    expect(equal({ id: 1 }, { id: 1, layout: 2 }, { skip: 'layout' })).toBe(false);

    const access = jest.fn(() => 'late');
    const left = {
      get a() {
        return access();
      },
      b: 1,
      id: 1,
    };
    const right = { a: 'late', b: 2, id: 2 };
    expect(equal(left, right, { deep: ['b', 'a'] })).toBe(false);
    expect(equal(left, { ...right, id: 1 }, { deep: ['b', 'a'] })).toBe(false);
    expect(access).not.toHaveBeenCalled();
  });

  it('preserves the read order and exceptions of option accessors', () => {
    const reads: string[] = [];
    const options = {
      get skip() {
        reads.push('skip');
        return reads.length === 1 ? 'other' : 'id';
      },
      get deep() {
        reads.push('deep');
        return 'item';
      },
    };
    expect(equal({ id: 1 }, { id: 2 }, options)).toBe(true);
    expect(reads).toEqual(['skip', 'skip', 'deep', 'deep']);
    const throwing = {
      get deep() {
        throw new Error('option read');
      },
    };
    expect(() => equal({ id: 1 }, {}, throwing)).toThrow('option read');
    expect(equal(options, options, throwing)).toBe(true);
    expect(() => equal({}, {}, null as any)).toThrow(TypeError);
  });

  it('avoids sorting keys on shallow row comparisons', () => {
    const row = { id: 1, width: 120, scroll: 0 };
    const sort = jest.spyOn(Array.prototype, 'sort');
    let count, same, skipped;
    try {
      same = equal(row, { ...row });
      skipped = equal(row, { ...row, scroll: 20 }, { skip: ['scroll'] });
      count = sort.mock.calls.length;
    } finally {
      sort.mockRestore();
    }
    expect(count).toBe(0);
    expect(same).toBe(true);
    expect(skipped).toBe(true);
  });
});

it('preserves the distinct deep comparison semantics of both entry points', () => {
  const a = { value: new Set([{ id: 1 }]) };
  const b = { value: new Set([{ id: 1 }]) };
  expect(utils.shallowEqual(a, b, { deep: 'value' })).toBe(true);
  expect(util.shallowEqual(a, b, { deep: 'value' })).toBe(false);
  const negative = { value: [-0] };
  const positive = { value: [0] };
  expect(utils.shallowEqual(negative, positive, { deep: 'value' })).toBe(false);
  expect(util.shallowEqual(negative, positive, { deep: 'value' })).toBe(true);
  expect(util.shallowEqualExceptFalsely('', undefined)).toBe(true);
  expect(util.shallowEqualExceptFalsely(NaN, false)).toBe(true);
  expect(util.shallowEqualExceptFalsely(0, 1)).toBe(false);
  expect(util.shallowEqualExceptFalsely(negative, positive, { deep: 'value' })).toBe(true);
});

it('compares table row and cell props without discarding changes to layout or selection', () => {
  const before = { rowIndex: 5, isSelect: false, bodyScrollWidth: 800, hoverIndex: new Set([5]) };
  const next = { ...before, hoverIndex: new Set([6]) };
  const options = { skip: ['hoverIndex'] };
  expect(util.compareProps(before, next)).toBe(false);
  expect(util.compareProps(before, next, options)).toBe(true);
  expect(util.compareProps(before, { ...next, isSelect: true }, options)).toBe(false);
  expect(util.compareProps(before, { ...next, bodyScrollWidth: 640 }, options)).toBe(false);
  expect(util.compareProps({ color: 'red' }, { color: 'blue' })).toBe(false);
});
