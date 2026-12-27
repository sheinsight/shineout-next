import { render, cleanup, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import { Sticky, Alert } from 'shineout';
import React from 'react';
import { displayTest, styleTest } from '../../tests/utils';

afterEach(cleanup);

const StickyTest = (props: React.ComponentProps<typeof Sticky>) => (
  <div id='sticky_element'>
    <Sticky {...props}>
      <Alert>
        <h3>Some content.</h3>
        Sticky 20px to top.
      </Alert>
    </Sticky>
  </div>
);

describe('Sticky[Base]', () => {
  displayTest(Sticky, 'ShineoutSticky');
  test('uses the requested top offset in CSS mode', () => {
    const { container } = render(<StickyTest top={20} css />);
    expect(container.querySelector('#sticky_element')?.firstElementChild).toHaveStyle({
      position: 'sticky',
      top: '20px',
    });
  });
  test('supports both offsets inside a legacy target container', () => {
    const { container, getAllByText } = render(
      <div id='sticky_element' style={{ height: 400, overflow: 'auto' }}>
        <div style={{ height: 1600 }}>
          <div style={{ height: 600 }}></div>
          <Sticky top={0} bottom={0} target='#sticky_element'>
            <Alert style={{ marginBottom: 0 }} type='info'>
              Sticky to element
            </Alert>
          </Sticky>
        </div>
      </div>,
    );
    const scroller = container.querySelector('#sticky_element')!;
    fireEvent.scroll(scroller, { target: { scrollTop: 700 } });
    expect(getAllByText('Sticky to element')).toHaveLength(1);
    expect(scroller.firstElementChild?.lastElementChild).toHaveStyle({
      position: 'sticky',
      top: '0px',
      bottom: '0px',
    });
  });
});
describe('Sticky[Css]', () => {
  test('should render when set css', () => {
    const { container } = render(<StickyTest css />);
    const stickyElement = container.querySelector('#sticky_element');
    styleTest(stickyElement?.firstElementChild as Element, 'z-index: 900; position: sticky;');
  });
});
