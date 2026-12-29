import React from 'react';
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import DatePicker from '..';

describe('controlled periods across time zones', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });
  afterEach(() => {
    cleanup();
    jest.useRealTimers();
  });
  it('does not emit a new range when the empty endpoint representation changes', () => {
    const onChange = jest.fn();
    const picker = (value: (string | undefined)[], clearWithUndefined: boolean) => (
      <DatePicker
        type='month'
        range
        allowSingle
        clearWithUndefined={clearWithUndefined}
        value={value}
        onChange={onChange}
      />
    );
    const view = render(picker(['2024-02', ''], true));
    const values = () =>
      Array.from(view.container.querySelectorAll('input'), (input) => input.value);
    expect(values()).toEqual(['2024-02', '']);
    expect(onChange).not.toHaveBeenCalled();
    view.rerender(picker([undefined, '2024-05'], false));
    expect(values()).toEqual(['', '2024-05']);
    expect(onChange).not.toHaveBeenCalled();
    view.rerender(picker(['', '2024-07'], true));
    expect(values()).toEqual(['', '2024-07']);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('preserves an incomplete range when only the end month has been picked', async () => {
    jest.setSystemTime(new Date('2024-03-01T12:00:00Z'));
    const value = ['', ''];
    const onChange = jest.fn();
    const picker = (timeZone: string) => (
      <DatePicker
        type='month'
        range
        needConfirm
        timeZone={timeZone}
        value={value}
        onChange={onChange}
      />
    );
    const view = render(picker('+08'));
    const inputs = view.container.querySelectorAll('input');
    fireEvent.click(inputs[1]);
    await waitFor(() => expect(document.querySelectorAll('td')).toHaveLength(24));
    fireEvent.click(document.querySelectorAll('td')[18]);
    expect(inputs[1].value).toBe('2024-07');
    view.rerender(picker('-04'));
    expect(inputs[0].value).toBe('');
    expect(inputs[1].value).toBe('2024-07');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('keeps an unconfirmed month in the new zone until confirmation', async () => {
    const onChange = jest.fn();
    const picker = (timeZone: string) => (
      <DatePicker
        type='month'
        needConfirm
        timeZone={timeZone}
        value='2024-01'
        onChange={onChange}
      />
    );
    const view = render(picker('+08'));
    const input = view.container.querySelector('input')!;
    fireEvent.click(input);
    await waitFor(() => expect(document.querySelectorAll('td')).toHaveLength(12));
    fireEvent.click(document.querySelectorAll('td')[6]);
    expect(input.value).toBe('2024-07');
    view.rerender(picker('-04'));
    expect(input.value).toBe('2024-07');
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(view.getByRole('button'));
    await waitFor(() => expect(onChange).toHaveBeenCalledTimes(1));
    expect(onChange.mock.calls[0][0]).toBe('2024-07');
  });

  it('normalizes a replacement date when the zone and value both change', () => {
    const onChange = jest.fn();
    const view = render(
      <DatePicker type='month' timeZone='+08' value='2024-01' onChange={onChange} />,
    );
    view.rerender(
      <DatePicker
        type='month'
        timeZone='-04'
        value={new Date('2024-06-01T00:00:00Z')}
        onChange={onChange}
      />,
    );
    expect(view.container.querySelector('input')!.value).toBe('2024-05');
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][0]).toBe('2024-05');
  });

  it.each([new Date('2024-06-01T00:00:00Z'), 1717200000000])(
    'displays an instant in the new zone without submitting it again on dismiss (%s)',
    async (value) => {
      const onChange = jest.fn();
      const onCollapse = jest.fn();
      const picker = (timeZone: string) => (
        <DatePicker
          type='month'
          timeZone={timeZone}
          value={value}
          onChange={onChange}
          onCollapse={onCollapse}
        />
      );
      const view = render(picker('+08'));
      const input = view.container.querySelector('input')!;
      expect(input.value).toBe('2024-06');
      onChange.mockClear();
      fireEvent.click(input);
      await waitFor(() => expect(document.querySelectorAll('td')).toHaveLength(12));
      view.rerender(picker('-04'));
      expect(input.value).toBe('2024-05');
      act(() => {
        jest.advanceTimersByTime(300);
      });
      fireEvent.mouseDown(document.body);
      await waitFor(() => expect(onCollapse).toHaveBeenLastCalledWith(false));
      expect(onChange).not.toHaveBeenCalled();
    },
  );

  describe.each([false, true])('needConfirm = %s', (needConfirm) => {
    it.each([
      ['month', '2024-01', '1'],
      ['quarter', '2024-Q1', 'Q1'],
      ['year', '2020', '2019'],
    ] as const)(
      'keeps a %s value when the user dismisses without selecting',
      async (type, value, first) => {
        const onChange = jest.fn();
        const onCollapse = jest.fn();
        const picker = (timeZone: string) => (
          <DatePicker
            needConfirm={needConfirm}
            type={type}
            timeZone={timeZone}
            value={value}
            onChange={onChange}
            onCollapse={onCollapse}
          />
        );
        const view = render(picker('+08'));
        const input = view.container.querySelector('input')!;
        fireEvent.click(input);
        await waitFor(() => expect(document.querySelector('td')?.textContent).toBe(first));
        view.rerender(picker('-04'));
        act(() => {
          jest.advanceTimersByTime(300);
        });
        fireEvent.mouseDown(document.body);
        await waitFor(() => expect(onCollapse).toHaveBeenLastCalledWith(false));
        expect(onChange).not.toHaveBeenCalled();
        expect(input.value).toBe(value);
        fireEvent.click(input);
        await waitFor(() => expect(onCollapse).toHaveBeenLastCalledWith(true));
        expect(document.querySelector('td')?.textContent).toBe(first);
        expect(onChange).not.toHaveBeenCalled();
      },
    );
  });
});
