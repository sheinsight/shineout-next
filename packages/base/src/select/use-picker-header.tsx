import React from 'react';
import { usePersistFn, util, type usePopup } from '@sheinx/hooks';
import classNames from 'classnames';
import type { CascaderClasses } from '../cascader/cascader.type';
import type { TreeSelectClasses } from '../tree-select/tree-select.type';
import type { SelectClasses } from './select.type';
import type { CommonType } from '../common/type';
import type { SemanticClassFn, SemanticStyleFn } from '../common/use-semantic';
import useInnerTitle, { type InnerTitleProps } from '../common/use-inner-title';
import useTip, { type BaseTipProps } from '../common/use-tip';
import Icons from '../icons';

type PickerKind = 'select' | 'treeSelect' | 'cascader';
type PickerStyles = (SelectClasses | TreeSelectClasses | CascaderClasses) & {
  wrapperOpen?: string;
  triggerHover?: string;
  compressedIcon?: string;
  virtual?: string;
};

type HeaderProps = BaseTipProps &
  InnerTitleProps &
  Pick<CommonType, 'status' | 'className'> & {
    multiple?: boolean;
    clearable?: boolean;
    compressed?: boolean | 'no-repeat' | 'hide-popover';
    showArrow?: boolean;
    border?: boolean;
    underline?: boolean;
  };

interface HeaderOptions {
  kind: PickerKind;
  popup: ReturnType<typeof usePopup>;
  focused: boolean;
  inputRef: React.MutableRefObject<HTMLInputElement | undefined>;
  styles: PickerStyles;
  semClass: SemanticClassFn<'root' | 'header'>;
  semStyle: SemanticStyleFn<'header'>;
  disabled: boolean;
  empty: boolean;
  hasTitleValue: boolean;
  hover?: boolean;
  virtual?: boolean;
}

export function isPickerEmpty(value: unknown, multiple?: boolean) {
  return multiple ? !value || (Array.isArray(value) && !value.length) : util.isEmpty(value);
}

// Keep the result inside the original popup context. Each picker owns its value,
// option list and clear action, including how it notifies a controlled parent.
export default function usePickerHeader(props: HeaderProps, options: HeaderOptions) {
  const {
    kind,
    popup,
    focused,
    inputRef,
    styles,
    semClass,
    semStyle,
    disabled,
    empty,
    hasTitleValue,
    hover,
    virtual,
  } = options;
  const { open, targetRef, openPop, closePop, Provider, providerValue } = popup;
  const {
    size,
    multiple,
    innerTitle,
    compressed,
    jssStyle,
    border = true,
    showArrow = true,
    clearable = kind === 'treeSelect',
    popover,
    popoverProps,
    error,
    tip,
  } = props;
  const cascader = kind === 'cascader';
  const tipNode = useTip({
    popover,
    popoverProps,
    error,
    tip,
    focused,
    rootRef: targetRef,
    jssStyle,
  });
  const renderInnerTitle = useInnerTitle({
    open: open || hasTitleValue,
    size,
    jssStyle,
    innerTitle,
  });

  const rootClass = classNames(
    props.className,
    styles?.rootClass,
    styles?.wrapper,
    empty && styles.wrapperEmpty,
    !cascader && open && styles?.wrapperOpen,
    open && hover && styles?.triggerHover,
    disabled && styles?.wrapperDisabled,
    kind === 'treeSelect' && open && styles?.wrapperFocus,
    !disabled && focused && styles?.wrapperFocus,
    innerTitle && styles?.wrapperInnerTitle,
    virtual && styles.virtual,
    size === 'small' && styles?.wrapperSmall,
    size === 'large' && styles?.wrapperLarge,
    (!!error || props.status === 'error') && styles?.wrapperError,
    clearable && styles?.clearable,
    !border && styles?.wrapperNoBorder,
    props.underline && styles?.wrapperUnderline,
    { [styles?.multiple]: multiple },
    semClass('root'),
  );

  const focusAndOpen = () => {
    if (focused) openPop();
    else inputRef.current?.focus();
  };

  const handleResultClick = usePersistFn((event: React.MouseEvent) => {
    if (disabled) return;
    if (!focused) inputRef.current?.focus();
    if (!open) openPop();
    else if ((event.target as HTMLElement).tagName !== 'INPUT') closePop();
  });

  const renderIcon = (handleClear: React.MouseEventHandler) => {
    const clear = clearable && !empty && (!disabled || (cascader && open));
    // Select allows clearing even when its arrow is hidden. TreeSelect and
    // Cascader historically hide the entire clear action with showArrow.
    if (!showArrow && (cascader || (kind === 'treeSelect' && clear))) return null;
    const icons = Icons[kind];
    const more = multiple || (cascader && compressed);
    const arrow = (showArrow || multiple) && (
      <span
        className={classNames(
          cascader && (compressed || (!clear && multiple)) && styles.compressedIcon,
          styles.arrowIcon,
          open && !compressed && styles.arrowIconOpen,
        )}
        onClick={handleResultClick}
      >
        {more ? icons.More : icons.DropdownArrow}
      </span>
    );
    if (!clear) return arrow;
    return (
      <>
        <span className={styles.clearIcon} onClick={handleClear}>
          {icons.Close}
        </span>
        {!open && (!cascader || !focused) && arrow}
      </>
    );
  };

  const renderPickerHeader = (
    result: React.ReactElement,
    onClear: React.MouseEventHandler,
    fieldId?: string,
  ) => (
    <Provider value={providerValue}>
      <div
        id={fieldId}
        className={classNames(
          styles?.resultWrapper,
          styles?.wrapperPaddingBox,
          styles?.wrapperInnerTitleTop,
          styles?.wrapperInnerTitleBottom,
          semClass('header'),
        )}
        style={semStyle('header')}
        onClick={handleResultClick}
      >
        {renderInnerTitle(<div className={classNames(styles?.result)}>{result}</div>)}
        <div className={styles.iconWrapper}>{renderIcon(onClear)}</div>
      </div>
    </Provider>
  );

  return { tipNode, rootClass, focusAndOpen, renderPickerHeader };
}
