import React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import Tree from '..';

type Item = { id: string; label: string; children?: Item[] };
const data: Item[] = [{ id: 'a', label: 'Parent', children: [{ id: 'b', label: 'Child' }] }];
const row = (label: string) => screen.getByText(label).closest('.soui-tree-node')!;
const toggle = (label: string) => fireEvent.click(row(label).querySelector('.soui-tree-icon')!);
const spinner = (label: string) => row(label).querySelector('.soui-spin');
const options = { virtual: true, height: 200, keygen: 'id', renderItem: 'label' } as const;
function deferred() {
  let finish!: () => void;
  let fail!: (reason: Error) => void;
  const promise = new Promise<void>((resolve, reject) => {
    finish = resolve;
    fail = reject;
  });
  return { promise, finish, fail };
}
afterEach(cleanup);

it('finishes loading on the remounted row and preserves its expanded state', async () => {
  const task = deferred();
  const loader = jest.fn(() => task.promise);
  render(<Tree {...options} data={data} defaultExpanded={['a']} loader={loader} />);
  toggle('Child');
  expect(spinner('Child')).toBeInTheDocument();
  toggle('Parent');
  expect(screen.queryByText('Child')).toBeNull();
  toggle('Parent');
  expect(spinner('Child')).toBeInTheDocument();
  await act(async () => task.finish());
  expect(spinner('Child')).toBeNull();
  expect(screen.getByText('Child').closest('.soui-tree-content')).toHaveAttribute(
    'data-expanded',
    'true',
  );
  expect(loader).toHaveBeenCalledTimes(1);
  toggle('Parent');
  toggle('Parent');
  expect(spinner('Child')).toBeNull();
  expect(screen.getByText('Child').closest('.soui-tree-content')).toHaveAttribute(
    'data-expanded',
    'true',
  );
});

it('ignores a late completion after replacing data with the same row key', async () => {
  const first = deferred();
  const second = deferred();
  const loader = jest.fn().mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
  const view = (items: Item[]) => <Tree {...options} data={items} loader={loader} />;
  const { rerender } = render(view([{ id: 'x', label: 'Earlier' }]));
  toggle('Earlier');
  expect(spinner('Earlier')).toBeInTheDocument();
  rerender(view([{ id: 'x', label: 'Latest' }]));
  expect(spinner('Latest')).toBeNull();
  toggle('Latest');
  expect(spinner('Latest')).toBeInTheDocument();
  await act(async () => first.finish());
  expect(spinner('Latest')).toBeInTheDocument();
  await act(async () => second.finish());
  expect(spinner('Latest')).toBeNull();
  expect(loader).toHaveBeenLastCalledWith('x', { id: 'x', label: 'Latest' });
});

function ControlledTree({
  items,
  loader,
  initial,
}: {
  items: Item[];
  loader: (id: string | number, item: Item) => void;
  initial: string[];
}) {
  const [expanded, setExpanded] = React.useState<(string | number)[]>(initial);
  return (
    <Tree {...options} data={items} expanded={expanded} onExpand={setExpanded} loader={loader} />
  );
}

it('resets the loading indicator after rejection and allows a retry', async () => {
  const first = deferred();
  const second = deferred();
  const loader = jest.fn().mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
  const view = (items: Item[]) => <ControlledTree items={items} initial={['a']} loader={loader} />;
  const { rerender } = render(view(data));
  toggle('Child');
  expect(spinner('Child')).toBeInTheDocument();
  await act(async () => first.fail(new Error('Loading failed')));
  expect(spinner('Child')).toBeNull();
  toggle('Child');
  expect(loader).toHaveBeenCalledTimes(2);
  expect(spinner('Child')).toBeInTheDocument();
  await act(async () => second.finish());
  expect(spinner('Child')).toBeNull();
  rerender(
    view([
      {
        id: 'a',
        label: 'Parent',
        children: [{ id: 'b', label: 'Child', children: [{ id: 'c', label: 'Loaded' }] }],
      },
    ]),
  );
  expect(screen.getByText('Loaded')).toBeInTheDocument();
});

it('keeps a sibling request alive when new children are supplied for another row', async () => {
  const first = deferred();
  const second = deferred();
  const loader = jest.fn().mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
  const a = { id: 'a', label: 'A' };
  const b = { id: 'b', label: 'B' };
  const view = (items: Item[]) => <ControlledTree items={items} initial={[]} loader={loader} />;
  const { rerender } = render(view([a, b]));
  toggle('A');
  toggle('B');
  expect(spinner('B')).toBeInTheDocument();
  await act(async () => first.finish());
  rerender(view([{ ...a, children: [{ id: 'aa', label: 'Alpha' }] }, b]));
  expect(screen.getByText('Alpha')).toBeInTheDocument();
  expect(spinner('B')).toBeInTheDocument();
  await act(async () => second.finish());
  expect(spinner('B')).toBeNull();
  expect(loader).toHaveBeenCalledTimes(2);
});

it('syncs the active row on remount even if the previous row was active initially', () => {
  const items = [
    {
      id: 'r',
      label: 'Root',
      children: [
        { id: 'a', label: 'A', children: [{ id: 'c', label: 'C' }] },
        { id: 'b', label: 'B' },
      ],
    },
  ];
  const view = (active: string) => (
    <Tree {...options} data={items} active={active} highlight defaultExpanded={['r']} />
  );
  const { rerender } = render(view('a'));
  rerender(view('b'));
  toggle('A');
  toggle('Root');
  toggle('Root');
  expect(screen.getByText('A').closest('.soui-tree-content')).toHaveAttribute(
    'data-active',
    'false',
  );
  expect(screen.getByText('B').closest('.soui-tree-content')).toHaveAttribute(
    'data-active',
    'true',
  );
});

it('accepts a new regular row after a void loader with the same key', () => {
  const loader = jest.fn();
  const view = (label: string) => (
    <Tree
      {...options}
      virtual={false}
      data={[{ id: 'x', label }]}
      loader={loader}
      actionOnClick={['expand']}
    />
  );
  const { rerender } = render(view('First'));
  fireEvent.click(screen.getByText('First'));
  expect(spinner('First')).toBeInTheDocument();
  rerender(view('Second'));
  fireEvent.click(screen.getByText('Second'));
  expect(loader).toHaveBeenCalledTimes(2);
  expect(loader).toHaveBeenLastCalledWith('x', { id: 'x', label: 'Second' });
});

it('lets the user collapse an initially expanded unloaded branch', async () => {
  const task = deferred();
  const onExpand = jest.fn();
  const items = [{ id: 'a', label: 'Parent' }];
  render(
    <Tree
      {...options}
      data={items}
      expanded={['a']}
      onExpand={onExpand}
      loader={() => task.promise}
    />,
  );
  onExpand.mockClear();
  toggle('Parent');
  expect(onExpand).toHaveBeenCalledWith([]);
  await act(async () => task.finish());
});

it('isolates regular requests when the original item returns after another item', async () => {
  const first = deferred();
  const second = deferred();
  const last = deferred();
  const loader = jest
    .fn()
    .mockReturnValueOnce(first.promise)
    .mockReturnValueOnce(second.promise)
    .mockReturnValueOnce(last.promise);
  const a = [{ id: 'x', label: 'A' }];
  const b = [{ id: 'x', label: 'B' }];
  const view = (items: Item[]) => (
    <Tree {...options} virtual={false} data={items} loader={loader} />
  );
  const { rerender } = render(view(a));
  toggle('A');
  rerender(view(b));
  toggle('B');
  rerender(view(a));
  toggle('A');
  await act(async () => {
    first.finish();
    second.finish();
  });
  expect(spinner('A')).toBeInTheDocument();
  await act(async () => last.finish());
  expect(spinner('A')).toBeNull();
});
