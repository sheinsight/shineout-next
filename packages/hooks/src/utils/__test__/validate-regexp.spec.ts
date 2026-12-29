import Rule from '../rule/rule';
import { validate } from '../validate';

describe('regular expression rules', () => {
  it('runs the next validator once after consecutive matching patterns', async () => {
    const next = jest.fn(async () => {});
    const rules = [Rule().regExp(/^A/g), { regExp: '1$', message: 'Invalid suffix' }, next];

    await expect(validate('A1', {}, rules, {})).resolves.toBe(true);
    expect(next).toHaveBeenCalledTimes(1);
    await expect(validate('A1', {}, rules, {})).resolves.toBe(true);
    expect(next).toHaveBeenCalledTimes(2);
    await expect(validate('A2', {}, rules, {})).rejects.toMatchObject({
      name: 'FormError',
      message: 'Invalid suffix',
    });
    expect(next).toHaveBeenCalledTimes(2);
  });

  it('skips optional empty values and stops at a mismatch', async () => {
    const next = jest.fn(async () => {});
    const rules = [{ regExp: /^A/, message: 'Invalid {title}' }, next];
    await expect(validate('', {}, rules, {})).resolves.toBe(true);
    expect(next).toHaveBeenCalledTimes(1);
    await expect(validate('B', {}, rules, { title: 'code' })).rejects.toMatchObject({
      name: 'FormError',
      message: 'Invalid code',
    });
    expect(next).toHaveBeenCalledTimes(1);
  });

  it('waits for the callback of a single pending validator before continuing', async () => {
    const pending: Array<(result: true | Error) => void> = [];
    const after = jest.fn(async () => {});
    const result = validate(
      'A',
      {},
      [
        { regExp: /^A$/ },
        (_value: string, _form: unknown, done: (result: true | Error) => void) => {
          pending.push(done);
        },
        after,
      ],
      {},
    );
    expect(pending).toHaveLength(1);
    expect(after).not.toHaveBeenCalled();
    pending[0](true);
    await expect(result).resolves.toBe(true);
    expect(after).toHaveBeenCalledTimes(1);
  });

  it('propagates a subsequent async failure without starting a second request', async () => {
    const check = jest.fn(async () => {
      throw new Error('Unavailable');
    });
    const after = jest.fn(async () => {});
    const result = validate('A', {}, [{ regExp: /^A$/ }, check, after], { title: 'code' });
    await expect(result).rejects.toMatchObject({
      name: 'FormError',
      message: 'Unavailable',
      props: { title: 'code' },
    });
    expect(check).toHaveBeenCalledTimes(1);
    expect(after).not.toHaveBeenCalled();
  });
});
