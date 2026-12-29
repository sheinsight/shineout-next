import token from '@sheinx/theme';
import { JsStyles } from '../jss-style';
import { PopoverClasses } from '@sheinx/base';
import { tooltipAnimation, arrowClipPath, popupAnimation } from '../tooltip/tooltip';

export type PopoverClassType = keyof PopoverClasses;

const arrowHeight = 8;
const arrowWidth = arrowHeight * 2;

const cssvar = '--popover-arrow-gap';
const hideArrowGap = `var(${cssvar}, 10px)`;
const extraArrowGap = 'var(--popover-arrow-gap-extra, 0px)';
const arrowBorderColor = `var(--popover-border-color, ${token.popoverBorderColor})`
const poyfillPos = `calc((${hideArrowGap} + ${extraArrowGap}) * -1)`;
const poyfillHeight = `calc((${hideArrowGap} + ${extraArrowGap}))`;

function arrowShadow(color: string) {
  return `drop-shadow(0 1px 0 ${color}) drop-shadow(0 -1px 0 ${color}) drop-shadow(1px 0 0 ${color}) drop-shadow(-1px 0 0 ${color})`;
}

function popoverColors(
  borderColor: string,
  backgroundColor: string,
  content: { '& $content'?: { color: string } } = {},
) {
  return {
    borderColor,
    backgroundColor,
    ...content,
    '& > $arrow': { filter: arrowShadow(borderColor) },
    '& > $arrow::before': { backgroundColor },
  };
}

const popoverStyle: JsStyles<PopoverClassType> = {
  ...tooltipAnimation,
  rootClass: {},
  wrapper: {
    display: 'none',
    position: 'absolute',
    boxShadow: token.popoverShadow,
    backgroundColor: token.popoverBackgroundColor,
    borderRadius: token.popoverRadius,
    border: `1px solid ${token.popoverBorderColor}`,
    wordWrap: 'break-word',
    '& > $arrow': {
      zIndex: 1,
      position: 'absolute',
      overflow: 'visible',
      width: arrowWidth,
      height: arrowHeight,
      pointerEvents: 'none',
      transformOrigin: 'center center',
      filter: arrowShadow(arrowBorderColor),
      '&::before': {
        display: 'block',
        content: '""',
        bottom: 0,
        width: '100%',
        height: '100%',
        backgroundColor: `var(--popover-background-color, ${token.popoverBackgroundColor})`,
        clipPath: `path('${arrowClipPath}')`,
      },
    },
    '&$hideArrow': {
      [cssvar]: '4px',
    },
    '&[data-soui-position^="bottom"]': {
      marginTop: `calc(${hideArrowGap} - 2px)`,
      '& > $arrow': {
        left: '50%',
        transform: 'translate(-50%, calc(-100% + 1px)) rotate(0deg)',
      },
      '&::after': {
        top: poyfillPos,
        left: '0',
        right: '0',
        content: '" "',
        display: 'block',
        height: poyfillHeight,
        position: 'absolute',
      },
    },
    '&[data-soui-position^="top"]': {
      marginTop: `calc((${hideArrowGap} - 2px) * -1)`,
      '& > $arrow': {
        top: '100%',
        left: '50%',
        transform: 'translate(-50%, -1px) rotate(-180deg)',
      },
      '&::after': {
        bottom: poyfillPos,
        left: '0',
        right: '0',
        content: '" "',
        display: 'block',
        height: poyfillHeight,
        position: 'absolute',
      },
    },
    '&[data-soui-position^="left"]': {
      '&[dir=ltr]': { marginRight: `calc(${hideArrowGap} - 2px)` },
      '&[dir=rtl]': { marginLeft: `calc(${hideArrowGap} - 2px)` },
      '& > $arrow': {
        right: 0,
        top: '50%',
        transform: 'translate(11px, -50%) rotate(90deg)',
        transformOrigin: 'center center',
      },
      '&::after': {
        right: poyfillPos,
        top: '0',
        bottom: '0',
        content: '" "',
        display: 'block',
        width: poyfillHeight,
        position: 'absolute',
      },
    },
    '&[data-soui-position^="right"]': {
      '&[dir=ltr]': { marginLeft: `calc(${hideArrowGap} - 2px)` },
      '&[dir=rtl]': { marginRight: `calc(${hideArrowGap} - 2px)` },
      '& > $arrow': {
        top: '50%',
        left: 0,
        transform: 'translate(-11px, -50%) rotate(-90deg)',
      },
      '&::after': {
        left: poyfillPos,
        top: '0',
        bottom: '0',
        content: '" "',
        display: 'block',
        width: poyfillHeight,
        position: 'absolute',
      },
    },
    '&&[data-soui-position="bottom-left"] > $arrow': {
      left: 8,
      transform: 'translate(0, calc(-100% + 1px)) rotate(0deg)'
    },
    '&&[data-soui-position="bottom-right"] > $arrow': {
      right: 8,
      left: 'auto',
      transform: 'translate(0, calc(-100% + 1px)) rotate(0deg)'
    },
    '&&[data-soui-position="top-left"] > $arrow': {
      left: 8,
      transform: 'translate(0, -1px) rotate(-180deg)'
    },
    '&&[data-soui-position="top-right"] > $arrow': {
      right: 8,
      left: 'auto',
      transform: 'translate(0, -1px) rotate(-180deg)'
    },
    '&&[data-soui-position="left-top"] > $arrow': {
      top: 8,
      transform: 'translate(11px, 0) rotate(90deg)'
    },
    '&&[data-soui-position="left-bottom"] > $arrow': {
      bottom: 8,
      top: 'auto',
      transform: 'translate(11px, 0) rotate(90deg)'
    },
    '&&[data-soui-position="right-top"] > $arrow': {
      top: 8,
      transform: 'translate(-11px, 0) rotate(-90deg)'
    },
    '&&[data-soui-position="right-bottom"] > $arrow': {
      bottom: 8,
      top: 'auto',
      transform: 'translate(-11px, 0) rotate(-90deg)'
    },

    '&[data-soui-type="danger"]': popoverColors(
      token.popoverDangerBorderColor,
      token.popoverDangerBackgroundColor,
    ),
    '&[data-soui-type="info"]': popoverColors(
      token.popoverInfoBorderColor,
      token.popoverInfoBackgroundColor,
    ),
    '&[data-soui-type="warning"]': popoverColors(
      token.popoverWarningBorderColor,
      token.popoverWarningBackgroundColor,
    ),
    '&[data-soui-type="success"]': popoverColors(
      token.popoverSuccessBorderColor,
      token.popoverSuccessBackgroundColor,
    ),
    '&[data-soui-type="error"]': popoverColors(
      token.popoverErrorBorderColor,
      token.popoverErrorBackgroundColor,
      { '& $content': { color: token.popoverErrorFontColor } },
    ),
  },
  wrapperOpen: {
    display: 'block',
    '&[data-soui-position^="bottom"]': {
      animation: popupAnimation('Bottom', ''),
    },
    '&[data-soui-position^="bottom-left"]': {
      animation: popupAnimation('BottomLeft', ''),
    },
    '&[data-soui-position^="bottom-right"]': {
      animation: popupAnimation('BottomRight', ''),
    },
    '&[data-soui-position^="top"]': {
      animation: popupAnimation('Top'),
    },
    '&[data-soui-position^="top-left"]': {
      animation: popupAnimation('TopLeft', ''),
    },
    '&[data-soui-position^="top-right"]': {
      animation: popupAnimation('TopRight', ''),
    },
    '&[data-soui-position^="left"]': {
      animation: popupAnimation('Left'),
    },
    '&[data-soui-position^="left-top"]': {
      animation: popupAnimation('LeftTop'),
    },
    '&[data-soui-position^="left-bottom"]': {
      animation: popupAnimation('LeftBottom'),
    },
    '&[data-soui-position^="right"]': {
      animation: popupAnimation('Right'),
    },
    '&[data-soui-position^="right-top"]': {
      animation: popupAnimation('RightTop'),
    },
    '&[data-soui-position^="right-bottom"]': {
      animation: popupAnimation('RightBottom'),
    },
  },
  wrapperNoAnimation: {
    '&[data-soui-position]': {
      animation: 'none',
    }
  },
  arrow: {},
  hideArrow: {},
  content: {
    position: 'relative',
    zIndex: 2,
    fontSize: token.popoverFontSize,
    fontWeight: token.popoverFontWeight,
    color: token.popoverFontColor,
    background: 'inherit',
    borderRadius: 'inherit',
  },
  text: {
    display: 'inline-block',
    maxWidth: '320px',
    padding: `${token.popoverPaddingY} ${token.popoverPaddingX}`,
    '$arrow + &': {
      minWidth: `calc(${token.popoverPaddingX} * 2 + ${arrowWidth}px)`,
    }
  },

  confirm: {
    padding: `${token.popoverConfirmPaddingY} ${token.popoverConfirmPaddingX}`,
  },
  mention: {
    '$confirm &': {
      backgroundColor: 'transparent',
      border: 0,
      padding: 0,
      marginBottom: token.popoverConfirmMarginY,
    },
  },
  mentionTitle: {
    fontSize: token.popoverConfirmTitleFontSize,
  },
  mentionIcon: {
    '&&':{
     fontSize: token.popoverConfirmTitleFontSize,
     width: `calc(${token.popoverConfirmTitleFontSize} + 2px)`,
  }
  },
  footer: {
    textAlign: 'right',
  },
};

export default popoverStyle;
