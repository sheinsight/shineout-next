import { utils } from 'shineout';

describe('Shineout utility exports', () => {
  it('parses numeric paths and preserves path modifiers', () => {
    expect(utils.objects.pathGenerator('rows[2].label!')).toEqual([
      ['rows', '[2].label!', undefined],
      [2, 'label!', undefined],
      ['label', undefined, '!'],
    ]);
    const data = { rows: [{ id: 1, label: 'first' }] };
    expect(utils.objects.deepSet(data, 'rows[0]', { label: 'changed' })).toBe(data);
    utils.objects.deepSet(data, 'rows[0]^', { id: 2, label: 'inserted' });
    expect(data.rows).toEqual([
      { id: 2, label: 'inserted' },
      { id: 1, label: 'changed' },
    ]);
    expect(utils.objects.deepGet(data, 'rows[0].label')).toBe('inserted');
    expect(utils.objects.deepHas(data, 'rows[1].id')).toBe(true);
    expect(utils.objects.deepRemove(data, 'rows[0]')).toBe(data);
    expect(data.rows).toEqual([{ id: 1, label: 'changed' }]);
    expect(utils.objects.deepHas(data, 'rows[1]')).toBe(false);
    expect(() => utils.objects.deepGet(data, 'rows[1]!')).toThrow('Path rows[1]! is not exist.');
    expect(() => utils.objects.deepSet(data, 'rows.label', 'x')).toThrow(
      'Path rows.label is an array, expect an object.',
    );
    expect(data.rows).toEqual([{ id: 1, label: 'changed' }]);
  });

  it('merges objects without mutating the source and respects undefined options', () => {
    const target = { a: 1, b: { c: 2 } };
    const copy = utils.objects.deepMerge(
      target,
      { a: undefined },
      { clone: true, skipUndefined: true },
    );
    expect(copy).toEqual({ a: 1, b: { c: 2 } });
    expect(copy.b).not.toBe(target.b);
    utils.objects.deepSet(copy, 'b.c', undefined, { removeUndefined: true });
    expect(copy).toEqual({ a: 1, b: {} });
    expect(target.b).toEqual({ c: 2 });
  });

  it('projects object properties by key and by value', () => {
    const source = { a: 0, b: 2, c: 3 };
    expect(utils.objects.filterProps(source, ['a', 'c'])).toEqual({ a: 0, c: 3 });
    expect(utils.objects.filterProps(source, (n) => n > 1)).toEqual({ b: 2, c: 3 });
    expect(source).toEqual({ a: 0, b: 2, c: 3 });
  });

  it('keeps decimal precision and clamps results', () => {
    expect(utils.number.split(20, [5, 15])).toEqual([5, 15]);
    expect(utils.number.range(5, 2)).toEqual([2, 3, 4]);
    expect(utils.number.validateNumber('-.23')).toBe(true);
    expect(utils.number.validateNumber('12%!')).toBe(false);
    expect(utils.number.getNumberPrecision(1.4e-8)).toBe(9);
    expect(utils.number.sub(0.1, 0.2)).toBe(0.3);
    expect(utils.number.sub(Number.MAX_SAFE_INTEGER, 1)).toBe(Number.MAX_SAFE_INTEGER);
  });

  it('preserves public type checks and upload accept patterns', () => {
    expect(utils.is.isEmpty(new Date(0))).toBe(false);
    expect(utils.is.isEmpty(NaN)).toBe(true);
    expect(utils.is.isMergeable({ id: 2 })).toBe(true);
    for (const value of [new Set(), new Map(), new Date(0), /x/, new Error('test'), []]) {
      expect(utils.is.isMergeable(value)).toBe(false);
    }
    const file = new File([], 'logo.PNG', { type: 'image/png' });
    expect(utils.accept(file, 'image/*')).toBe(true);
    expect(utils.accept(file, ['.png'])).toBe(true);
    expect(utils.accept(file, '.pdf, video/*')).toBe(false);
  });

  it('keeps wheel direction and converts line, page and pixel units', () => {
    expect(utils.normalizeWheel(new WheelEvent('wheel', { deltaMode: 1, deltaY: 2 }))).toEqual({
      spinX: 0,
      spinY: 1,
      pixelX: 0,
      pixelY: 80,
    });
    expect(utils.normalizeWheel(new WheelEvent('wheel', { deltaMode: 2, deltaX: -1 }))).toEqual({
      spinX: -1,
      spinY: 0,
      pixelX: -800,
      pixelY: 0,
    });
    expect(utils.normalizeWheel(new WheelEvent('wheel', { deltaX: 8, deltaY: -3 }))).toEqual({
      spinX: 1,
      spinY: -1,
      pixelX: 8,
      pixelY: -3,
    });
  });

  it('looks up parents by selector or node and converts CSS pixel values', () => {
    const parent = document.createElement('section');
    const child = document.createElement('span');
    parent.appendChild(child);
    expect(utils.element.getParent(child, 'section')).toBe(parent);
    expect(utils.element.getParent(child, parent)).toBe(parent);
    expect(utils.element.getParent(child, 'main')).toBeNull();
    expect(utils.element.parsePxToNumber(' 12.5px ')).toBe(12.5);
  });

  it('keeps nested array entries, empty arrays and tree paths', () => {
    const data = { items: [{ name: 'one' }], tags: [] };
    expect(utils.flat.flatten(data)).toEqual({ 'items[0].name': 'one', tags: [] });
    const flat = { 'items[0].name': 'one' };
    utils.flat.insertValue(flat, 'items', 0, { name: 'two' });
    expect(flat).toEqual({ 'items[0].name': 'two', 'items[1].name': 'one' });
    const leaf = { label: 'child', nodes: [] };
    const parent = { label: 'root', nodes: [leaf] };
    expect(utils.tree.getFlattenTree([parent], 'nodes', true)).toEqual([[parent], [parent, leaf]]);
  });
});
