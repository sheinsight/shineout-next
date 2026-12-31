const { parseSync, traverse, types: t } = require('@babel/core');
const { minify } = require('terser');
const assert = require('node:assert/strict');
const nameCosts = require('./umd-name-cost');

const alphabet = [...'etnroaisclupdfhmgyvbkwxzjqETNROAISCLUPDFHMGYVBKWXZJQ$_0123456789'].map((s) =>
  s.charCodeAt(0),
);

// Parameter initializers run outside of the function body. Terser can
// otherwise resolve their reads and writes to a local declared in the body.
function shadowed(fn) {
  const names = new Set();
  for (const param of fn.get('params')) {
    if (param.isIdentifier()) continue;
    param.traverse({
      Identifier(ref) {
        if (!ref.isReferencedIdentifier() && !ref.isBindingIdentifier()) return;
        const { name } = ref.node;
        const body = fn.scope.getOwnBinding(name);
        if (!body) return;
        // A var or function can redeclare a parameter in the body.
        // A closure created in the parameter list still sees the original.
        if (
          body.kind === 'param' &&
          !body.constantViolations.some(
            (path) => path.isVariableDeclarator() || path.isFunctionDeclaration(),
          )
        )
          return;
        // A nested callback can have its own parameters and locals.
        const resolved = ref.scope.getBinding(name);
        if (resolved && resolved !== body && param.isAncestor(resolved.path)) return;
        names.add(name);
      },
    });
  }
  return names;
}

// Record each local together with the other bindings that must not hide
// its references. A declaration like function f(f) binds the function in
// the parent scope and its argument in the inner scope.
function bindings(code) {
  const ast = parseSync(code, { sourceType: 'script', configFile: false, babelrc: false });
  const locals = new Map(),
    scopes = new Map();
  const reserved = new Set(['get', 'set', 'of', 'as']);
  let dynamic = false;
  function get(binding) {
    if (!locals.has(binding)) {
      const { name } = binding.identifier;
      if (!scopes.has(binding.scope)) scopes.set(binding.scope, new Map());
      const peers = scopes.get(binding.scope);
      const local = { name, peers, positions: [], conflicts: new Set(), bias: 0 };
      peers.set(name, local);
      locals.set(binding, local);
    }
    return locals.get(binding);
  }
  traverse(ast, {
    WithStatement() {
      dynamic = true;
    },
    Function(fn) {
      for (const name of shadowed(fn)) reserved.add(name);
    },
    VariableDeclaration(path) {
      if (path.node.kind !== 'var') return;
      // A var declaration can declare a function local and assign to a
      // shadowing catch parameter at the very same source position.
      const fn = path.scope.getFunctionParent();
      for (const name of Object.keys(path.getBindingIdentifiers())) {
        if (fn && path.scope.getBinding(name) !== fn.getOwnBinding(name)) reserved.add(name);
      }
    },
    Identifier(path) {
      const { name, start, end } = path.node;
      if (name === 'eval') dynamic = true;
      if (name.length > 3) return;
      const parent = path.parentPath;
      if (path.key === 'property' && !path.parent.computed) return;
      if (path.key === 'key' && !path.parent.computed) return;
      if (path.key === 'label' || parent.isPrivateName()) return;
      const scope =
        path.key === 'id' && parent.isFunctionDeclaration() ? path.scope.parent : path.scope;
      const binding = scope.getBinding(name);
      if (!binding) {
        reserved.add(name);
        return;
      }
      const local = get(binding);
      if (
        parent.isObjectProperty({ shorthand: true }) ||
        (parent.isAssignmentPattern() && parent.parentPath.isObjectProperty({ shorthand: true })) ||
        code.slice(start, end) !== name
      )
        local.fixed = true;
      local.positions.push(start);
      for (let inner = scope; inner && inner !== binding.scope; inner = inner.parent) {
        for (const key in inner.bindings) {
          if (key.length !== name.length) continue;
          const other = get(inner.bindings[key]);
          local.conflicts.add(other);
          other.conflicts.add(local);
        }
      }
    },
  });
  const movable = [];
  if (!dynamic)
    for (const [binding, local] of locals) {
      const { scope } = binding;
      const count = local.positions.length;
      // Leave exported globals, catch parameters and unusual declarations alone.
      if (
        !scope.parent?.parent ||
        local.fixed ||
        reserved.has(local.name) ||
        !count ||
        count > 4000 ||
        !/^[a-zA-Z$_][a-zA-Z0-9$_]*$/.test(local.name) ||
        !['const', 'let', 'var', 'param', 'hoisted'].includes(binding.kind) ||
        binding.path.isCatchClause() ||
        scope.path.isCatchClause()
      )
        continue;
      movable.push(local);
    }
  return { movable, reserved };
}

// Check every symbol again with Terser's independent scope resolver. The
// declaration and all uses must stay at exactly the same source offsets.
async function references(code) {
  const { ast } = await minify(code, {
    compress: false,
    mangle: false,
    format: { ast: true, code: false },
  });
  ast.figure_out_scope();
  const refs = [];
  ast.walk({
    _visit(node, descend) {
      const def = node.thedef;
      if (def?.orig?.length)
        refs.push(node.start.pos, def.undeclared ? node.name : def.orig[0].start.pos);
      descend?.call(node);
    },
  });
  return refs;
}

module.exports = async function localNames(code) {
  const { movable, reserved } = bindings(code);
  if (!movable.length) return code;
  // Work on bytes, leaving the UTF-16 columns in the source map untouched.
  const bytes = Buffer.from(code);
  if (bytes.toString() !== code) return code;
  const offsets = new Int32Array(code.length);
  let offset = 0;
  for (let i = 0; i < code.length; i++) {
    offsets[i] = offset;
    const cp = code.codePointAt(i);
    offset += cp < 128 ? 1 : cp < 2048 ? 2 : cp < 65536 ? 3 : 4;
    if (cp > 65535) i++;
  }
  const slots = new Int32Array(bytes.length).fill(-1);
  let count = 0;
  for (const local of movable) {
    local.slot = count;
    local.positions = local.positions.map((pos) => offsets[pos]);
    for (const pos of local.positions) {
      for (let i = 0; i < local.name.length; i++) slots[pos + i] = count + i;
    }
    count += local.name.length;
  }
  // Start with less frequent locals. Keep common names stable until
  // the pass that refines all names, including their references.
  const initial = slots.slice();
  const singleScopes = [];
  for (const local of movable) {
    if (local.name.length === 1) singleScopes[local.slot] = local.peers;
    if (local.positions.length <= 40) continue;
    for (const pos of local.positions) initial.fill(-1, pos, pos + local.name.length);
  }
  const short = initial.slice();
  for (const local of movable) {
    if (local.name.length === 1) continue;
    for (const pos of local.positions) short.fill(-1, pos, pos + local.name.length);
  }
  const savings = new Float32Array(count * 128);
  const available = (local, name) => {
    for (const other of local.conflicts) if (other.name === name) return false;
    return true;
  };
  function apply(swaps, active, threshold, bias) {
    const proposals = [];
    for (const local of movable) {
      const { name, slot } = local;
      if (active[local.positions[0]] < 0 || (!swaps && name.length > 1)) continue;
      for (let i = 0; i < name.length; i++) {
        for (const c of alphabet) {
          let gain = savings[(slot + i) * 128 + c] - local.bias;
          if (gain <= 0 || (!i && c <= 57)) continue;
          const next = name.slice(0, i) + String.fromCharCode(c) + name.slice(i + 1);
          const peer = local.peers.get(next);
          if (peer) {
            if (!swaps || peer.slot === undefined || active[peer.positions[0]] < 0) continue;
            gain += savings[(peer.slot + i) * 128 + name.charCodeAt(i)] - peer.bias;
          }
          if (
            gain > threshold &&
            !reserved.has(next) &&
            t.isValidIdentifier(next) &&
            available(local, next) &&
            (!peer || available(peer, name))
          )
            proposals.push({ local, next, peer, gain });
        }
      }
    }
    proposals.sort((a, b) => b.gain - a.gain);
    const busy = new Uint8Array(bytes.length);
    const changed = (local) => local.positions.some((pos) => busy[pos]);
    function rename(local, name) {
      local.peers.set(name, local);
      for (const pos of local.positions) {
        bytes.write(name, pos, 'ascii');
        busy.fill(1, Math.max(0, pos - 4), pos + 5);
      }
      if (swaps) local.bias += bias;
      local.name = name;
    }
    for (const { local, next, peer } of proposals) {
      if (changed(local) || local.peers.get(next) !== peer || !available(local, next)) continue;
      if (peer) {
        if (changed(peer) || !available(peer, local.name)) continue;
        rename(peer, local.name);
      } else local.peers.delete(local.name);
      rename(local, next);
    }
    return proposals.length > 0;
  }

  // Recompute literal frequencies and clear change penalties between
  // phases. A swap changes two neighborhoods so prefer stable choices.
  function phase(active, options, threshold, bias, singles = false) {
    for (const local of movable) local.bias = 0;
    const score = nameCosts(bytes, active, alphabet, short, { ...options, singleScopes });
    // Start with free single letters before trading names in a scope.
    function run(swaps) {
      for (let round = 0; round < 14; round++) {
        score(savings, swaps);
        if (!apply(swaps, active, threshold, bias)) break;
      }
    }
    if (singles) run(false);
    run(true);
  }
  phase(initial, { forward: 0.5 }, 1.1, 1, true);
  // Alternate scoring both ends of a match and refining only the copy.
  const search = { maxLength: 24, chain: 220 };
  for (let cycle = 0; cycle < 5; cycle++) {
    phase(slots, { ...search, near: true, reuse: 0.9, forward: 0.5 }, 1.5, 1.5);
    phase(slots, search, 1.5, 1.5);
  }
  const result = bytes.toString();
  assert.deepEqual(await references(result), await references(code), 'UMD binding changed');
  return result;
};

// A name can refer to a catch parameter and a function-scoped variable
// at the same source position. Avoid rewriting either declaration here.
module.exports.protectParameters = () => ({
  name: 'umd-parameter-scopes',
  visitor: {
    Function(fn, state) {
      if (shadowed(fn).size) state.file.metadata.keepParameterBindings = true;
    },
  },
});
