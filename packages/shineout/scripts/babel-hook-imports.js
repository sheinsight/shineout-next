// Rollup materializes a frozen namespace for a destructured import. Expose the
// individual reads so it can bind them directly while keeping detached calls.
module.exports = ({ types: t }) => ({
  name: 'hook-utility-imports',
  visitor: {
    VariableDeclarator(path) {
      const { id, init } = path.node;
      if (!t.isObjectPattern(id) || !t.isIdentifier(init)) return;
      if (!path.parentPath.parentPath.isProgram() || path.parent.kind !== 'const') return;
      if (!path.get('init').referencesImport('@sheinx/hooks', 'util')) return;
      const simple = (p) =>
        t.isObjectProperty(p) && !p.computed && t.isIdentifier(p.key) && t.isIdentifier(p.value);
      if (!id.properties.length || !id.properties.every(simple)) return;
      path.replaceWithMultiple(
        id.properties.map((p) =>
          t.inherits(
            t.variableDeclarator(p.value, t.memberExpression(t.cloneNode(init), p.key)),
            p,
          ),
        ),
      );
    },
  },
});

module.exports.checkNamespace = (modules, entry) => {
  // The utilities entry only re-exports bindings. Rollup reports zero bytes
  // for its own statements even when it emits a namespace for those bindings.
  if (Object.hasOwn(modules, entry))
    throw new Error('Unexpected hooks utility namespace in the UMD');
};
