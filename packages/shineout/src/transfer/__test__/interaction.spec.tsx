import React from 'react';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import Transfer from '..';

const data = [
  { id: 'a', label: 'Alpha' },
  { id: 'b', label: 'Beta' },
  { id: 'c', label: 'Gamma' },
  { id: 'd', label: 'Delta' },
];
const base = { data, keygen: 'id', format: 'id', renderItem: 'label' } as const;
const pane = (side: 'source' | 'target') =>
  document.querySelector<HTMLElement>('.soui-transfer-' + side)!;

afterEach(cleanup);

describe('Transfer panels', () => {
  it('keeps independent search terms, row heights and search callbacks for the two panes', () => {
    const onSearch = jest.fn();
    render(
      <Transfer
        {...base}
        defaultValue={['b', 'd']}
        lineHeight={47}
        searchPlaceholder={['Available', 'Chosen']}
        onFilter={(text, item) => item.label.includes(text)}
        onSearch={onSearch}
      />,
    );
    const source = pane('source');
    const target = pane('target');
    expect(source.querySelector('.soui-transfer-item')).toHaveStyle({ height: '47px' });
    fireEvent.change(screen.getByPlaceholderText('Available'), { target: { value: 'Al' } });
    expect(source).toHaveTextContent('Alpha');
    expect(source).not.toHaveTextContent('Gamma');
    expect(target).toHaveTextContent('Delta');
    fireEvent.change(screen.getByPlaceholderText('Chosen'), { target: { value: 'Be' } });
    expect(target).toHaveTextContent('Beta');
    expect(target).not.toHaveTextContent('Delta');
    fireEvent.change(screen.getByPlaceholderText('Available'), { target: { value: '' } });
    expect(source).toHaveTextContent('Gamma');
    expect(target).not.toHaveTextContent('Delta');
    expect(onSearch.mock.calls).toEqual([
      ['Al', true],
      ['Be', false],
      ['', true],
    ]);
  });

  it('preserves selections in the opposite pane when custom lists select or deselect rows', () => {
    const onSelectChange = jest.fn();
    const onChange = jest.fn();
    render(
      <Transfer {...base} defaultValue={['b']} onSelectChange={onSelectChange} onChange={onChange}>
        {({ listType, selectedKeys, onSelected }) => (
          <button
            type='button'
            onClick={() =>
              onSelected(selectedKeys.length ? [] : [listType === 'source' ? 'a' : 'b'])
            }
          >
            {listType} {selectedKeys.join(',')}
          </button>
        )}
      </Transfer>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'source' }));
    fireEvent.click(screen.getByRole('button', { name: 'target' }));
    expect(screen.getByRole('button', { name: 'target b' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'source a' }));
    expect(screen.getByRole('button', { name: 'target b' })).toBeInTheDocument();
    expect(onSelectChange.mock.calls).toEqual([
      [['a'], []],
      [['a'], ['b']],
      [[], ['b']],
    ]);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('leaves disabled items in the target when removing one or all in simple mode', () => {
    const onChange = jest.fn();
    render(
      <Transfer
        {...base}
        simple
        defaultValue={['a', 'b', 'd']}
        disabled={(item) => item.id === 'b'}
        onChange={onChange}
      />,
    );
    const target = pane('target');
    const remove = (name: string) =>
      fireEvent.click(
        within(target)
          .getByText(name)
          .closest('.soui-transfer-item')!
          .querySelector('.soui-transfer-close')!,
      );
    remove('Beta');
    expect(onChange).not.toHaveBeenCalled();
    remove('Alpha');
    expect(target).not.toHaveTextContent('Alpha');
    expect(pane('source')).toHaveTextContent('Alpha');
    fireEvent.click(target.querySelector('.soui-transfer-remove-all')!);
    expect(onChange.mock.calls.map(([keys]) => keys)).toEqual([['b', 'd'], ['b']]);
    expect(target).not.toHaveTextContent('Delta');
    expect(target).toHaveTextContent('Beta');
  });

  it('fills extra vertical space only in the resized virtual list and detaches observers on unmount', () => {
    const previous = Object.getOwnPropertyDescriptor(window, 'ResizeObserver');
    const callbacks = new Map<Element, () => void>();
    class Observer {
      constructor(private notify: (entries: { target: Element }[]) => void) {}
      observe(target: Element) {
        callbacks.set(target, () => this.notify([{ target }]));
      }
      unobserve(target: Element) {
        callbacks.delete(target);
      }
      disconnect() {}
    }
    Object.defineProperty(window, 'ResizeObserver', { configurable: true, value: Observer });
    try {
      const { unmount } = render(<Transfer {...base} listHeight={180} defaultValue={['d']} />);
      const source = pane('source');
      const target = pane('target');
      const list = source.querySelector<HTMLElement>('.soui-transfer-list')!;
      expect(list).toHaveStyle({ height: '180px' });
      const rect = source.getBoundingClientRect();
      jest.spyOn(source, 'getBoundingClientRect').mockReturnValue({ ...rect, bottom: 260 });
      const measure = jest
        .spyOn(list, 'getBoundingClientRect')
        .mockReturnValue({ ...rect, bottom: 259 });
      act(() => callbacks.get(source)!());
      expect(list).toHaveStyle({ height: '180px' });
      measure.mockReturnValue({ ...rect, bottom: 199 });
      act(() => callbacks.get(source)!());
      expect(list).toHaveStyle({ height: '240px' });
      expect(target.querySelector('.soui-transfer-list')).toHaveStyle({ height: '180px' });
      unmount();
      expect(callbacks.has(source)).toBe(false);
      expect(callbacks.has(target)).toBe(false);
    } finally {
      jest.restoreAllMocks();
      if (previous) Object.defineProperty(window, 'ResizeObserver', previous);
      else Reflect.deleteProperty(window, 'ResizeObserver');
    }
  });
});
