// After Rollup links the theme and the styles into the same function, one
// write can provide both the public CSS variable and a local style binding.
module.exports = ({ types: t, template }) => {
  // The replacement may bypass only this delegation, never additional
  // processing added to createVariables in a future release.
  const delegate = template.statement.ast`
    function createVariables(base, groups, lookup = getTokenValue) {
      const { variables, add } = createVariableStore(base, lookup);
      groups.forEach(add);
      return variables;
    }
  `;

  function constant(scope, id, before) {
    if (!t.isIdentifier(id)) return;
    const binding = scope.getOwnBinding(id.name);
    if (binding?.kind !== 'const' || !binding.constant || binding.references !== 1) return;
    const declaration = binding.path.node;
    if (t.isIdentifier(declaration.id, { name: id.name }) && declaration.end < before)
      return declaration.init;
  }

  // Restrict the transform to known value positions. In particular an object
  // pattern, an update or a for-of target must never become a local constant.
  function valuePosition(member) {
    const parent = member.parentPath;
    return (
      (member.key === 'value' &&
        parent.isObjectProperty() &&
        parent.parentPath.isObjectExpression()) ||
      parent.isTemplateLiteral() ||
      parent.isConditionalExpression() ||
      (parent.isCallExpression() && member.listKey === 'arguments') ||
      (parent.isVariableDeclarator() && member.key === 'init') ||
      (parent.isAssignmentPattern() && member.key === 'right') ||
      parent.isReturnStatement() ||
      parent.isArrowFunctionExpression()
    );
  }

  function staticReads(binding) {
    const reads = new Map();
    let published = Infinity;
    let lastRead = 0;
    for (const ref of binding.referencePaths) {
      const member = ref.parentPath;
      if (
        member.isAssignmentExpression({ operator: '=' }) &&
        ref.key === 'right' &&
        member.get('left').matchesPattern('exports.Tokens') &&
        member.scope === binding.scope
      ) {
        published = Math.min(published, member.node.start);
        continue;
      }
      if (!member.isMemberExpression() || ref.key !== 'object' || !valuePosition(member)) return;
      // Callback reads and dynamic keys must see subsequent writes.
      if (member.node.computed || member.scope !== binding.scope) continue;
      if (member.node.start < binding.path.node.end) return;
      lastRead = Math.max(lastRead, member.node.end);
      const key = member.node.property.name;
      if (!reads.has(key)) reads.set(key, []);
      reads.get(key).push(member);
    }
    if (published > lastRead) return reads;
  }

  return {
    name: 'standalone-theme-bindings',
    visitor: {
      VariableDeclarator(path, state) {
        const { id, init } = path.node;
        if (
          !t.isIdentifier(id, { name: 'Tokens' }) ||
          !t.isCallExpression(init) ||
          !t.isIdentifier(init.callee, { name: 'createVariables' }) ||
          init.arguments.length !== 2 ||
          !init.arguments.every((arg) => t.isIdentifier(arg))
        )
          return;

        const { scope } = path;
        const factory = scope.path.parentPath?.parentPath;
        if (
          !scope.path.isFunctionExpression() ||
          !factory?.isVariableDeclarator() ||
          !t.isIdentifier(factory.node.id, { name: 'Shineout' }) ||
          path.parent.declarations.length !== 1
        )
          return;
        const create = scope.getOwnBinding('createVariables');
        const store = scope.getOwnBinding('createVariableStore');
        const tokens = scope.getOwnBinding(id.name);
        if (
          !create?.constant ||
          !t.isNodesEquivalent(create.path.node, delegate) ||
          !store?.constant ||
          !store.path.isFunctionDeclaration() ||
          tokens?.kind !== 'const' ||
          !tokens.constant
        )
          return;
        const [base, groups] = init.arguments;
        const list = constant(scope, groups, path.node.start);
        if (!t.isArrayExpression(list)) return;
        const reads = staticReads(tokens);
        if (!reads?.size) return;

        const fields = new Map();
        const statements = [];
        const set = scope.generateUidIdentifier('setTokenValue');
        const add = scope.generateUidIdentifier('addTokens');
        for (const group of list.elements) {
          const object = constant(scope, group, list.start);
          if (!t.isObjectExpression(object)) return;
          // Palette spreads are already shared. Their original keys come from
          // the palette pass, before computed property names were formed.
          const palette = state.opts.palettes?.get(group.name);
          if (palette) {
            for (const key of palette) fields.delete(key);
            statements.push(
              t.expressionStatement(
                t.callExpression(t.inherits(t.cloneNode(add), group), [t.cloneNode(group)]),
              ),
            );
            continue;
          }
          const seen = new Set();
          for (const property of object.properties) {
            if (
              !t.isObjectProperty(property) ||
              property.computed ||
              !t.isIdentifier(property.key) ||
              !t.isStringLiteral(property.value)
            )
              return;
            const key = property.key.name;
            if (key === '__proto__' || seen.has(key)) return;
            seen.add(key);
            const call = t.callExpression(t.inherits(t.cloneNode(set), property.key), [
              t.inherits(t.stringLiteral(key), property.key),
              t.cloneNode(property.value),
            ]);
            if (!reads.has(key)) {
              statements.push(t.expressionStatement(call));
            } else {
              const local = scope.generateUidIdentifier('css_' + key);
              fields.set(key, local);
              statements.push(
                t.variableDeclaration('const', [
                  t.variableDeclarator(t.inherits(t.cloneNode(local), property.key), call),
                ]),
              );
            }
          }
        }
        if (!fields.size) return;
        for (const [key, local] of fields) {
          for (const read of reads.get(key))
            read.replaceWith(t.inherits(t.cloneNode(local), read.node));
        }
        const result = t.objectPattern([
          t.objectProperty(t.identifier('variables'), t.cloneNode(id)),
          t.objectProperty(t.identifier('set'), set),
          t.objectProperty(t.identifier('add'), add),
        ]);
        path.replaceWith(
          t.variableDeclarator(
            result,
            t.callExpression(t.identifier(store.identifier.name), [
              t.cloneNode(base),
              t.cloneNode(delegate.params[2].right),
            ]),
          ),
        );
        path.parentPath.insertAfter(statements);
        state.file.metadata.themeBindings = fields.size;
        state.file.metadata.theme = {
          set: set.name,
          names: new Set(Array.from(fields.values(), (id) => id.name)),
        };
      },
    },
  };
};
