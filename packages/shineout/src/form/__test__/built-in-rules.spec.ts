import { utils } from 'shineout';

describe('built-in form checks', () => {
  it('checks presence before size or format and keeps meaningful falsy values', async () => {
    const rule = { required: true, regExp: /never/, min: 9, message: 'Missing {title}' };
    for (const input of [false, 0]) {
      await expect(utils.validate(input, {}, [rule], {})).resolves.toBe(true);
    }
    for (const input of [null, undefined, '', []]) {
      await expect(utils.validate(input, {}, [rule], { title: 'field' })).rejects.toMatchObject({
        message: 'Missing field',
        name: 'FormError',
      });
    }
    await expect(utils.validate('', {}, [{ required: false }], {})).resolves.toBe(true);
  });

  it('compares numeric limits by value and text or array limits by length', async () => {
    const bounds = [{ min: 2, max: 4, message: 'Expected {min} to {max}' }];
    const numeric = { type: 'number' };
    for (const input of ['2', 4, 3.5, '']) {
      await expect(utils.validate(input, {}, bounds, numeric)).resolves.toBe(true);
    }
    for (const input of [0, 4.01, 'bad']) {
      await expect(utils.validate(input, {}, bounds, numeric)).rejects.toThrow('Expected 2 to 4');
    }
    await expect(utils.validate('12', {}, bounds, { type: 'integer' })).rejects.toThrow(
      'Expected 2 to 4',
    );
    for (const input of [10, 'text', [1, 2]]) {
      await expect(utils.validate(input, {}, bounds, {})).resolves.toBe(true);
    }
    for (const input of ['', [], 'words', [1]]) {
      await expect(utils.validate(input, {}, bounds, {})).rejects.toThrow('Expected 2 to 4');
    }
    await expect(utils.validate([], {}, [{ max: 1 }], {})).resolves.toBe(true);
  });

  it('awaits custom rules and leaves the submitted options unchanged', async () => {
    const options = { title: 'code', type: 'integer' };
    const after = jest.fn(async () => {});
    const check = jest.fn(async () => {
      throw new Error('Already taken');
    });
    const result = utils.validate('7', {}, [{ func: check, args: 'id' }, after], options);
    await expect(result).rejects.toMatchObject({ name: 'FormError', message: 'Already taken' });
    await expect(result).rejects.toHaveProperty('props', { title: 'code', type: 'integer' });
    expect(check).toHaveBeenCalledTimes(1);
    expect(check).toHaveBeenCalledWith(
      '7',
      {},
      expect.any(Function),
      expect.objectContaining({ title: 'code', type: 'integer', args: 'id' }),
    );
    expect(after).not.toHaveBeenCalled();
    expect(options).toEqual({ title: 'code', type: 'integer' });
  });

  it('supports rule-level type, built-in type checks, inner validators, function messages, and rejects invalid rules', async () => {
    const inner = Object.assign(() => ({ required: true, message: (po: any) => `${po.title} required` }), {
      isInnerValidator: true as const,
    });
    await expect(utils.validate('', {}, [inner], { title: 'Name' })).rejects.toMatchObject({
      name: 'FormError',
      message: 'Name required',
    });

    const ruleTypeBounds = [{ type: 'number', min: 2, max: 4, message: 'Out of range' }];
    await expect(utils.validate(3, {}, ruleTypeBounds, {})).resolves.toBe(true);
    await expect(utils.validate(1, {}, ruleTypeBounds, {})).rejects.toThrow('Out of range');

    await expect(
      utils.validate('bad-email', {}, [{ type: 'email', message: 'Invalid email' }], {}),
    ).rejects.toMatchObject({
      name: 'FormError',
      message: 'Invalid email',
    });
    await expect(
      utils.validate('user@example.com', {}, [{ type: 'email', message: 'Invalid email' }], {}),
    ).resolves.toBe(true);

    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    try {
      await expect(utils.validate('x', {}, [{} as any], { title: 'code' })).rejects.toMatchObject({
        name: 'FormError',
        message: '[shineout] Rule {} is not valid.',
      });
      expect(errorSpy).toHaveBeenCalledTimes(1);
    } finally {
      errorSpy.mockRestore();
    }
  });
});
