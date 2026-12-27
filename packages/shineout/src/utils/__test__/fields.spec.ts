import { utils } from 'shineout';
import { util } from '@sheinx/hooks';

const { objects, flat, clone } = utils;

// The public helpers and the helpers used by Form should understand the same paths.
describe.each([
  ['public', objects],
  ['form', util],
] as const)('%s field paths', (_, api) => {
  it('creates an array, inserts before and after an item and removes the middle value', () => {
    const form = {};
    api.deepSet(form, 'items[0].name', 'Blue');
    api.deepSet(form, 'items[0]^', { name: 'Red' });
    api.deepSet(form, 'items[1]$', { name: 'Green' });
    expect(form).toEqual({ items: [{ name: 'Red' }, { name: 'Blue' }, { name: 'Green' }] });
    api.deepRemove(form, 'items[1]');
    expect(form).toEqual({ items: [{ name: 'Red' }, { name: 'Green' }] });
    expect(api.deepGet(form, 'items[1].name')).toBe('Green');
    api.deepRemove(form, 'items[1].name');
    expect(api.deepHas(form, 'items[1].name')).toBe(false);
    expect(form).toEqual({ items: [{ name: 'Red' }, {}] });
    api.deepRemove(form, 'missing.field');
    expect(api.deepGet(form, '')).toBe(form);
    expect(api.deepHas(form, '')).toBe(true);
  });

  it('distinguishes an absent path from an own property with an undefined value', () => {
    const form = { item: { count: 0, note: undefined } };
    expect(api.deepHas(form, 'item.note')).toBe(true);
    expect(api.deepHas(form, 'item.toString')).toBe(false);
    expect(api.deepGet(form, 'item.count', { defaultValue: 42 })).toBe(0);
    expect(api.deepGet(form, 'item.missing.code', { defaultValue: 'none' })).toBe('none');
    expect(api.deepGet(form, 'item.missing?.code', { strictMode: true })).toBeUndefined();
    expect(() => api.deepGet(form, 'item.missing!.code')).toThrow(
      'Path item.missing!.code is not exist.',
    );
    expect(() => api.deepGet(form, 'item.missing', { strictMode: true })).toThrow(
      'Path item.missing is not exist.',
    );
  });

  it('can merge defaults, preserve omitted fields, delete values or replace a branch', () => {
    const options = { style: { color: 'red', width: 50 }, label: 'old', empty: undefined };
    const updated = api.deepMerge(
      options,
      { style: { width: 70 }, label: undefined },
      { skipUndefined: true, removeUndefined: true },
    );
    expect(updated).toStrictEqual({ style: { color: 'red', width: 70 }, label: 'old' });
    expect(options.style.width).toBe(50);
    api.deepSet(updated, 'style', { color: 'blue' });
    expect(updated.style).toEqual({ color: 'blue', width: 70 });
    api.deepSet(updated, 'style', { opacity: 0 }, { forceSet: true });
    api.deepSet(updated, 'label', undefined, { skipUndefined: true });
    expect(updated).toEqual({ style: { opacity: 0 }, label: 'old' });
    api.deepSet(updated, 'label', undefined, { removeUndefined: true });
    api.deepSet(updated, '', { enabled: true });
    expect(updated).toStrictEqual({ style: { opacity: 0 }, enabled: true });
  });

  it('rejects a wrong container without discarding existing fields', () => {
    const data = { items: [{ name: 'first' }], profile: { name: 'new' } };
    expect(() => api.deepSet(data, 'profile[0]', 0)).toThrow('expect an array');
    expect(() => api.deepSet(data, 'items.name', 'wrong')).toThrow('expect an object');
    expect(() => api.deepRemove(data, '')).toThrow('Path must be a string');
    expect(data).toEqual({ items: [{ name: 'first' }], profile: { name: 'new' } });
  });
});

describe.each([
  ['public', flat],
  ['form', util.flat],
] as const)('%s flat form data', (_, fields) => {
  it('preserves empty collections, skips undefined array elements, and can keep arrays intact', () => {
    const date = new Date('2025-01-01T00:00:00Z');
    const values = {
      names: [{ first: 'A' }, undefined, { first: 'C' }],
      empty: [],
      fields: {},
      meta: { date },
    };
    expect(fields.flatten(values)).toStrictEqual({
      'names[0].first': 'A',
      'names[2].first': 'C',
      empty: [],
      fields: {},
      'meta.date': date,
    });
    expect(fields.flatten(values, true).names).toBe(values.names);
    expect(fields.flatten({})).toEqual({});
  });

  it('shifts only indexed descendants while editing a nested list', () => {
    const form: Record<string, any> = {
      'a[0].b[0].id': 1,
      'a[0].b[1].id': 3,
      'a[0].backup': 'keep',
    };
    fields.insertValue(form, 'a[0].b', 1, { id: 2, note: undefined });
    expect(form).toStrictEqual({
      'a[0].b[0].id': 1,
      'a[0].b[1].id': 2,
      'a[0].b[2].id': 3,
      'a[0].backup': 'keep',
    });
    fields.spliceValue(form, 'a[0].b', 1);
    expect(form).toStrictEqual({ 'a[0].b[0].id': 1, 'a[0].b[1].id': 3, 'a[0].backup': 'keep' });
  });
});

it('restores indexed fields and deletes only matching path segments', () => {
  const values = { 'row[0].id': 'a', 'row[1].id': 'b', rowCount: 2, 'other.name': 'C' };
  expect(flat.unflatten(values)).toEqual({
    row: [{ id: 'a' }, { id: 'b' }],
    rowCount: 2,
    other: { name: 'C' },
  });
  expect(flat.getSthByName('row[1]', values)).toEqual({ id: 'b' });
  expect(flat.getSthByName('other.name', values)).toBe('C');
  expect(flat.getSthByName('missing.child', values)).toBeUndefined();
  flat.removeSthByName('row[0]', values);
  expect(values).toEqual({ 'row[0].id': 'b', rowCount: 2, 'other.name': 'C' });
  flat.removeSthByName('row', values);
  expect(values).toEqual({ rowCount: 2, 'other.name': 'C' });
});

it('clones mutable form data without losing value types', () => {
  const original = {
    fields: [{ name: 'first' }],
    moment: new Date(1234),
    ids: new Set([1]),
    options: new Map([['a', 42]]),
    pattern: /abc/i,
    error: new Error('missing'),
    nullable: null,
  };
  const copy = clone.deepClone(original);
  expect(copy.moment.getTime()).toBe(1234);
  expect(copy.moment).not.toBe(original.moment);
  expect(copy.pattern.test('ABC')).toBe(true);
  expect(copy.options.get('a')).toBe(42);
  expect(copy.error).toBeInstanceOf(Error);
  expect(copy.error.message).toBe('missing');
  expect(copy.nullable).toBeNull();
  copy.ids.add(2);
  copy.fields[0].name = 'changed';
  expect(original.fields[0].name).toBe('first');
  expect(Array.from(original.ids)).toEqual([1]);
  expect(objects.filterProps({ id: 0, name: 'Blue' }, ['id'])).toEqual({ id: 0 });
  expect(objects.filterProps({ id: 0, name: 'Blue' }, (v) => typeof v === 'string')).toEqual({
    name: 'Blue',
  });
});
