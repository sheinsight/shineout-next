import React from 'react';
import { render, fireEvent, cleanup } from '@testing-library/react';
import '@testing-library/jest-dom';
import Segmented from '..';
import { Form } from 'shineout';
import mountTest from '../../tests/mountTest';
import { displayTest } from '../../tests/utils';
import SegmentedBase from '../__example__/001-base';
import SegmentedSize from '../__example__/002-size';
import SegmentedBlock from '../__example__/003-block';
import SegmentedDisabled from '../__example__/004-disabled';
import SegmentedObject from '../__example__/005-object';
import SegmentedForm from '../__example__/006-form';
import SegmentedVertical from '../__example__/007-vertical';
import SegmentedShape from '../__example__/008-shape';
import SegmentedIcon from '../__example__/009-icon';
import SegmentedCheckedStyle from '../__example__/010-checked-style';
import SegmentedSemantic from '../__example__/011-semantic';

const SO = 'soui-segmented';
const data = ['Daily', 'Weekly', 'Monthly'];

afterEach(cleanup);

describe('Segmented[Base]', () => {
  displayTest(Segmented as any, 'ShineoutSegmented');
  mountTest(SegmentedBase);
  mountTest(SegmentedSize);
  mountTest(SegmentedBlock);
  mountTest(SegmentedDisabled);
  mountTest(SegmentedObject);
  mountTest(SegmentedForm);
  mountTest(SegmentedVertical);
  mountTest(SegmentedShape);
  mountTest(SegmentedIcon);
  mountTest(SegmentedSemantic);
  mountTest(SegmentedCheckedStyle);

  test('should render items and mark defaultValue as checked', () => {
    const { container } = render(<Segmented keygen data={data} defaultValue='Weekly' />);
    const items = container.querySelectorAll(`.${SO}-item`);
    expect(items).toHaveLength(3);
    const inputs = container.querySelectorAll<HTMLInputElement>('input[type="radio"]');
    expect(inputs[0].checked).toBe(false);
    expect(inputs[1].checked).toBe(true);
    expect(items[1]).toHaveClass(`${SO}-item-checked`);
    expect(container.querySelector('[role="radiogroup"]')).toBeTruthy();
  });

  test('should call onChange with value and data item, and switch checked item', () => {
    const onChange = jest.fn();
    const { container } = render(
      <Segmented keygen data={data} defaultValue='Daily' onChange={onChange} />,
    );
    const inputs = container.querySelectorAll<HTMLInputElement>('input[type="radio"]');
    fireEvent.click(inputs[2]);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][0]).toBe('Monthly');
    expect(onChange.mock.calls[0][1]).toBe('Monthly');
    expect(container.querySelectorAll(`.${SO}-item`)[2]).toHaveClass(`${SO}-item-checked`);
  });

  test('controlled value should not change by itself', () => {
    const { container } = render(<Segmented keygen data={data} value='Daily' />);
    const inputs = container.querySelectorAll<HTMLInputElement>('input[type="radio"]');
    fireEvent.click(inputs[1]);
    expect(container.querySelectorAll(`.${SO}-item`)[0]).toHaveClass(`${SO}-item-checked`);
    expect(container.querySelectorAll(`.${SO}-item`)[1]).not.toHaveClass(`${SO}-item-checked`);
  });

  test('beforeChange return value should replace the new value', () => {
    const onChange = jest.fn();
    const { container } = render(
      <Segmented
        keygen
        data={data}
        defaultValue='Daily'
        beforeChange={() => 'Monthly'}
        onChange={onChange}
      />,
    );
    fireEvent.click(container.querySelectorAll<HTMLInputElement>('input')[1]);
    expect(onChange.mock.calls[0][0]).toBe('Monthly');
  });

  test('disabled=true should disable all items', () => {
    const onChange = jest.fn();
    const { container } = render(
      <Segmented keygen data={data} disabled defaultValue='Daily' onChange={onChange} />,
    );
    container.querySelectorAll<HTMLInputElement>('input').forEach((i) => {
      expect(i.disabled).toBe(true);
    });
    expect(container.querySelector(`.${SO}-wrapper-disabled`)).toBeTruthy();
    fireEvent.click(container.querySelectorAll<HTMLInputElement>('input')[1]);
    expect(onChange).not.toHaveBeenCalled();
  });

  test('disabled function should disable matched items only', () => {
    const { container } = render(
      <Segmented keygen data={data} disabled={(d: string) => d === 'Weekly'} />,
    );
    const inputs = container.querySelectorAll<HTMLInputElement>('input');
    expect(inputs[0].disabled).toBe(false);
    expect(inputs[1].disabled).toBe(true);
    expect(container.querySelectorAll(`.${SO}-item`)[1]).toHaveClass(`${SO}-item-disabled`);
  });

  test('size and block should add classes', () => {
    const { container, rerender } = render(<Segmented keygen data={data} size='small' />);
    expect(container.firstElementChild).toHaveClass(`${SO}-wrapper-small`);
    rerender(<Segmented keygen data={data} size='large' block />);
    expect(container.firstElementChild).toHaveClass(`${SO}-wrapper-large`);
    expect(container.firstElementChild).toHaveClass(`${SO}-wrapper-block`);
  });

  test('vertical and shape should add classes and aria-orientation', () => {
    const { container, rerender } = render(<Segmented keygen data={data} vertical />);
    const root = container.firstElementChild as HTMLElement;
    expect(root).toHaveClass(`${SO}-wrapper-vertical`);
    expect(root.getAttribute('aria-orientation')).toBe('vertical');
    rerender(<Segmented keygen data={data} shape='round' />);
    expect(container.firstElementChild).toHaveClass(`${SO}-wrapper-round`);
    expect(container.firstElementChild).not.toHaveClass(`${SO}-wrapper-vertical`);
    expect(container.firstElementChild?.getAttribute('aria-orientation')).toBeNull();
  });

  test('thumb follows offsetTop/offsetHeight when vertical', () => {
    const define = (key: string, get: () => number) =>
      Object.defineProperty(HTMLElement.prototype, key, { configurable: true, get });
    define('offsetHeight', () => 30);
    define('offsetTop', () => 40);
    define('offsetWidth', () => 100);
    define('offsetLeft', () => 7);
    try {
      const { container, rerender } = render(
        <Segmented keygen data={data} vertical defaultValue='Weekly' />,
      );
      const thumb = container.querySelector<HTMLElement>(`.${SO}-thumb`)!;
      expect(thumb.style.height).toBe('30px');
      expect(thumb.style.transform).toBe('translateY(40px)');
      rerender(<Segmented keygen data={data} defaultValue='Weekly' />);
      const thumb2 = container.querySelector<HTMLElement>(`.${SO}-thumb`)!;
      expect(thumb2.style.width).toBe('100px');
      expect(thumb2.style.transform).toBe('translateX(7px)');
    } finally {
      ['offsetHeight', 'offsetTop', 'offsetWidth', 'offsetLeft'].forEach((k) => {
        delete (HTMLElement.prototype as any)[k];
      });
    }
  });

  test('checkedBold should add the wrapper class only when enabled', () => {
    const { container, rerender } = render(<Segmented keygen data={data} />);
    expect(container.firstElementChild).not.toHaveClass(`${SO}-wrapper-checked-bold`);
    rerender(<Segmented keygen data={data} checkedBold />);
    expect(container.firstElementChild).toHaveClass(`${SO}-wrapper-checked-bold`);
  });

  test('checkedShadow should add the wrapper class only when enabled', () => {
    const { container, rerender } = render(<Segmented keygen data={data} />);
    expect(container.firstElementChild).not.toHaveClass(`${SO}-wrapper-checked-shadow`);
    rerender(<Segmented keygen data={data} checkedShadow />);
    expect(container.firstElementChild).toHaveClass(`${SO}-wrapper-checked-shadow`);
  });

  test('renderItem supports string key and function', () => {
    const objs = [
      { id: 1, name: 'A' },
      { id: 2, name: 'B' },
    ];
    const { container, rerender } = render(
      <Segmented keygen='id' data={objs} format='id' renderItem='name' defaultValue={2} />,
    );
    const labels = container.querySelectorAll(`.${SO}-label`);
    expect(labels[0].textContent).toBe('A');
    expect(labels[1].textContent).toBe('B');
    expect(container.querySelectorAll(`.${SO}-item`)[1]).toHaveClass(`${SO}-item-checked`);
    rerender(
      <Segmented
        keygen='id'
        data={objs}
        format='id'
        renderItem={(d: any, i: number) => `${i}-${d.name}`}
        defaultValue={2}
      />,
    );
    expect(container.querySelectorAll(`.${SO}-label`)[1].textContent).toBe('1-B');
  });

  test('className, style and semantic classNames/styles should be applied', () => {
    const { container } = render(
      <Segmented
        keygen
        data={data}
        defaultValue='Daily'
        className='my-seg'
        style={{ width: 300 }}
        classNames={{ root: 'sem-root', item: 'sem-item', label: 'sem-label', thumb: 'sem-thumb' }}
        styles={{ root: { color: 'red' }, label: { fontWeight: 700 } }}
      />,
    );
    const root = container.firstElementChild as HTMLElement;
    expect(root).toHaveClass('my-seg', 'sem-root');
    expect(root.style.width).toBe('300px');
    expect(root.style.color).toBe('red');
    expect(container.querySelectorAll('.sem-item')).toHaveLength(3);
    expect((container.querySelector('.sem-label') as HTMLElement).style.fontWeight).toBe('700');
  });

  test('radios in a group should share the same name after mount', () => {
    const { container } = render(<Segmented keygen data={data} />);
    const names = Array.from(container.querySelectorAll<HTMLInputElement>('input')).map(
      (i) => i.name,
    );
    expect(names[0]).toBeTruthy();
    expect(new Set(names).size).toBe(1);
  });

  test('should not render thumb when nothing is selected', () => {
    const { container } = render(<Segmented keygen data={data} />);
    expect(container.querySelector(`.${SO}-thumb`)).toBeNull();
  });

  test('works in Form and reads value from Form', () => {
    const onSubmit = jest.fn();
    const { container } = render(
      <Form value={{ period: 'Weekly' }} onSubmit={onSubmit}>
        <Segmented name='period' keygen data={data} />
        <button type='submit'>submit</button>
      </Form>,
    );
    const inputs = container.querySelectorAll<HTMLInputElement>('input[type="radio"]');
    expect(inputs[1].checked).toBe(true);
    fireEvent.click(inputs[2]);
    expect(container.querySelectorAll(`.${SO}-item`)[2]).toHaveClass(`${SO}-item-checked`);
  });
});
