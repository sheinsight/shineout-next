const fs = require('node:fs');
const path = require('node:path');
const { template, types: t } = require('@babel/core');

const picker = path.resolve(__dirname, '../../hooks/src/components/use-datepicker/util.ts');
const paths = [path.dirname(picker)];
const root = path.dirname(require.resolve('dayjs/esm', { paths }));
const version = JSON.parse(fs.readFileSync(path.join(root, '../package.json'), 'utf8')).version;
const plugins = [
  'advancedFormat',
  'quarterOfYear',
  'isoWeek',
  'weekday',
  'weekYear',
  'weekOfYear',
  'customParseFormat',
];

// A custom locale can pass the instance to a user callback. Only the two
// fixed locales loaded by the picker have been audited.
const setup = template.expression.ast`dayjs.locale(en2Locate, undefined, true)`;
const english = template.expression.ast`({ ...enLocale, name: 'en2', weekStart: 1, yearStart: 4 })`;
const choose = template.statement.ast`
  function getDayJsLocate(options) {
    if (options && options.weekStartsOn === 1) return 'en2';
    return 'en';
  }
`;

const parsedFormat = template.expression.ast`compatibleFmt(fmt).replace(reg, ' ')`;

function pickerFunction(call) {
  const fn = call.getFunctionParent();
  const factory = call.scope.getBinding('dayjs')?.scope;
  if (fn?.isFunctionDeclaration() && fn.scope.parent === factory) return fn.node;
}

function knownLocale(arg) {
  if (!arg.isCallExpression() || !arg.get('callee').isIdentifier({ name: 'getDayJsLocate' }))
    return false;
  const helper = arg.scope.getBinding('getDayJsLocate');
  return helper?.constant && t.isNodesEquivalent(helper.path.node, choose);
}

// The second and third parameters can also carry objects containing a
// locale. Restrict them to the picker's two existing string parsing paths.
function knownArguments(call) {
  const args = call.get('arguments');
  if (args.some((arg) => arg.isSpreadElement())) return false;
  if (args.length < 2) return true;
  const fn = pickerFunction(call);
  if (!fn || args.length > 3) return false;
  if (fn.id.name === 'isValidString') {
    const fmt = call.scope.getBinding('fmt');
    return (
      args[1].isIdentifier({ name: 'fmt' }) &&
      fmt?.constant &&
      fmt.path.node === fn.params[1] &&
      args[2]?.isBooleanLiteral({ value: true })
    );
  }
  if (fn.id.name !== 'parse' || (args[2] && !knownLocale(args[2]))) return false;
  if (args[1].isStringLiteral()) return true;
  const fmt = call.scope.getBinding('fmt2');
  return (
    args[1].isIdentifier({ name: 'fmt2' }) &&
    fmt?.constant &&
    t.isNodesEquivalent(fmt.path.node.init, parsedFormat)
  );
}

const scalar = new Set(['format', 'isValid', 'valueOf', 'toDate']);
const getter = new Set(['week', 'isoWeek', 'quarter', 'hour', 'minute', 'second', 'millisecond']);

// Follow the private instances up to the point where the picker reads a Date,
// number or formatted string. Unknown calls and escaping values must
// retain the complete library.
function consumed(value) {
  const parent = value.parentPath;
  if (parent.isVariableDeclarator() && value.key === 'init' && parent.get('id').isIdentifier()) {
    const binding = parent.scope.getBinding(parent.node.id.name);
    return binding?.path === parent && binding.referencePaths.every(consumed);
  }
  // The calendar advances the same local one day at a time.
  if (parent.isAssignmentExpression({ operator: '=' }) && parent.parentPath.isExpressionStatement())
    return (
      value.isCallExpression() &&
      value.key === 'right' &&
      parent.get('left').isIdentifier() &&
      value.get('callee.object').isIdentifier({ name: parent.node.left.name })
    );

  if (!parent.isMemberExpression() || value.key !== 'object') return false;
  const call = parent.parentPath;
  if (!call.isCallExpression() || parent.key !== 'callee') return false;
  const args = call.node.arguments.length;
  if (parent.node.computed) {
    // These are the two DateMode lookups in the picker.
    if (!parent.get('property').isIdentifier({ name: 'type' })) return false;
    const fn = pickerFunction(call);
    const type = call.scope.getBinding('type');
    if (!fn || !type?.constant || type.path.node !== fn.params[1]) return false;
    const name = fn.id.name;
    return (
      (name === 'getDateInfo' && !args) || (name === 'changeDate' && args === 1 && consumed(call))
    );
  }
  const method = parent.node.property.name;
  if (scalar.has(method)) return true;
  if (getter.has(method)) return !args || consumed(call);
  if (method === 'locale')
    return args === 1 && knownLocale(call.get('arguments.0')) && consumed(call);
  return (method === 'startOf' || method === 'add') && consumed(call);
}

// Match the exact ranges linked by Rollup, excluding similarly named
// properties in application code or other copies of the dependency.
function range(state, id) {
  const code = state.opts.modules?.[id]?.code;
  if (!code) return;
  const source = state.file.code;
  const start = source.indexOf(code);
  if (start < 0 || start !== source.lastIndexOf(code)) return;
  return (node) => node.start >= start && node.end <= start + code.length;
}

function privateUsage(decl, state, core, allowed) {
  const consumer = range(state, picker);
  if (!consumer) return false;
  const binding = decl.scope.getOwnBinding('dayjs');
  const en = decl.scope.getOwnBinding('enLocale');
  if (!binding?.constant || binding.path !== decl || !en?.constant || en.references !== 2)
    return false;
  for (const ref of binding.referencePaths) {
    if (core(ref.node)) continue;
    if (!consumer(ref.node)) return false;
    const use = ref.parentPath;
    if (use.isCallExpression() && ref.key === 'callee' && knownArguments(use) && consumed(use))
      continue;
    const call = use.parentPath;
    // extend returns the factory, so even a known plugin can leak it.
    if (
      !call.isCallExpression() ||
      use.key !== 'callee' ||
      !call.parentPath.isExpressionStatement()
    )
      return false;
    if (t.isNodesEquivalent(call.node, setup)) {
      const locale = call.scope.getBinding('en2Locate');
      if (
        !locale?.constant ||
        locale.references !== 1 ||
        !t.isNodesEquivalent(locale.path.node.init, english)
      )
        return false;
      continue;
    }
    if (!use.matchesPattern('dayjs.extend') || call.node.arguments.length !== 1) return false;
    if (!t.isIdentifier(call.node.arguments[0])) return false;
    const plugin = call.scope.getBinding(call.node.arguments[0].name);
    if (!plugin?.constant || !allowed.get(plugin.identifier.name)?.(plugin.path.node)) return false;
  }
  return true;
}

const unused = new Set([
  'dayjs.isDayjs',
  'dayjs.unix',
  'dayjs.en',
  'Utils.i',
  'Utils.l',
  '_proto.isSame',
  '_proto.isAfter',
  '_proto.unix',
  '_proto.get',
  '_proto.toJSON',
  '_proto.toISOString',
  '_proto.toString',
]);

module.exports = () => ({
  name: 'umd-dayjs',
  visitor: {
    VariableDeclarator(decl, state) {
      if (version !== '1.11.9' || !t.isIdentifier(decl.node.id, { name: 'dayjs' })) return;
      const core = range(state, path.join(root, 'index.js'));
      const utils = range(state, path.join(root, 'utils.js'));
      if (!core?.(decl.node) || !utils) return;
      const allowed = new Map(
        plugins.map((name) => [name, range(state, path.join(root, 'plugin', name, 'index.js'))]),
      );
      const weeks = allowed.get('weekOfYear');
      if (!weeks || !privateUsage(decl, state, core, allowed)) return;

      let difference, month;
      decl.scope.path.traverse({
        ExpressionStatement(p) {
          const expr = p.node.expression;
          if (!t.isAssignmentExpression(expr, { operator: '=' })) return;
          if (weeks(p.node) && p.get('expression.left').matchesPattern('proto.weeks'))
            return p.remove();
          const { left } = expr;
          if (
            !core(p.node) ||
            !t.isMemberExpression(left) ||
            left.computed ||
            !t.isIdentifier(left.object)
          )
            return;
          if (unused.has(left.object.name + '.' + left.property.name)) p.remove();
        },
        // Only isoWeek and weekOfYear call diff. Both pass W, but one
        // needs a fractional result. Keep the original UTC offset and
        // rounding code around the week case.
        SwitchStatement(p) {
          if (!core(p.node) || p.getFunctionParent()?.node.id?.name !== 'diff') return;
          const week = p.node.cases.find((item) => t.isIdentifier(item.test, { name: 'W' }));
          if (week && week.consequent.length === 2 && t.isBreakStatement(week.consequent[1]))
            difference = () => p.replaceWith(week.consequent[0]);
        },
        ObjectProperty(p) {
          if (utils(p.node) && t.isIdentifier(p.node.value, { name: 'monthDiff' })) month = p;
        },
      });
      if (difference && month) {
        difference();
        month.remove();
      }
    },
  },
});
