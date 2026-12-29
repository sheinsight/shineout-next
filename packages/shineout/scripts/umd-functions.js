// Keep similar functions within gzip's sliding window. Compare overlapping
// eight-character fragments before mangling. Common fragments carry less
// weight. The fragment size and lookback were measured on the full UMD.
function overlap(nodes, source) {
  const fragmentLength = 8;
  const terms = new Map();
  nodes.forEach(({ start, end }, index) => {
    for (let pos = start; pos + fragmentLength <= end; pos++) {
      const key = source.slice(pos, pos + fragmentLength);
      if (!terms.has(key)) terms.set(key, []);
      const group = terms.get(key);
      if (group[group.length - 1] !== index) group.push(index);
    }
  });
  const scores = nodes.map(() => new Float64Array(nodes.length));
  for (const group of terms.values()) {
    if (group.length < 2 || group.length > 80) continue;
    for (const i of group) {
      for (const j of group) scores[i][j] += 1 / group.length;
    }
  }

  return scores;
}

function arrange(nodes, source) {
  const scores = overlap(nodes, source);
  // Approximate DEFLATE's 32 KiB history in source characters before name
  // mangling. The full UMD has many small helpers and a few long components.
  // Limit both distance and work for bundles with many tiny declarations.
  const windowSize = 60000;
  const left = new Set(nodes.keys());
  const order = [];
  const weights = new Float64Array(nodes.length);
  while (left.size) {
    weights.fill(0);
    let remaining = windowSize;
    for (let d = 1; d <= Math.min(128, order.length) && remaining > 0; d++) {
      const j = order[order.length - d];
      for (const i of left) {
        weights[i] += (remaining * scores[i][j]) / (scores[i][i] + scores[j][j] || 1);
      }
      remaining -= nodes[j].end - nodes[j].start;
    }
    let next = left.values().next().value;
    for (const i of left) {
      if (weights[i] > weights[next]) next = i;
    }
    order.push(next);
    left.delete(next);
  }
  return order.map((index) => nodes[index]);
}

// In the original output, related styles can be hundreds of kilobytes
// apart. Place a factory for the later object next to the earlier one.
// Evaluate it only at its original call site: spreads, computed keys and
// the registration order of styled() can all affect the generated CSS.
function groupSheets(body, factory, source, t) {
  // An arrow captures this and arguments but cannot enclose yield or await.
  if (factory.node.generator || factory.node.async) return;
  const sheets = [];
  for (const statement of body) {
    if (!t.isVariableDeclaration(statement, { kind: 'const' })) continue;
    for (const decl of statement.declarations) {
      const { init } = decl;
      if (
        t.isCallExpression(init) &&
        t.isIdentifier(init.callee, { name: 'styled' }) &&
        t.isObjectExpression(init.arguments[0])
      ) {
        sheets.push({ decl, rule: init.arguments[0] });
      }
    }
  }
  if (sheets.length < 2 || sheets.length > 2048) return;

  const scores = overlap(
    sheets.map(({ rule }) => rule),
    source,
  );
  const before = new Map();
  const names = new Set();
  for (let i = 0; i < sheets.length; i++) {
    const first = sheets[i];
    for (let j = i + 1; j < sheets.length; j++) {
      const next = sheets[j];
      if (next.anchor || next.rule.start - first.rule.start < 45000) continue;
      // Weight the shared text by the fraction of both sheets it covers.
      // The distance and score cutoffs were measured on the full UMD.
      const shared = scores[i][j];
      if (!shared || shared * shared < 12 * (scores[i][i] + scores[j][j])) continue;
      const anchor = first.anchor || first.decl;
      next.anchor = anchor;
      if (!before.has(anchor)) before.set(anchor, []);
      const id = factory.scope.generateUidIdentifier('sheet');
      names.add(id.name);
      const helper = t.variableDeclarator(id, t.arrowFunctionExpression([], next.rule));
      before.get(anchor).push(t.inherits(helper, next.rule));
      next.decl.init.arguments[0] = t.inherits(t.callExpression(t.cloneNode(id), []), next.rule);
    }
  }
  for (const statement of body) {
    if (!t.isVariableDeclaration(statement, { kind: 'const' })) continue;
    statement.declarations = statement.declarations.flatMap((decl) =>
      before.has(decl) ? [...before.get(decl), decl] : decl,
    );
  }
  return names;
}

module.exports = function groupFunctions(factory, source, t) {
  const block = factory.get('body');
  if (!block.isInStrictMode()) return;
  const functions = new Map();
  const names = new Map();
  function collect(node) {
    const binding = factory.scope.getOwnBinding(node.id.name);
    if (!binding?.constant) return;
    const fn = { callers: new Set(), first: Infinity };
    functions.set(node, fn);
    names.set(node.id.name, fn);
  }
  for (const statement of block.node.body) {
    if (t.isFunctionDeclaration(statement)) collect(statement);
    if (t.isVariableDeclaration(statement, { kind: 'const' })) {
      for (const decl of statement.declarations) {
        if (t.isIdentifier(decl.id) && t.isArrowFunctionExpression(decl.init)) collect(decl);
      }
    }
  }
  // Bound the pairwise comparison table even if the bundle grows substantially.
  if (functions.size < 2 || functions.size > 2048) return;

  // A direct read may call or expose the function immediately. A read in
  // another function (including parameter defaults) can happen as soon as
  // that function escapes. Other hoisted declarations may run at entry.
  // Include writes and shadowed identifiers conservatively. In particular
  // switch discriminants run outside the lexical scope of the case clauses,
  // a distinction the binding reference list can miss for nested closures.
  factory.traverse({
    Identifier(path) {
      const fn = names.get(path.node.name);
      if (!fn || ((path.key === 'key' || path.key === 'property') && !path.parent.computed)) return;
      const owner = path.findParent(
        (p) =>
          p.parentPath === block || (p.isVariableDeclarator() && p.parentPath.parentPath === block),
      );
      const caller = functions.get(owner?.node);
      if (caller) fn.callers.add(caller);
      else {
        const start = owner && !owner.isFunctionDeclaration() ? owner.node.start : 0;
        fn.first = Math.min(fn.first, start ?? 0);
      }
    },
  });
  let changed;
  do {
    changed = false;
    for (const fn of functions.values()) {
      for (const caller of fn.callers) {
        if (caller.first < fn.first) {
          fn.first = caller.first;
          changed = true;
        }
      }
    }
  } while (changed);
  for (const [node, fn] of functions) {
    // Keep the temporal dead zone if any read can precede initialization.
    if (t.isVariableDeclarator(node) && node.start >= fn.first) functions.delete(node);
  }

  const body = [];
  for (const node of arrange([...functions.keys()], source)) {
    if (t.isFunctionDeclaration(node)) body.push(node);
    else if (t.isVariableDeclaration(body[body.length - 1]))
      body[body.length - 1].declarations.push(node);
    else body.push(t.inherits(t.variableDeclaration('const', [node]), node));
  }
  for (const statement of block.node.body) {
    if (functions.has(statement)) continue;
    if (t.isVariableDeclaration(statement, { kind: 'const' })) {
      const kept = statement.declarations.filter((decl) => !functions.has(decl));
      if (!kept.length) continue;
      if (kept[0] !== statement.declarations[0]) {
        body.push(t.inherits(t.variableDeclaration('const', kept), kept[0]));
        continue;
      }
      statement.declarations = kept;
    }
    body.push(statement);
  }
  block.node.body = body;
  return groupSheets(body, factory, source, t);
};
