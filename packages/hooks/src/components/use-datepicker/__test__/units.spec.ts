import { dateUtil } from '@sheinx/hooks';

describe('DatePicker calendar units', () => {
  const options = { timeZone: '+08' };

  test('adds calendar units in the displayed zone without mutating the input', () => {
    const date = new Date('2024-01-30T17:02:03.004Z');
    expect(dateUtil.addMonths(date, 1, options).toISOString()).toBe('2024-02-28T17:02:03.004Z');
    expect(dateUtil.addDays(date, -1, options).toISOString()).toBe('2024-01-29T17:02:03.004Z');
    expect(dateUtil.addSeconds(date, 60, options).toISOString()).toBe('2024-01-30T17:03:03.004Z');
    const leap = new Date('2024-02-28T17:02:03.004Z');
    expect(dateUtil.addYears(leap, 1, options).toISOString()).toBe('2025-02-27T17:02:03.004Z');
    expect(date.toISOString()).toBe('2024-01-30T17:02:03.004Z');
  });

  test('compares the start of each period before shifting the right side', () => {
    const next = new Date('2024-12-31T16:00:00Z');
    const prev = new Date('2024-12-31T15:59:59Z');
    expect(dateUtil.compareDay(next, prev, 1, options)).toBe(0);
    expect(dateUtil.compareMonth(next, prev, 1, options)).toBe(0);
    expect(dateUtil.compareQuarter(next, prev, 1, options)).toBe(0);
    expect(dateUtil.compareYear(next, prev, 1, options)).toBe(0);
    expect(dateUtil.compareDay(next, prev, 0, options)).toBe(1);
    expect(dateUtil.compareMonth(next, prev, 2, options)).toBe(-1);
    expect(dateUtil.compareQuarter(prev, next, 0, options)).toBe(-1);
    expect(dateUtil.compareYear(next, prev, 0, options)).toBe(1);
    expect(dateUtil.compareYear(next, prev, 0, { timeZone: '+00' })).toBe(0);
  });

  test.each([
    ['2024-02-29T04:00:00Z', 1, 1, 0, -1],
    ['2024-03-05T04:00:00Z', 1, 0, 0, -1],
  ] as const)(
    'distinguishes day, month, quarter and year offsets from %s',
    (iso, day, month, quarter, year) => {
      const left = new Date('2024-04-01T04:00:00Z');
      const right = new Date(iso);
      expect(dateUtil.compareDay(left, right, 1, options)).toBe(day);
      expect(dateUtil.compareMonth(left, right, 1, options)).toBe(month);
      expect(dateUtil.compareQuarter(left, right, 1, options)).toBe(quarter);
      expect(dateUtil.compareYear(left, right, 1, options)).toBe(year);
    },
  );

  test('keeps the existing missing endpoint results for JavaScript callers', () => {
    const date = new Date('2024-02-29T04:00:00Z');
    const missing = undefined as unknown as Date;
    expect(dateUtil.compareDay(missing, date, 0, options)).toBeNaN();
    expect(dateUtil.compareMonth(date, missing, 0, options)).toBe(0);
    expect(dateUtil.compareQuarter(missing, date, 0, options)).toBe(0);
    expect(dateUtil.compareYear(date, missing, 0, options)).toBe(0);
  });

  test('changes weeks at the configured weekday and retains the week year', () => {
    const sunday = new Date('2021-01-03T03:00:00Z');
    const monday = new Date('2021-01-04T03:00:00Z');
    const iso = { ...options, weekStartsOn: 1 };
    expect(dateUtil.compareWeek(monday, sunday, 0, options)).toBe(0);
    expect(dateUtil.compareWeek(monday, sunday, 0, iso)).toBe(1);
    expect(dateUtil.compareWeek(monday, sunday, 1, iso)).toBe(0);
    expect(dateUtil.format(sunday, 'gggg-ww', iso)).toBe('2020-53');
    expect(dateUtil.format(monday, 'gggg-ww', iso)).toBe('2021-01');
  });
});
