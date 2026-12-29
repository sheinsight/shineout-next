// Rollup emits a separate frozen namespace for every type-only interface.
// Keep a fresh object per component, sharing only the code that tags and
// freezes it. A value export or another consumer must keep the original code.
module.exports = ({ types: t, template }) => {
  const wrap = template.expression(`
    Object.freeze(Object.defineProperty(%%fields%%, Symbol.toStringTag, { value: 'Module' }))
  `);
  const typeExport = template.expression.ast`exports.TYPE`;
  const empty = template.expression.ast`({ __proto__: null })`;

  return {
    name: 'umd-type-namespaces',
    visitor: {
      AssignmentExpression(path) {
        const { left, operator, right } = path.node;
        if (operator !== '=' || !t.isIdentifier(right) || !t.isNodesEquivalent(left, typeExport))
          return;
        const { scope } = path;
        const factory = scope.path;
        if (
          !factory.isFunctionExpression() ||
          factory.key !== 'callee' ||
          !factory.parentPath.isCallExpression() ||
          !factory.parentPath.parentPath.isVariableDeclarator() ||
          !t.isIdentifier(factory.parentPath.parentPath.node.id, { name: 'Shineout' }) ||
          !t.isIdentifier(factory.node.params[0], { name: 'exports' }) ||
          !factory.get('body').isInStrictMode() ||
          scope.hasBinding('Object', true) ||
          scope.hasBinding('Symbol', true)
        )
          return;
        const binding = scope.getOwnBinding(right.name);
        if (binding?.kind !== 'const' || !binding.constant || !t.isIdentifier(binding.path.node.id))
          return;
        const declaration = binding.path.parentPath;
        if (
          declaration.parent !== factory.node.body ||
          !declaration.isVariableDeclaration() ||
          declaration.node.declarations.length !== 1
        )
          return;
        const init = binding.path.node.init;
        const fields = init?.arguments?.[0]?.arguments?.[0];
        if (!t.isObjectExpression(fields) || !t.isNodesEquivalent(init, wrap({ fields }))) return;
        const [proto, ...props] = fields.properties;
        if (props.length < 3 || !t.isNodesEquivalent(proto, empty.properties[0])) return;

        // Only fold a contiguous run in the same order as the exported keys.
        const start = declaration.key - props.length;
        if (start < 0) return;
        const expected = wrap({ fields: empty });
        const uses = new Map();
        for (const [i, prop] of props.entries()) {
          if (!t.isObjectProperty(prop) || prop.computed || !t.isIdentifier(prop.value)) return;
          const statement = declaration.getSibling(start + i).node;
          if (
            !t.isVariableDeclaration(statement, { kind: 'const' }) ||
            statement.declarations.length !== 1
          )
            return;
          const [decl] = statement.declarations;
          if (
            !t.isIdentifier(decl.id, { name: prop.value.name }) ||
            !t.isNodesEquivalent(decl.init, expected)
          )
            return;
          uses.set(decl.id.name, 0);
        }
        // The only occurrences must be the declaration and the property value.
        let dynamic = false;
        t.traverseFast(factory.node, (node) => {
          if (!t.isIdentifier(node)) return;
          if (node.name === 'eval') dynamic = true;
          if (uses.has(node.name)) uses.set(node.name, uses.get(node.name) + 1);
        });
        if (dynamic || [...uses.values()].some((count) => count !== 2)) return;

        const helper = scope.generateUidIdentifier('namespace');
        const create = template.statement(`
          const %%helper%% = function (fields = { __proto__: null }) { return %%result%%; };
        `)({ helper, result: wrap({ fields: t.identifier('fields') }) });
        const call = (args) => t.callExpression(t.cloneNode(helper), args);
        for (const prop of props) prop.value = call([]);
        binding.path.get('init').replaceWith(call([fields]));
        declaration.parent.body.splice(start, props.length, create);
      },
    },
  };
};
