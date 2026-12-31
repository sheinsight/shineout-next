/** @jest-environment node */
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const { rollup } = require('rollup');
const minify = require('../../../scripts/minify-umd');

async function build(extra = '') {
  const entry = require.resolve('immer/dist/immer.esm.mjs');
  const bundle = await rollup({
    input: 'entry',
    plugins: [
      {
        name: 'fixture',
        resolveId: (id: string) => (id === 'immer' ? entry : id),
        load: (id: string) =>
          id === entry
            ? readFileSync(entry, 'utf8').replace(/process\.env\.NODE_ENV/g, '"production"')
            : `import { Immer } from 'immer';
               export { produce, current, setAutoFreeze } from 'immer';
               const { produce: frozen } = new Immer({ autoFreeze: true });
               export { frozen };
               ${extra}`,
      },
    ],
  });
  try {
    const { output } = await bundle.generate({
      format: 'iife',
      name: 'Shineout',
      generatedCode: 'es2015',
      sourcemap: true,
    });
    const { code } = await minify(output[0], 'fixture.js');
    const api = runInNewContext(
      code + '\nShineout;',
      {},
      {
        contextCodeGeneration: { strings: false, wasm: false },
      },
    );
    return { code, api };
  } finally {
    await bundle.close();
  }
}

describe('Modern UMD Immer usage', () => {
  it('removes unused methods while keeping separate freezing policies and current snapshots', async () => {
    const { api, code } = await build();
    expect(code).not.toMatch(/produceWithPatches|createDraft|finishDraft|applyPatches/);
    api.setAutoFreeze(false);
    const source = { rows: [{ value: 1 }, { value: 2 }], meta: { name: 'list' } };
    const next = api.produce(source, (draft: typeof source) => {
      draft.rows[0].value = 3;
      const snapshot = api.current(draft);
      draft.rows[0].value = 4;
      draft.rows.splice(1, 1);
      expect(snapshot.rows).toEqual([{ value: 3 }, { value: 2 }]);
    });
    expect(next.rows).toEqual([{ value: 4 }]);
    expect(next.meta).toBe(source.meta);
    expect(source.rows).toEqual([{ value: 1 }, { value: 2 }]);
    expect(api.produce(source, () => {})).toBe(source);
    expect(Object.isFrozen(next.rows)).toBe(false);
    expect(() =>
      api.produce(source, (draft: typeof source) => {
        draft.rows.pop();
        throw new Error('cancel');
      }),
    ).toThrow('cancel');
    expect(source.rows).toHaveLength(2);
    const frozen = api.frozen([], (draft: object[]) => {
      draft.push({ value: 4 });
    });
    expect(Object.isFrozen(frozen[0])).toBe(true);
    expect(
      Object.isFrozen(
        api.produce([], (draft: number[]) => {
          draft.push(5);
        }),
      ),
    ).toBe(false);
  });

  it('keeps methods when the constructor escapes or a bound method is imported', async () => {
    const { api } = await build('export { Immer };');
    const instance = new api.Immer();
    const draft = instance.createDraft({ value: 1 });
    draft.value = 2;
    expect(instance.finishDraft(draft)).toEqual({ value: 2 });
    const retained = await build('export const instance = new Immer({ autoFreeze: true });');
    const kept = retained.api.instance;
    expect(kept.finishDraft(kept.createDraft({ rows: [] }))).toEqual({ rows: [] });
    const bound = await build("export { createDraft, finishDraft } from 'immer';");
    expect(bound.api.finishDraft(bound.api.createDraft([3]))).toEqual([3]);
  });
});
