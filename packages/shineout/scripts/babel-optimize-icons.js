const path = require('path');
const { optimize } = require('svgo');
const { parsePathData, stringifyPathData } = require('svgo/lib/path');

const icons = path.resolve(__dirname, '../../base/src/icons/icons.tsx');

// Relative curves start at the origin. A zero cross product puts a
// control on the line through both endpoints. A zero-length chord also
// needs protection because a single curve can enclose a narrow loop.
function controlsOnChord(args) {
  const [a, b, c, d, x, y] = (args.length === 4 ? [0, 0, ...args] : args).map((v) =>
    Math.round(v * 1000),
  );
  return a * y === b * x && c * y === d * x;
}

// Keep small details (e.g. calendar dots) on the three-decimal grid. For
// longer paths, only round the handles of relative cubic curves. Endpoints
// stay fixed, so later relative commands do not accumulate rounding error.
function shortenControls(pathData) {
  if (pathData.length < 384) return pathData;
  const commands = parsePathData(pathData);
  const print = () => stringifyPathData({ pathData: commands, precision: 3 });
  if (!commands.length || print() !== pathData) return pathData;
  for (const { command, args } of commands) {
    if (command !== 'c' && command !== 's') continue;
    // A smooth curve reflects the preceding handle. If the explicit
    // control is on the chord before or after rounding, retain both.
    if (controlsOnChord(args)) {
      if (command === 's') return pathData;
      continue;
    }
    for (let i = 0; i < args.length - 2; i++) {
      // A handle aligned with its endpoint must stay aligned. Also avoid
      // crossing the endpoint or collapsing a short tangent to zero.
      const anchor = i < args.length - 4 ? 0 : args[i + 2];
      // Round from integer thousandths to avoid binary drift at half steps.
      const thousandths = Math.round(args[i] * 1000);
      const rounded = Math.round(thousandths / 10) / 100;
      if (Math.sign(rounded - anchor) === Math.sign(args[i] - anchor)) args[i] = rounded;
    }
    if (controlsOnChord(args)) return pathData;
  }
  const result = print();
  return result.length < pathData.length ? result : pathData;
}

// Limit the rewrite to static path data in the built-in icon set. Keep curves
// and subpaths intact instead of fitting new arcs or straightening curves.
module.exports = () => ({
  name: 'optimize-builtin-icons',
  visitor: {
    Program(program, state) {
      if (state.filename !== icons) return;
      program.traverse({
        StringLiteral(literal) {
          const { node, parentPath } = literal;
          const attribute = parentPath.isJSXAttribute() && parentPath.node.name.name === 'd';
          if (!attribute && !parentPath.isArrayExpression()) return;
          if (!/^M[\d .,+\-ACHLMQSTVZachlmqstvz]+$/.test(node.value)) return;

          const { data } = optimize(`<svg><path d="${node.value}"/></svg>`, {
            plugins: [
              {
                name: 'convertPathData',
                params: {
                  floatPrecision: 3,
                  makeArcs: false,
                  straightCurves: false,
                  convertToQ: false,
                  // Repeated relative deltas compress better across similar
                  // icons. Keep cubic curves, including the SVG shorthand.
                  utilizeAbsolute: false,
                  curveSmoothShorthands: true,
                  applyTransforms: false,
                },
              },
            ],
          });
          const match = data.match(/ d="([^"]+)"/);
          if (match && match[1].length < node.value.length) node.value = shortenControls(match[1]);
        },
      });
    },
  },
});
