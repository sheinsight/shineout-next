import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { Select } from 'shineout';

afterEach(cleanup);

test.each([false, true])(
  'column hover follows the current disabled option (multiple=%s)',
  async (multiple) => {
    const onChange = jest.fn();
    const field = (disabled: string) => (
      <Select
        open
        keygen
        columns={2}
        multiple={multiple}
        data={['Alpha', 'Beta']}
        disabled={(item) => item === disabled}
        classNames={{ option: 'test-column' }}
        styles={{ option: { borderRadius: 9 } }}
        onChange={onChange}
      />
    );
    const view = render(field('Alpha'));
    const columns = () => view.container.querySelectorAll<HTMLElement>('.test-column');
    await waitFor(() => expect(columns()).toHaveLength(2));
    const check = (disabled: number, enabled: number) => {
      const items = columns();
      const input = items[disabled].querySelector('input')!;
      expect(input).toBeDisabled();
      expect(input.type).toBe(multiple ? 'checkbox' : 'radio');
      const control = input.parentElement!;
      expect(control.style.height).toBe(multiple ? '' : '100%');
      expect(control.style.marginLeft).toBe(multiple ? '' : '0px');
      expect(items[disabled]).toHaveAttribute('data-disabled', 'true');
      expect(items[disabled].style.borderRadius).toBe('9px');
      expect(items[enabled].querySelector('input')).toBeEnabled();
      expect(items[enabled]).not.toHaveAttribute('data-disabled');
      fireEvent.click(items[disabled].querySelector('input')!);
      expect(onChange).not.toHaveBeenCalled();
    };
    check(0, 1);
    view.rerender(field('Beta'));
    check(1, 0);
    fireEvent.click(columns()[0].querySelector('input')!);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][0]).toEqual(multiple ? ['Alpha'] : 'Alpha');
  },
);

test.each([false, true])(
  'does not compare offscreen options after the current selection is known (multiple=%s)',
  async (multiple) => {
    const data = Array.from({ length: 1000 }, (_, index) => String(index + 1));
    const prediction = jest.fn((value: string, item: string) => value === item);
    const { container } = render(
      <Select
        open
        keygen
        columns={2}
        itemsInView={4}
        data={data}
        multiple={multiple}
        value={multiple ? ['1'] : '1'}
        prediction={prediction}
      />,
    );
    await waitFor(() =>
      expect(container.querySelectorAll('.soui-select-columns-option')).toHaveLength(8),
    );
    expect(container.querySelector('.soui-select-columns-option input')).toBeChecked();
    expect(prediction).toHaveBeenCalledWith('1', '1');
    expect(prediction).not.toHaveBeenCalledWith('1', '1000');
  },
);

test('keeps group titles on their own rows without hiding data items with no enumerable fields', async () => {
  const data = [1, 2, 3];
  const { container } = render(
    <Select
      open
      keygen
      columns={2}
      data={data}
      groupBy={(item) => (item < 2 ? 'Group A' : 'Group B')}
      renderItem={(item) => 'Row ' + item}
      header={<strong>Header</strong>}
    />,
  );
  await waitFor(() => expect(container.querySelectorAll('.soui-select-columns')).toHaveLength(4));
  const rows = container.querySelectorAll('.soui-select-columns');
  expect(Array.from(rows, (row) => row.textContent)).toEqual([
    'Group A',
    'Row 1',
    'Group B',
    'Row 2Row 3',
  ]);
  expect(container.querySelectorAll('strong')).toHaveLength(1);
  expect(container.querySelectorAll('input[type=radio]')).toHaveLength(3);
});

test('skips sparse slots when computing the select-all state', async () => {
  const data = [1, 2, 3, 4];
  delete data[1];
  const { container } = render(
    <Select open keygen multiple columns={2} data={data} value={[1, 3, 4]} />,
  );
  await waitFor(() =>
    expect(container.querySelectorAll('.soui-select-columns-option')).toHaveLength(3),
  );
  const all = container.querySelector('.soui-select-header .soui-select-columns-checkbox')!;
  expect(all.querySelector('input')).toBeChecked();
  expect(all).not.toHaveClass('soui-checkbox-wrapper-indeterminate');
  expect(
    Array.from(container.querySelectorAll('.soui-select-columns'), (row) => row.textContent),
  ).toEqual(['13', '4']);
});

test('regroups the same options when grouping is enabled, changed or cleared', async () => {
  const data = ['One', 'Two'];
  const view = render(<Select open keygen columns={2} data={data} />);
  const titles = () =>
    Array.from(
      view.container.querySelectorAll('.soui-select-option-group-title'),
      (el) => el.textContent,
    );
  expect(titles()).toEqual([]);
  view.rerender(<Select open keygen columns={2} data={data} groupBy={() => 'Both'} />);
  await waitFor(() => expect(titles()).toEqual(['Both']));
  view.rerender(
    <Select
      open
      keygen
      columns={2}
      data={data}
      groupBy={(item) => (item === 'One' ? 'constructor' : '__proto__')}
    />,
  );
  await waitFor(() => expect(titles()).toEqual(['constructor', '__proto__']));
  view.rerender(<Select open keygen columns={2} data={data} />);
  expect(titles()).toEqual([]);
  expect(view.container.querySelector('.soui-select-columns')?.textContent).toBe('OneTwo');
});

test('groups equal nested React headings without inspecting their render owner', async () => {
  const { container } = render(
    <Select
      open
      keygen
      columns={2}
      data={['One', 'Two', 'Three']}
      groupBy={(item) => (
        <span>
          <b>{item === 'Three' ? 'Last' : 'Pair'}</b>
        </span>
      )}
    />,
  );
  await waitFor(() => expect(container.querySelectorAll('.soui-select-columns')).toHaveLength(4));
  const rows = container.querySelectorAll('.soui-select-columns');
  expect(Array.from(rows, (row) => row.textContent)).toEqual(['Pair', 'OneTwo', 'Last', 'Three']);
});
