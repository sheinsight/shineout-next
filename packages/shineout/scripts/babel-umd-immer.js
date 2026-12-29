// Immer 9 binds these methods at module initialization, even when Rollup
// drops their exports. Only remove them from the linked private copy.
const methods = new Set(['createDraft', 'finishDraft', 'applyPatches', 'produceWithPatches']);

module.exports = ({ types: t, template }) => {
  const upload = template.expression(`new %%ctor%%({ autoFreeze: true })`);

  const probes = [
    template.expression.ast`"undefined" != typeof Symbol && "symbol" == typeof Symbol("x")`,
    template.expression.ast`"undefined" != typeof Map`,
    template.expression.ast`"undefined" != typeof Set`,
    template.expression
      .ast`"undefined" != typeof Proxy && void 0 !== Proxy.revocable && "undefined" != typeof Reflect`,
  ];
  const keys = template.expression.ast`Reflect.ownKeys`;
  const descriptors = template.expression.ast`Object.getOwnPropertyDescriptors`;

  return {
    name: 'umd-immer',
    visitor: {
      Program(path, state) {
        if (require('immer/package.json').version !== '9.0.21') return;
        const entry = state.opts.modules?.[require.resolve('immer/dist/immer.esm.mjs')];
        if (!entry?.code) return;
        if (![...methods].every((name) => entry.removedExports.includes(name))) return;
        // Use the module's actual rendered range, never match application
        // methods with the same spelling. Skip if Rollup changes the layout.
        const source = state.file.code;
        const start = source.indexOf(entry.code);
        if (start < 0 || start !== source.lastIndexOf(entry.code)) return;
        const end = start + entry.code.length;
        const inside = (node) => node.start >= start && node.end <= end;

        const definitions = new Map();
        const binds = new Map();
        let ctor;
        path.traverse({
          enter(p) {
            if (p.node.end <= start || p.node.start >= end) p.skip();
          },
          // All target browsers implement these built-ins. Restrict this to
          // feature probes in Immer and keep checks against user values.
          VariableDeclarator(p) {
            const { init } = p.node;
            if (!init || !inside(init)) return;
            if (probes.some((probe) => t.isNodesEquivalent(init, probe))) {
              p.get('init').replaceWith(t.inherits(t.booleanLiteral(true), init));
            } else if (
              t.isConditionalExpression(init) &&
              t.isNodesEquivalent(init.consequent, keys)
            ) {
              p.get('init').replaceWith(init.consequent);
            } else if (
              t.isLogicalExpression(init, { operator: '||' }) &&
              t.isNodesEquivalent(init.left, descriptors)
            ) {
              p.get('init').replaceWith(init.left);
            }
          },
          AssignmentExpression(p) {
            if (!inside(p.node) || !p.parentPath.isSequenceExpression()) return;
            const { left, right } = p.node;
            if (!t.isMemberExpression(left) || left.computed || !t.isFunctionExpression(right))
              return;
            const name = left.property.name;
            if (!methods.has(name)) return;
            definitions.set(name, p);
            if (name === 'produceWithPatches')
              ctor = p.findParent((item) => item.isVariableDeclarator());
          },
          ExpressionStatement(p) {
            if (!inside(p.node)) return;
            const call = p.node.expression;
            if (!t.isCallExpression(call) || !t.isMemberExpression(call.callee)) return;
            const { object, property } = call.callee;
            if (!t.isIdentifier(property, { name: 'bind' }) || !t.isMemberExpression(object))
              return;
            if (methods.has(object.property.name)) binds.set(object.property.name, p);
          },
        });
        if (binds.size !== methods.size || definitions.size !== methods.size || !ctor) return;
        const binding = ctor.scope.getOwnBinding(ctor.node.id.name);
        if (!binding?.constant || binding.path !== ctor) return;

        // Besides the default instance, only Upload takes a constructor.
        // It retains just produce. Keep the entire class if it can escape.
        for (const ref of binding.referencePaths) {
          if (inside(ref.node)) continue;
          const init = ref.parentPath;
          if (!t.isNodesEquivalent(init.node, upload({ ctor: ref.node }))) return;
          if (!init.parentPath.isVariableDeclarator()) return;
          const { id } = init.parent;
          if (!t.isObjectPattern(id) || id.properties.length !== 1) return;
          const [prop] = id.properties;
          if (
            !t.isObjectProperty(prop) ||
            prop.computed ||
            !t.isIdentifier(prop.key, { name: 'produce' }) ||
            !t.isIdentifier(prop.value)
          )
            return;
        }
        for (const p of [...definitions.values(), ...binds.values()]) p.remove();
      },
    },
  };
};
