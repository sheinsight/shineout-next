import { act, fireEvent, render, waitFor } from '@testing-library/react';
import { Cascader, Select, TreeSelect } from 'shineout';

// Popup open and close notifications are deferred to the next timer.
async function flushPopup() {
  await act(async () => {
    await new Promise<void>((resolve) => {
      setTimeout(resolve, 0);
    });
  });
}

const data = [
  { id: 'a', label: 'Alpha' },
  { id: 'b', label: 'Beta' },
];
const common = {
  data,
  keygen: 'id',
  renderItem: 'label',
  classNames: { root: 'picker-root', header: 'picker-header' },
  styles: { header: { marginLeft: 9 } },
} as const;

test('keeps hidden-arrow Select clearable and uses the latest callback without reopening', async () => {
  const onClear = jest.fn();
  const onCollapse = jest.fn();
  const view = render(
    <Select
      {...common}
      value='a'
      format='id'
      showArrow={false}
      clearable
      onClear={onClear}
      onCollapse={onCollapse}
    />,
  );
  const root = view.container.querySelector('.picker-root')!;
  const header = root.querySelector<HTMLElement>('.picker-header')!;
  expect(header.style.marginLeft).toBe('9px');
  expect(header.textContent).toBe('Alpha');
  expect(header.querySelector('.soui-select-arrow-icon')).toBeNull();
  const latest = jest.fn();
  view.rerender(
    <Select
      {...common}
      value='b'
      format='id'
      showArrow={false}
      clearable
      onClear={latest}
      onCollapse={onCollapse}
    />,
  );
  expect(header.textContent).toBe('Beta');
  fireEvent.click(header.querySelector('.soui-select-clear-icon')!);
  expect(latest).toHaveBeenCalledTimes(1);
  expect(onClear).not.toHaveBeenCalled();
  await flushPopup();
  expect(onCollapse).not.toHaveBeenCalled();
});

test('the TreeSelect default clear action respects disabled transitions and controlled values', () => {
  const clear = jest.fn();
  const field = (disabled: boolean) => (
    <TreeSelect {...common} value='a' disabled={disabled} onClear={clear} />
  );
  const view = render(field(true));
  const header = view.container.querySelector('.picker-header')!;
  expect(header.querySelector('.soui-treeSelect-clear-icon')).toBeNull();
  view.rerender(field(false));
  fireEvent.click(header.querySelector('.soui-treeSelect-clear-icon')!);
  expect(clear).toHaveBeenCalledTimes(1);
  view.rerender(field(true));
  expect(header.querySelector('.soui-treeSelect-clear-icon')).toBeNull();
  expect(header.querySelector('.soui-treeSelect-arrow-icon')).not.toBeNull();
});

test('Cascader focuses the filter input and clicking inside it leaves the panel open', async () => {
  const collapse = jest.fn();
  const view = render(
    <Cascader {...common} innerTitle='Name' onFilter={() => () => true} onCollapse={collapse} />,
  );
  const header = view.container.querySelector('.picker-header')!;
  expect(header.textContent).toContain('Name');
  fireEvent.click(header);
  await waitFor(() => expect(collapse).toHaveBeenCalledWith(true));
  const input = header.querySelector('input')!;
  expect(document.activeElement).toBe(input);
  fireEvent.click(input);
  await flushPopup();
  expect(collapse.mock.calls).toEqual([[true]]);
  await waitFor(() =>
    expect(view.container.querySelector('.soui-cascader-picker-wrapper-show')).not.toBeNull(),
  );
  fireEvent.click(header);
  await waitFor(() => expect(collapse.mock.calls).toEqual([[true], [false]]));
});
