import { JsStyles } from '../jss-style';
import token from '@sheinx/theme';
import { SegmentedClasses } from '@sheinx/base';

const segmentedStyle: JsStyles<keyof SegmentedClasses> = {
  rootClass: {},
  wrapper: {
    display: 'inline-flex',
    position: 'relative',
    alignItems: 'stretch',
    boxSizing: 'border-box',
    padding: token.segmentedPadding,
    borderRadius: token.segmentedBorderRadius,
    backgroundColor: token.segmentedBackgroundColor,
    fontSize: token.segmentedFontSize,
    verticalAlign: 'middle',
    maxWidth: '100%',
  },
  wrapperSmall: {
    padding: token.segmentedSmallPadding,
    fontSize: token.segmentedSmallFontSize,
    borderRadius: token.segmentedSmallBorderRadius,
    '& $item': {
      padding: `${token.segmentedSmallItemPaddingY} ${token.segmentedSmallItemPaddingX}`,
    },
    '& $thumb, & $item': {
      borderRadius: token.segmentedSmallBorderRadius,
    },
  },
  wrapperLarge: {
    padding: token.segmentedLargePadding,
    fontSize: token.segmentedLargeFontSize,
    borderRadius: token.segmentedLargeBorderRadius,
    '& $item': {
      padding: `${token.segmentedLargeItemPaddingY} ${token.segmentedLargeItemPaddingX}`,
    },
    '& $thumb, & $item': {
      borderRadius: token.segmentedLargeBorderRadius,
    },
  },
  wrapperBlock: {
    display: 'flex',
    width: '100%',
    '& $item': {
      flex: 1,
      minWidth: 0,
    },
    '&$wrapperVertical $item': {
      flex: 'none',
    },
  },
  wrapperVertical: {
    flexDirection: 'column',
    '& $thumb': {
      top: 0,
      bottom: 'auto',
      left: token.segmentedPadding,
      right: token.segmentedPadding,
      width: 'auto',
    },
    '& $item': {
      justifyContent: 'flex-start',
    },
  },
  wrapperRound: {
    borderRadius: token.segmentedRoundBorderRadius,
    '& $thumb, & $item': {
      borderRadius: token.segmentedRoundBorderRadius,
    },
  },
  wrapperDisabled: {},
  thumb: {
    position: 'absolute',
    top: token.segmentedPadding,
    bottom: token.segmentedPadding,
    left: 0,
    zIndex: 0,
    boxSizing: 'border-box',
    pointerEvents: 'none',
    borderRadius: token.segmentedBorderRadius,
    backgroundColor: token.segmentedThumbBackgroundColor,
  },
  // 首次定位完成后才启用动画，避免初始渲染时滑块从 0 滑入
  thumbReady: {
    transition: 'transform .2s ease-in-out, width .2s ease-in-out',
    '@media (prefers-reduced-motion: reduce)': {
      transition: 'none',
    },
  },
  item: {
    position: 'relative',
    zIndex: 1,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxSizing: 'border-box',
    padding: `${token.segmentedItemPaddingY} ${token.segmentedItemPaddingX}`,
    borderRadius: token.segmentedBorderRadius,
    color: token.segmentedFontColor,
    fontWeight: token.segmentedFontWeight,
    cursor: 'pointer',
    userSelect: 'none',
    whiteSpace: 'nowrap',
    transition: 'color .2s, background-color .2s',
    '&:hover:not($itemChecked):not($itemDisabled)': {
      color: token.segmentedHoverFontColor,
      backgroundColor: token.segmentedHoverBackgroundColor,
    },
    '&:active:not($itemChecked):not($itemDisabled)': {
      backgroundColor: token.segmentedActiveBackgroundColor,
    },
    // 仅键盘聚焦时显示，描边画在选项内部，不会越出容器；鼠标点击不会触发
    '&:has($input:focus-visible)': {
      boxShadow: `inset 0 0 0 1px ${token.segmentedFocusBorderColor}`,
    },
  },
  itemChecked: {
    color: token.segmentedCheckedFontColor,
  },
  wrapperCheckedBold: {
    '& $itemChecked': {
      fontWeight: token.segmentedCheckedFontWeight,
    },
  },
  wrapperCheckedShadow: {
    '& $thumb': {
      boxShadow: token.segmentedThumbShadow,
    },
  },
  itemDisabled: {
    color: token.segmentedDisabledFontColor,
    cursor: 'not-allowed',
  },
  label: {
    // flex 容器让 renderItem 里的图标、文字等子元素按交叉轴居中，不受基线对齐影响
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 0,
    overflow: 'hidden',
    lineHeight: token.lineHeightDynamic,
  },
  input: {
    position: 'absolute',
    width: 1,
    height: 1,
    margin: -1,
    padding: 0,
    border: 0,
    opacity: 0,
    overflow: 'hidden',
    clip: 'rect(0 0 0 0)',
  },
};

export default segmentedStyle;
