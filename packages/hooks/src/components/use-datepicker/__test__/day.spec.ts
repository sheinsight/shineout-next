import { act, renderHook } from '@testing-library/react';
import { useDatePick } from '..';

const current = new Date('2024-06-15T12:00:00Z');
const utc = { timeZone: '+00', weekStartsOn: 0 };

function renderGrid() {
  const hook = renderHook(
    (options) => {
      const { func } = useDatePick({ current, options, onClearInputArr: jest.fn() });
      // The panel consumes the grid during render, before effects run.
      return func.getDays();
    },
    { initialProps: utc },
  );
  hook.rerender({ ...utc });
  return hook;
}

describe('calendar days', () => {
  it('realigns all six rows on the first render after changing the start of the week', () => {
    const { result, rerender } = renderGrid();
    expect(result.current).toHaveLength(42);
    expect(result.current[0].toISOString()).toBe('2024-05-26T00:00:00.000Z');
    rerender({ ...utc, weekStartsOn: 1 });
    expect(result.current[0].toISOString()).toBe('2024-05-27T00:00:00.000Z');
    expect(result.current[41].toISOString()).toBe('2024-07-07T00:00:00.000Z');
    rerender(utc);
    expect(result.current[0].toISOString()).toBe('2024-05-26T00:00:00.000Z');
  });

  it('reuses the grid for equivalent options and updates midnight when only the zone changes', () => {
    const { result, rerender } = renderGrid();
    const days = result.current;
    rerender({ ...utc });
    expect(result.current).toBe(days);
    rerender({ ...utc, timeZone: '+08' });
    expect(result.current[0].toISOString()).toBe('2024-05-25T16:00:00.000Z');
    expect(result.current[41].toISOString()).toBe('2024-07-05T16:00:00.000Z');
    rerender({ ...utc, timeZone: '-04' });
    expect(result.current[0].toISOString()).toBe('2024-05-26T04:00:00.000Z');
  });

  it('notifies the latest controlled handler once and waits for the new current date', () => {
    const first = jest.fn();
    const next = jest.fn();
    const { result, rerender } = renderHook(
      (props) => useDatePick({ ...props, options: utc, onClearInputArr: jest.fn() }),
      { initialProps: { current, onCurrentChange: first } },
    );
    const { handleNextMonth, handlePrevYear } = result.current.func;
    act(() => handleNextMonth());
    expect(first).toHaveBeenCalledTimes(1);
    expect(first).toHaveBeenCalledWith(new Date('2024-07-15T12:00:00Z'), 'month');
    expect(result.current.current).toBe(current);
    rerender({ current: new Date('2024-07-15T12:00:00Z'), onCurrentChange: next });
    expect(result.current.currentMonth).toBe(7);
    act(() => handlePrevYear());
    expect(next).toHaveBeenCalledTimes(1);
    expect(next).toHaveBeenCalledWith(new Date('2023-07-15T12:00:00Z'), 'year');
    expect(first).toHaveBeenCalledTimes(1);
  });

  it('moves the uncontrolled grid across a year boundary and keeps disabled days inert', () => {
    const onCurrentChange = jest.fn();
    const onClearInputArr = jest.fn();
    const { result } = renderHook(() =>
      useDatePick({
        defaultCurrent: new Date('2024-12-18T12:00:00Z'),
        min: new Date('2025-01-01T00:00:00Z'),
        options: utc,
        onCurrentChange,
        onClearInputArr,
      }),
    );
    act(() => result.current.func.handleNextMonth());
    expect(result.current.currentYear).toBe(2025);
    expect(result.current.currentMonth).toBe(1);
    expect(result.current.func.getDays()[0].toISOString()).toBe('2024-12-29T00:00:00.000Z');
    act(() => result.current.func.handleDayClick(new Date('2024-12-31T00:00:00Z')));
    expect(onCurrentChange).toHaveBeenCalledTimes(1);
    expect(onClearInputArr).not.toHaveBeenCalled();
    expect(result.current.current.toISOString()).toBe('2025-01-18T12:00:00.000Z');
  });

  it('replaces stale dates when a controlled value moves to another day in the same month', () => {
    const { result, rerender } = renderHook(
      (date) => useDatePick({ current: date, options: utc, onClearInputArr: jest.fn() }),
      { initialProps: new Date('2024-09-08T12:30:00Z') },
    );
    const previous = result.current.func.getDays();
    // Moving off the Santiago DST boundary must drop the previous grid.
    rerender(new Date('2024-09-02T12:30:00Z'));
    const grid = result.current.func.getDays();
    expect(grid).not.toBe(previous);
    expect(grid[0].toISOString()).toBe('2024-09-01T00:00:00.000Z');
    expect(grid[6].toISOString()).toBe('2024-09-07T00:00:00.000Z');
  });

  it('marks the displayed month and week range in the configured zone', () => {
    const { result } = renderHook(() =>
      useDatePick({
        current: new Date('2024-05-31T22:00:00Z'),
        options: { timeZone: '+08', weekStartsOn: 1 },
        type: 'week',
        rangeDate: [new Date('2024-06-04T00:00:00Z'), new Date('2024-06-11T00:00:00Z')],
        onClearInputArr: jest.fn(),
      }),
    );
    const { func } = result.current;
    expect(func.getDayStr(new Date('2024-05-31T16:00:00Z'))).toBe(1);
    expect(func.isCurrentMonth(new Date('2024-05-31T15:59:59Z'))).toBe(false);
    expect(func.isCurrentMonth(new Date('2024-05-31T16:00:00Z'))).toBe(true);
    expect(func.isCurrentMonth(new Date('2025-05-31T16:00:00Z'))).toBe(false);
    expect(func.isInRange(new Date('2024-06-02T16:00:00Z'))).toBe('start');
    expect(func.isInRange(new Date('2024-06-09T16:00:00Z'))).toBe('in');
    expect(func.isInRange(new Date('2024-06-15T16:00:00Z'))).toBe('end');
    expect(func.isInRange(new Date('2024-06-16T16:00:00Z'))).toBe(false);
  });

  it('identifies today and the displayed month in the selected zone', () => {
    const now = new Date('2024-06-30T17:00:00Z');
    jest.useFakeTimers().setSystemTime(now);
    try {
      const { result, rerender } = renderHook(
        (options) => useDatePick({ current: now, options, onClearInputArr: jest.fn() }),
        { initialProps: utc },
      );
      const july = new Date('2024-07-01T00:00:00Z');
      expect(result.current.currentMonth).toBe(6);
      expect(result.current.func.isToday(july)).toBe(false);
      rerender({ ...utc, timeZone: '+08' });
      expect(result.current.currentMonth).toBe(7);
      expect(result.current.func.isToday(july)).toBe(true);
    } finally {
      jest.useRealTimers();
    }
  });
});
