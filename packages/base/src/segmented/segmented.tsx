import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import classNames from 'classnames';
import {
  useInputAble,
  useListSelectSingle,
  usePersistFn,
  useResize,
  util,
} from '@sheinx/hooks';
import { SegmentedProps, SegmentedSemanticKey } from './segmented.type';
import useWithFormConfig from '../common/use-with-form-config';
import { FormFieldContext } from '../form/form-field-context';
import { useSemantic } from '../common/use-semantic';
import { useConfig } from '../config';

const defaultFormat = (d: any) => d;
const defaultRenderItem = (d: any) => d;

interface ThumbRect {
  // 主轴方向上的起点和长度：水平为 left/width，垂直为 top/height
  start: number;
  size: number;
}

const Segmented = <DataItem, Value>(props0: SegmentedProps<DataItem, Value>) => {
  const props = useWithFormConfig(props0);
  const {
    className,
    style,
    jssStyle,
    size,
    block,
    vertical,
    shape,
    checkedBold,
    checkedShadow,
    disabled,
    data,
    keygen,
    format = defaultFormat,
    renderItem = defaultRenderItem,
    classNames: classNamesProp,
    styles: stylesProp,
  } = props;

  const config = useConfig();
  const classes = jssStyle?.segmented?.();
  const { fieldId } = React.useContext(FormFieldContext);
  const [semClass, semStyle] = useSemantic<SegmentedSemanticKey>(
    classNamesProp,
    stylesProp,
    config.segmented,
  );

  const inputAbleProps = useInputAble({
    value: props.value,
    defaultValue: props.defaultValue,
    onChange: props.onChange,
    control: 'value' in props,
    beforeChange: props.beforeChange,
  });

  const datum = useListSelectSingle<DataItem, Value>({
    value: inputAbleProps.value,
    onChange: inputAbleProps.onChange,
    prediction: props.prediction,
    disabled,
    format,
    data: data || ([] as DataItem[]),
  });

  const rootRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLLabelElement | null)[]>([]);
  // name 用于让同组 radio 支持方向键切换。随机值在挂载后生成，避免 SSR hydration 不一致
  const [name, setName] = useState<string>();
  useEffect(() => {
    setName(`segmented-${util.getUidStr()}`);
  }, []);
  const [thumb, setThumb] = useState<ThumbRect | null>(null);
  const [ready, setReady] = useState(false);

  const checkedIndex = (data || []).findIndex((d) => datum.check(d));

  const handleChange = usePersistFn((index: number) => {
    datum.add(data[index]);
  });

  const measure = usePersistFn(() => {
    const el = checkedIndex >= 0 ? itemRefs.current[checkedIndex] : null;
    const size = el ? (vertical ? el.offsetHeight : el.offsetWidth) : 0;
    // offsetLeft/offsetTop 不受祖先 transform: scale 影响，适合弹窗等带缩放动画的场景
    if (!el || size === 0) {
      setThumb((prev) => (prev === null ? prev : null));
      return;
    }
    const next = { start: vertical ? el.offsetTop : el.offsetLeft, size };
    setThumb((prev) =>
      prev && prev.start === next.start && prev.size === next.size ? prev : next,
    );
  });

  // 选中项、数据、尺寸变化后同步滑块位置
  useLayoutEffect(() => {
    measure();
  });

  // 容器尺寸变化（block 模式、父容器缩放、字体加载）后重新定位
  useResize({ targetRef: rootRef, cb: measure });

  // 首次定位完成后再开启位移动画，避免初始渲染时滑块从 0 滑入
  useLayoutEffect(() => {
    if (thumb && !ready) {
      const timer = requestAnimationFrame(() => setReady(true));
      return () => cancelAnimationFrame(timer);
    }
    return undefined;
  }, [!!thumb]);

  const getContent = (d: DataItem, index: number): React.ReactNode => {
    if (typeof renderItem === 'string') return d[renderItem] as unknown as React.ReactNode;
    if (typeof renderItem === 'function') return renderItem(d, index);
    return '';
  };

  const allDisabled = disabled === true;

  const rootClass = classNames(
    className,
    classes?.rootClass,
    classes?.wrapper,
    size === 'small' && classes?.wrapperSmall,
    size === 'large' && classes?.wrapperLarge,
    !!block && classes?.wrapperBlock,
    !!vertical && classes?.wrapperVertical,
    shape === 'round' && classes?.wrapperRound,
    !!checkedBold && classes?.wrapperCheckedBold,
    !!checkedShadow && classes?.wrapperCheckedShadow,
    allDisabled && classes?.wrapperDisabled,
    semClass('root'),
  );

  return (
    <div
      id={fieldId}
      ref={rootRef}
      role='radiogroup'
      aria-orientation={vertical ? 'vertical' : undefined}
      aria-disabled={allDisabled || undefined}
      className={rootClass}
      style={style ? { ...style, ...semStyle('root') } : semStyle('root')}
      {...util.getDataAttribute({ role: 'segmented' })}
    >
      {thumb && (
        <span
          aria-hidden='true'
          className={classNames(classes?.thumb, ready && classes?.thumbReady, semClass('thumb'))}
          style={{
            ...(vertical
              ? { height: thumb.size, transform: `translateY(${thumb.start}px)` }
              : { width: thumb.size, transform: `translateX(${thumb.start}px)` }),
            ...semStyle('thumb'),
          }}
        />
      )}
      {(data || []).map((d, i) => {
        const checked = i === checkedIndex;
        const itemDisabled = datum.disabledCheck(d);
        return (
          <label
            key={util.getKey(keygen, d, i)}
            ref={(el) => {
              itemRefs.current[i] = el;
            }}
            className={classNames(
              classes?.item,
              checked && classes?.itemChecked,
              itemDisabled && classes?.itemDisabled,
              semClass('item'),
            )}
            style={semStyle('item')}
          >
            <input
              type='radio'
              className={classes?.input}
              name={name}
              checked={checked}
              disabled={itemDisabled}
              onChange={() => handleChange(i)}
            />
            <span className={classNames(classes?.label, semClass('label'))} style={semStyle('label')}>
              {getContent(d, i)}
            </span>
          </label>
        );
      })}
    </div>
  );
};

export default Segmented;
