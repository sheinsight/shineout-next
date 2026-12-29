const path = require('node:path');

const theme = path.resolve(__dirname, '../../theme/src');
const palettes = new Map([
  [path.join(theme, 'button/button.ts'), 'buttonTokens'],
  [path.join(theme, 'tag/tag.ts'), 'tagTokens'],
  [path.join(theme, 'token/dark.ts'), 'DarkComponentToken'],
]);

// Match consecutive properties by component and variant. Only the variant
// name and its own color scale may differ. All other values stay literal.
function findPalettes(properties) {
  const runs = [];
  let run;
  properties.forEach(({ key, value }, index) => {
    const match = /^(button|tag)([A-Z][a-z]+)([A-Z].*)$/.exec(key.name);
    if (!match) {
      run = undefined;
      return;
    }
    const [, component, variant, suffix] = match;
    if (!run || component !== run.component || variant !== run.variant) {
      run = { component, variant, index, rules: [] };
      runs.push(run);
    }
    const shade = value.value.startsWith(variant + '-');
    run.rules.push([suffix, shade, shade ? value.value.slice(variant.length) : value.value]);
  });

  const groups = new Map();
  for (const item of runs) {
    // Small groups tend to cost more than their original compressed literals.
    if (item.rules.length < 5) continue;
    const signature = JSON.stringify([item.component, item.rules]);
    if (!groups.has(signature)) groups.set(signature, []);
    groups.get(signature).push(item);
  }
  return groups.values();
}

module.exports = ({ types: t }) => ({
  name: 'theme-palettes',
  visitor: {
    VariableDeclarator(declaration, state) {
      const name = palettes.get(state.filename);
      if (!name || !declaration.parentPath.parentPath.isProgram()) return;
      const { id, init } = declaration.node;
      if (!t.isIdentifier(id, { name }) || !t.isObjectExpression(init)) return;
      const { properties } = init;

      if (
        !properties.every(
          (p) =>
            t.isObjectProperty(p) &&
            !p.computed &&
            t.isIdentifier(p.key) &&
            p.key.name !== '__proto__' &&
            t.isStringLiteral(p.value),
        )
      )
        return;

      const changes = [];
      for (const group of findPalettes(properties)) {
        if (group.length < 3) continue;
        const { component, rules } = group[0];
        const factory = declaration.scope.generateUidIdentifier(component + 'Colors');
        const color = () => t.identifier('color');
        const append = (left, right) => t.binaryExpression('+', left, t.stringLiteral(right));
        const fields = rules.map(([suffix, shade, value], offset) =>
          t.inherits(
            t.objectProperty(
              append(t.binaryExpression('+', t.stringLiteral(component), color()), suffix),
              shade ? append(color(), value) : t.stringLiteral(value),
              true,
            ),
            properties[group[0].index + offset],
          ),
        );
        declaration.parentPath.insertBefore(
          t.functionDeclaration(
            factory,
            [color()],
            t.blockStatement([t.returnStatement(t.objectExpression(fields))]),
          ),
        );
        for (const { variant, index } of group) {
          const call = t.callExpression(t.cloneNode(factory), [t.stringLiteral(variant)]);
          changes.push({
            index,
            count: rules.length,
            spread: t.inherits(t.spreadElement(call), properties[index]),
          });
        }
      }

      if (changes.length) {
        state.file.metadata.themePalette = { name, keys: properties.map((p) => p.key.name) };
      }

      // Replace in place, back to front, preserving Object.keys and CSS order.
      for (const { index, count, spread } of changes.sort((a, b) => b.index - a.index)) {
        properties.splice(index, count, spread);
      }
      // Use dictionary mode for the private maps with computed keys. Public
      // tokens and the exported aliases keep their ordinary prototypes.
      if (changes.length) {
        properties.unshift(t.objectProperty(t.identifier('__proto__'), t.nullLiteral()));
      }
    },
  },
});
