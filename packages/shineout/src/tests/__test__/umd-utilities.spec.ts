/** @jest-environment node */

import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

const utilityImports = require('../../../scripts/umd-utilities');

describe('Modern UMD utility imports', () => {
  it.each([
    ['./hash', 'theme/src/utils/hash.ts'],
    ['./validate/isJson', 'hooks/src/utils/validate/isJson.ts'],
  ])('only shares an identical standalone function for %s', async (id, target) => {
    const root = await mkdtemp(join(tmpdir(), 'umd-helpers-'));
    try {
      const { resolveId } = utilityImports(root);
      const entry = join(root, 'shineout/src/utils/index.ts');
      const local = join(dirname(entry), id + '.ts');
      const other = join(root, target);
      await mkdir(dirname(local), { recursive: true });
      await mkdir(dirname(other), { recursive: true });
      const code = 'export default function identity(n: number) { return n }';
      await writeFile(local, code);
      await expect(resolveId(id, entry)).resolves.toBeUndefined();
      await writeFile(other, code);
      await expect(resolveId(id, entry)).resolves.toBe(other);
      await expect(resolveId(id, join(root, 'other/index.ts'))).resolves.toBeUndefined();
      await writeFile(other, 'export default function identity() { return 0 }');
      await expect(resolveId(id, entry)).resolves.toBeUndefined();

      for (const unsafe of [
        'let count = 0; export default function next() { return ++count }',
        "import data from './data'; export default function read() { return data }",
        "export default function load() { return import('./data') }",
      ]) {
        await writeFile(local, unsafe);
        await writeFile(other, unsafe);
        await expect(resolveId(id, entry)).resolves.toBeUndefined();
      }
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
});
