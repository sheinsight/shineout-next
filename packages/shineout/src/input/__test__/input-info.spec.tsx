import React from 'react';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { Input, Textarea } from 'shineout';

afterEach(cleanup);

describe.each([Input, Textarea])('input info %#', (Field) => {
  test('updates the count while focused and keeps only errors after blur', () => {
    const { getByRole, queryByText, getByText, rerender } = render(<Field value='ab' info={2} />);
    const input = getByRole('textbox');
    expect(queryByText('2 / 2')).toBeNull();
    fireEvent.focus(input);
    expect(getByText('2 / 2')).toBeTruthy();
    rerender(<Field value='abc' info={2} />);
    fireEvent.blur(input);
    expect(getByText('3 / 2').closest('[data-soui-type="error"]')).toBeTruthy();
    rerender(<Field value='abc' info={3} />);
    expect(queryByText('3 / 2')).toBeNull();
    expect(queryByText('3 / 3')).toBeNull();
    fireEvent.focus(input);
    expect(getByText('3 / 3')).toBeTruthy();
    rerender(<Field value='' info={3} />);
    expect(queryByText('3 / 3')).toBeNull();
    expect(queryByText('0 / 3')).toBeNull();
  });

  test('reads a changed error message without running the formatter again', () => {
    const error = new Error('too short');
    const info = jest.fn(() => error);
    const { getByText, queryByText, rerender } = render(
      <Field value='abc' info={info} placeholder='left' />,
    );
    expect(getByText('too short').closest('[data-soui-type="error"]')).toBeTruthy();
    info.mockClear();
    error.message = 'not unique';
    rerender(<Field value='abc' info={info} placeholder='right' />);
    expect(getByText('not unique').closest('[data-soui-type="error"]')).toBeTruthy();
    expect(queryByText('too short')).toBeNull();
    expect(info).not.toHaveBeenCalled();
  });

  test('respects the current formatter and popover overrides when info changes', () => {
    const content = jest.fn((value: string) => <strong>hint {value}</strong>);
    const info = { content, position: 'bottom-left' as const };
    const { getByRole, getByText, queryByText, rerender } = render(
      <Field value='first' info={info} popoverProps={{ adjust: false }} />,
    );
    fireEvent.focus(getByRole('textbox'));
    expect(getByText('hint first').closest('[data-soui-position="bottom-left"]')).toBeTruthy();
    content.mockClear();
    rerender(
      <Field value='first' info={info} popoverProps={{ adjust: false, position: 'top-right' }} />,
    );
    expect(content).not.toHaveBeenCalled();
    expect(getByText('hint first').closest('[data-soui-position="top-right"]')).toBeTruthy();
    rerender(<Field value='first' info={() => new Error('invalid')} />);
    expect(queryByText('hint first')).toBeNull();
    expect(getByText('invalid').closest('[data-soui-type="error"]')).toBeTruthy();
    rerender(<Field value='first' />);
    expect(queryByText('invalid')).toBeNull();
  });
});
