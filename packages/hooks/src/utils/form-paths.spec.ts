import { collectFormRulePaths, getAllKeyPaths, getCompleteFieldKeys } from './object';

describe('Form field paths', () => {
  it('visits object leaves and includes each array after its object rows', () => {
    const rows = [null, { id: 7, tags: [{ label: 'new' }, 'a'] }, undefined, 2];
    expect(
      getAllKeyPaths({ user: { name: 'Kai', active: false }, rows, empty: [], note: null }),
    ).toEqual([
      'user.name',
      'user.active',
      'rows[1].id',
      'rows[1].tags[0].label',
      'rows[1].tags',
      'rows',
      'empty',
      'note',
    ]);
    expect(getAllKeyPaths({ a: {}, b: { c: 1 } }, 'section')).toEqual(['section.b.c']);
  });

  it('expands overlapping requests once in request order without matching sibling prefixes', () => {
    const names = ['row.id', 'rows[0].id', 'rows[1].id', 'rows[10].id', 'rows[1].id', 'rows.name'];
    expect(getCompleteFieldKeys(['rows[1]', 'row', 'rows', 'row'], names)).toEqual([
      'rows[1]',
      'rows[1].id',
      'row',
      'row.id',
      'rows',
      'rows[0].id',
      'rows[10].id',
      'rows.name',
    ]);
    expect(getCompleteFieldKeys('rows[1]', names)).toEqual(['rows[1]', 'rows[1].id']);
  });

  it('keeps rule references and handles unmounted rows and explicit paths', () => {
    const required = [{ required: true }];
    const result = collectFormRulePaths({
      rows: { 2: { label: required }, 8: { code: [] } },
      'user.name': required,
      ignored: null,
    });
    expect(result.map(({ name }) => name)).toEqual(['rows[2].label', 'rows[8].code', 'user.name']);
    expect(result[0].rules).toBe(required);
    expect(result[1].rules).toEqual([]);
  });

  it('handles a field set larger than the JavaScript argument limit', () => {
    const rows = Array(150000).fill({ id: 1 });
    const paths = getAllKeyPaths({ rows });
    expect(paths).toHaveLength(150001);
    expect(paths[0]).toBe('rows[0].id');
    expect(paths.slice(-2)).toEqual(['rows[149999].id', 'rows']);
  });

  it('expands a large field group without spreading the matching names into a call', () => {
    const fields = Array.from({ length: 150000 }, (_, i) => `rows[${i}].id`);
    const names = getCompleteFieldKeys('rows', fields);
    expect(names).toHaveLength(150001);
    expect(names.slice(0, 2)).toEqual(['rows', 'rows[0].id']);
    expect(names[150000]).toBe('rows[149999].id');
  });

  it('collects all unmounted rules from a large nested group', () => {
    const required = [{ required: true }];
    const rows: Record<string, typeof required> = {};
    for (let i = 0; i < 150000; i++) rows[i] = required;
    const result = collectFormRulePaths({ rows });
    expect(result).toHaveLength(150000);
    expect(result[0].name).toBe('rows[0]');
    expect(result[149999].name).toBe('rows[149999]');
    expect(result[149999].rules).toBe(required);
  });

  it('keeps sparse row indexes even when an array has a forEach data property', () => {
    const rows = Array(3);
    rows[2] = { name: 'A' };
    Object.assign(rows, { forEach: 'custom' });
    expect(getAllKeyPaths({ rows })).toEqual(['rows[2].name', 'rows']);
  });
});
