const fs = require('node:fs/promises');
const path = require('node:path');
const { parseSync, types: t } = require('@babel/core');

// The published utilities must remain importable without loading the theme
// or hooks entry points. Only share these two pure functions in the full UMD.
module.exports = function utilityImports(packages) {
  const entry = path.join(packages, 'shineout/src/utils/index.ts');
  return {
    name: 'shineout-utility-imports',
    async resolveId(id, importer) {
      if (importer !== entry || (id !== './hash' && id !== './validate/isJson')) return;
      const owner = id === './hash' ? 'theme' : 'hooks';
      const shared = path.join(packages, owner, 'src/utils', id + '.ts');
      const source = await fs.readFile(path.resolve(path.dirname(entry), id + '.ts'), 'utf8');
      try {
        if (source !== (await fs.readFile(shared, 'utf8'))) return;
      } catch (error) {
        // The other package may have moved or dropped its private copy.
        if (error.code === 'ENOENT') return;
        throw error;
      }

      // Identical text can still depend on the module path or have its own state.
      if (/\b(?:import|require|module|__dirname|__filename)\b/.test(source)) return;
      const { body } = parseSync(source, {
        configFile: false,
        babelrc: false,
        parserOpts: { plugins: ['typescript'] },
      }).program;
      if (body.length !== 1 || !t.isExportDefaultDeclaration(body[0])) return;
      if (t.isFunctionDeclaration(body[0].declaration)) return shared;
    },
  };
};
