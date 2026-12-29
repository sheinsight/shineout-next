import React from 'react';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import { DatePicker, Form } from 'shineout';

const advance = (ms = 300) => {
  act(() => {
    jest.advanceTimersByTime(ms);
  });
};

const open = (input: HTMLElement) => {
  fireEvent.mouseDown(input);
  fireEvent.click(input);
  advance(0);
  advance();
};

const dismiss = (input: HTMLElement) => {
  fireEvent.blur(input);
  fireEvent.mouseDown(document);
  advance();
};

beforeEach(() => {
  jest.useFakeTimers();
  jest.setSystemTime(new Date(2024, 4, 15, 13, 30, 45));
});

afterEach(() => {
  cleanup();
  jest.useRealTimers();
});

describe('DatePicker editing', () => {
  test('Enter confirms an inputable date inside a controlled form and a parent clear resets it', () => {
    const onChange = jest.fn();
    const Editor = () => {
      const [value, setValue] = React.useState<{ day?: string }>({ day: '2024-02-28' });
      return (
        <Form
          value={value}
          onChange={(next) => {
            onChange(next);
            setValue(next);
          }}
        >
          <DatePicker name='day' needConfirm inputable />
          <button type='button' onClick={() => setValue({})}>
            Clear form
          </button>
        </Form>
      );
    };
    render(<Editor />);
    const input = screen.getByRole('textbox');
    open(input);
    fireEvent.change(input, { target: { value: '2024-02-29' } });
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.keyDown(input, { key: 'Enter' });
    advance();
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith({ day: '2024-02-29' });
    expect(input).toHaveValue('2024-02-29');
    fireEvent.click(screen.getByText('Clear form'));
    advance();
    expect(input).toHaveValue('');
    open(input);
    expect(input).toHaveValue('');
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  test('dismissing a pending selection restores the saved value, confirmation commits it once', () => {
    const onChange = jest.fn();
    const onCollapse = jest.fn();
    render(
      <DatePicker
        defaultValue='2024-05-15'
        needConfirm
        onChange={onChange}
        onCollapse={onCollapse}
      />,
    );
    const input = screen.getByRole('textbox');
    open(input);
    fireEvent.click(screen.getByText('16'));
    expect(input).toHaveValue('2024-05-16');
    expect(onChange).not.toHaveBeenCalled();
    dismiss(input);
    expect(onCollapse).toHaveBeenLastCalledWith(false);
    expect(input).toHaveValue('2024-05-15');
    expect(onChange).not.toHaveBeenCalled();

    open(input);
    expect(input).toHaveValue('2024-05-15');
    fireEvent.click(screen.getByText('17'));
    fireEvent.click(screen.getByRole('button'));
    advance();
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][0]).toBe('2024-05-17');
    expect(input).toHaveValue('2024-05-17');
  });

  test.each([
    ['2024-05-09', '2024-05-15', []],
    ['2024-05-10', '2024-05-10', ['2024-05-10']],
    ['2024-05-18', '2024-05-15', []],
    ['2024-05-20', '2024-05-20', ['2024-05-20']],
    ['2024-05-21', '2024-05-15', []],
  ] as const)(
    'typing %s respects disabled days and inclusive bounds',
    (date, displayed, changes) => {
      const onChange = jest.fn();
      render(
        <DatePicker
          defaultValue='2024-05-15'
          min={new Date(2024, 4, 10)}
          max={new Date(2024, 4, 20)}
          disabled={(day) => day.getDate() === 18}
          inputable
          onChange={onChange}
        />,
      );
      const input = screen.getByRole('textbox');
      open(input);
      fireEvent.change(input, { target: { value: date } });
      dismiss(input);
      expect(onChange.mock.calls.map(([value]) => value)).toEqual(changes);
      expect(input).toHaveValue(displayed);
    },
  );

  test.each([
    ['2024-05-09', '2024-05-11', []],
    ['2024-05-12', '2024-05-12', [['2024-05-10', '2024-05-12']]],
    ['2024-05-13', '2024-05-11', []],
  ] as const)(
    'typing end date %s checks order and a two-day range limit',
    (date, displayed, changes) => {
      const onChange = jest.fn();
      render(
        <DatePicker
          range={172800}
          defaultValue={['2024-05-10', '2024-05-11']}
          inputable
          onChange={onChange}
        />,
      );
      const [start, end] = screen.getAllByRole('textbox');
      open(end);
      fireEvent.change(end, { target: { value: date } });
      dismiss(end);
      expect(start).toHaveValue('2024-05-10');
      expect(onChange.mock.calls.map(([value]) => value)).toEqual(changes);
      expect(end).toHaveValue(displayed);
    },
  );

  test('moving focus between range inputs defers submission until focus leaves both', () => {
    const onChange = jest.fn();
    render(
      <DatePicker
        range
        inputable
        defaultValue={['2024-05-10', '2024-05-11']}
        onChange={onChange}
      />,
    );
    const [start, end] = screen.getAllByRole('textbox');
    open(start);
    fireEvent.change(start, { target: { value: '2024-05-09' } });
    fireEvent.blur(start, { relatedTarget: end });
    fireEvent.focus(end);
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.change(end, { target: { value: '2024-05-14' } });
    dismiss(end);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][0]).toEqual(['2024-05-09', '2024-05-14']);
  });

  test.each([
    { disabled: [true, false], expected: ['2024-05-10', ''] },
    { disabled: [false, true], expected: ['', '2024-05-11'] },
  ])('clearing a range preserves the locked endpoint ($disabled)', ({ disabled, expected }) => {
    const onChange = jest.fn();
    const { container } = render(
      <DatePicker
        range
        allowSingle
        inputable
        disabled={disabled}
        defaultValue={['2024-05-10', '2024-05-11']}
        onChange={onChange}
      />,
    );
    const inputs = screen.getAllByRole('textbox');
    fireEvent.click(container.querySelector('.soui-datePicker-clear')!);
    expect(onChange.mock.calls[0][0]).toEqual(expected);
    expect(inputs[0]).toHaveValue(expected[0]);
    expect(inputs[1]).toHaveValue(expected[1]);
  });

  test('clearing an entire range can remove the value instead of returning a pair', () => {
    const onChange = jest.fn();
    const { container } = render(
      <DatePicker
        range
        clearToUndefined
        defaultValue={['2024-05-10', '2024-05-11']}
        onChange={onChange}
      />,
    );
    fireEvent.click(container.querySelector('.soui-datePicker-clear')!);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][0]).toBeUndefined();
    const [start, end] = screen.getAllByRole('textbox');
    expect(start).toHaveValue('');
    expect(end).toHaveValue('');
    open(start);
    expect(start).toHaveValue('');
    expect(end).toHaveValue('');
  });

  test('an immediate quick selection reports the chosen preset', () => {
    const onChange = jest.fn();
    const onPickerChange = jest.fn();
    const preset = { name: 'Leap day', value: () => '2024-02-29', immediate: true };
    render(
      <DatePicker
        inputable
        defaultValue='2024-01-01'
        quickSelect={[preset]}
        onChange={onChange}
        onPickerChange={onPickerChange}
      />,
    );
    const input = screen.getByRole('textbox');
    open(input);
    fireEvent.click(screen.getByText('Leap day'));
    advance();
    expect(input).toHaveValue('2024-02-29');
    expect(onPickerChange).toHaveBeenCalledWith('2024-02-29', preset, 'quick');
    expect(onChange.mock.calls[0][0]).toBe('2024-02-29');
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});

describe('DatePicker calendar boundaries', () => {
  test('changing a fixed time zone changes the displayed date without rewriting the timestamp', () => {
    const onChange = jest.fn();
    const view = (timeZone: string) => (
      <DatePicker
        type='datetime'
        timeZone={timeZone}
        format='X'
        formatResult='YYYY-MM-DD HH:mm:ss'
        value='1709164800'
        onChange={onChange}
      />
    );
    const { rerender } = render(view('+13'));
    const input = screen.getByRole('textbox');
    expect(input).toHaveValue('2024-02-29 13:00:00');
    rerender(view('-12'));
    expect(input).toHaveValue('2024-02-28 12:00:00');
    expect(onChange).not.toHaveBeenCalled();
  });

  test('Monday-based week numbers agree across the year boundary in the input and calendar', () => {
    const onChange = jest.fn();
    render(
      <DatePicker
        type='week'
        startOfWeek={1}
        weekShort={null}
        defaultValue={new Date(2021, 0, 1, 12)}
        onChange={onChange}
      />,
    );
    const input = screen.getByRole('textbox');
    expect(input).toHaveValue('2020-53');
    expect(onChange).not.toHaveBeenCalled();
    open(input);
    const row = screen.getByText('53').closest('tr')!;
    expect(within(row).getByText('31')).toBeInTheDocument();
    expect(within(row).getByText('1')).toBeInTheDocument();
    fireEvent.click(row.nextElementSibling!.querySelector('th')!);
    advance();
    expect(input).toHaveValue('2021-01');
    expect(onChange.mock.calls[0][0]).toBe('2021-01');
  });

  test('a custom display function is not called for the missing half of a controlled range', () => {
    const formatResult = jest.fn((date?: Date) => 'Day ' + date!.getDate());
    const onChange = jest.fn();
    const view = (value: string[]) => (
      <DatePicker range allowSingle value={value} formatResult={formatResult} onChange={onChange} />
    );
    const { rerender } = render(view(['2024-05-10', '']));
    const [start, end] = screen.getAllByRole('textbox');
    expect(start).toHaveValue('Day 10');
    expect(end).toHaveValue('');
    rerender(view(['', '2024-05-28']));
    expect(start).toHaveValue('');
    expect(end).toHaveValue('Day 28');
    rerender(view(['', '']));
    expect(end).toHaveValue('');
    expect(formatResult).not.toHaveBeenCalledWith(undefined);
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe('DatePicker panels', () => {
  test.each([
    { type: 'year', initial: '2024', cell: '2025', expected: '2025' },
    { type: 'quarter', initial: '2024-Q2', cell: 'Q3', expected: '2024-Q3' },
    { type: 'month', initial: '2024-05', cell: '6', expected: '2024-06' },
  ] as const)(
    '$type hover is temporary and the selected value waits for confirmation',
    ({ type, initial, cell, expected }) => {
      const onChange = jest.fn();
      render(<DatePicker type={type} defaultValue={initial} needConfirm onChange={onChange} />);
      const input = screen.getByRole('textbox');
      open(input);
      const choice = screen.getByRole('cell', { name: cell });
      fireEvent.mouseEnter(choice);
      expect(input).toHaveValue(expected);
      fireEvent.mouseLeave(choice);
      expect(input).toHaveValue(initial);
      fireEvent.click(choice);
      expect(input).toHaveValue(expected);
      expect(onChange).not.toHaveBeenCalled();
      fireEvent.click(screen.getByRole('button'));
      advance();
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange.mock.calls[0][0]).toBe(expected);
    },
  );

  test('each end of a range uses its own disabled days and previews the hovered date', () => {
    const onChange = jest.fn();
    render(
      <DatePicker
        range
        needConfirm
        defaultValue={['2024-05-10', '2024-05-20']}
        disabled={[(date) => date.getDate() === 11, (date) => date.getDate() === 19]}
        onChange={onChange}
        renderDate={({ date, isCurrentMonth, position }) =>
          isCurrentMonth ? (
            <span>
              {position} {date.getDate()}
            </span>
          ) : null
        }
      />,
    );
    const [start, end] = screen.getAllByRole('textbox');
    open(start);
    fireEvent.click(screen.getByText('start 11'));
    fireEvent.click(screen.getByText('end 19'));
    expect(start).toHaveValue('2024-05-10');
    expect(end).toHaveValue('2024-05-20');
    const day = screen.getByText('end 18');
    fireEvent.mouseEnter(day);
    expect(end).toHaveValue('2024-05-18');
    fireEvent.mouseLeave(day);
    expect(end).toHaveValue('2024-05-20');
    fireEvent.click(day);
    fireEvent.click(screen.getByText('start 12'));
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button'));
    advance();
    expect(onChange.mock.calls[0][0]).toEqual(['2024-05-12', '2024-05-18']);
  });

  test('a locked end limits the selectable start to the requested number of seconds', () => {
    const onChange = jest.fn();
    render(
      <DatePicker
        range={172800}
        disabled={[false, true]}
        defaultValue={['2024-05-14', '2024-05-15']}
        onChange={onChange}
        needConfirm
      />,
    );
    const [start, end] = screen.getAllByRole('textbox');
    open(start);
    const left = within(screen.getAllByRole('table')[0]);
    fireEvent.click(left.getByText('12'));
    expect(start).toHaveValue('2024-05-14');
    fireEvent.click(left.getByText('16'));
    expect(start).toHaveValue('2024-05-14');
    fireEvent.click(left.getByText('13'));
    expect(start).toHaveValue('2024-05-13');
    expect(end).toHaveValue('2024-05-15');
    fireEvent.click(screen.getByRole('button'));
    advance();
    expect(onChange.mock.calls[0][0]).toEqual(['2024-05-13', '2024-05-15']);
  });

  test('switching between noon and midnight preserves minutes and confirms the new period', () => {
    const onChange = jest.fn();
    render(
      <DatePicker
        type='time'
        format='hh:mm A'
        defaultValue='12:15 PM'
        minuteStep={15}
        needConfirm
        showSelNow
        onChange={onChange}
      />,
    );
    const input = screen.getByRole('textbox');
    open(input);
    fireEvent.click(screen.getByText('AM'));
    expect(input).toHaveValue('12:15 AM');
    fireEvent.click(screen.getByText('PM'));
    fireEvent.click(screen.getByText('03'));
    expect(input).toHaveValue('03:15 PM');
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button'));
    advance();
    expect(onChange.mock.calls[0][0]).toBe('03:15 PM');
  });

  test('the current-time shortcut observes disabled times and rounds no seconds away', () => {
    const onChange = jest.fn();
    const view = (disabledTime?: string) => (
      <DatePicker
        type='time'
        showSelNow
        defaultValue='10:00:00'
        disabledTime={disabledTime}
        onChange={onChange}
      />
    );
    const { rerender } = render(view('13:30:45'));
    const input = screen.getByRole('textbox');
    open(input);
    fireEvent.click(screen.getByText('Current'));
    expect(input).toHaveValue('10:00:00');
    rerender(view());
    fireEvent.click(screen.getByText('Current'));
    expect(input).toHaveValue('13:30:45');
    dismiss(input);
    expect(onChange.mock.calls[0][0]).toBe('13:30:45');
  });

  test('scrolling a stepped minute list selects only the final settled position', () => {
    const onPickerChange = jest.fn();
    const { container } = render(
      <DatePicker
        type='time'
        format='HH:mm'
        minuteStep={15}
        defaultValue='10:00'
        onPickerChange={onPickerChange}
      />,
    );
    const input = screen.getByRole('textbox');
    open(input);
    const minutes = container.querySelectorAll<HTMLElement>('.soui-datePicker-time-list')[1];
    Object.defineProperty(minutes.firstElementChild!, 'clientHeight', { value: 24 });
    // The browser sends a scroll event for the initial programmatic alignment.
    fireEvent.scroll(minutes);
    fireEvent.scroll(minutes, { target: { scrollTop: 24 } });
    advance(25);
    fireEvent.scroll(minutes, { target: { scrollTop: 47 } });
    advance(25);
    expect(input).toHaveValue('10:00');
    expect(onPickerChange).not.toHaveBeenCalled();
    advance(25);
    expect(input).toHaveValue('10:30');
    expect(onPickerChange).toHaveBeenCalledTimes(1);
    expect(onPickerChange).toHaveBeenCalledWith('10:30', undefined, 'time');
  });
});

describe('DatePicker week and range limits', () => {
  test.each(['2021-01-03', '2021-01-18'])(
    'a typed date outside the allowed weeks is discarded (%s)',
    (date) => {
      const onChange = jest.fn();
      render(
        <DatePicker
          type='week'
          format='YYYY-MM-DD'
          weekShort={null}
          startOfWeek={1}
          inputable
          min={new Date(2021, 0, 6)}
          max={new Date(2021, 0, 13)}
          defaultValue='2021-01-11'
          onChange={onChange}
        />,
      );
      const input = screen.getByRole('textbox');
      open(input);
      fireEvent.change(input, { target: { value: date } });
      dismiss(input);
      expect(onChange).not.toHaveBeenCalled();
      expect(input).toHaveValue('2021-01-11');
    },
  );

  test('a week range highlights the Monday through Sunday boundaries of both selected weeks', () => {
    render(
      <DatePicker
        type='week'
        format='YYYY-MM-DD'
        range
        startOfWeek={1}
        defaultValue={['2024-01-02', '2024-01-11']}
        renderDate={({ date, isInRange, isCurrentMonth, position }) =>
          position === 'start' && isCurrentMonth ? (
            <span>
              {date.getDate()} {isInRange || 'outside'}
            </span>
          ) : null
        }
      />,
    );
    open(screen.getAllByRole('textbox')[0]);
    expect(screen.getByText('1 start')).toBeInTheDocument();
    expect(screen.getByText('7 in')).toBeInTheDocument();
    expect(screen.getByText('14 end')).toBeInTheDocument();
    expect(screen.getByText('15 outside')).toBeInTheDocument();
  });

  test('switching the end panel from year to month and day keeps the start date intact', () => {
    const onChange = jest.fn();
    render(
      <DatePicker
        range
        needConfirm
        defaultValue={['2024-05-10', '2024-05-20']}
        onChange={onChange}
      />,
    );
    const [start, end] = screen.getAllByRole('textbox');
    open(end);
    fireEvent.click(screen.getAllByText('2024')[1]);
    fireEvent.click(screen.getByRole('cell', { name: '2025' }));
    fireEvent.click(within(screen.getAllByRole('table')[1]).getByText('6'));
    fireEvent.click(within(screen.getAllByRole('table')[1]).getByText('16'));
    expect(start).toHaveValue('2024-05-10');
    expect(end).toHaveValue('2025-06-16');
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button'));
    advance();
    expect(onChange.mock.calls[0][0]).toEqual(['2024-05-10', '2025-06-16']);
  });

  test('clearing an open range is provisional and preserves the locked end after confirmation', () => {
    const onChange = jest.fn();
    const { container } = render(
      <DatePicker
        range
        disabled={[false, true]}
        needConfirm
        allowSingle
        defaultValue={['2024-05-10', '2024-05-20']}
        onChange={onChange}
      />,
    );
    const [start, end] = screen.getAllByRole('textbox');
    open(start);
    fireEvent.click(container.querySelector('.soui-datePicker-clear')!);
    expect(start).toHaveValue('');
    expect(end).toHaveValue('2024-05-20');
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button'));
    advance();
    expect(onChange.mock.calls[0][0]).toEqual(['', '2024-05-20']);
  });
});
