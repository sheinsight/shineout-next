import { utils } from 'shineout';

describe('standalone and form utility contracts', () => {
  it('accepts JSON text and existing objects without coercing other values', () => {
    expect(utils.isJson('{"name":"line\\n\\u4e2d","values":[true,null,-1.2e+3]}')).toBe(true);
    expect(utils.isJson('"a\\"b"')).toBe(true);
    expect(utils.isJson(' \t\r\n true  ')).toBe(true);
    expect(utils.isJson(' [-0, 1.2E+7]')).toBe(true);
    expect(utils.isJson('  -2.5e-10')).toBe(true);
    expect(utils.isJson('false')).toBe(true);
    expect(utils.isJson('0')).toBe(true);
    expect(utils.isJson('null')).toBe(true);
    expect(utils.isJson(null)).toBe(true);
    const cycle: Record<string, unknown> = {};
    cycle.self = cycle;
    expect(utils.isJson(cycle)).toBe(true);
    for (const invalid of [
      0,
      false,
      undefined,
      '',
      ' ',
      '01',
      '\u00a0true',
      'no',
      'text',
      '+2',
      'false!',
      '{"n":1,}',
      '[1,]',
      '"\\z"',
    ]) {
      expect(utils.isJson(invalid)).toBe(false);
    }
  });

  it('retains optional form values and reports invalid JSON with the field label', async () => {
    const rules = [{ type: 'json' as const, message: 'Invalid {title}' }];
    const options = { title: 'record' };
    await expect(utils.validate('', {}, rules, options)).resolves.toBe(true);
    await expect(utils.validate('{"id":1}', {}, rules, options)).resolves.toBe(true);
    await expect(utils.validate('{"id":}', {}, rules, options)).rejects.toMatchObject({
      name: 'FormError',
      message: 'Invalid record',
    });
  });

  it('keeps the return type of empty hashes and the signed UTF-16 result', () => {
    expect(utils.hash('')).toBe(0);
    expect(utils.hash(false)).toBe(0);
    expect(utils.hash(42)).toBe('1a6');
    expect(utils.hash(null)).toBe('20pzb');
    expect(utils.hash('\0')).toBe('0');
    expect(utils.hash('🌿中文')).toBe('s6x6t9');
    expect(utils.hash({ name: 'sample' })).toBe('-gczd1f');
    const cycle: Record<string, unknown> = {};
    cycle.self = cycle;
    expect(() => utils.hash(cycle)).toThrow(TypeError);
  });

  it('copies only a formatter result that is the original data object', () => {
    const obj = { name: 'row', child: { id: 7 } };
    const formatter = jest.fn((value: typeof obj) => value);
    const copy = utils.string.substitute(formatter, obj);
    expect(formatter).toHaveBeenCalledTimes(1);
    expect(copy).toEqual(obj);
    expect(copy).not.toBe(obj);
    expect(copy.child).toBe(obj.child);
    expect(utils.string.substitute(() => obj.child, obj)).toBe(obj.child);
    expect(
      utils.string.substitute('\\{name}/{n}/{ok}/{empty}/{missing}', {
        n: 0,
        ok: false,
        empty: null,
      }),
    ).toBe('{name}/0/false//');
  });

  it('keeps escaped paths, query values and fragments when removing an HTTP protocol', () => {
    const { removeProtocol } = utils.string;
    expect(removeProtocol('https://example.org/a%20b?q=%2F#row')).toBe(
      '//example.org/a%20b?q=%2F#row',
    );
    expect(removeProtocol('http://EXAMPLE.org:80/a/../b?q=%20&v=%2F#ok')).toBe(
      '//example.org/b?q=%20&v=%2F#ok',
    );
    expect(removeProtocol('http://')).toBe('http://');
    expect(removeProtocol('/row/7')).toBe('/row/7');
  });

  it('uses the last arguments and cancels only the requested timer', () => {
    jest.useFakeTimers();
    try {
      const fn = jest.fn();
      expect(utils.func.throttle(fn)[0]).toBe(fn);
      expect(utils.func.throttle(fn, 0)[0]).toBe(fn);
      const [first, stop] = utils.func.throttle(fn, 20);
      const [other] = utils.func.throttle(fn, 20);
      first('old');
      other('second');
      jest.advanceTimersByTime(15);
      first('new', 2);
      jest.advanceTimersByTime(4);
      expect(fn).not.toHaveBeenCalled();
      jest.advanceTimersByTime(1);
      expect(fn.mock.calls).toEqual([['second']]);
      jest.advanceTimersByTime(14);
      expect(fn.mock.calls).toEqual([['second']]);
      jest.advanceTimersByTime(1);
      expect(fn.mock.calls).toEqual([['second'], ['new', 2]]);
      first('cancelled');
      stop();
      stop();
      other('last');
      jest.advanceTimersByTime(20);
      expect(fn.mock.calls).toEqual([['second'], ['new', 2], ['last']]);
    } finally {
      jest.useRealTimers();
    }
  });
});
