import { fireEvent, render } from '@testing-library/react';
import Table from '..';

test('unchecking a tree branch keeps the disabled child and selections outside the branch', () => {
  const onRowSelect = jest.fn();
  const { container, unmount } = render(
    <Table
      keygen='id'
      format='id'
      prediction={(value, row) => value === row.id}
      disabled={(row) => row.id === 2}
      columns={[{ type: 'checkbox' }, { render: 'id', treeColumnsName: 'children' }]}
      data={[{ id: 1, children: [{ id: 2 }, { id: 3 }] }, { id: 4 }]}
      treeCheckAll
      value={[1, 2, 3, 4, 5]}
      onRowSelect={onRowSelect}
    />,
  );
  const inputs = container.querySelectorAll<HTMLInputElement>('tbody input[type=checkbox]');
  expect(inputs[0].checked).toBe(true);
  fireEvent.click(inputs[0]);
  expect(onRowSelect).toHaveBeenCalledTimes(1);
  expect(onRowSelect.mock.calls[0][0]).toEqual([2, 4, 5]);
  // The controlled selection is still unchanged when the header is clicked.
  expect(container.querySelector<HTMLInputElement>('tbody input[type=checkbox]')!.checked).toBe(
    true,
  );
  const header = container.querySelector<HTMLInputElement>('thead input[type=checkbox]')!;
  expect(header.checked).toBe(true);
  fireEvent.click(header);
  expect(onRowSelect).toHaveBeenCalledTimes(2);
  expect(onRowSelect.mock.calls[1][0]).toEqual([2, 5]);
  unmount();
});
