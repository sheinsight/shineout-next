import { dateUtil } from '../index';

describe('DatePicker calendar arithmetic', () => {
  test('a leap day in UTC+08 starts on the previous UTC date, with calendar arithmetic preserving time', () => {
    const options = { timeZone: '+08' };
    const date = new Date('2024-02-28T16:30:00.000Z');
    expect(dateUtil.clearHMS(date, options).toISOString()).toBe('2024-02-28T16:00:00.000Z');
    expect(dateUtil.addDays(date, 1, options).toISOString()).toBe('2024-02-29T16:30:00.000Z');
    expect(dateUtil.addYears(date, 1, options).toISOString()).toBe('2025-02-27T16:30:00.000Z');
    expect(dateUtil.addMonths(new Date('2024-01-31T11:00:00Z'), 1, options).toISOString()).toBe(
      '2024-02-29T11:00:00.000Z',
    );
    expect(date.toISOString()).toBe('2024-02-28T16:30:00.000Z');
  });

  test('fixed offsets do not shift Unix timestamps during parsing or formatting', () => {
    const options = { timeZone: '-12' };
    expect(dateUtil.parse('1709164800', 'X', options).toISOString()).toBe(
      '2024-02-29T00:00:00.000Z',
    );
    const date = dateUtil.parse('2024-02-28 12:00:00', 'YYYY-MM-DD HH:mm:ss', options);
    expect(date.toISOString()).toBe('2024-02-29T00:00:00.000Z');
    expect(dateUtil.format(date, 'x', options)).toBe('1709164800000');
    expect(dateUtil.format(date, 'X', options)).toBe('1709164800');
  });

  test('an unsupported offset warns and falls back to the local date', () => {
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const date = new Date(2024, 0, 1, 0, 15);
      expect(dateUtil.format(date, 'YYYY-MM-DD HH:mm', { timeZone: '+14' })).toBe(
        '2024-01-01 00:15',
      );
      expect(error).toHaveBeenCalledWith(
        expect.objectContaining({ message: '[shineout] timeZone is not supported: +14' }),
      );
    } finally {
      error.mockRestore();
    }
  });

  test('ISO week 53 spans New Year and ends at the configured start of the next week', () => {
    const monday = { weekStartsOn: 1 };
    const week = dateUtil.parse('2020-53', 'GGGG-WW', monday);
    const friday = new Date(2021, 0, 1);
    const sunday = new Date(2021, 0, 3);
    const next = new Date(2021, 0, 4);
    expect(dateUtil.isSameWeek(week, friday, monday)).toBe(true);
    expect(dateUtil.compareWeek(sunday, friday, 0, monday)).toBe(0);
    expect(dateUtil.compareWeek(next, friday, 0, monday)).toBe(1);
    expect(dateUtil.compareWeek(next, friday, 1, monday)).toBe(0);
    expect(dateUtil.compareWeek(sunday, friday, 0, { weekStartsOn: 0 })).toBe(1);
    expect(dateUtil.getDateInfo(next, 'week', monday)).toBe(1);
    expect(dateUtil.format(sunday, 'GGGG-WW', monday)).toBe('2020-53');
  });

  test('the six-week calendar includes adjacent months and preserves the time of day', () => {
    const monday = dateUtil.getDaysOfMonth(new Date(2024, 1, 15, 12, 45), { weekStartsOn: 1 });
    expect(monday).toHaveLength(42);
    expect(monday[0]).toEqual(new Date(2024, 0, 29, 12, 45));
    expect(monday[31]).toEqual(new Date(2024, 1, 29, 12, 45));
    expect(monday[41]).toEqual(new Date(2024, 2, 10, 12, 45));
  });

  test('a time-only string uses today, and an existing selection takes priority over a default time', () => {
    jest.useFakeTimers();
    try {
      jest.setSystemTime(new Date(2024, 1, 29, 12));
      expect(dateUtil.toDate('09:15:30', { timeZone: '+08' }).toISOString()).toBe(
        '2024-02-29T01:15:30.000Z',
      );
      const day = new Date(2024, 3, 9);
      const existing = new Date(2024, 3, 8, 18, 45);
      const fallback = new Date(2024, 3, 1, 9, 15);
      const format = 'YYYY-MM-DD HH:mm';
      expect(dateUtil.formatDateWithDefaultTime(day, existing, fallback, format, {})).toEqual(
        new Date(2024, 3, 9, 18, 45),
      );
      expect(dateUtil.formatDateWithDefaultTime(day, undefined, fallback, format, {})).toBe(
        '2024-04-09 09:15',
      );
      expect(dateUtil.formatDateWithDefaultTime(day, undefined, undefined, format, {})).toEqual(
        day,
      );
      expect(day).toEqual(new Date(2024, 3, 9));
    } finally {
      jest.useRealTimers();
    }
  });

  test('strict typing checks reject non-leap days and incomplete times until blur', () => {
    expect(dateUtil.isValidString('2023-02-29', 'YYYY-MM-DD')).toBe(false);
    expect(dateUtil.isValidString('2024-02-29', 'YYYY-MM-DD')).toBe(true);
    expect(dateUtil.isValidString('2024-02-29 13:20', 'YYYY-MM-DD HH:mm:ss')).toBe(false);
    expect(dateUtil.isValidString('2024-02-29 13:20', 'YYYY-MM-DD HH:mm:ss', true)).toBe(true);
    expect(dateUtil.isValidString('invalid', 'YYYY-MM-DD HH:mm:ss', true)).toBe(false);
  });
});
