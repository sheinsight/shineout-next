# Building the modern UMD bundle

Run `pnpm run build:umd:modern` at the workspace root after installing dependencies.
If you also run `pnpm run build:pkg`, run it first because it cleans the output directory.

The modern build targets Chrome and Edge 80, Firefox 83 and Safari 14. It keeps all
components, both themes and the built-in icons. It uses the existing `Shineout`
global, AMD and CommonJS interfaces. React and ReactDOM are the only external
modules. JSX calls the supplied React instance's `createElement` and uses its
`Fragment`. This avoids embedding a version-specific React JSX runtime. For
imperative overlays, the supplied ReactDOM must provide either `createRoot` or
the legacy `render` API. The regular build keeps its existing browser targets.

The command writes the following files to `packages/shineout/dist/dist/`.

- Load `shineout.modern.min.js` after React and ReactDOM. The script contains the
  component code and styles and makes no requests for additional chunks.
- Serve `shineout.modern.min.js.gz` as the HTTP gzip representation of the same
  script for clients that accept gzip. Set the Content-Encoding header to
  `gzip`, use a JavaScript content type and vary responses by Accept-Encoding.
  The browser handles decompression. The application only loads one script.
- Keep `shineout.modern.min.js.map` for debugging.

The build reports uncompressed bytes, Node's default gzip bytes and the gzip
size produced by Zopfli at build time. It checks the module interfaces and
theme values in isolated JavaScript contexts with dynamic code generation
disabled. It also checks that the precompressed file decompresses to the
exact JavaScript output. As with the regular UMD, JSS needs permission to
insert styles into the document.

The modern bundle uses a smaller default JSS preset and a private hook for
the library's static rules. Within each provider, consumers of a component
share its sheet. The hook registers styles during server rendering. On the
client it detaches a sheet when its last consumer unmounts, unless the
`keepStyleSheet` setting keeps the sheet mounted. A JSS instance passed to
`JssProvider` keeps its own plugins. When adding styles, run
`pnpm exec jest --runInBand modern-umd.spec.ts static-react-jss.spec.tsx`
from the workspace root. The tests cover provider changes and check that each
built-in sheet is static and matches the regular preset's CSS and class names.
Check new browser-specific properties in the target browsers as well.

The modern build shares a function across Button or Tag color variants whose
ordered properties and shade rules match. Other variants keep their literal
values and original positions. Only private intermediate maps use a null
prototype. The theme entry builds CSS variables in component order. Rollup
can omit the merged raw aliases when the named export is unused.
For shared properties the source map points to the first matching
variant. After editing the palette transform, run
`pnpm exec jest --runInBand theme-palettes.spec.ts` and rebuild the modern UMD.

The hooks utility entry only re-exports symbols. Destructuring its namespace
can make Rollup create an extra frozen object. The modern build turns simple
top-level const bindings into individual property reads and checks that the
namespace stays out of the bundle. Keep the public `utils` export separate.
Use `pnpm exec jest --runInBand hook-imports.spec.ts` to test the transform.

The modern UMD includes a private copy of Day.js for DatePicker. The build
recognizes the picker’s use of Day.js 1.11.9 and its seven plugins. Only
`isoWeek` and `weekOfYear` call `diff`, both in weeks. The transform keeps
the original offset and rounding logic and removes the other units and
unused methods. The two computed lookups in `getDateInfo` and `changeDate`
rely on the picker’s `DateMode` contract. Recheck these lookups when adding
a mode. Changes to the dependency version, plugins, locales or use of
Day.js instances can cause the build to retain the full implementation.
Run `TZ=America/New_York pnpm exec jest --runInBand umd-dayjs.spec.ts` to
cover the daylight saving transition as well as the fallback cases.

The final naming pass uses the 32 KiB gzip window to estimate which
equal-length ASCII names make adjacent code compress better. The first
passes keep frequently used names fixed. Later passes consider them too,
alternating two estimates of match costs. A repeated reference can still
match its source after both change. Distinct single-letter names in the
same scope cannot match each other, even if they swap names.

These passes add build time. Their scratch arrays stay on the build
machine. Babel tracks the bindings and Terser checks the declaration
offsets of the resulting references. The script keeps the original source
map columns. As with other minified code, do not rely on a function's
inferred name.

Use the actual precompressed output to check the 220 kB budget after
changes to the bundle. From the workspace root, run

```sh
file=packages/shineout/dist/dist/shineout.modern.min.js
gzip -dc "$file.gz" | cmp - "$file"
test "$(wc -c < "$file.gz")" -le 220000
```

A server that recompresses the script can produce a different size.

Parameter initializers can refer to an outer variable even if the
function body declares another variable with that name. In that case
the build skips Terser's compression passes for the chunk. This preserves
the order of reads and writes and can increase bundle size. Check the
reported sizes after changes to default parameters. Run
`pnpm exec jest --runInBand umd-local-names.spec.ts umd-constants.spec.ts`
to test short names, parameter scopes and the gzip window boundary.
