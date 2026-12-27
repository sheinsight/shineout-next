import React from 'react';
import { fireEvent, render } from '@testing-library/react';
import Table from '..';

it.each([true, false])(
  'tracks the measured column widths as Table width changes (virtual=%s)',
  (virtual) => {
    const columns = Array.from({ length: 20 }, (_, i) => ({
      title: 'H' + i,
      width: 100,
      render: () => 'C' + i,
    }));
    const data = [{ id: 1 }];
    const table = (width: number) => (
      <Table
        keygen='id'
        width={width}
        height={300}
        virtual={virtual}
        columns={columns}
        data={data}
        virtualColumn={{ overscan: 0 }}
      />
    );
    const measure = jest
      .spyOn(HTMLElement.prototype, 'offsetWidth', 'get')
      .mockImplementation(function (this: HTMLElement) {
        const width = parseInt(this.closest('table')?.style.width || '0', 10);
        if (this.tagName === 'TABLE') return width;
        if (this.tagName === 'TD' || this.tagName === 'TH')
          return (width === 4000 ? 200 : 100) * (this as HTMLTableCellElement).colSpan;
        return 0;
      });
    try {
      const { container, rerender } = render(table(4000));
      const scroller = virtual
        ? container.querySelector<HTMLElement>('[data-soui-role="scroll"]')!
        : container.querySelector('table')!.parentElement!;
      Object.defineProperties(scroller, {
        clientWidth: { value: 300 },
        clientHeight: { value: 300 },
        scrollWidth: { get: () => parseInt(container.querySelector('table')!.style.width, 10) },
      });
      const labels = (selector: string) =>
        Array.from(container.querySelectorAll(selector), (cell) => cell.textContent).filter(
          Boolean,
        );
      fireEvent.scroll(scroller, { target: { scrollLeft: 1200 } });
      expect(labels('thead th')).toEqual(['H6', 'H7']);
      expect(labels('tbody td')).toEqual(['C6', 'C7']);
      rerender(table(2000));
      expect(labels('tbody td')).toEqual(['C12', 'C13', 'C14']);
      rerender(table(4000));
      expect(labels('tbody td')).toEqual(['C6', 'C7']);
      expect(scroller.scrollLeft).toBe(1200);
    } finally {
      measure.mockRestore();
    }
  },
);
