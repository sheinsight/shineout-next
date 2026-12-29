import Rule from '../rule/rule';
import type { RuleTypeEnum } from '../rule/rule.type';
import { validate, FormError, wrapFormError } from '../validate';

describe('field validation', () => {
  const rules = Rule({ required: { message: 'Missing {title}' } });

  it('checks required fields before running async rules and accepts meaningful falsy values', async () => {
    const next = jest.fn(async () => {});
    for (const value of [null, undefined, '', []]) {
      await expect(
        validate<unknown>(value, {}, [rules.required, next], { title: 'code' }),
      ).rejects.toMatchObject({
        name: 'FormError',
        message: 'Missing code',
        props: { title: 'code' },
      });
    }
    expect(next).not.toHaveBeenCalled();
    for (const value of [0, false]) {
      await expect(validate<unknown>(value, {}, [rules.required, next], {})).resolves.toBe(true);
    }
    expect(next).toHaveBeenCalledTimes(2);
    await expect(validate('', {}, [{ required: false }], {})).resolves.toBe(true);
  });

  it('distinguishes numeric limits from string and selection lengths', async () => {
    const bounds = [rules.min(2, 'too small'), rules.max(4, 'too large')];
    for (const value of ['2', 4, 3.5, '']) {
      await expect(validate(value, {}, bounds, { type: 'number' })).resolves.toBe(true);
    }
    for (const value of [1, 'invalid']) {
      await expect(validate(value, {}, bounds, { type: 'integer' })).rejects.toThrow('too small');
    }
    await expect(validate(10, {}, bounds, { type: 'number' })).rejects.toThrow('too large');
    await expect(validate(10, {}, bounds, {})).resolves.toBe(true);
    await expect(validate('abcde', {}, bounds, {})).rejects.toThrow('too large');
    await expect(validate([], {}, bounds, { type: 'array' })).rejects.toThrow('too small');
    await expect(validate([], {}, [rules.max(2)], { type: 'array' })).resolves.toBe(true);
    await expect(validate(['a', 'b'], {}, bounds, { type: 'array' })).resolves.toBe(true);
  });

  const formats: [RuleTypeEnum, string, string][] = [
    ['email', 'reader+1@example.org', 'reader@'],
    ['integer', '-12', '1.5'],
    ['number', '4.5e-3', '1.2.3'],
    ['url', 'https://example.org/a?x=2', 'not a url'],
    ['hex', '#A0b123', '#00g000'],
    ['rgb', 'rgb(0, 255, 100)', 'rgb(256, 0, 0)'],
    ['json', '{"list":[true,null,1]}', '{"list":[1,]}'],
  ];
  it.each(formats)(
    'accepts valid and optional values for %s while rejecting malformed ones',
    async (type, valid, bad) => {
      const check = [{ type, message: 'Invalid {title}' }];
      const props = { title: 'input' };
      await expect(validate(valid, {}, check, props)).resolves.toBe(true);
      await expect(validate(undefined, {}, check, props)).resolves.toBe(true);
      await expect(validate(bad, {}, check, props)).rejects.toThrow('Invalid input');
    },
  );

  it('reuses stateful expressions and reports the field in a custom message', async () => {
    const pattern = rules.regExp(/^A[0-9]+$/g, (props) => 'Invalid ' + props.title);
    const props = { title: 'item' };
    await expect(validate('A1', {}, [pattern], props)).resolves.toBe(true);
    await expect(validate('A2', {}, [pattern], props)).resolves.toBe(true);
    await expect(validate('B1', {}, [pattern], props)).rejects.toThrow('Invalid item');
    await expect(validate('code', {}, [rules.regExp('^code$')], {})).resolves.toBe(true);
  });

  it('passes custom parameters and awaits rejection before advancing the chain', async () => {
    let reject!: (reason: Error) => void;
    const pending = new Promise<void>((_, fail) => {
      reject = fail;
    });
    const lookup = jest.fn(() => pending);
    const after = jest.fn(async () => {});
    const custom = Rule({ lookup });
    const result = validate('red', { category: 'color' }, [custom.lookup('palette'), after], {
      title: 'Shade',
      hidden: true,
      onChange: jest.fn(),
    });
    expect(lookup).toHaveBeenCalledWith(
      'red',
      { category: 'color' },
      expect.any(Function),
      expect.objectContaining({ args: 'palette', title: 'Shade' }),
    );
    expect(after).not.toHaveBeenCalled();
    reject(new Error('Unavailable'));
    await expect(result).rejects.toMatchObject({
      name: 'FormError',
      message: 'Unavailable',
      props: { title: 'Shade' },
    });
    expect(after).not.toHaveBeenCalled();
  });

  it('keeps prior field errors intact when normalizing arrays of failures', () => {
    const known = new FormError('Required', { name: 'first' });
    const errors = wrapFormError([known, new Error('Conflict')]);
    expect(errors[0]).toBe(known);
    expect(errors[1]).toBeInstanceOf(FormError);
    expect(errors[1].message).toBe('Conflict');
  });
});
