import { defineConfig } from 'father';

type TerserArgs = [{ terserOptions: { compress?: Record<string, unknown> } }];

export default defineConfig({
  // Match the supported browsers instead of Father's default IE 11 target.
  targets: { chrome: 49, firefox: 83, safari: 13, edge: 16, opera: 36 },
  umd: {
    name: 'Shineout',
    output: 'dist/umd2',
    externals: {
      react: {
        root: 'React',
        commonjs2: 'react',
        commonjs: 'react',
        amd: 'react',
      },
      'react-dom': {
        root: 'ReactDOM',
        commonjs2: 'react-dom',
        commonjs: 'react-dom',
        amd: 'react-dom',
      },
    },
    postcssOptions: {},
    sourcemap: true,
    chainWebpack: (memo) => {
      memo.output.filename('shineout.min.js');
      memo.optimization.minimize(true);
      memo.optimization.minimizer('js-terser').tap((args: TerserArgs) => {
        const options = args[0].terserOptions;
        options.compress = { ...options.compress, passes: 3 };
        return args;
      });
      return memo;
    },
  },
});
