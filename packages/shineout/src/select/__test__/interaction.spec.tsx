import React from 'react';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import Select from '..';
import Tooltip from '../../tooltip';

const fruits = ['Apple', 'Apricot', 'Pear'];
const filter = (text: string) => (item: string) => item.toLowerCase().includes(text.toLowerCase());
const originalScrollTo = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollTo');
const input = () => screen.getByRole('textbox');
const tick = (ms = 250) => act(() => jest.advanceTimersByTime(ms));
const search = (value: string) => {
  fireEvent.click(input());
  tick();
  fireEvent.change(input(), { target: { value } });
  tick(450);
};

beforeEach(() => {
  jest.useFakeTimers();
  // JSDOM has no scrollTo, used when moving the highlighted option.
  Object.defineProperty(Element.prototype, 'scrollTo', {
    configurable: true,
    value(this: Element, options: ScrollToOptions) {
      this.scrollTop = options.top ?? 0;
    },
  });
});

afterEach(() => {
  cleanup();
  jest.restoreAllMocks();
  if (originalScrollTo) Object.defineProperty(Element.prototype, 'scrollTo', originalScrollTo);
  else Reflect.deleteProperty(Element.prototype, 'scrollTo');
  jest.useRealTimers();
});

describe('Select filtering and creation', () => {
  it.each([
    [undefined, 'app'],
    [false, 'app'],
    [true, ''],
  ] as const)(
    'updates the keyword after clicking an existing option (emptyAfterSelect=%s)',
    (emptyAfterSelect, keyword) => {
      const onChange = jest.fn();
      const { container } = render(
        <Select
          multiple
          data={fruits}
          keygen
          onCreate
          onFilter={filter}
          emptyAfterSelect={emptyAfterSelect}
          onChange={onChange}
        />,
      );
      search('app');
      const list = container.querySelector<HTMLElement>('.soui-select-list')!;
      expect(within(list).queryByText('Pear')).toBeNull();
      fireEvent.click(within(list).getByText('Apple'));
      tick();
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith(['Apple'], 'Apple', true);
      expect(container.querySelector('.soui-select-tag')).toHaveTextContent('Apple');
      expect(input()).toHaveValue(keyword);
    },
  );

  it('allows the parent to veto keyboard expansion, and closes on Tab', () => {
    const onEnterExpand = jest.fn().mockReturnValueOnce(false).mockReturnValueOnce(true);
    const onChange = jest.fn();
    const onCollapse = jest.fn();
    const { container } = render(
      <Select
        data={fruits}
        keygen
        onChange={onChange}
        onCollapse={onCollapse}
        onEnterExpand={onEnterExpand}
      />,
    );
    const wrapper = container.querySelector('.soui-select-wrapper')!;
    fireEvent.focus(wrapper);
    fireEvent.keyDown(wrapper, { code: 'Enter' });
    tick();
    expect(onCollapse).not.toHaveBeenCalled();
    expect(wrapper).not.toHaveClass('soui-select-wrapper-open');
    fireEvent.keyDown(wrapper, { code: 'ArrowDown' });
    tick();
    expect(onCollapse).toHaveBeenCalledWith(true);
    expect(wrapper).toHaveClass('soui-select-wrapper-open');
    fireEvent.keyDown(wrapper, { code: 'Tab' });
    tick();
    expect(onCollapse).toHaveBeenLastCalledWith(false);
    expect(wrapper).not.toHaveClass('soui-select-wrapper-open');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('extracts text from nested results without copying portal text into the editable input', () => {
    render(
      <Select
        data={fruits}
        keygen
        value='Apple'
        onFilter={filter}
        renderResult={(item) => (
          <span>
            <b>
              <i>{item}</i>
            </b>{' '}
            #{2}
            <Tooltip tip='Details'>
              <span>help</span>
            </Tooltip>
          </span>
        )}
      />,
    );
    fireEvent.click(input());
    tick();
    expect(input()).toHaveValue('Apple #2');
  });

  it('selects a unique filtered match on blur and leaves multiple matches untouched', () => {
    const onChange = jest.fn();
    render(
      <Select data={fruits} keygen onFilter={filter} filterSingleSelect onChange={onChange} />,
    );
    search('ap');
    fireEvent.blur(input());
    tick();
    expect(onChange).not.toHaveBeenCalled();
    search('pear');
    fireEvent.blur(input());
    tick();
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][0]).toBe('Pear');
  });

  it('clears the value and active filter together even when the dropdown arrow is hidden', () => {
    const onChange = jest.fn();
    const onClear = jest.fn();
    const { container } = render(
      <Select
        data={fruits}
        keygen
        onFilter={filter}
        showArrow={false}
        clearable
        defaultValue='Pear'
        onChange={onChange}
        onClear={onClear}
      />,
    );
    expect(container.querySelector('.soui-select-arrow-icon')).toBeNull();
    search('ap');
    expect(container.querySelector('.soui-select-list')).not.toHaveTextContent('Pear');
    fireEvent.click(container.querySelector('.soui-select-clear-icon')!);
    tick();
    expect(onClear).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][0]).toBeUndefined();
    expect(input()).toHaveValue('');
    fireEvent.click(input());
    tick();
    expect(container.querySelector('.soui-select-list')).toHaveTextContent('Pear');
  });

  it('keeps one filter input focused when the last option disappears in a custom list', () => {
    const view = (data: string[]) => (
      <Select
        data={data}
        keygen
        open
        onFilter={filter}
        emptyText={false}
        renderOptionList={(list, info) => <div>{info.empty ? 'No fruit' : list}</div>}
      />
    );
    const { rerender } = render(view(fruits));
    const field = input();
    act(() => field.focus());
    fireEvent.change(field, { target: { value: 'query' } });
    rerender(view([]));
    expect(screen.getByText('No fruit')).toBeInTheDocument();
    expect(input()).toBe(field);
    expect(field).toHaveFocus();
    expect(field).toHaveValue('query');
    rerender(view(['New option']));
    expect(screen.queryByText('No fruit')).toBeNull();
    expect(input()).toHaveFocus();
  });

  it('switches between loading, a custom empty result, and a populated list', () => {
    const { rerender } = render(<Select keygen open data={[]} loading={<span>Waiting</span>} />);
    expect(screen.getByText('Waiting')).toBeInTheDocument();
    rerender(<Select keygen open data={[]} emptyText='No fruit' />);
    expect(screen.getByText('No fruit')).toBeInTheDocument();
    rerender(<Select keygen open data={fruits} />);
    expect(screen.queryByText('No fruit')).toBeNull();
    expect(screen.getByText('Apple')).toBeInTheDocument();
  });

  it('normalizes pasted line breaks with the configured string or custom transformation', () => {
    const original = Object.getOwnPropertyDescriptor(document, 'execCommand');
    const insert = jest.fn();
    Object.defineProperty(document, 'execCommand', { configurable: true, value: insert });
    try {
      const getData = jest.fn(() => 'Apple\r\nPear\tApricot');
      const { rerender } = render(<Select data={fruits} keygen multiple onCreate convertBr=',' />);
      expect(fireEvent.paste(input(), { clipboardData: { getData } })).toBe(false);
      expect(getData).toHaveBeenCalledWith('text/plain');
      expect(insert).toHaveBeenCalledWith('insertText', false, 'Apple,Pear,Apricot');
      rerender(
        <Select data={fruits} keygen multiple onCreate convertBr={(text) => text.toUpperCase()} />,
      );
      fireEvent.paste(input(), { clipboardData: { getData } });
      expect(insert).toHaveBeenLastCalledWith('insertText', false, 'APPLE PEAR APRICOT');
    } finally {
      if (original) Object.defineProperty(document, 'execCommand', original);
      else Reflect.deleteProperty(document, 'execCommand');
    }
  });
});

describe('Select compressed results', () => {
  const simulateTagWidths = (tagWidth: () => number) => {
    const originalWidth = Object.getOwnPropertyDescriptor(Element.prototype, 'clientWidth')!.get!;
    jest
      .spyOn(Element.prototype, 'clientWidth', 'get')
      .mockImplementation(function (this: Element) {
        return this.classList.contains('soui-select-result-text-wrapper')
          ? 110
          : originalWidth.call(this);
      });
    jest
      .spyOn(HTMLElement.prototype, 'offsetWidth', 'get')
      .mockImplementation(function (this: HTMLElement) {
        if (!this.classList.contains('soui-select-tag')) return 0;
        return this.style.position === 'absolute' ? 20 : tagWidth();
      });
  };

  it('does not restore a stale selection after a deferred measurement runs', () => {
    const original = Object.getOwnPropertyDescriptor(window, 'requestIdleCallback');
    const schedule = jest.fn();
    Object.defineProperty(window, 'requestIdleCallback', { configurable: true, value: schedule });
    try {
      simulateTagWidths(() => 40);
      const items = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L'];
      const view = (value: string[]) => (
        <Select
          data={items}
          keygen
          multiple
          compressed='hide-popover'
          value={value}
          resultClassName='selected-fruit'
        />
      );
      const { container, rerender } = render(view(['A', 'B', 'C']));
      expect(screen.getByText('+1')).toBeInTheDocument();
      rerender(view(items));
      expect(schedule).toHaveBeenCalledTimes(1);
      rerender(view(['K', 'L']));
      act(() => schedule.mock.calls[0][0]());
      expect(
        Array.from(container.querySelectorAll('.selected-fruit'), (tag) => tag.textContent),
      ).toEqual(['K', 'L']);
      expect(screen.queryByText('+10')).toBeNull();
    } finally {
      if (original) Object.defineProperty(window, 'requestIdleCallback', original);
      else Reflect.deleteProperty(window, 'requestIdleCallback');
    }
  });

  it('includes only hidden options in a custom no-repeat result and removes exactly one option', () => {
    const onChange = jest.fn();
    const { container } = render(
      <Select
        data={fruits}
        keygen
        multiple
        compressed='no-repeat'
        compressedBound={1}
        defaultValue={fruits}
        onChange={onChange}
        resultClassName={(item) => 'fruit-' + item}
        renderCompressed={({ data, onRemove }) => (
          <button type='button' onClick={() => onRemove(data[0])}>
            {data.join(', ')}
          </button>
        )}
      />,
    );
    expect(container.querySelector('.fruit-Apple')).toHaveTextContent('Apple');
    fireEvent.click(screen.getByRole('button', { name: 'Apricot, Pear' }));
    expect(onChange).toHaveBeenCalledWith(['Apple', 'Pear'], 'Apricot', false);
    expect(screen.getByRole('button', { name: 'Pear' })).toBeInTheDocument();
  });

  it('counts all omitted tags and keeps the first one visible in a narrow container', () => {
    const items = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L'];
    let tagWidth = 40;
    simulateTagWidths(() => tagWidth);
    const view = (value: string[]) => (
      <Select
        keygen
        multiple
        data={items}
        value={value}
        compressed='hide-popover'
        resultClassName='selected-fruit'
      />
    );
    const { container, rerender } = render(view(items.slice(0, 3)));
    const visible = () =>
      Array.from(container.querySelectorAll('.selected-fruit'), (tag) => tag.textContent);
    expect(visible()).toEqual(['A', 'B']);
    expect(screen.getByText('+1')).toBeInTheDocument();
    rerender(view(items));
    expect(visible()).toEqual(['A', 'B']);
    expect(screen.getByText('+10')).toBeInTheDocument();
    tagWidth = 120;
    rerender(view(items.slice(0, 5)));
    expect(visible()).toEqual(['A']);
    expect(screen.getByText('+4')).toBeInTheDocument();
    tagWidth = 5;
    rerender(view([...items]));
    expect(visible()).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L']);
    expect(screen.queryByText('+4')).toBeNull();
  });
});

describe('Select data changes', () => {
  it.each([true, false])(
    'matches current, cached and missing values after replacing the data (noCache=%s)',
    (noCache) => {
      type Entry = { id: string; label: string };
      const first = [
        { id: 'a', label: 'Alpha' },
        { id: 'b', label: 'Beta' },
      ];
      const onChange = jest.fn();
      const view = (data: Entry[]) => (
        <Select<Entry, string[]>
          data={data}
          multiple
          keygen='id'
          format='id'
          renderItem='label'
          noCache={noCache}
          prediction={(value, item) => value === item.id}
          renderUnmatched={(id) => 'Missing ' + id}
          defaultValue={['a', 'b', 'c']}
          onChange={onChange}
        />
      );
      const { container, rerender } = render(view(first));
      const tags = () =>
        Array.from(container.querySelectorAll('.soui-select-tag'), (node) => node.textContent);
      expect(tags()).toEqual(['Alpha', 'Beta', 'Missing c']);
      rerender(
        view([
          { id: 'b', label: 'Updated' },
          { id: 'c', label: 'Gamma' },
        ]),
      );
      expect(tags()).toEqual([noCache ? 'Missing a' : 'Alpha', 'Updated', 'Gamma']);
      rerender(view([{ id: 'b', label: 'Updated' }]));
      expect(tags()).toEqual(
        noCache ? ['Missing a', 'Updated', 'Missing c'] : ['Alpha', 'Updated', 'Gamma'],
      );
      expect(onChange).not.toHaveBeenCalled();
      fireEvent.click(container.querySelector('.soui-tag-close-icon')!);
      expect(onChange.mock.calls[0][0]).toEqual(['b', 'c']);
      expect(tags()).toEqual(noCache ? ['Updated', 'Missing c'] : ['Updated', 'Gamma']);
    },
  );

  it('groups matching React headings without merging headings with different labels', () => {
    const Heading = ({ letter }: { letter: string }) => <strong>{letter}</strong>;
    const groupBy = (name: string) =>
      name === 'Pear' ? <span>P</span> : <Heading letter={name[0]} />;
    const { container } = render(
      <Select data={['Apple', 'Fig', 'Apricot', 'Pear']} keygen groupBy={groupBy} open />,
    );
    const list = container.querySelector('.soui-select-list')!;
    expect(list).toHaveTextContent('AAppleApricotFFigPPear');
    expect(screen.getAllByText('A')).toHaveLength(1);
  });

  it('expands virtual tree options and only selects enabled descendants', () => {
    type Entry = { id: string; label: string; children?: Entry[] };
    const treeData = [
      {
        id: 'r',
        label: 'Group',
        children: [
          { id: 'a', label: 'Alpha' },
          { id: 'b', label: 'Beta' },
        ],
      },
    ];
    const onChange = jest.fn();
    const onExpand = jest.fn();
    const { container } = render(
      <Select<Entry, string[]>
        open
        virtual
        multiple
        treeData={treeData}
        keygen='id'
        format='id'
        renderItem='label'
        childrenKey='children'
        expanded={['r']}
        onExpand={onExpand}
        onChange={onChange}
        disabled={(item) => item.id === 'b'}
      />,
    );
    expect(screen.getByText('Beta').closest('.soui-select-option-disabled')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Beta'));
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('Alpha'));
    expect(onChange).toHaveBeenCalledWith(['a'], { id: 'a', label: 'Alpha' }, true);
    fireEvent.click(container.querySelector('.soui-tree-icon')!);
    expect(onExpand).toHaveBeenLastCalledWith([]);
    expect(screen.queryByText('Beta')).toBeNull();
    expect(container.querySelector('.soui-select-tag')).toHaveTextContent('Alpha');
  });

  it('restores the placeholder when a remote option has no result yet', () => {
    const view = (items: string[]) => (
      <Select
        data={items}
        keygen
        value='Apple'
        onFilter={filter}
        renderUnmatched={() => undefined}
        placeholder='Choose fruit'
      />
    );
    const { rerender } = render(view([]));
    expect(screen.getByText('Choose fruit')).toBeInTheDocument();
    rerender(view(fruits));
    expect(screen.queryByText('Choose fruit')).toBeNull();
    fireEvent.click(input());
    tick();
    expect(input()).toHaveValue('Apple');
  });
});

describe('Select virtual scrolling', () => {
  it('moves the rendered window and requests another page exactly at the configured threshold', () => {
    const onLoadMore = jest.fn();
    const items = Array.from({ length: 30 }, (_, i) => 'Option ' + i);
    const { container } = render(
      <Select
        data={items}
        keygen
        open
        itemsInView={8}
        height={100}
        lineHeight={20}
        threshold={0.8}
        onLoadMore={onLoadMore}
      />,
    );
    tick();
    const scroll = container.querySelector<HTMLElement>('[data-soui-role="scroll"]')!;
    Object.defineProperties(scroll, { clientHeight: { value: 100 }, scrollHeight: { value: 600 } });
    const visible = () => Array.from(container.querySelectorAll('li'), (item) => item.textContent);
    expect(visible().slice(0, 2)).toEqual(['Option 0', 'Option 1']);
    fireEvent.scroll(scroll, { target: { scrollTop: 399 } });
    expect(visible().slice(0, 2)).toEqual(['Option 19', 'Option 20']);
    expect(onLoadMore).not.toHaveBeenCalled();
    fireEvent.scroll(scroll, { target: { scrollTop: 400 } });
    expect(visible().slice(0, 2)).toEqual(['Option 20', 'Option 21']);
    expect(onLoadMore).toHaveBeenCalledTimes(1);
    fireEvent.scroll(scroll, { target: { scrollTop: 0 } });
    expect(visible().slice(0, 2)).toEqual(['Option 0', 'Option 1']);
    expect(onLoadMore).toHaveBeenCalledTimes(1);
  });

  it('preserves the hovered row when switching from mouse to keyboard after scrolling', () => {
    const onChange = jest.fn();
    const items = Array.from({ length: 30 }, (_, i) => 'Choice ' + i);
    const { container } = render(
      <Select
        data={items}
        keygen
        open
        itemsInView={8}
        height={105}
        lineHeight={20}
        onChange={onChange}
      />,
    );
    tick();
    const wrapper = container.querySelector('.soui-select-wrapper')!;
    const scroll = container.querySelector<HTMLElement>('[data-soui-role="scroll"]')!;
    Object.defineProperties(scroll, { clientHeight: { value: 105 }, scrollHeight: { value: 600 } });
    fireEvent.scroll(scroll, { target: { scrollTop: 42 } });
    fireEvent.mouseMove(screen.getByText('Choice 3'));
    fireEvent.mouseEnter(screen.getByText('Choice 3'));
    expect(screen.getByText('Choice 3').closest('li')).toHaveClass('soui-select-option-hover');
    fireEvent.keyDown(wrapper, { code: 'ArrowUp' });
    expect(scroll.scrollTop).toBe(40);
    expect(screen.getByText('Choice 2').closest('li')).toHaveClass('soui-select-option-hover');
    fireEvent.keyDown(wrapper, { code: 'Enter' });
    expect(onChange.mock.calls[0][0]).toBe('Choice 2');
  });
});
