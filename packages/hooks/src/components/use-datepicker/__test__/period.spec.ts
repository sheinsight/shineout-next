import { act, renderHook } from '@testing-library/react';
import { useMonthPick, useQuarterPick, useYearPick } from '..';

const current = new Date('2024-06-15T12:00:00Z');

describe('calendar periods', () => {
  it('preserves the month grid until the displayed year or time zone changes', () => {
    const { result, rerender } = renderHook(
      (timeZone) => useMonthPick({ current, options: { timeZone } }),
      { initialProps: '+08' },
    );
    const months = result.current.func.getMonths();
    expect(months).toHaveLength(12);
    expect(months[0].toISOString()).toBe('2023-12-31T16:00:00.000Z');
    expect(months[11].toISOString()).toBe('2024-11-30T16:00:00.000Z');
    rerender('+08');
    expect(result.current.func.getMonths()).toBe(months);
    rerender('-04');
    expect(result.current.func.getMonths()[0].toISOString()).toBe('2024-01-01T04:00:00.000Z');
  });

  it('uses current callbacks, moves one year on navigation and respects controlled state', () => {
    const onCurrentChange = jest.fn();
    const { result, rerender } = renderHook(
      (value) => useMonthPick({ current: value, options: { timeZone: '+00' }, onCurrentChange }),
      { initialProps: current },
    );
    const { handleNext, handlePrev } = result.current.func;
    act(() => handleNext());
    expect(onCurrentChange).toHaveBeenCalledTimes(1);
    expect(onCurrentChange).toHaveBeenCalledWith(new Date('2025-06-15T12:00:00Z'), 'year');
    expect(result.current.currentYear).toBe('2024');
    rerender(new Date('2028-06-15T12:00:00Z'));
    act(() => handlePrev());
    expect(onCurrentChange).toHaveBeenLastCalledWith(new Date('2027-06-15T12:00:00Z'), 'year');
  });

  it('renders only the four quarters, applies limits, range and confirmation', () => {
    const onChange = jest.fn();
    const { result } = renderHook(() =>
      useQuarterPick({
        defaultCurrent: current,
        options: { timeZone: '+00' },
        rangeDate: [new Date('2024-04-20T12:00:00Z'), new Date('2024-11-20T12:00:00Z')],
        value: current,
        min: new Date('2024-04-01T00:00:00Z'),
        max: new Date('2024-08-10T12:00:00Z'),
        onChange,
      }),
    );
    const { func } = result.current;
    const grid = func.getQuarters();
    expect(grid.map(func.getQuarterStr)).toEqual([1, 2, 3, 4]);
    expect(grid.map(func.isInRange)).toEqual([false, 'start', 'in', 'end']);
    expect(grid.map(func.isActive)).toEqual([false, true, false, false]);
    expect(grid.map(func.isDisabled)).toEqual([true, false, false, true]);
    act(() => func.handleQuarterClick(grid[0]));
    expect(onChange).not.toHaveBeenCalled();
    act(() => func.handleQuarterClick(grid[2], true));
    expect(onChange).toHaveBeenCalledWith(new Date('2024-07-01T00:00:00Z'), true);
    expect(result.current.current.toISOString()).toBe('2024-07-01T00:00:00.000Z');
  });

  it('shows both adjacent years, handles a one-year range and pages by decade', () => {
    const { result } = renderHook(() =>
      useYearPick({
        defaultCurrent: current,
        options: { timeZone: '+00' },
        rangeDate: [current, current],
        disabled: (date) => date.getUTCFullYear() === 2025,
      }),
    );
    const { func } = result.current;
    const grid = func.getYears();
    expect(grid).toHaveLength(12);
    expect(func.getYearStr(grid[0])).toBe(2019);
    expect(func.getYearStr(grid[11])).toBe(2030);
    expect(func.isInRange(grid[5])).toBe('start-end');
    expect(func.isDisabled(grid[6])).toBe(true);
    act(() => func.handleNext());
    expect(result.current.currentStart).toBe(2030);
    expect(result.current.currentEnd).toBe(2039);
    expect(func.getYearStr(func.getYears()[0])).toBe(2029);
    act(() => func.handlePrev());
    expect(result.current.currentStart).toBe(2020);
  });
});
