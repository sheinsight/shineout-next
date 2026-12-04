/** @jest-environment node */

import React from 'react';
import { renderToString } from 'react-dom/server';
import Segmented from '../../../../base/src/segmented';

test('renders items on the server without thumb', () => {
  const html = renderToString(
    <Segmented keygen data={['A', 'B']} defaultValue='A' />,
  );
  expect(html).toContain('radiogroup');
  expect(html).toContain('A');
  expect(html).toContain('B');
});
