import React from 'react';
import { render, cleanup, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import Select from '..';
import { classLengthTest } from '../../tests/structureTest';
import {
  attributesTest,
  classTest,
  createClassName,
  delay,
  displayTest,
  snapshotTest,
  styleContainTest,
  styleContentTest,
  styleTest,
  textContentTest,
} from '../../tests/utils';
import mountTest from '../../tests/mountTest';
import SelectBase from '../__example__/01-01-base';
import SelectMultiple from '../__example__/01-02-multiple';
import SelectAutoAdapt from '../__example__/02-auto-adapt';
import SelectFormat from '../__example__/03-01-format';
import SelectBigData from '../__example__/04-bigdata';
import SelectSize from '../__example__/05-size';
import SelectGroup from '../__example__/06-group-1';
import SelectDisabled from '../__example__/07-disabled';
import SelectTree from '../__example__/08-tree';
import SelectCreate from '../__example__/09-create';
import SelectFilter from '../__example__/10-01-filter';
import SelectTreeMore from '../__example__/10-04-tree';
import SelectAbsolute from '../__example__/11-absolute';
// import SelectGroupMore from '../__example__/13-group';
import SelectInnerTitle from '../__example__/14-inner-title';
import SelectLoading from '../__example__/15-loading';
import SelectCustomRender from '../__example__/16-custom-render';
import SelectCustomResult from '../__example__/17-custom-result-1';
import SelectCustomUnmatch from '../__example__/18-custom-unmatch';

const SO_PREFIX = 'select';
const originClasses = [
  'wrapper',
  'resultWrapper',
  'result',
  'resultTextWrapper',
  'space',
  'arrowIcon',
  'pickerWrapper',
  'list',
  'virtualList',
  'option',
  'optionInner',
  'placeholder',
  'clearIcon',
  'tag',
  'checkedIcon',
  'optionGroupTitle',
  'columns',
  'columnsOption',
  'columnsRadio',
  'columnsCheckbox',
  'loading',
  'header',
  'columnsTitle',
  'inputMirror',
  'tree',
  'treeOption',
];
const originItemClasses = [
  'clearable',
  'wrapperPaddingBox',
  'wrapperInnerTitleTop',
  'wrapperInnerTitleBottom',
  'controlKeyboard',
  'optionHover',
  'wrapperFocus',
  'arrowIconOpen',
  'ellipsis',
  'optionActive',
  'multiple',
  'wrapperSmall',
  'wrapperLarge',
  'wrapperUnderline',
  'wrapperDisabled',
  'optionDisabled',
  'wrapperOpen',
  'wrapperEmpty',
];
const {
  wrapper,
  clearable,
  resultWrapper,
  wrapperPaddingBox,
  wrapperInnerTitleTop,
  wrapperInnerTitleBottom,
  result,
  resultTextWrapper,
  space,
  arrowIcon,
  pickerWrapper,
  list,
  controlKeyboard,
  virtualList,
  option,
  optionInner,
  optionHover,
  wrapperFocus,
  arrowIconOpen,
  placeholder,
  ellipsis,
  optionActive,
  clearIcon,
  multiple,
  tag,
  checkedIcon,
  wrapperSmall,
  wrapperLarge,
  optionGroupTitle,
  wrapperUnderline,
  columns: columnsClassName,
  columnsOption,
  columnsRadio,
  columnsCheckbox,
  loading,
  header,
  columnsTitle,
  inputMirror,
  tree,
  treeOption,
  wrapperDisabled,
  optionDisabled,
  wrapperOpen,
  wrapperEmpty
} = createClassName(SO_PREFIX, originClasses, originItemClasses);

const { text: treeText, content: treeContent } = createClassName('tree', ['text', 'content'], ['']);

const {
  wrapper: popoverWrapper
} = createClassName('popover', ['wrapper'], [''])

const {
  wrapper: tagWrapper
} = createClassName('tag', ['wrapper'], [''])

const defaultSelectPickerOpen = {
  zIndex: '1051',
  display: 'block',
  width: '100%',
  top: 'calc(100% + 4px)',
  left: '0px',
  transform: 'scaleY(1)',
  "transform-origin": "center top",
  "transition": "transform 240ms ease-in-out ,opacity 120ms ease-in-out",
}

const testDataObject = [
  { id: 1, city: 'Pune' },
  { id: 2, city: 'Accra' },
  { id: 3, city: 'Dhaka' },
];

const testData = ['red', 'orange', 'yellow', 'green', 'cyan', 'blue', 'violet', 'pink'];
const SelectTest = (props: any) => <Select keygen data={testData} {...props} />;

const groupData = [
  { value: 'Mars', group: '3' },
  { value: 'China', group: '2' },
  { value: 'Beijing', group: '1' },
  { value: 'Shanghai', group: '1' },
];
const groupBy = (d: { value: string; group: string }) => {
  if (d.group === '1') return 'City';
  if (d.group === '2') return 'Country';
  return 'Other';
};

const treeData = [
  {
    id: '1',
    title: 'node 1',
    children: [
      {
        id: '1-1',
        title: 'node 1-1',
        children: [
          { id: '1-1-1', title: 'node 1-1-1' },
          { id: '1-1-2', title: 'node 1-1-2' },
        ],
      },
      { id: '1-2', title: 'node 1-2' },
    ],
  },
  {
    id: '2',
    title: 'node 2',
  },
];

beforeAll(() => {
  jest.useFakeTimers();
});
afterAll(() => {
  jest.runAllTimers();
});
afterEach(cleanup);
mountTest(<SelectTest />);

describe('Select[Base]', () => {
  displayTest(Select as React.FC<any>, 'ShineoutSelect');
  snapshotTest(<SelectBase />);
  snapshotTest(<SelectMultiple />, 'about multiple');
  snapshotTest(<SelectAutoAdapt />, 'about autoAdapt');
  snapshotTest(<SelectFormat />, 'about format');
  snapshotTest(<SelectBigData />, 'about big data');
  snapshotTest(<SelectSize />, 'about size');
  snapshotTest(<SelectGroup />, 'about group');
  snapshotTest(<SelectDisabled />, 'about disabled');
  snapshotTest(<SelectTree />, 'about tree');
  snapshotTest(<SelectCreate />, 'about create');
  snapshotTest(<SelectFilter />, 'about filter');
  snapshotTest(<SelectTreeMore />, 'about tree more');
  snapshotTest(<SelectAbsolute />, 'about absolute');
  // snapshotTest(<SelectGroupMore />, 'about group more');
  snapshotTest(<SelectInnerTitle />, 'about inner title');
  snapshotTest(<SelectLoading />, 'about loading');
  snapshotTest(<SelectCustomRender />, 'about custom render');
  snapshotTest(<SelectCustomResult />, 'about custom result');
  snapshotTest(<SelectCustomUnmatch />, 'about custom unmatch');

  test('should render when set className and style', () => {
    const className = 'test';
    const style = { color: 'red' };
    const styleStr = 'color: red;';
    const { container } = render(<SelectTest className={className} style={style} />);
    const selectWrapper = container.querySelector(wrapper)!;
    classTest(selectWrapper, className);
    styleTest(selectWrapper, styleStr);
  });
  test('should render default', async () => {
    const { container } = render(<SelectTest />);
    const selectWrapper = container.querySelector(wrapper)!;
    // classTest(selectWrapper, clearable);
    attributesTest(selectWrapper, 'data-soui-input-border', 'true');
    const selectResultWrapper = container.querySelector(resultWrapper)!;
    classTest(selectResultWrapper, wrapperPaddingBox);
    classTest(selectResultWrapper, wrapperInnerTitleTop);
    classTest(selectResultWrapper, wrapperInnerTitleBottom);
    const selectResult = container.querySelector(result)!;
    classLengthTest(selectResult.querySelector(resultTextWrapper)!, space, 1);
    const selectArrowIcon = selectWrapper.querySelector(arrowIcon)!;
    classLengthTest(selectArrowIcon, 'svg', 1);

    fireEvent.click(selectResult);
    await waitFor(async () => {
      await delay(200);
    });

    classTest(selectWrapper, wrapperOpen);
    const selectPickerWrapper = selectWrapper.querySelector(pickerWrapper)!;
    attributesTest(selectPickerWrapper, 'data-sheinx-animation-duration', 'fast');
    attributesTest(selectPickerWrapper, 'data-sheinx-animation-type', 'scale-y');
    styleContainTest(selectPickerWrapper, defaultSelectPickerOpen);
    const selectList = selectPickerWrapper.querySelector(list)!;
    classTest(selectList, controlKeyboard);

    const selectVirtualList = selectList.querySelector(virtualList)!;
    styleTest(selectVirtualList, 'transform: translate3d(0, -0px, 0); padding-top: 4px; padding-bottom: 4px;');
    const selectOptions = selectVirtualList.querySelectorAll(option);
    selectOptions.forEach((option, index) => {
      classTest(option, `option-${index}`);
      attributesTest(option, 'title', testData[index]);
      textContentTest(option.querySelector(optionInner)!, testData[index]);
      if (index === 0) {
        classTest(option, optionHover);
      }
    });

    classTest(selectWrapper.querySelector(arrowIcon)!, arrowIconOpen);
    fireEvent.click(selectOptions[1]);
    await waitFor(async () => {
      await delay(200);
    });
    textContentTest(selectResult, testData[1]);
    classTest(selectWrapper, wrapperOpen, false);

    classTest(selectWrapper, wrapperFocus, false);
    classTest(selectWrapper.querySelector(arrowIcon)!, arrowIconOpen, false);
    fireEvent.click(selectArrowIcon);
    await waitFor(async () => {
      await delay(200);
    });

    classTest(selectWrapper, wrapperOpen);
    classTest(selectWrapper.querySelector(arrowIcon)!, arrowIconOpen);
    classTest(selectOptions[1].querySelector(optionInner)!, optionActive);
  });
  test('should render when set width and height', async () => {
    const width = 200;
    const height = 200;
    const { container } = render(<SelectTest width={width} height={height} />);
    const selectWrapper = container.querySelector(wrapper)!;
    styleTest(selectWrapper, `width: ${width}px;`);
    const selectResult = container.querySelector(result)!;
    fireEvent.click(selectResult);
    await waitFor(async () => {
      await delay(200);
    });
    const selectList = selectWrapper.querySelector(list)!;
    styleTest(selectList.firstElementChild!, `height: ${height}px;`);
  });
  test('should render when set placeholder', () => {
    const placeholderStr = 'test';
    const { container } = render(<SelectTest placeholder={placeholderStr} />);
    const selectResult = container.querySelector(result)!;
    const selectplaceholder = selectResult.querySelector(placeholder)!;
    classTest(selectplaceholder, ellipsis);
    textContentTest(selectplaceholder, placeholderStr);
  });
  test('should render when set renderItem', () => {
    const { container } = render(
      <SelectTest open renderItem={(item: string) => `test-${item}`} />,
    );
    const labels = container.querySelectorAll(optionInner);
    expect(Array.from(labels, (label) => label.textContent)).toEqual([
      'test-red',
      'test-orange',
      'test-yellow',
      'test-green',
      'test-cyan',
      'test-blue',
      'test-violet',
      'test-pink',
    ]);
    fireEvent.click(labels[1]);
    expect(container.querySelector(result)).toHaveTextContent('test-orange');
  });
  test('should render when set autoAdapt', () => {
    const { container, rerender } = render(<SelectTest open autoAdapt />);
    const popup = container.querySelector<HTMLElement>(pickerWrapper)!;
    expect(popup.style.minWidth).toBe('100%');
    expect(popup.style.width).toBe('');
    rerender(<SelectTest open autoAdapt={false} />);
    expect(popup.style.width).toBe('100%');
    expect(popup.style.minWidth).toBe('');
  });
  test('should render when set size is small', () => {
    const size = 'small';
    const { container } = render(<SelectTest size={size} />);
    const selectWrapper = container.querySelector(wrapper)!;
    classTest(selectWrapper, wrapperSmall);
  });
  test('should render when set size is large', () => {
    const size = 'large';
    const { container } = render(<SelectTest size={size} />);
    const selectWrapper = container.querySelector(wrapper)!;
    classTest(selectWrapper, wrapperLarge);
  });
  test('should render when set value/onChange/format', async () => {
    const App = () => {
      const [value, setValue] = React.useState();
      return (
        <div>
          <div className='test'>{value}</div>
          <SelectTest
            data={testDataObject}
            keygen='id'
            format='id'
            value={value}
            onChange={setValue}
            renderItem='city'
            prediction={(v: any, d: any) => v === d.id}
          />
        </div>
      );
    };
    const { container } = render(<App />);
    const selectWrapper = container.querySelector(wrapper)!;
    const selectResult = container.querySelector(result)!;
    fireEvent.click(selectResult);
    await waitFor(async () => {
      await delay(200);
    });
    const selectOptions = selectWrapper.querySelectorAll(option);
    fireEvent.click(selectOptions[1]);
    await waitFor(async () => {
      await delay(200);
    });
    textContentTest(container.querySelector('.test')!, `${testDataObject[1].id}`);
  });
  test('should render when set onChange with all parameters', async () => {
    const onChange = jest.fn();
    const App = () => {
      const [value, setValue] = React.useState<number>();
      return (
        <SelectTest
          data={testDataObject}
          keygen='id'
          format='id'
          value={value}
          onChange={(id: number, city: (typeof testDataObject)[number], checked: boolean) => {
            onChange(id, city, checked);
            setValue(id);
          }}
          renderItem='city'
          prediction={(v: number, d: (typeof testDataObject)[number]) => v === d.id}
        />
      );
    };

    const { container, findByText } = render(<App />);
    fireEvent.click(container.querySelector(result)!);
    fireEvent.click(await findByText('Accra'));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(2, { id: 2, city: 'Accra' }, true);
    expect(container.querySelector(result)).toHaveTextContent('Accra');
  });
  test('should render when set groupBy', async () => {
    const { container } = render(
      <SelectTest
        data={groupData}
        groupBy={groupBy}
        keygen='value'
        format='value'
        prediction={(v: any, d: any) => v === d.value}
        renderItem='value'
      />,
    );
    const selectWrapper = container.querySelector(wrapper)!;
    const selectResult = container.querySelector(result)!;
    fireEvent.click(selectResult);
    await waitFor(async () => {
      await delay(200);
    });
    classLengthTest(selectWrapper, optionGroupTitle, 3);
  });
  test('should render when set renderUnmatched', () => {
    const unMatchStr = 'test';
    const { container } = render(
      <SelectTest defaultValue='redddd' renderUnmatched={() => <div>{unMatchStr}</div>} />,
    );
    const selectWrapper = container.querySelector(wrapper)!;
    textContentTest(selectWrapper.querySelector(result)!, unMatchStr);
  });
  test('should render when set underline', () => {
    const { container } = render(<SelectTest underline />);
    const selectWrapper = container.querySelector(wrapper)!;
    classTest(selectWrapper, wrapperUnderline);
  });
  test('should render when set showArrow is false', () => {
    const { container } = render(<SelectTest showArrow={false} />);
    const selectWrapper = container.querySelector(wrapper)!;
    classLengthTest(selectWrapper, arrowIcon, 0);
  });
  test('should render when set renderResult', async () => {
    const renderResult = (d: any) => `text-${d}`;
    const { container } = render(<SelectTest renderResult={renderResult} />);
    const selectWrapper = container.querySelector(wrapper)!;
    const selectResult = container.querySelector(result)!;
    fireEvent.click(selectResult);
    await waitFor(async () => {
      await delay(200);
    });
    const selectOptions = selectWrapper.querySelectorAll(option);
    fireEvent.click(selectOptions[1]);
    await waitFor(async () => {
      await delay(200);
    });
    textContentTest(selectWrapper.querySelector(result)!, renderResult(testData[1]));
  });
  test('should render when set optionWidth', async () => {
    const optionWidth = 200;
    const { container } = render(<SelectTest optionWidth={optionWidth} />);
    const selectResult = container.querySelector(result)!;
    fireEvent.click(selectResult);
    await waitFor(async () => {
      await delay(200);
    });
    styleContentTest(container.querySelector(pickerWrapper)!, `width: ${optionWidth}px;`);
  });
  test('should render when set clearable', async () => {
    const { container } = render(<SelectTest clearable />);
    const selectWrapper = container.querySelector(wrapper)!;
    const selectResult = container.querySelector(result)!;
    fireEvent.click(selectWrapper.querySelector(result)!)
    await waitFor(async () => {
      await delay(200);
    });
    classLengthTest(selectWrapper, clearIcon, 0);
    classTest(selectWrapper, clearable)
    classTest(selectWrapper, wrapperOpen)
    const selectOptions = selectWrapper.querySelectorAll(option);
    fireEvent.click(selectOptions[1]);
    await waitFor(async () => {
      await delay(200);
    });
    classTest(selectWrapper, wrapperOpen, false)
    textContentTest(selectResult, testData[1]);
    classTest(selectWrapper, wrapperEmpty, false)
    fireEvent.mouseEnter(selectWrapper.querySelector(arrowIcon)!);
    classLengthTest(selectWrapper, clearIcon, 1);
    fireEvent.click(selectWrapper.querySelector(clearIcon)!);
    await waitFor(async () => {
      await delay(200);
    });
    classLengthTest(selectWrapper, clearIcon, 0);
    classTest(selectWrapper, wrapperEmpty)
  });
  test('should render when set renderOptionList', async () => {
    const className = 'test';
    const renderOptionList = (d: any) => <div className='test'>{d}</div>;
    const { container } = render(<SelectTest renderOptionList={renderOptionList} />);
    const selectWrapper = container.querySelector(wrapper)!;
    fireEvent.click(selectWrapper.querySelector(result)!)
    await waitFor(async () => {
      await delay(200);
    });
    const selectList = selectWrapper.querySelector(list)!;
    classTest(selectList.parentElement!, className);
  });
  test('should render when set header and footer', async () => {
    const headerContent = 'header';
    const footerContent = 'footer';
    const className = 'test';
    const header = <div className={className}>{headerContent}</div>;
    const footer = <div className={className}>{footerContent}</div>;
    const { container } = render(<SelectTest header={header} footer={footer} />);
    const selectWrapper = container.querySelector(wrapper)!;
    fireEvent.click(selectWrapper.querySelector(result)!)
    await waitFor(async () => {
      await delay(200);
    });
    const selectMore = selectWrapper.querySelectorAll(`.${className}`)!;
    expect(selectMore.length).toBe(2);
    textContentTest(selectMore[0], headerContent);
    textContentTest(selectMore[1], footerContent);
  });
  test('should render when set loading', async () => {
    const { container } = render(<SelectTest loading />);
    fireEvent.click(container.querySelector(arrowIcon)!)
    await waitFor(async () => {
      await delay(200);
    });
    const selectWrapper = container.querySelector(wrapper)!;
    classLengthTest(selectWrapper, loading, 1);
  });
  test('should render when set innerTitle', () => {
    const innerTitle = 'test';
    render(<SelectTest innerTitle={innerTitle} />);
    const selectInnerTitles = screen.getAllByText(innerTitle);
    expect(selectInnerTitles.length).toBe(2);
  });
  test('should render when mouseEnter li', async () => {
    const { container, findByText, getByText } = render(<SelectTest />);
    fireEvent.click(container.querySelector(result)!);
    const yellow = (await findByText('yellow')).closest(option)!;
    const orange = getByText('orange').closest(option)!;
    fireEvent.mouseMove(yellow);
    fireEvent.mouseEnter(yellow);
    expect(yellow).toHaveClass(optionHover);
    expect(getByText('red').closest(option)).not.toHaveClass(optionHover);
    fireEvent.mouseEnter(orange);
    expect(orange).toHaveClass(optionHover);
    expect(yellow).not.toHaveClass(optionHover);
  });
});
describe('Select[Multiple]', () => {
  test('should render when set multiple', async () => {
    const { container } = render(<SelectTest multiple />);
    const selectWrapper = container.querySelector(wrapper)!;
    const selectResultWrapper = container.querySelector(resultWrapper)!;
    classTest(selectWrapper, multiple);
    fireEvent.click(selectResultWrapper);
    await waitFor(async () => {
      await delay(200);
    });
    const selectOptions = selectWrapper.querySelectorAll(option);
    fireEvent.click(selectOptions[1]);
    await waitFor(async () => {
      await delay(200);
    });
    const selectTags = selectResultWrapper.querySelectorAll(tag);
    expect(selectTags.length).toBe(1);
    textContentTest(selectTags[0], testData[1]);
    classLengthTest(selectOptions[1], checkedIcon, 1);
    fireEvent.click(selectOptions[2]);
    await waitFor(async () => {
      await delay(200);
    });
    expect(selectResultWrapper.querySelectorAll(tag).length).toBe(2);
    fireEvent.click(selectOptions[2]);
    await waitFor(async () => {
      await delay(200);
    });
    expect(selectResultWrapper.querySelectorAll(tag).length).toBe(1);
  });
  test('should render when set separator', async () => {
    const separator = '/';
    const App = () => {
      const [value, setValue] = React.useState();
      return (
        <div>
          <div className='test'>{value}</div>
          <SelectTest value={value} onChange={setValue} multiple separator={separator} />
        </div>
      );
    };
    const { container } = render(<App />);
    const selectWrapper = container.querySelector(wrapper)!;
    fireEvent.click(selectWrapper.querySelector(result)!)
    await waitFor(async () => {
      await delay(200);
    });
    const selectOptions = selectWrapper.querySelectorAll(option);
    fireEvent.click(selectOptions[1]);
    fireEvent.click(selectOptions[2]);
    await waitFor(async () => {
      await delay(200);
    });
    textContentTest(container.querySelector('.test')!, `${testData[1]}${separator}${testData[2]}`);
  });
  test('should render when set resultClassName', async () => {
    const className = 'test';
    const { container } = render(<SelectTest multiple resultClassName={className} />);
    const selectWrapper = container.querySelector(wrapper)!;
    fireEvent.click(selectWrapper.querySelector(result)!)
    await waitFor(async () => {
      await delay(200);
    });
    const selectOptions = selectWrapper.querySelectorAll(option);
    const selectResultWrapper = container.querySelector(resultWrapper)!;
    fireEvent.click(selectOptions[1]);
    await waitFor(async () => {
      await delay(200);
    });
    classTest(selectResultWrapper.querySelectorAll(tag)[0], className);
  });
});
describe('Select[Columns]', () => {
  test('should render when set columns', async () => {
    const columns = 2;
    const { container } = render(<SelectTest columns={columns} />);
    const selectWrapper = container.querySelector(wrapper)!;
    fireEvent.click(selectWrapper.querySelector(result)!)
    await waitFor(async () => {
      await delay(200);
    });
    const selectColumns = selectWrapper.querySelectorAll(columnsClassName);
    expect(selectColumns.length).toBe(testData.length / columns);
    selectColumns.forEach((item) => {
      const selectColumnsOptions = item.querySelectorAll(columnsOption);
      expect(selectColumnsOptions.length).toBe(columns);
      selectColumnsOptions.forEach((option) => {
        classLengthTest(option, columnsRadio, 1);
      });
    });
    fireEvent.click(selectColumns[0].querySelectorAll('input')[0]);
    await waitFor(async () => {
      await delay(200);
    });
    textContentTest(selectWrapper.querySelector(result)!, testData[0]);
  });
  test('should render when set columns and multiple', async () => {
    const columns = 2;
    const { container } = render(<SelectTest columns={columns} multiple />);
    const selectWrapper = container.querySelector(wrapper)!;
    fireEvent.click(selectWrapper.querySelector(result)!)
    await waitFor(async () => {
      await delay(200);
    });
    const selectColumns = selectWrapper.querySelectorAll(columnsClassName);
    const selectResult = selectWrapper.querySelector(result)!;
    expect(selectColumns.length).toBe(testData.length / columns);
    selectColumns.forEach((item) => {
      const selectColumnsOptions = item.querySelectorAll(columnsOption);
      selectColumnsOptions.forEach((option) => {
        classLengthTest(option, columnsCheckbox, 1);
      });
    });
    fireEvent.click(selectColumns[0].querySelectorAll('input')[0]);
    await waitFor(async () => {
      await delay(200);
    });
    classLengthTest(selectResult, tag, 1);
    textContentTest(selectResult, testData[0]);
    fireEvent.click(selectColumns[0].querySelectorAll('input')[0]);
    await waitFor(async () => {
      await delay(200);
    });
    classLengthTest(selectResult, tag, 0);
    const selectHeader = selectWrapper.querySelector(header)!;
    fireEvent.click(selectHeader.querySelector('input')!);
    await waitFor(async () => {
      await delay(200);
    });
    classLengthTest(selectResult, tag, testData.length);
    fireEvent.click(selectHeader.querySelector('input')!);
    await waitFor(async () => {
      await delay(200);
    });
    classLengthTest(selectResult, tag, 0);
  });
  test('should render when set group in columns', async () => {
    const { container } = render(
      <SelectTest
        data={groupData}
        columns={2}
        groupBy={groupBy}
        keygen='value'
        format='value'
        prediction={(v: any, d: any) => v === d.value}
        renderItem='value'
      />,
    );
    fireEvent.click(container.querySelector(result)!)
    await waitFor(async () => {
      await delay(200);
    });
    classLengthTest(container, columnsClassName, 6);
  });
  test('should render when set columnsTitle in columns', async () => {
    const columnsTitleStr = 'test';
    const { container } = render(
      <SelectTest columns={2} columnsTitle={columnsTitleStr} multiple />,
    );
    fireEvent.click(container.querySelector(result)!)
    await waitFor(async () => {
      await delay(200);
    });
    textContentTest(container.querySelector(columnsTitle)!, columnsTitleStr);
  });
  test('should render when set columnsWidth', () => {
    const { container } = render(<SelectTest open columns={2} columnWidth={100} />);
    expect(container.querySelector(pickerWrapper)).toHaveStyle({ width: '200px' });
    const options = container.querySelectorAll(columnsOption);
    expect(options).toHaveLength(8);
    options.forEach((item) => expect(item).toHaveStyle({ width: '100px' }));
  });
  test('should render when set loading in columns', async () => {
    const { container } = render(<SelectTest columns={2} loading />);
    fireEvent.click(container.querySelector(result)!)
    await waitFor(async () => {
      await delay(200);
    });
    classLengthTest(container, loading, 1);
  });
});
describe('Select[More]', () => {
  test('should render when set compressed/compressedBound/compressedClassName', async () => {
    // TODO: have question
    const compressedClassName = 'test'
    const { container } = render(<SelectTest multiple compressed compressedBound={2} compressedClassName={compressedClassName} />);
    const selectWrapper = container.querySelector(wrapper)!;
    fireEvent.click(selectWrapper.querySelector(result)!)
    await waitFor(async () => {
      await delay(200);
    });
    const selectOptions = selectWrapper.querySelectorAll(option);
    fireEvent.click(selectOptions[1]);
    fireEvent.click(selectOptions[2]);
    fireEvent.click(selectOptions[3]);
    await waitFor(async () => {
      await delay(200);
    });

    classLengthTest(selectWrapper.querySelector(result)!, tag, 3);
    const moreTag = selectWrapper.querySelectorAll(tag)[2]
    textContentTest(moreTag, '+1')
    fireEvent.mouseEnter(selectWrapper.querySelector('.soui-select-result-text-wrapper > span')!)
    await waitFor(async () => {
      await delay(200);
    });
    expect(document.querySelector(popoverWrapper)).toBeInTheDocument()
  });
});
describe('Select[OnCreate/OnFilter]', () => {
  let originalScrollTo: any;
  beforeEach(() => {
    const scrollToSpy = jest.fn();
    originalScrollTo = Element.prototype.scrollTo;

    // Mock scrollTo method
    Element.prototype.scrollTo = scrollToSpy;
  });
  afterEach(() => {
    Element.prototype.scrollTo = originalScrollTo;
  });
  test('should render when set onCreate is true in multiple', async () => {
    const testValue = 'test';
    const { container } = render(<SelectTest onCreate multiple />);
    const selectWrapper = container.querySelector(wrapper)!;
    const selectResultTextWrapper = selectWrapper.querySelector(resultTextWrapper)!;
    fireEvent.click(selectResultTextWrapper);
    await waitFor(async () => {
      await delay(200);
    });
    classLengthTest(selectResultTextWrapper, 'input', 1);
    classLengthTest(selectResultTextWrapper, inputMirror, 1);
    const selectInput = selectResultTextWrapper.querySelector('input')!;
    fireEvent.change(selectInput, { target: { value: testValue } });
    await waitFor(async () => {
      await delay(200);
    });
    attributesTest(selectInput, 'value', testValue);
    textContentTest(selectResultTextWrapper.querySelector(inputMirror)!, testValue);
    const selectVirtualLsit = selectWrapper.querySelector(virtualList)!;
    textContentTest(selectVirtualLsit.firstElementChild!, testValue);
    fireEvent.keyDown(selectWrapper, { keyCode: 13 });
    await waitFor(async () => {
      await delay(200);
    });
    const selectTags = selectWrapper.querySelectorAll(tag);
    expect(selectTags.length).toBe(1);
    textContentTest(selectTags[0], testValue);
    fireEvent.click(selectTags[0].querySelector('svg')!);
    await waitFor(async () => {
      await delay(200);
    });
    expect(selectWrapper.querySelectorAll(tag).length).toBe(0);
  });
  test('should render when set onCreate is function in multiple', async () => {
    const testValue = 'test';
    const onCreate = (d: string) => `test-${d}`;
    const { container } = render(<SelectTest onCreate={onCreate} multiple />);
    const selectWrapper = container.querySelector(wrapper)!;
    const selectResultTextWrapper = selectWrapper.querySelector(resultTextWrapper)!;
    fireEvent.click(selectResultTextWrapper);
    await waitFor(async () => {
      await delay(200);
    });
    const selectInput = selectResultTextWrapper.querySelector('input')!;
    fireEvent.change(selectInput, { target: { value: testValue } });
    await waitFor(async () => {
      await delay(200);
    });
    fireEvent.keyDown(selectWrapper, { keyCode: 13 });
    await waitFor(async () => {
      await delay(200);
    });
    const selectTags = selectResultTextWrapper.querySelectorAll(tag);
    expect(selectTags.length).toBe(1);
    textContentTest(selectTags[0], onCreate(testValue));
  });
  test('should render when set onCreate in single', async () => {
    const testValue = 'test';
    const { container } = render(<SelectTest onCreate />);
    const selectWrapper = container.querySelector(wrapper)!;
    const selectResultTextWrapper = selectWrapper.querySelector(resultTextWrapper)!;
    fireEvent.click(selectResultTextWrapper);
    await waitFor(async () => {
      await delay(200);
    });
    const selectInput = selectResultTextWrapper.querySelector('input')!;
    fireEvent.change(selectInput, { target: { value: testValue } });
    await waitFor(async () => {
      await delay(200);
    });
    fireEvent.keyDown(selectWrapper, { keyCode: 13 });
    await waitFor(async () => {
      await delay(200);
    });
    classLengthTest(selectResultTextWrapper, tag, 0);
  });
  test('should render when onCreate and handleHideOption', async () => {
    const testValue = 'test';
    const { container } = render(<SelectTest onCreate multiple hideCreateOption />);
    const selectWrapper = container.querySelector(wrapper)!;
    const selectResultTextWrapper = selectWrapper.querySelector(resultTextWrapper)!;
    fireEvent.click(selectResultTextWrapper);
    await waitFor(async () => {
      await delay(200);
    });
    const selectInput = selectResultTextWrapper.querySelector('input')!;
    fireEvent.change(selectInput, { target: { value: testValue } });
    await waitFor(async () => {
      await delay(200);
    });
    const selectVirtualLsit = selectWrapper.querySelector(virtualList)!;
    textContentTest(selectVirtualLsit.firstElementChild!, testData[0]);
    fireEvent.keyDown(selectWrapper, { keyCode: 13 });
    await waitFor(async () => {
      await delay(200);
    });
    const selectTags = selectWrapper.querySelectorAll(tag);
    expect(selectTags.length).toBe(1);
    textContentTest(selectTags[0], testValue);
  });
  test('should render when set preventEnterSelect', async () => {
    const { container } = render(<SelectTest onCreate multiple preventEnterSelect />);
    const selectWrapper = container.querySelector(wrapper)!;
    const selectResultTextWrapper = selectWrapper.querySelector(resultTextWrapper)!;

    // 打开下拉框
    fireEvent.click(selectResultTextWrapper);
    await waitFor(async () => {
      await delay(200);
    });

    // 确认下拉框打开
    classTest(selectWrapper, wrapperOpen);

    // 检查初始状态下没有选中的tag
    expect(selectWrapper.querySelectorAll(tag).length).toBe(0);

    // 不输入任何内容，直接按方向键移动到第一个已有选项
    fireEvent.keyDown(selectWrapper, { keyCode: 40 }); // ArrowDown
    await waitFor(async () => {
      await delay(200);
    });

    // 按回车键，由于设置了 preventEnterSelect=true 且存在 onCreate，应该不会选中已有选项
    fireEvent.keyDown(selectWrapper, { keyCode: 13 }); // Enter
    await waitFor(async () => {
      await delay(200);
    });

    // 验证没有选中任何已有选项
    expect(selectWrapper.querySelectorAll(tag).length).toBe(0);
  });
  test('should render when not set preventEnterSelect (default behavior)', async () => {
    const { container } = render(<SelectTest onCreate multiple />);
    const selectWrapper = container.querySelector(wrapper)!;
    const selectResultTextWrapper = selectWrapper.querySelector(resultTextWrapper)!;

    // 打开下拉框
    fireEvent.click(selectResultTextWrapper);
    await waitFor(async () => {
      await delay(200);
    });

    // 不移动，直接按回车选中当前悬停的选项（默认是第一个）
    fireEvent.keyDown(selectWrapper, { keyCode: 13 }); // Enter
    await waitFor(async () => {
      await delay(200);
    });

    // 验证选中了已有选项
    const selectTags = selectWrapper.querySelectorAll(tag);
    expect(selectTags.length).toBe(1);
    textContentTest(selectTags[0], testData[0]);
  });
  test('should render when set onFilter', async () => {
    const testValue = 'r';
    const handleFilter = (v: string) => (d: string) => d.indexOf(v) >= 0;
    const { container } = render(<SelectTest onFilter={handleFilter} />);
    const selectWrapper = container.querySelector(wrapper)!;
    const selectResultTextWrapper = selectWrapper.querySelector(resultTextWrapper)!;
    fireEvent.click(selectResultTextWrapper);
    await waitFor(async () => {
      await delay(200);
    });
    const selectInput = selectResultTextWrapper.querySelector('input')!;
    fireEvent.change(selectInput, { target: { value: testValue } });
    await waitFor(async () => {
      await delay(500);
    });
    const selectOptions = selectWrapper.querySelectorAll(option);
    selectOptions.forEach((item) => {
      expect(item.textContent?.indexOf(testValue)).toBeGreaterThanOrEqual(0);
    });
  });
  test('should render when blur and set trim', async () => {
    const blurFn = jest.fn();
    const testValue = 'test';
    const { container } = render(<SelectTest onCreate multiple trim onBlur={blurFn} />);

    const selectWrapper = container.querySelector(wrapper)!;
    const selectResultTextWrapper = selectWrapper.querySelector(resultTextWrapper)!;
    fireEvent.click(selectResultTextWrapper);
    await waitFor(async () => {
      await delay(200);
    });
    const selectInput = selectResultTextWrapper.querySelector('input')!;
    fireEvent.click(selectInput);
    await waitFor(async () => {
      await delay(200);
    });
    classTest(selectWrapper.querySelector(arrowIcon)!, arrowIconOpen);
    fireEvent.change(selectInput, { target: { value: `${testValue} ` } });
    fireEvent.blur(selectInput);
    await waitFor(async () => {
      await delay(500);
    });

    textContentTest(selectResultTextWrapper.querySelector(tagWrapper)!, testValue)
    expect(blurFn.mock.calls.length).toBe(1);
  });
  test('should render when blur and click', async () => {
    const testValue = 'test';
    const { container } = render(<SelectTest onCreate multiple trim placeholder='Select Color' />);
    const selectWrapper = container.querySelector(wrapper)!;
    const selectResultTextWrapper = selectWrapper.querySelector(resultTextWrapper)!;
    fireEvent.click(selectResultTextWrapper);
    await waitFor(async () => {
      await delay(200);
    });
    const selectInput = selectResultTextWrapper.querySelector('input')!;

    fireEvent.change(selectInput, { target: { value: testValue } });
    await waitFor(async () => {
      await delay(200);
    });
    fireEvent.blur(selectInput);
    await waitFor(async () => {
      await delay(200);
    });
    fireEvent.click(selectWrapper.querySelector(arrowIcon)!);
    await waitFor(async () => {
      await delay(200);
    });
    classLengthTest(selectResultTextWrapper, 'input', 1);
    fireEvent.click(selectWrapper.querySelector('input')!);
    await waitFor(async () => {
      await delay(200);
    });

    fireEvent.change(selectResultTextWrapper.querySelector('input')!, {
      target: { value: 'demo' },
    });
    await waitFor(async () => {
      await delay(200);
    });

    fireEvent.keyDown(selectWrapper, { keyCode: 13 });
    await waitFor(async () => {
      await delay(200);
    });
    fireEvent.blur(selectInput);
    await waitFor(async () => {
      await delay(200);
    });
  });
});
describe('Select[KeyDown]', () => {
  let originalScrollTo: any;
  beforeEach(() => {
    const scrollToSpy = jest.fn();
    originalScrollTo = Element.prototype.scrollTo;

    // Mock scrollTo method
    Element.prototype.scrollTo = scrollToSpy;
  });
  afterEach(() => {
    Element.prototype.scrollTo = originalScrollTo;
  });
  test('should render when backSpace', async () => {
    const { container } = render(<SelectTest multiple />);
    const selectWrapper = container.querySelector(wrapper)!;
    const selectResultWrapper = container.querySelector(resultWrapper)!;
    fireEvent.click(selectResultWrapper);
    await waitFor(async () => {
      await delay(200);
    });
    const selectOptions = selectWrapper.querySelectorAll(option);
    fireEvent.click(selectOptions[1]);
    await waitFor(async () => {
      await delay(200);
    });
    fireEvent.keyDown(selectWrapper, { keyCode: 8 });
    await waitFor(async () => {
      await delay(200);
    });
    expect(selectWrapper.querySelectorAll(tag).length).toBe(0);
  });
  test('should render when open by arrowDown and arrowUp', async () => {
    const onEnterExpand = jest.fn();
    const { container } = render(<SelectTest multiple onEnterExpand={onEnterExpand} />);
    const selectWrapper = container.querySelector(wrapper)!;
    const selectResultWrapper = container.querySelector(resultWrapper)!;
    fireEvent.click(selectResultWrapper);
    await waitFor(async () => {
      await delay(200);
    });
    fireEvent.keyDown(selectWrapper, { keyCode: 13 });
    await waitFor(async () => {
      await delay(200);
    });
    classTest(selectWrapper, wrapperOpen);

    // expect(onEnterExpand.mock.calls.length).toBe(1);
    fireEvent.keyDown(selectWrapper, { keyCode: 40 });
    await waitFor(async () => {
      await delay(200);
    });
    classTest(selectWrapper.querySelectorAll(option)[1], optionHover);
    fireEvent.keyDown(selectWrapper, { keyCode: 38 });
    await waitFor(async () => {
      await delay(200);
    });
    classTest(selectWrapper.querySelectorAll(option)[0], optionHover);
    fireEvent.keyDown(selectWrapper, { keyCode: 9 });
    await waitFor(async () => {
      await delay(200);
    });
    classTest(selectWrapper, wrapperOpen, false);
  });
  test('should render when move', async () => {
    const { container } = render(<SelectTest multiple />);
    const selectWrapper = container.querySelector(wrapper)!;
    const selectResultWrapper = container.querySelector(resultWrapper)!;
    fireEvent.click(selectResultWrapper);
    await waitFor(async () => {
      await delay(200);
    });

    fireEvent.keyDown(selectWrapper, { keyCode: 40 });
    fireEvent.keyDown(selectWrapper, { keyCode: 40 });
    fireEvent.keyDown(selectWrapper, { keyCode: 40 });
    fireEvent.keyDown(selectWrapper, { keyCode: 40 });
    fireEvent.keyDown(selectWrapper, { keyCode: 40 });
    fireEvent.keyDown(selectWrapper, { keyCode: 40 });
    fireEvent.keyDown(selectWrapper, { keyCode: 40 });
    fireEvent.keyDown(selectWrapper, { keyCode: 40 });
    await waitFor(async () => {
      await delay(200);
    });

    classTest(selectWrapper.querySelectorAll(option)[0], optionHover);
    fireEvent.keyDown(selectWrapper, { keyCode: 38 });
    fireEvent.keyDown(selectWrapper, { keyCode: 38 });
    fireEvent.keyDown(selectWrapper, { keyCode: 38 });
    fireEvent.keyDown(selectWrapper, { keyCode: 38 });
    fireEvent.keyDown(selectWrapper, { keyCode: 38 });
    fireEvent.keyDown(selectWrapper, { keyCode: 38 });
    fireEvent.keyDown(selectWrapper, { keyCode: 38 });
    fireEvent.keyDown(selectWrapper, { keyCode: 38 });
    fireEvent.keyDown(selectWrapper, { keyCode: 38 });
    await waitFor(async () => {
      await delay(200);
    });
    classTest(selectWrapper.querySelectorAll(option)[0], optionHover);
  });
  test('should render when move with group', async () => {
    const { container } = render(
      <SelectTest
        data={groupData}
        groupBy={groupBy}
        keygen='value'
        format='value'
        prediction={(v: any, d: any) => v === d.value}
        renderItem='value'
      />,
    );
    const selectWrapper = container.querySelector(wrapper)!;
    const selectResultWrapper = container.querySelector(resultWrapper)!;
    fireEvent.click(selectResultWrapper);
    await waitFor(async () => {
      await delay(200);
    });
    fireEvent.keyDown(selectWrapper, { keyCode: 38 });
    fireEvent.keyDown(selectWrapper, { keyCode: 38 });
    fireEvent.keyDown(selectWrapper, { keyCode: 38 });
    fireEvent.keyDown(selectWrapper, { keyCode: 38 });
    fireEvent.keyDown(selectWrapper, { keyCode: 38 });
    fireEvent.keyDown(selectWrapper, { keyCode: 38 });
    fireEvent.keyDown(selectWrapper, { keyCode: 38 });
    fireEvent.keyDown(selectWrapper, { keyCode: 38 });
    await waitFor(async () => {
      await delay(200);
    });
    classTest(selectWrapper.querySelectorAll(option)[3], optionHover);
  });
});
describe('Select[Tree]', () => {
  test('should render when set treeData', async () => {
    const { container } = render(
      <Select
        treeData={treeData}
        keygen='id'
        format={'id'}
        childrenKey='children'
        prediction={(v, d: any) => v === d.id}
        renderItem={(d) => d.title}
      />,
    );
    const selectWrapper = container.querySelector(wrapper)!;
    const selectResultWrapper = container.querySelector(resultWrapper)!;
    fireEvent.click(selectResultWrapper);
    await waitFor(async () => {
      await delay(200);
    });
    const selectTree = selectWrapper.querySelector(tree)!;
    const selectTreeOptions = selectTree.querySelectorAll(treeOption);
    fireEvent.click(selectTreeOptions[0].querySelector(treeText)!);
    await waitFor(async () => {
      await delay(200);
    });
    textContentTest(selectWrapper.querySelector(result)!, treeData[0].title);
    fireEvent.click(selectTreeOptions[0].querySelector(treeText)!);
    await waitFor(async () => {
      await delay(200);
    });
  });
  test('should render when set disabled and treeData', () => {
    const onChange = jest.fn();
    const { container } = render(
      <Select
        open
        onChange={onChange}
        treeData={treeData}
        keygen='id'
        format={'id'}
        childrenKey='children'
        prediction={(v, d: any) => v === d.id}
        renderItem={(d) => d.title}
        disabled
      />,
    );
    const selectWrapper = container.querySelector(wrapper)!;
    classTest(selectWrapper, wrapperDisabled);
    const treeContents = selectWrapper.querySelectorAll(treeContent);
    expect(treeContents).toHaveLength(2);
    treeContents.forEach((item) => {
      classTest(item, optionDisabled);
    });
    fireEvent.click(treeContents[0]);
    expect(onChange).not.toHaveBeenCalled();
  });
  // treeData test is same as tree test
});
describe('Select[Other]', () => {
  test('Should render when set absolute', async () => {
    const { container } = render(<SelectTest absolute />);
    const selectWrapper = container.querySelector(wrapper)!;
    const selectResultWrapper = container.querySelector(resultWrapper)!;
    fireEvent.click(selectResultWrapper);
    await waitFor(async () => {
      await delay(200);
    });
    classLengthTest(selectWrapper, pickerWrapper, 0);
    classLengthTest(document, pickerWrapper, 1);
  });
  test('should render when set beforeChange', async () => {
    const beforeChange = jest.fn();
    const { container } = render(<SelectTest beforeChange={beforeChange} />);
    const selectWrapper = container.querySelector(wrapper)!;
    fireEvent.click(selectWrapper.querySelector(resultWrapper)!);
    await waitFor(async () => {
      await delay(200);
    });
    fireEvent.click(selectWrapper.querySelectorAll(option)[1]);
    await waitFor(async () => {
      await delay(200);
    });
    expect(beforeChange.mock.calls.length).toBe(1);
  });
  test('should render when set onFocus', async () => {
    const focusFn = jest.fn();
    const { container } = render(<SelectTest onFocus={focusFn} />);
    const selectWrapper = container.querySelector(wrapper)!;
    fireEvent.focus(selectWrapper);
    await waitFor(async () => {
      await delay(200);
    });
    expect(focusFn.mock.calls.length).toBe(1);
  });
  test('should render when set onCollapse', async () => {
    const collapseFn = jest.fn();
    const { container } = render(<SelectTest onCollapse={collapseFn} />);
    const selectWrapper = container.querySelector(wrapper)!;
    fireEvent.click(selectWrapper.querySelector(resultWrapper)!);
    await waitFor(async () => {
      await delay(200);
    });
    expect(collapseFn.mock.calls.length).toBe(1);
  });
});

// virtual list is same as table or list

// disabled
// filterSingleSelect
// focusSelected
// showHitDescendants

// select missing api and function
// emptyText
// emptyAfterSelect

describe('Select[value type guard - concat fix]', () => {
  // 场景1: value 是正常数组 → 选中项正常展示，add 正常工作
  test('should work correctly when value is a normal array', async () => {
    const onChange = jest.fn();
    const { container } = render(
      <Select
        keygen
        data={testData}
        multiple
        value={['red', 'blue']}
        onChange={onChange}
      />,
    );
    // 应有 2 个已选中的 tag
    const tags = container.querySelectorAll(tag);
    expect(tags.length).toBe(2);
    // 点击选项触发 add，不应报错
    fireEvent.click(container.querySelector(resultWrapper)!);
    await waitFor(async () => {
      await delay(200);
    });
    const options = container.querySelectorAll(option);
    // 点击第三个选项 (yellow)
    fireEvent.click(options[2]);
    expect(onChange).toHaveBeenCalled();
    const newValue = onChange.mock.calls[0][0];
    expect(Array.isArray(newValue)).toBe(true);
    expect(newValue).toEqual(['red', 'blue', 'yellow']);
  });

  // 场景2: value 是字符串 + separator → split 为数组，选中项正常展示
  test('should work correctly when value is string with separator', async () => {
    const onChange = jest.fn();
    const { container } = render(
      <Select
        keygen
        data={testData}
        multiple
        separator=','
        value={'red,blue' as any}
        onChange={onChange}
      />,
    );
    const tags = container.querySelectorAll(tag);
    expect(tags.length).toBe(2);
    // 点击选项触发 add
    fireEvent.click(container.querySelector(resultWrapper)!);
    await waitFor(async () => {
      await delay(200);
    });
    const options = container.querySelectorAll(option);
    fireEvent.click(options[2]);
    expect(onChange).toHaveBeenCalled();
    // separator 模式下 onChange 返回 join 后的字符串
    expect(onChange.mock.calls[0][0]).toBe('red,blue,yellow');
  });

  // 场景3: value 是数字 → 不应崩溃，try-catch 兜住 concat 报错，add 静默跳过
  test('should not crash when value is a number', async () => {
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    const onChange = jest.fn();
    const { container } = render(
      <Select keygen data={testData} multiple value={123 as any} onChange={onChange} />,
    );
    // 不应崩溃；result.tsx 的 getValueArr 会把 123 包成 [123]，渲染 1 个 unmatched tag
    const tags = container.querySelectorAll(tag);
    expect(tags.length).toBe(1);
    // 点击选项，(123).concat 不存在 → catch 兜住 → onChange 不触发
    fireEvent.click(container.querySelector(resultWrapper)!);
    await waitFor(async () => {
      await delay(200);
    });
    const options = container.querySelectorAll(option);
    fireEvent.click(options[0]);
    // try-catch 方案下 add 静默跳过，onChange 不被调用
    expect(onChange).not.toHaveBeenCalled();
    errorSpy.mockRestore();
  });

  // 场景4: value 是对象 → result.tsx 将 {id:1} 包为 [{id:1}] 尝试渲染为 tag 内容，
  // React 不能渲染对象，会抛出错误。这个错误发生在 result 渲染层，与 hook 修复无关。
  test('should throw render error when value is an object (React cannot render objects)', () => {
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => {
      render(
        <Select keygen data={testData} multiple value={{ id: 1 } as any} onChange={() => {}} />,
      );
    }).toThrow();
    errorSpy.mockRestore();
  });

  // 场景5: value 是字符串但没有 separator → 字符串有 concat 方法不会报错，但返回字符串类型
  test('should not crash when value is string without separator', async () => {
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    const onChange = jest.fn();
    const { container } = render(
      <Select keygen data={testData} multiple value={'abc' as any} onChange={onChange} />,
    );
    // result.tsx 的 getValueArr 把 'abc' 包成 ['abc']，渲染 1 个 unmatched tag
    const tags = container.querySelectorAll(tag);
    expect(tags.length).toBe(1);
    fireEvent.click(container.querySelector(resultWrapper)!);
    await waitFor(async () => {
      await delay(200);
    });
    const options = container.querySelectorAll(option);
    fireEvent.click(options[0]);
    // 字符串的 concat 不报错，"abc".concat(["red"]) → "abcred"，onChange 会被调用
    expect(onChange).toHaveBeenCalled();
    errorSpy.mockRestore();
  });
});

describe('Select[multiple dynamic toggle]', () => {
  // 场景A: single→multiple，value 保持为单值（未同步改为数组）
  test('should handle single value when switching from single to multiple', async () => {
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    const onChange = jest.fn();
    const Demo = () => {
      const [mul, setMul] = React.useState(false);
      const [val, setVal] = React.useState<any>('red');
      return (
        <div>
          <button type='button' data-testid='toggle' onClick={() => setMul((m) => !m)} />
          <Select
            keygen
            data={testData}
            multiple={mul}
            value={val}
            onChange={(v: any) => {
              setVal(v);
              onChange(v);
            }}
            clearable
          />
        </div>
      );
    };
    const { container, getByTestId } = render(<Demo />);
    // 初始 single 模式，应选中 red
    let tags = container.querySelectorAll(tag);
    // single 模式无 tag，展示为文本
    const resultEl = container.querySelector(result)!;
    expect(resultEl.textContent).toContain('red');

    // 切换到 multiple
    fireEvent.click(getByTestId('toggle'));
    await waitFor(async () => {
      await delay(200);
    });
    // value 仍然是 "red"（string），result.tsx 的 getValueArr 会包成 ["red"]
    // 应展示 1 个 tag 内容为 red
    tags = container.querySelectorAll(tag);
    expect(tags.length).toBe(1);
    expect(tags[0].textContent).toContain('red');

    // 点击一个新选项，验证 add 不崩溃
    fireEvent.click(container.querySelector(resultWrapper)!);
    await waitFor(async () => {
      await delay(200);
    });
    const options = container.querySelectorAll(option);
    // 点击 orange
    fireEvent.click(options[1]);
    // 字符串的 concat 不报错，"red".concat(["orange"]) → "redorange"
    // onChange 会被调用但返回字符串（这是 value 类型误用的已知行为，不在本次修复范围）
    expect(onChange).toHaveBeenCalled();
    errorSpy.mockRestore();
  });

  // 场景B: single→multiple，value 同步改为数组（正常用法）
  test('should work when value is updated to array along with multiple toggle', async () => {
    const onChange = jest.fn();
    const Demo = () => {
      const [mul, setMul] = React.useState(false);
      const [val, setVal] = React.useState<any>('red');
      return (
        <div>
          <button
            type='button'
            data-testid='toggle'
            onClick={() => {
              setMul(true);
              setVal((v: any) => (Array.isArray(v) ? v : [v]));
            }}
          />
          <Select
            keygen
            data={testData}
            multiple={mul}
            value={val}
            onChange={(v: any) => {
              setVal(v);
              onChange(v);
            }}
            clearable
          />
        </div>
      );
    };
    const { container, getByTestId } = render(<Demo />);
    // 切换到 multiple，同时把 value 改为数组
    fireEvent.click(getByTestId('toggle'));
    await waitFor(async () => {
      await delay(200);
    });
    const tags = container.querySelectorAll(tag);
    expect(tags.length).toBe(1);
    expect(tags[0].textContent).toContain('red');

    // add 操作
    fireEvent.click(container.querySelector(resultWrapper)!);
    await waitFor(async () => {
      await delay(200);
    });
    const options = container.querySelectorAll(option);
    fireEvent.click(options[1]);
    expect(onChange).toHaveBeenCalled();
    const newValue = onChange.mock.calls[0][0];
    expect(Array.isArray(newValue)).toBe(true);
    expect(newValue).toEqual(['red', 'orange']);
  });

  // 场景C: multiple→single
  test('should handle array value when switching from multiple to single', async () => {
    const onChange = jest.fn();
    const Demo = () => {
      const [mul, setMul] = React.useState(true);
      const [val, setVal] = React.useState<any>(['red', 'blue']);
      return (
        <div>
          <button type='button' data-testid='toggle' onClick={() => setMul(false)} />
          <Select
            keygen
            data={testData}
            multiple={mul}
            value={val}
            onChange={(v: any) => {
              setVal(v);
              onChange(v);
            }}
            clearable
          />
        </div>
      );
    };
    const { container, getByTestId } = render(<Demo />);
    // multiple 模式应有 2 个 tag
    let tags = container.querySelectorAll(tag);
    expect(tags.length).toBe(2);

    // 切换到 single
    fireEvent.click(getByTestId('toggle'));
    await waitFor(async () => {
      await delay(200);
    });
    expect(container.querySelectorAll(tag)).toHaveLength(0);
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(container.querySelector(resultWrapper)!);
    fireEvent.click(await screen.findByText('orange'));
    expect(onChange).toHaveBeenCalledWith('orange');
    expect(container.querySelector(result)).toHaveTextContent('orange');
  });
});
