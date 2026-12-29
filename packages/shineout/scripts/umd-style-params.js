// Bind consecutive token writes to parameters of a single sheet. This lets
// unrelated sheets reuse short names. The returned arrow reads the other
// style values at the original registration site, after their initialization.
module.exports = function styleParams(factory, theme, helpers, t) {
  if (
    !theme ||
    factory.node.async ||
    factory.node.generator ||
    !factory.get('body').isInStrictMode()
  )
    return 0;
  const { body } = factory.node.body;
  const all = new Map();
  function scan(node, counts) {
    let lexical = false;
    t.traverseFast(node, (item) => {
      if (
        t.isThisExpression(item) ||
        t.isMetaProperty(item) ||
        t.isIdentifier(item, { name: 'arguments' })
      )
        lexical = true;
      if (t.isIdentifier(item) && theme.names.has(item.name))
        counts.set(item.name, (counts.get(item.name) || 0) + 1);
    });
    return !lexical;
  }
  scan(factory.node, all);
  const owners = new Map();
  const sheets = [];
  for (const statement of body) {
    if (!t.isVariableDeclaration(statement, { kind: 'const' })) continue;
    for (const decl of statement.declarations) {
      const { init } = decl;
      const grouped = helpers?.has(decl.id.name) && t.isArrowFunctionExpression(init);
      if (
        !grouped &&
        !(t.isCallExpression(init) && t.isIdentifier(init.callee, { name: 'styled' }))
      )
        continue;
      const rule = grouped ? init.body : init.arguments[0];
      if (!t.isObjectExpression(rule)) continue;
      const uses = new Map();
      if (!scan(rule, uses)) continue;
      const sheet = { statement, decl, grouped, rule, best: [] };
      sheets.push(sheet);
      // Count all spellings, including nested scopes, writes and properties.
      // The only occurrence outside the sheet must be the declaration itself.
      for (const [name, count] of uses) if (all.get(name) === count + 1) owners.set(name, sheet);
    }
  }

  // Select one uninterrupted run per sheet. A write with no local binding
  // can stay in sequence with the following argument. Never cross other work.
  const isSet = (node) =>
    t.isCallExpression(node) && t.isIdentifier(node.callee, { name: theme.set });
  const seen = new Set();
  let current,
    run = [],
    pending = [];
  for (const statement of body) {
    if (current && t.isExpressionStatement(statement)) {
      const expr = statement.expression;
      const writes = t.isSequenceExpression(expr) ? expr.expressions : [expr];
      if (writes.every(isSet)) {
        pending.push(statement);
        continue;
      }
    }
    if (!t.isVariableDeclaration(statement, { kind: 'const' })) {
      current = undefined;
      continue;
    }
    for (const decl of statement.declarations) {
      // A grouped arrow can precede the token writes even when the original
      // object literal occurs later. Keep those captures deferred.
      seen.add(decl);
      const owner = isSet(decl.init) && owners.get(decl.id.name);
      if (owner !== current) {
        current = owner;
        run = [];
        pending = [];
      }
      if (!owner || seen.has(owner.decl)) continue;
      run.push({ decl, pending });
      pending = [];
      if (run.length > owner.best.length) owner.best = run;
    }
  }

  const removed = new Set();
  const before = new Map();
  let count = 0;
  for (const { statement, decl, grouped, rule, best } of sheets) {
    if (best.length < 5 || best.length > 128) continue;
    const params = [],
      args = [];
    for (const item of best) {
      params.push(item.decl.id);
      const writes = item.pending.map((st) => st.expression);
      args.push(writes.length ? t.sequenceExpression([...writes, item.decl.init]) : item.decl.init);
      for (const st of item.pending) removed.add(st);
      if (item !== best[0]) removed.add(item.decl);
    }
    const fn = factory.scope.generateUidIdentifier('style');
    const id = factory.scope.generateUidIdentifier('values');
    const setup = t.functionDeclaration(
      fn,
      params,
      t.blockStatement([t.returnStatement(t.arrowFunctionExpression([], rule))]),
    );
    if (!before.has(statement)) before.set(statement, []);
    before.get(statement).push(setup);
    best[0].decl.id = id;
    best[0].decl.init = t.callExpression(t.cloneNode(fn), args);
    if (grouped) decl.init = t.cloneNode(id);
    else decl.init.arguments[0] = t.callExpression(t.cloneNode(id), []);
    count += best.length;
  }
  factory.node.body.body = body.flatMap((statement) => {
    if (removed.has(statement)) return [];
    if (t.isVariableDeclaration(statement)) {
      statement.declarations = statement.declarations.filter((d) => !removed.has(d));
      if (!statement.declarations.length) return [];
    }
    return before.has(statement) ? [...before.get(statement), statement] : statement;
  });
  return count;
};
