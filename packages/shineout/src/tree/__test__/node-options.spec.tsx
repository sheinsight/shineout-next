import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import Tree from '..';

type Entry = { code: string; label: string; nodes?: Entry[] };
const data: Entry[] = [
  {
    code: 'a',
    label: 'Branch',
    nodes: [{ code: 'b', label: 'Parent', nodes: [{ code: 'c', label: 'Child' }] }],
  },
];

afterEach(cleanup);

it.each([false, true])(
  'updates nested options without losing expansion (virtual=%s)',
  (virtual) => {
    const original = jest.fn();
    const latest = jest.fn();
    const view = (onClick: typeof original, line: boolean) => (
      <Tree
        data={data}
        virtual={virtual}
        height={240}
        keygen='code'
        childrenKey='nodes'
        line={line}
        renderItem='label'
        nodeClass={(node) => 'row-' + node.code}
        contentClass={line ? 'old-content' : 'new-content'}
        leafClass='only-leaves'
        expandIcons={[(node: Entry) => 'open-' + node.code, (node: Entry) => 'close-' + node.code]}
        onClick={onClick}
      />
    );
    const { rerender } = render(view(original, true));
    fireEvent.click(screen.getByText('open-a'));
    fireEvent.click(screen.getByText('open-b'));
    const child = screen.getByText('Child');
    expect(child.closest('.row-c')).toHaveClass('only-leaves');
    expect(child.closest('.soui-tree-content')).toHaveClass('old-content');
    expect(screen.getByText('Parent').closest('.row-b')).not.toHaveClass('only-leaves');
    rerender(view(latest, false));
    expect(screen.getByText('Child').closest('.soui-tree-content')).toHaveClass('new-content');
    fireEvent.click(screen.getByText('Child'));
    expect(original).not.toHaveBeenCalled();
    expect(latest).toHaveBeenCalledTimes(1);
    expect(latest).toHaveBeenCalledWith(
      { code: 'c', label: 'Child' },
      'c',
      expect.objectContaining({ path: ['a', 'b'], indexPath: [0, 0, 0] }),
    );
    fireEvent.click(screen.getByText('close-b'));
    expect(screen.getByText('open-b')).toBeVisible();
    expect(child).not.toBeVisible();
    expect(screen.queryByText('Child')).toBe(virtual ? null : child);
  },
);

it('keeps root styles and child list classes on their own levels', () => {
  const { container } = render(
    <Tree
      data={data}
      keygen='code'
      childrenKey='nodes'
      renderItem='label'
      rootStyle={{ paddingLeft: 19 }}
      childrenClass={(item) => 'below-' + item.code}
      defaultExpandAll
    />,
  );
  expect(container.querySelector('.soui-tree-root')).toHaveStyle({ paddingLeft: '19px' });
  expect(screen.getByText('Child').closest('.soui-tree-children')).toHaveClass('below-b');
  expect(screen.getByText('Parent').closest('.soui-tree-children')).toHaveClass('below-a');
  expect(container.querySelector('.below-a')).not.toHaveStyle({ paddingLeft: '19px' });
});

it('updates root indentation when only the loader or children key changes', () => {
  const rows = [{ code: 'r', label: 'Top', nodes: [{ code: 's', label: 'Sub' }] }];
  const loader = jest.fn();
  const onClick = jest.fn();
  const view = (load: boolean, nested: boolean) => (
    <Tree
      data={rows}
      keygen='code'
      renderItem='label'
      childrenKey={nested ? 'nodes' : undefined}
      onClick={onClick}
      loader={load ? loader : undefined}
    />
  );
  const { container, rerender } = render(view(false, false));
  const root = container.querySelector('.soui-tree-root');
  expect(root).toHaveClass('soui-tree-not-tree');
  rerender(view(true, false));
  expect(root).not.toHaveClass('soui-tree-not-tree');
  rerender(view(false, false));
  expect(root).toHaveClass('soui-tree-not-tree');
  rerender(view(false, true));
  expect(root).not.toHaveClass('soui-tree-not-tree');
  fireEvent.click(container.querySelector('.soui-tree-icon')!);
  fireEvent.click(screen.getByText('Sub'));
  expect(onClick).toHaveBeenCalledWith(
    { code: 's', label: 'Sub' },
    's',
    expect.objectContaining({ path: ['r'], indexPath: [0, 0] }),
  );
  expect(loader).not.toHaveBeenCalled();
});

it('keeps explicit empty children unindented even with a loader', () => {
  const loader = jest.fn();
  const { container } = render(
    <Tree
      data={[
        { id: 'a', children: null },
        { id: 'b', children: [] },
      ]}
      keygen='id'
      renderItem='id'
      loader={loader}
    />,
  );
  expect(container.querySelector('.soui-tree-root')).toHaveClass('soui-tree-not-tree');
  expect(container.querySelector('.soui-tree-icon')).toBeNull();
  expect(loader).not.toHaveBeenCalled();
});
