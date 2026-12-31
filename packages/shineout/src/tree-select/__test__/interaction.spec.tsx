import React from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import TreeSelect from '..';
import type { TreeSelectRef } from '../tree-select.type';

interface Entry {
  id: string;
  label: string;
  children?: Entry[];
}

const data: Entry[] = [
  {
    id: 'r',
    label: 'Group',
    children: [
      { id: 'a', label: 'Alpha' },
      { id: 'b', label: 'Beta' },
    ],
  },
  { id: 'c', label: 'Gamma' },
];
const base = { data, keygen: 'id', renderItem: 'label', absolute: false } as const;

afterEach(cleanup);

describe('TreeSelect results and options', () => {
  it('looks up nested and missing keys in request order and reads updated data through the same ref', () => {
    const ref: { current?: TreeSelectRef<Entry, string[]> } = {};
    const view = (items: Entry[]) => (
      <TreeSelect<Entry, string[]> {...base} data={items} multiple getComponentRef={ref} />
    );
    const { rerender } = render(view(data));
    const { getDataByValues } = ref.current!;
    expect(getDataByValues(['c', 'outside', 'b'])).toEqual([
      { id: 'c', label: 'Gamma' },
      { IS_NOT_MATCHED_VALUE: true, value: 'outside' },
      { id: 'b', label: 'Beta' },
    ]);
    rerender(view([{ id: 'b', label: 'New Beta' }]));
    expect(getDataByValues(['b', 'c'])).toEqual([
      { id: 'b', label: 'New Beta' },
      { IS_NOT_MATCHED_VALUE: true, value: 'c' },
    ]);
  });

  it('returns a single record for a single key and reflects size changes in the open tree', () => {
    const getComponentRef = jest.fn();
    const view = (size: 'small' | 'large') => (
      <TreeSelect<Entry, string>
        {...base}
        open
        size={size}
        contentClass='choice'
        getComponentRef={getComponentRef}
      />
    );
    const { container, rerender } = render(view('small'));
    expect(getComponentRef.mock.calls[0][0].getDataByValues('a')).toEqual({
      id: 'a',
      label: 'Alpha',
    });
    expect(screen.getByText('Gamma').closest('.choice')).toBeInTheDocument();
    expect(container.querySelector('.soui-tree-root')).toHaveStyle({ padding: '3px 4px' });
    rerender(view('large'));
    expect(container.querySelector('.soui-tree-root')).toHaveStyle({ padding: '0 5px' });
  });

  it('keeps disabled rows inert and reports the selected child, its ancestors and the cleared value', () => {
    const onChange = jest.fn();
    const onChangeAddition = jest.fn();
    const { container } = render(
      <TreeSelect<Entry, string[]>
        {...base}
        open
        multiple
        virtual
        mode={4}
        expanded={['r']}
        disabled={{ isRealtime: true, disabled: (item) => item.id === 'b' }}
        actionOnClick='check'
        contentClass={(item) => 'entry-' + item.id}
        onChange={onChange}
        onChangeAddition={onChangeAddition}
      />,
    );
    const option = (id: string) => container.querySelector<HTMLElement>('.entry-' + id)!;
    expect(option('b')).toHaveClass('soui-treeSelect-option-disabled');
    fireEvent.click(within(option('b')).getByText('Beta'));
    expect(onChange).not.toHaveBeenCalled();
    expect(onChangeAddition).not.toHaveBeenCalled();
    fireEvent.click(within(option('a')).getByText('Alpha'));
    const alpha = { id: 'a', label: 'Alpha' };
    expect(onChange).toHaveBeenCalledWith(['a'], alpha, ['r']);
    expect(onChangeAddition).toHaveBeenCalledWith({ data: [alpha], current: alpha, checked: 1 });
    const result = container.querySelector('.soui-treeSelect-result')!;
    expect(result).toHaveTextContent('Alpha');
    fireEvent.click(container.querySelector('.soui-treeSelect-clear-icon')!);
    expect(result).not.toHaveTextContent('Alpha');
    expect(onChange).toHaveBeenLastCalledWith([]);
    expect(onChangeAddition).toHaveBeenLastCalledWith({ data: [] });
  });

  it('replaces loading and empty panels with selectable options as data arrives', () => {
    const onChange = jest.fn();
    const view = (
      loading: React.ReactNode,
      items: Entry[],
      emptyText: string | false = 'No options',
    ) => (
      <TreeSelect
        {...base}
        open
        data={items}
        loading={loading}
        emptyText={emptyText}
        onChange={onChange}
      />
    );
    const { container, rerender } = render(view(true, []));
    expect(container.querySelector('.soui-treeSelect-loading')).toBeInTheDocument();
    rerender(view(<span>Loading groups</span>, []));
    expect(container.querySelector('.soui-treeSelect-loading')).toBeNull();
    expect(screen.getByText('Loading groups')).toBeInTheDocument();
    rerender(view(false, []));
    expect(screen.queryByText('Loading groups')).toBeNull();
    expect(screen.getByText('No options')).toBeInTheDocument();
    rerender(view(false, [], false));
    expect(screen.queryByText('No options')).toBeNull();
    rerender(view(false, data));
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('Gamma'));
    expect(onChange).toHaveBeenCalledWith('c', { id: 'c', label: 'Gamma' }, []);
  });
});
