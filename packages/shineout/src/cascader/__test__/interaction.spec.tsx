import React from 'react';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import Cascader from '..';
import type { CascaderRef } from '../cascader.type';

interface Entry {
  id: string;
  label: string;
  children?: Entry[];
}

const data: Entry[] = [
  {
    id: 'a',
    label: 'North',
    children: [
      { id: 'b', label: 'Bay', children: [{ id: 'c', label: 'Cove', children: [] }] },
      { id: 'd', label: 'Dune', children: [] },
    ],
  },
  { id: 'e', label: 'East', children: [] },
];

const base = { data, keygen: 'id', renderItem: 'label' } as const;
const option = (name: string) => screen.getByRole('button', { name });
const checkbox = (name: string) => within(option(name)).getByRole('checkbox', { hidden: true });
const filter = (text: string) => (item: Entry) => item.label.includes(text);
const search = (text: string) => {
  fireEvent.click(screen.getByRole('textbox'));
  act(() => jest.advanceTimersByTime(250));
  fireEvent.change(screen.getByRole('textbox'), { target: { value: text } });
  act(() => jest.advanceTimersByTime(450));
};

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  cleanup();
  jest.useRealTimers();
});

describe('Cascader paths', () => {
  it('only submits a leaf with final, then restores the chosen path on reopen', () => {
    const onChange = jest.fn();
    const onCollapse = jest.fn();
    const onClear = jest.fn();
    const { container } = render(
      <Cascader
        {...base}
        final
        finalDismiss
        clearable
        onClear={onClear}
        onChange={onChange}
        onCollapse={onCollapse}
        placeholder='Choose'
      />,
    );
    fireEvent.click(screen.getByText('Choose'));
    act(() => jest.advanceTimersByTime(250));
    fireEvent.click(option('North'));
    fireEvent.click(option('Bay'));
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(option('Cove'));
    act(() => jest.advanceTimersByTime(250));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith(
      ['a', 'b', 'c'],
      expect.objectContaining({ id: 'c' }),
    );
    expect(onCollapse).toHaveBeenLastCalledWith(false);
    const result = container.querySelector<HTMLElement>('.soui-cascader-result')!;
    expect(result).toHaveTextContent('NorthBayCove');
    fireEvent.click(within(result).getByText('Bay'));
    act(() => jest.advanceTimersByTime(250));
    expect(onCollapse).toHaveBeenLastCalledWith(true);
    expect(option('Cove')).toBeInTheDocument();
    fireEvent.click(container.querySelector('.soui-cascader-clear-icon')!);
    act(() => jest.advanceTimersByTime(250));
    expect(onChange).toHaveBeenLastCalledWith([], undefined);
    expect(onClear).toHaveBeenCalledTimes(1);
    expect(onCollapse).toHaveBeenLastCalledWith(false);
    fireEvent.click(screen.getByText('Choose'));
    act(() => jest.advanceTimersByTime(250));
    expect(screen.queryByRole('button', { name: 'Cove' })).toBeNull();
    expect(option('North')).toBeInTheDocument();
  });

  it('honors controlled path replacement without submitting changes', () => {
    const onChange = jest.fn();
    const view = (value: string[]) => (
      <Cascader {...base} open value={value} renderResult='id' hideTag onChange={onChange} />
    );
    const { container, rerender } = render(view(['a', 'b', 'c']));
    const result = container.querySelector('.soui-cascader-result')!;
    expect(option('Cove')).toBeInTheDocument();
    expect(result).toHaveTextContent('a/b/c');
    rerender(view(['e']));
    expect(result).toHaveTextContent('e');
    expect(screen.queryByRole('button', { name: 'Cove' })).toBeNull();
    rerender(view([]));
    expect(result).not.toHaveTextContent('e');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('expands by hover but commits only when a leaf is clicked', () => {
    const onChange = jest.fn();
    render(<Cascader {...base} open expandTrigger='hover-only' onChange={onChange} />);
    fireEvent.mouseEnter(option('North'));
    fireEvent.mouseEnter(option('Bay'));
    fireEvent.click(option('Bay'));
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(option('Cove'));
    expect(onChange).toHaveBeenCalledWith(['a', 'b', 'c'], expect.objectContaining({ id: 'c' }));
  });

  it('keeps child columns mounted when selecting a parent by its checkbox', () => {
    const onChange = jest.fn();
    render(<Cascader {...base} open multiple mode={2} onChange={onChange} />);
    fireEvent.click(option('North'));
    fireEvent.click(option('Bay'));
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(option('North').querySelector('[data-soui-role="checkbox-indicator"]')!);
    expect(onChange).toHaveBeenCalledWith(['c', 'd'], expect.objectContaining({ id: 'a' }));
    expect(checkbox('Cove')).toBeChecked();
    expect(checkbox('Dune')).toBeChecked();
    fireEvent.click(option('Cove'));
    expect(checkbox('Cove')).not.toBeChecked();
    expect(onChange).toHaveBeenLastCalledWith(['d'], expect.objectContaining({ id: 'c' }));
  });

  it('shows the full parent path in the result and removes a single leaf', () => {
    const onChange = jest.fn();
    const { container } = render(
      <Cascader
        {...base}
        mode={2}
        multiple
        showParent
        singleRemove
        defaultValue={['c', 'd']}
        renderResult={(item) => item.label}
        onChange={onChange}
      />,
    );
    const result = container.querySelector<HTMLElement>('.soui-cascader-result')!;
    expect(result).toHaveTextContent('North / Bay / Cove');
    expect(result).toHaveTextContent('North / Dune');
    fireEvent.click(result.querySelector('.soui-tag-close-icon')!);
    expect(onChange).toHaveBeenCalledWith(['d'], expect.objectContaining({ id: 'c' }));
    expect(result).not.toHaveTextContent('Cove');
    expect(result).toHaveTextContent('North / Dune');
  });
});

describe('Cascader loading and filtering', () => {
  it('loads once, keeps the parent checked, and applies its selection to late children', () => {
    const loader = jest.fn();
    const onChange = jest.fn();
    const parent = { id: 'a', label: 'North' };
    const view = (data: Entry[]) => (
      <Cascader
        {...base}
        open
        multiple
        mode={3}
        data={data}
        loader={loader}
        value={['a']}
        onChange={onChange}
      />
    );
    const { rerender } = render(view([parent]));
    expect(checkbox('North')).toBeChecked();
    fireEvent.click(option('North'));
    fireEvent.click(option('North'));
    expect(loader).toHaveBeenCalledTimes(1);
    expect(loader).toHaveBeenCalledWith('a', parent);
    expect(checkbox('North')).toBeChecked();
    rerender(view(data));
    expect(checkbox('Bay')).toBeChecked();
    expect(checkbox('Dune')).toBeChecked();
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(option('Dune'));
    expect(loader).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('does not switch back to the previous path when its data arrives late', () => {
    const loader = jest.fn();
    const view = (data: Entry[]) => (
      <Cascader {...base} data={data} open mode={3} loader={loader} />
    );
    const { rerender } = render(
      view([
        { id: 'a', label: 'North' },
        { id: 'e', label: 'East' },
      ]),
    );
    fireEvent.click(option('North'));
    fireEvent.click(option('East'));
    const east = { id: 'e', label: 'East', children: [{ id: 'f', label: 'Forest', children: [] }] };
    rerender(view([{ id: 'a', label: 'North' }, east]));
    expect(option('Forest')).toBeInTheDocument();
    rerender(view([data[0], east]));
    expect(screen.queryByRole('button', { name: 'Bay' })).toBeNull();
    expect(option('Forest')).toBeInTheDocument();
    fireEvent.click(option('North'));
    expect(option('Bay')).toBeInTheDocument();
    expect(loader.mock.calls.map(([key]) => key)).toEqual(['a', 'e']);
  });

  it.each([false, true])(
    'commits a filtered path and clears the keyword (virtual=%s)',
    (virtual) => {
      const onChange = jest.fn();
      const { container } = render(
        <Cascader
          {...base}
          virtual={virtual}
          onFilter={filter}
          wideMatch
          onChange={onChange}
          renderOptionList={(list) => <section aria-label='Matches'>{list}</section>}
        />,
      );
      search('Cove');
      const matches = screen.getByRole('region', { name: 'Matches' });
      expect(matches).toHaveTextContent('North/Bay/Cove');
      expect(matches).not.toHaveTextContent('East');
      fireEvent.click(within(matches).getByText('Cove'));
      expect(onChange).toHaveBeenCalledWith(['a', 'b', 'c'], expect.objectContaining({ id: 'c' }));
      expect(screen.getByRole('textbox')).toHaveValue('');
      expect(container.querySelector('.soui-cascader-result')).toHaveTextContent('NorthBayCove');
    },
  );

  it('rejects a matching descendant of a disabled ancestor, then allows a different branch', () => {
    const onChange = jest.fn();
    const disabled = { isRealtime: true, disabled: (item: Entry) => item.id === 'a' };
    const { container } = render(
      <Cascader {...base} onFilter={filter} disabled={disabled} onChange={onChange} />,
    );
    search('Cove');
    fireEvent.click(screen.getByText('Cove', { selector: '.soui-cascader-filter-option-item' }));
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByRole('textbox')).toHaveValue('Cove');
    search('East');
    fireEvent.click(container.querySelector('.soui-cascader-filter-option')!);
    expect(onChange).toHaveBeenCalledWith(['e'], expect.objectContaining({ id: 'e' }));
  });

  it('shows loading, empty and populated panels without changing the selection', () => {
    const onChange = jest.fn();
    const view = (loading: boolean | React.ReactElement, options: Entry[]) => (
      <Cascader
        {...base}
        open
        data={options}
        loading={loading}
        emptyText='No matches'
        onChange={onChange}
        renderOptionList={(content) => <section aria-label='Options'>{content}</section>}
      />
    );
    const { rerender, container } = render(view(true, []));
    expect(container.querySelector('.soui-cascader-loading')).toBeInTheDocument();
    rerender(view(<span>Waiting</span>, []));
    expect(screen.getByText('Waiting')).toBeInTheDocument();
    rerender(view(false, []));
    expect(screen.getByRole('region', { name: 'Options' })).toHaveTextContent('No matches');
    rerender(view(false, data));
    expect(screen.queryByText('No matches')).toBeNull();
    expect(option('North')).toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe('Cascader popup control', () => {
  it('allows keyboard and imperative close without discarding a multiple selection', () => {
    const ref: { current: CascaderRef | undefined } = { current: undefined };
    const onChange = jest.fn();
    const onBlur = jest.fn();
    const onCollapse = jest.fn();
    const { container } = render(
      <Cascader
        {...base}
        multiple
        mode={4}
        clearable
        defaultValue={['e']}
        getComponentRef={ref}
        onChange={onChange}
        onBlur={onBlur}
        onCollapse={onCollapse}
      />,
    );
    const wrapper = container.querySelector('.soui-cascader-wrapper')!;
    const result = container.querySelector('.soui-cascader-result')!;
    fireEvent.focus(wrapper);
    fireEvent.keyDown(wrapper, { code: 'Enter' });
    act(() => jest.advanceTimersByTime(250));
    expect(checkbox('East')).toBeChecked();
    fireEvent.keyDown(wrapper, { code: 'Tab' });
    act(() => jest.advanceTimersByTime(250));
    expect(onBlur).toHaveBeenCalledTimes(1);
    expect(onCollapse).toHaveBeenLastCalledWith(false);
    fireEvent.blur(wrapper);
    fireEvent.click(result);
    act(() => jest.advanceTimersByTime(250));
    expect(onCollapse).toHaveBeenLastCalledWith(true);
    act(() => ref.current!.close());
    act(() => jest.advanceTimersByTime(250));
    expect(onCollapse).toHaveBeenLastCalledWith(false);
    expect(result).toHaveTextContent('East');
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(result);
    act(() => jest.advanceTimersByTime(250));
    fireEvent.click(container.querySelector('.soui-cascader-clear-icon')!);
    act(() => jest.advanceTimersByTime(250));
    fireEvent.click(result);
    act(() => jest.advanceTimersByTime(250));
    expect(checkbox('East')).not.toBeChecked();
    expect(onChange).toHaveBeenCalledWith([], undefined);
  });

  it('can close and reopen an empty portal without losing the callback ref', () => {
    const getComponentRef = jest.fn();
    const onCollapse = jest.fn();
    const { container } = render(
      <Cascader<Entry, string[]>
        {...base}
        absolute
        data={[]}
        placeholder='Choose an option'
        emptyText='Nothing here'
        getComponentRef={getComponentRef}
        onCollapse={onCollapse}
      />,
    );
    const result = container.querySelector('.soui-cascader-result')!;
    fireEvent.click(result);
    act(() => jest.advanceTimersByTime(250));
    expect(screen.getByText('Nothing here')).toBeInTheDocument();
    fireEvent.click(result);
    act(() => jest.advanceTimersByTime(250));
    fireEvent.click(result);
    act(() => jest.advanceTimersByTime(250));
    act(() => getComponentRef.mock.calls[0][0].close());
    act(() => jest.advanceTimersByTime(250));
    expect(onCollapse.mock.calls).toEqual([[true], [false], [true], [false]]);
  });
});
