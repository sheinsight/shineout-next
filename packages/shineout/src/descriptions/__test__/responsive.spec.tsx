import { StrictMode, useLayoutEffect, useRef } from 'react';
import { act, cleanup, render } from '@testing-library/react';
import Descriptions from '..';

const descriptor = Object.getOwnPropertyDescriptor(window, 'matchMedia');
const items = ['A', 'B', 'C', 'D', 'E'].map((value) => ({ value }));
const column = { xs: 1, sm: 2, md: 4 };
const small = '(min-width: 576px)';
const medium = '(min-width: 768px)';
type Listener = (event: { matches: boolean }) => void;

afterEach(() => {
  cleanup();
  if (descriptor) Object.defineProperty(window, 'matchMedia', descriptor);
  else Reflect.deleteProperty(window, 'matchMedia');
});

function mockMedia(api: string) {
  const active = new Map<Listener, string>();
  const matchMedia = jest.fn((query: string) => {
    const add = (fn: Listener) => active.set(fn, query);
    const remove = (fn: Listener) => active.delete(fn);
    const modern = {
      addEventListener(type: string, fn: Listener) {
        if (api === 'fallback') throw new Error('Unsupported');
        if (type === 'change') add(fn);
      },
      removeEventListener(type: string, fn: Listener) {
        if (api === 'modern' && type === 'change') remove(fn);
      },
    };
    return {
      matches: query === small,
      ...(api === 'legacy' ? {} : modern),
      ...(api === 'modern' ? {} : { addListener: add, removeListener: remove }),
    };
  });
  Object.defineProperty(window, 'matchMedia', { configurable: true, value: matchMedia });
  return { active, matchMedia };
}

test.each(['modern', 'legacy', 'fallback'])('shares and releases %s media listeners', (api) => {
  const { active } = mockMedia(api);
  const first = render(<Descriptions items={items} column={column} />);
  const second = render(<Descriptions items={items} column={column} />);
  expect(active.size).toBe(7);
  expect(first.container.querySelectorAll('tr')).toHaveLength(3);
  first.unmount();
  expect(active.size).toBe(7);
  const previous = Array.from(active.keys());
  act(() =>
    active.forEach((query, fn) => {
      if (query === medium) fn({ matches: true });
    }),
  );
  expect(Array.from(second.container.querySelectorAll('tr'), (row) => row.textContent)).toEqual([
    'ABCD',
    'E',
  ]);
  second.unmount();
  expect(active.size).toBe(0);

  const next = render(
    <StrictMode>
      <Descriptions items={items} column={column} />
    </StrictMode>,
  );
  expect(next.container.querySelectorAll('tr')).toHaveLength(3);
  expect(active.size).toBe(7);
  act(() => previous.forEach((fn) => fn({ matches: true })));
  expect(next.container.querySelectorAll('tr')).toHaveLength(3);
  next.unmount();
  expect(active.size).toBe(0);
});

test('a parent measuring on a column change sees the current breakpoint', () => {
  const { active } = mockMedia('legacy');
  const counts: number[] = [];
  function Parent({ responsive }: { responsive: boolean }) {
    const ref = useRef<HTMLDivElement>(null);
    useLayoutEffect(() => {
      counts.push(ref.current!.querySelectorAll('tr').length);
    }, [responsive]);
    return (
      <div ref={ref}>
        <Descriptions items={items} column={responsive ? column : 1} />
      </div>
    );
  }
  const view = render(<Parent responsive={false} />);
  view.rerender(<Parent responsive />);
  view.rerender(<Parent responsive={false} />);
  act(() =>
    active.forEach((query, fn) => {
      if (query === medium) fn({ matches: true });
    }),
  );
  view.rerender(<Parent responsive />);
  expect(counts).toEqual([5, 3, 5, 2]);
});

test('clips oversized spans, fills the final row and leaves input items alone', () => {
  mockMedia('legacy');
  const data = [
    { value: 'A', span: 3 },
    { value: 'B', span: 3 },
    { value: 'C', span: 7 },
    { value: 'D', span: 0 },
    { value: 'E' },
  ];
  const { container } = render(<Descriptions items={data} column={4} />);
  const rows = Array.from(container.querySelectorAll('tr'));
  expect(rows.map((row) => row.textContent)).toEqual(['AB', 'C', 'DE']);
  expect(rows.map((row) => Array.from(row.cells, (cell) => cell.colSpan))).toEqual([
    [3, 1],
    [4],
    [1, 3],
  ]);
  expect(data.map((item) => item.span)).toEqual([3, 3, 7, 0, undefined]);
});
