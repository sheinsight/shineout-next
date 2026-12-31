/** @jest-environment node */

it('can initialize the public entry and render a form control in an isolated server module registry', () => {
  // Use one isolated module registry for the component and renderer, independent of browser setup.
  jest.isolateModules(() => {
    const React: typeof import('react') = require('react');
    const { renderToString }: typeof import('react-dom/server') = require('react-dom/server');
    const { Button, Skeleton }: typeof import('shineout') = require('shineout');
    const control = React.createElement(Button, { disabled: true }, 'Save & close');
    const content = renderToString(React.createElement(Skeleton, { loading: false }, control));
    expect(content).toContain('<button');
    expect(content).toContain('disabled=""');
    expect(content).toContain('Save &amp; close');
    const placeholder = renderToString(React.createElement(Skeleton, { loading: true }, control));
    expect(placeholder).toContain('<ul');
    expect(placeholder).not.toContain('<button');
  });
});
