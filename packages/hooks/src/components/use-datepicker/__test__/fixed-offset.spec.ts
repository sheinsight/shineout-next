import { dateUtil } from '@sheinx/hooks';

describe('DatePicker fixed offsets', () => {
  test.each([
    ['+13', '2024-12-31T19:20:13.052Z', [2025, 1, 1, 8, 20, 13, 52]],
    ['-12', '2024-03-01T04:05:06.007Z', [2024, 2, 29, 16, 5, 6, 7]],
    ['+00', '0099-07-05T12:01:02.003Z', [99, 7, 5, 12, 1, 2, 3]],
  ] as const)('displays %s without changing the source instant', (timeZone, iso, fields) => {
    const input = new Date(iso);
    const date = dateUtil.transDateWithZone(input, { timeZone });
    expect([
      date.getFullYear(),
      date.getMonth() + 1,
      date.getDate(),
      date.getHours(),
      date.getMinutes(),
      date.getSeconds(),
      date.getMilliseconds(),
    ]).toEqual(fields);
    expect(input.toISOString()).toBe(iso);
    expect(dateUtil.transDateWithZone(date, { timeZone }, true).toISOString()).toBe(iso);
  });

  test('interprets local fields as an offset clock and preserves milliseconds', () => {
    const input = new Date(2025, 0, 1, 1, 15, 58, 90);
    const result = dateUtil.transDateWithZone(input, { timeZone: '+08' }, true);
    expect(result.toISOString()).toBe('2024-12-31T17:15:58.090Z');
    expect(input.getHours()).toBe(1);
  });

  test('unsupported offsets log an error and leave local fields unchanged', () => {
    const log = jest.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const date = new Date(2024, 1, 29, 11, 30);
      const copy = dateUtil.transDateWithZone(date, { timeZone: '+05:30' });
      expect(copy).not.toBe(date);
      expect(copy.getTime()).toBe(date.getTime());
      expect(log).toHaveBeenCalledWith(
        expect.objectContaining({ message: '[shineout] timeZone is not supported: +05:30' }),
      );
    } finally {
      log.mockRestore();
    }
  });

  test('invalid dates remain invalid in both directions', () => {
    const invalid = new Date(NaN);
    expect(dateUtil.transDateWithZone(invalid, { timeZone: '-04' }).getTime()).toBeNaN();
    expect(dateUtil.transDateWithZone(invalid, { timeZone: '-04' }, true).getTime()).toBeNaN();
  });
});
