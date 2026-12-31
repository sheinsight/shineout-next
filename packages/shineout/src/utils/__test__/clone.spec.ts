import { util } from '@sheinx/hooks';
import { utils } from 'shineout';

describe.each([
  ['public', utils.clone, '[shineout] should not pass non-serializable data'],
  ['hooks', util, 'should not pass non-serializable data'],
] as const)('clone helpers (%s)', (_, clone, warning) => {
  it('preserves user prototypes and null prototypes without sharing nested records', () => {
    class Label {
      text = 'hello';
      read() {
        return this.text;
      }
    }
    const source = Object.assign(Object.create(null), { label: new Label() });
    const copy = clone.deepClone(source);
    expect(Object.getPrototypeOf(copy)).toBeNull();
    expect(copy.label).not.toBe(source.label);
    expect(copy.label).toBeInstanceOf(Label);
    expect(copy.label.read()).toBe('hello');
  });

  it('keeps collection entries and clones dates, error properties and array elements', () => {
    const entry = { id: 1 };
    const source = {
      list: [entry],
      map: new Map([[1, entry]]),
      set: new Set([entry]),
      date: new Date(42),
      error: Object.assign(new Error('invalid'), { details: entry }),
      pattern: /name/gi,
    };
    const copy = clone.deepClone(source);
    expect(copy.list).toEqual([{ id: 1 }]);
    expect(copy.list[0]).not.toBe(entry);
    expect(copy.map).not.toBe(source.map);
    expect(copy.map.get(1)).toBe(entry);
    expect(copy.set).not.toBe(source.set);
    expect(copy.set.has(entry)).toBe(true);
    expect(copy.date).not.toBe(source.date);
    expect(copy.date.getTime()).toBe(42);
    expect(copy.error).toBeInstanceOf(Error);
    expect(copy.error.message).toBe('invalid');
    expect(copy.error.details).not.toBe(entry);
    expect(copy.error.details.id).toBe(1);
    expect(copy.pattern).not.toBe(source.pattern);
    expect(copy.pattern).toEqual(/name/gi);
    expect(clone.shallowClone(source)).toBe(source);
    expect(clone.fastClone({ value: 1, missing: undefined })).toStrictEqual({ value: 1 });
  });

  it('keeps the caller-specific diagnostic and copies own data on prototype failure', () => {
    const failure = new Error('missing data');
    const source = Object.assign(
      Object.create({
        get invalid() {
          throw failure;
        },
      }),
      { value: 42 },
    );
    const log = jest.spyOn(console, 'error').mockImplementation(() => {});
    try {
      expect(clone.deepClone([source])).toStrictEqual([{ value: 42 }]);
      expect(log).toHaveBeenCalledTimes(2);
      expect(log).toHaveBeenNthCalledWith(1, warning, source);
      expect(log).toHaveBeenNthCalledWith(2, failure);
    } finally {
      log.mockRestore();
    }
  });
});
