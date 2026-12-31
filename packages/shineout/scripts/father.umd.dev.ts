import { defineConfig } from 'father';
export default defineConfig({
  // Match the supported browsers instead of Father's default IE 11 target.
  targets: { chrome: 49, firefox: 83, safari: 13, edge: 16, opera: 36 },
  umd: {
    name: 'Shineout',
    output: 'dist/umd1',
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
      memo.output.filename('shineout.js');
      memo.optimization.minimize(false);
      return memo;
    },
  },
});
