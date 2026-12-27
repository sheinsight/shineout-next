import React from 'react';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import Tree from '..';

interface Entry {
  id: string;
  label: string;
  children?: Entry[];
}

const data: Entry[] = [
  {
    id: 'r',
    label: 'Root',
    children: [
      {
        id: 'p',
        label: 'Parent',
        children: [
          { id: 'a', label: 'Alpha' },
          { id: 'b', label: 'Beta' },
        ],
      },
      { id: 'g', label: 'Gamma' },
    ],
  },
  { id: 's', label: 'Sibling', children: [{ id: 'd', label: 'Delta' }] },
];
const tree = { data, virtual: true, keygen: 'id', renderItem: 'label', height: 400 } as const;
const labels = () =>
  Array.from(document.querySelectorAll('[data-role="text"]'), (el) => el.textContent);
const row = (text: string) => screen.getByText(text).closest<HTMLElement>('.soui-tree-node')!;
const toggle = (text: string) => fireEvent.click(row(text).querySelector('.soui-tree-icon')!);
const checked = (text: string) => within(row(text)).getByRole('checkbox', { hidden: true });
const content = (text: string) => screen.getByText(text).closest('.soui-tree-content')!;

afterEach(cleanup);

describe('virtual Tree expansion', () => {
  it('restores expanded descendants and keeps sibling branches intact across collapse', () => {
    const onExpand = jest.fn();
    render(<Tree {...tree} line size='large' onExpand={onExpand} />);
    expect(labels()).toEqual(['Root', 'Sibling']);
    toggle('Root');
    expect(labels()).toEqual(['Root', 'Parent', 'Gamma', 'Sibling']);
    toggle('Parent');
    toggle('Sibling');
    expect(labels()).toEqual(['Root', 'Parent', 'Alpha', 'Beta', 'Gamma', 'Sibling', 'Delta']);
    expect(row('Alpha').querySelectorAll('.soui-tree-line-indent')).toHaveLength(2);
    expect(row('Alpha')).toHaveStyle({ paddingLeft: '96px' });
    toggle('Root');
    expect(labels()).toEqual(['Root', 'Sibling', 'Delta']);
    expect(onExpand).toHaveBeenLastCalledWith(['p', 's']);
    toggle('Root');
    expect(labels()).toEqual(['Root', 'Parent', 'Alpha', 'Beta', 'Gamma', 'Sibling', 'Delta']);
    toggle('Sibling');
    expect(labels()).toEqual(['Root', 'Parent', 'Alpha', 'Beta', 'Gamma', 'Sibling']);
  });

  it('tracks controlled expansion and active row changes without emitting user selections', () => {
    const onClick = jest.fn();
    const setActive = jest.fn();
    const view = (expanded: string[], active: string) => (
      <Tree
        {...tree}
        line={false}
        highlight
        expanded={expanded}
        active={active}
        setActive={setActive}
        onClick={onClick}
      />
    );
    const { rerender } = render(view(['r', 'p'], 'a'));
    expect(labels()).toEqual(['Root', 'Parent', 'Alpha', 'Beta', 'Gamma', 'Sibling']);
    expect(content('Alpha')).toHaveAttribute('data-active', 'true');
    fireEvent.click(screen.getByText('Beta'));
    expect(setActive).toHaveBeenCalledWith('b', { id: 'b', label: 'Beta' });
    expect(content('Alpha')).toHaveAttribute('data-active', 'true');
    expect(onClick).toHaveBeenCalledWith(
      { id: 'b', label: 'Beta' },
      'b',
      expect.objectContaining({ path: ['r', 'p'], indexPath: [0, 0, 1] }),
    );
    rerender(view(['r', 'p'], 'b'));
    expect(content('Beta')).toHaveAttribute('data-active', 'true');
    expect(content('Alpha')).toHaveAttribute('data-active', 'false');
    rerender(view(['s'], 'd'));
    expect(labels()).toEqual(['Root', 'Sibling', 'Delta']);
    expect(content('Delta')).toHaveAttribute('data-active', 'true');
    expect(setActive).toHaveBeenCalledTimes(1);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('uses only the filtered children when expanding and preserves the original data', () => {
    const filteredData = [
      {
        id: 'r',
        label: 'Root',
        children: [{ id: 'p', label: 'Parent', children: [{ id: 'b', label: 'Beta' }] }],
      },
    ];
    const { rerender } = render(
      <Tree {...tree} filteredData={filteredData} defaultExpanded={['r']} />,
    );
    expect(labels()).toEqual(['Root', 'Parent']);
    toggle('Parent');
    expect(labels()).toEqual(['Root', 'Parent', 'Beta']);
    toggle('Root');
    expect(labels()).toEqual(['Root']);
    rerender(<Tree {...tree} filteredData={data} defaultExpanded={['r']} />);
    toggle('Root');
    expect(screen.getByText('Gamma')).toBeInTheDocument();
    expect(screen.getByText('Sibling')).toBeInTheDocument();
  });

  it('can collapse an initially expanded tree with a filtered data set', () => {
    render(<Tree {...tree} defaultExpandAll filteredData={[data[0]]} />);
    expect(labels()).toEqual(['Root', 'Parent', 'Alpha', 'Beta', 'Gamma']);
    toggle('Parent');
    expect(labels()).toEqual(['Root', 'Parent', 'Gamma']);
  });

  it('shows a progress indicator until an asynchronous branch finishes loading', async () => {
    let finish!: () => void;
    const loading = new Promise<void>((resolve) => {
      finish = resolve;
    });
    const loader = jest.fn(() => loading);
    const pending = [{ id: 'r', label: 'Root' }];
    const view = (options: Entry[]) => (
      <Tree {...tree} data={options} loader={loader} line={false} />
    );
    const { rerender } = render(view(pending));
    toggle('Root');
    expect(loader).toHaveBeenCalledWith('r', { id: 'r', label: 'Root' });
    expect(row('Root').querySelector('.soui-spin')).toBeInTheDocument();
    await act(async () => {
      finish();
      await loading;
    });
    expect(row('Root').querySelector('.soui-spin')).toBeNull();
    rerender(view(data));
    toggle('Root');
    expect(screen.getByText('Parent')).toBeInTheDocument();
    expect(loader).toHaveBeenCalledTimes(1);
  });

  it('shows leaf content without replacing a branch expansion control', () => {
    const { rerender } = render(
      <Tree {...tree} defaultExpanded={['r']} leafIcon={(item) => <span>{item.id} icon</span>} />,
    );
    expect(within(row('Gamma')).getByText('g icon')).toBeInTheDocument();
    expect(screen.queryByText('p icon')).toBeNull();
    rerender(<Tree {...tree} defaultExpanded={['r']} leafIcon />);
    expect(row('Gamma').querySelector('.soui-tree-icon svg')).toBeInTheDocument();
    rerender(<Tree {...tree} defaultExpanded={['r']} leafIcon={<span>Leaf</span>} />);
    expect(within(row('Gamma')).getByText('Leaf')).toBeInTheDocument();
    toggle('Parent');
    expect(within(row('Beta')).getByText('Leaf')).toBeInTheDocument();
  });
});

describe('virtual Tree selection', () => {
  it('expands and selects a branch in one click, excluding disabled leaves', () => {
    const onChange = jest.fn();
    render(
      <Tree
        {...tree}
        mode={2}
        actionOnClick={['expand', 'check']}
        disabled={{ disabled: (item) => item.id === 'g', isRealtime: true }}
        onChange={onChange}
      />,
    );
    fireEvent.click(screen.getByText('Root'));
    expect(labels()).toEqual(['Root', 'Parent', 'Gamma', 'Sibling']);
    expect(checked('Parent')).toBeChecked();
    expect(checked('Gamma')).toBeDisabled();
    expect(checked('Gamma')).not.toBeChecked();
    expect(checked('Root').parentElement).toHaveClass('soui-checkbox-wrapper-indeterminate');
    expect(onChange).toHaveBeenLastCalledWith(['a', 'b'], 'r');
  });

  it('keeps unchecked siblings clear when restoring a partial path in mode zero', () => {
    jest.useFakeTimers();
    try {
      const values = ['r', 'p', 'b'];
      const view = (nodes: Entry[]) => (
        <Tree
          {...tree}
          data={nodes}
          mode={0}
          defaultExpandAll
          value={values}
          onChange={jest.fn()}
        />
      );
      const { rerender } = render(view([]));
      rerender(view(data));
      act(() => jest.advanceTimersByTime(0));
      expect(checked('Root').parentElement).toHaveClass('soui-checkbox-wrapper-indeterminate');
      expect(checked('Parent').parentElement).toHaveClass('soui-checkbox-wrapper-indeterminate');
      expect(checked('Beta')).toBeChecked();
      expect(checked('Alpha')).not.toBeChecked();
      expect(checked('Gamma')).not.toBeChecked();
    } finally {
      jest.useRealTimers();
    }
  });

  it('keeps unmatched keys and moves re-selected rows to the end in selection order', () => {
    const onChange = jest.fn();
    render(
      <Tree
        {...tree}
        mode={4}
        actionOnClick='check'
        defaultExpandAll
        sortBySelect
        defaultValue={['outside', 'd']}
        unmatch
        onChange={onChange}
      />,
    );
    fireEvent.click(screen.getByText('Beta'));
    expect(onChange).toHaveBeenLastCalledWith(['outside', 'd', 'b'], 'b');
    fireEvent.click(screen.getByText('Alpha'));
    expect(onChange).toHaveBeenLastCalledWith(['outside', 'd', 'b', 'a'], 'a');
    fireEvent.click(screen.getByText('Delta'));
    expect(onChange).toHaveBeenLastCalledWith(['outside', 'b', 'a'], 'd');
    fireEvent.click(screen.getByText('Delta'));
    expect(onChange).toHaveBeenLastCalledWith(['outside', 'b', 'a', 'd'], 'd');
  });
});

describe('virtual Tree viewport', () => {
  it('falls back to the parent height and preserves the selected row when it leaves the viewport', () => {
    const items = Array.from({ length: 30 }, (_, index) => ({
      id: 'item-' + index,
      label: 'Row ' + index,
    }));
    const onChange = jest.fn();
    const view = (height?: number) => (
      <div data-testid='panel'>
        <Tree
          {...tree}
          data={items}
          height={height}
          rowsInView={5}
          mode={4}
          onChange={onChange}
          actionOnClick='check'
        />
      </div>
    );
    const { container, rerender } = render(view(128));
    const scroll = container.querySelector<HTMLElement>('[data-soui-role="scroll"]')!;
    const panel = screen.getByTestId('panel');
    expect(scroll.parentElement).toHaveStyle({ height: '128px' });
    Object.defineProperty(panel, 'clientHeight', { value: 96 });
    rerender(view());
    expect(scroll.parentElement).toHaveStyle({ height: '96px' });
    Object.defineProperties(scroll, { clientHeight: { value: 96 }, scrollHeight: { value: 1080 } });
    expect(labels()).toEqual(['Row 0', 'Row 1', 'Row 2', 'Row 3', 'Row 4']);
    fireEvent.click(screen.getByText('Row 2'));
    expect(checked('Row 2')).toBeChecked();
    fireEvent.scroll(scroll, { target: { scrollTop: 360 } });
    expect(labels()).toEqual(['Row 10', 'Row 11', 'Row 12', 'Row 13', 'Row 14']);
    expect(checked('Row 12')).not.toBeChecked();
    fireEvent.scroll(scroll, { target: { scrollTop: 0 } });
    expect(checked('Row 2')).toBeChecked();
    expect(onChange.mock.calls).toEqual([[['item-2'], 'item-2']]);
  });
});
