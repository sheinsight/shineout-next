import React, { useMemo } from 'react';
import { useInputAble, usePersistFn, util } from '@sheinx/hooks';
import useClear from '../common/use-clear';
import useInnerTitle from '../common/use-inner-title';
import useTip from '../common/use-tip';
import useInputInfo from '../common/use-input-info';
import classNames from 'classnames';
import { useSemantic } from '../common/use-semantic';

import { InputCommonProps, InputSemanticKey } from './input.type';
import useWithFormConfig from '../common/use-with-form-config';
import { useConfig } from '../config';

const useInputCommon = <Value, Props extends InputCommonProps<Value>>(props0: Props) => {
  const config = useConfig();
  const props = useWithFormConfig(props0);
  const {
    forwardRef,
    forwardedRef,
    htmlName,
    value,
    onChange,
    defaultValue,
    beforeChange,
    clearable,
    clearToUndefined,
    style,
    suffix,
    info,
    innerTitle,
    placeTitle,
    width,
    delay: delayProps,
    onBlur,
    tip,
    error,
    popover,
    popoverProps,
    status,
    disabled,
    size,
    classNames: classNamesProp,
    styles: stylesProp,
    ...rest
  } = props;

  const delay = delayProps ?? config.delay ?? 0;

  const inputClasses = props.jssStyle?.input?.();

  const [semClass, semStyle] = useSemantic<InputSemanticKey>(
    classNamesProp,
    stylesProp,
    config.input,
  );

  const rootRef = React.useRef<HTMLElement>(null);

  const [focused, setFocused] = React.useState(false);

  const tipNode = useTip({
    popover,
    popoverProps: {
      popupGap: 4,
      offset: [1, 0],
      ...popoverProps,
    },
    error,
    tip,
    focused,
    rootRef,
    jssStyle: props.jssStyle,
  });

  const inputAbleProps = useInputAble({
    control: 'value' in props,
    value,
    onChange,
    defaultValue,
    beforeChange,
    delay,
  });
  const hasValue = (value: any) =>
    (util.isNumber(value) && !util.isNan(value)) || (value && value.length);

  const renderInput = useInnerTitle({
    innerTitle,
    placeTitle,
    size,
    open: focused || hasValue(inputAbleProps.value),
    jssStyle: props.jssStyle,
  });

  const clearProps = useClear({
    clearable,
    clearToUndefined,
    value: inputAbleProps.value,
    onChange: inputAbleProps.onChange,
  });

  const infoPopoverNode = useInputInfo(
    info,
    inputAbleProps.value as string,
    focused,
    rootRef,
    props,
    inputClasses?.info,
  );

  const mergeSuffix = (
    <React.Fragment>
      {suffix}
      {infoPopoverNode}
      {tipNode}
    </React.Fragment>
  );

  const onFocusedChange = usePersistFn((focused?: boolean) => {
    setFocused(!!focused);
  });

  const mergeStyle = useMemo(() => {
    const rootSemStyle = semStyle('root');
    return { width: width, ...(style || {}), ...rootSemStyle };
  }, [width, style, semStyle]) as React.CSSProperties;

  const handleBlur = usePersistFn((e: React.FocusEvent<HTMLInputElement>) => {
    onBlur?.(e);
    inputAbleProps.forceDelayChange();
  });
  return {
    ...rest,
    value: inputAbleProps.value,
    className: classNames(props.className, innerTitle && inputClasses?.wrapperInnerTitle, semClass('root')),
    onChange: inputAbleProps.onChange,
    onBlur: handleBlur,
    ...clearProps,
    name: htmlName,
    style: mergeStyle,
    suffix: mergeSuffix,
    status: error ? 'error' : status,
    disabled,
    size,
    rootRef,
    inputRef: forwardRef || forwardedRef,
    renderInput: renderInput,
    onFocusedChange: onFocusedChange,
    semClass,
    semStyle,
  };
};

export default useInputCommon;
