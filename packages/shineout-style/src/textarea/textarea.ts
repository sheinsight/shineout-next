import border, { inputBorderToken } from '../input/input-border';
import { TextareaClasses } from '@sheinx/base';
import { JsStyles } from '../jss-style';
import token from '@sheinx/theme';

const inputBorder = border('wrapper', inputBorderToken);

const { wrapper, ...resetWrapper } = inputBorder;

const input: JsStyles<keyof TextareaClasses> = {
  rootClass: {},
  wrapper: {
    display: 'inline-flex',
    flexDirection: 'column',
    width: '100%',
    position: 'relative',
    flexWrap: 'wrap',
    minHeight: `calc(${token.lineHeightDynamic} + ${token.inputPaddingY} * 2)`,
    ...wrapper,
    '$wrapperSmall&': {
      minHeight: `calc(${token.lineHeightDynamic} + ${token.inputSmallPaddingY} * 2)`,
    },
    '$wrapperLarge&': {
      minHeight: `calc(${token.lineHeightDynamic} + ${token.inputLargePaddingY} * 2)`,
    },
  },
  ...resetWrapper,
  textarea: {
    padding: 0,
    '&::placeholder': {
      color: token.inputPlaceholderColor,
    },
    width: '100%',
    background: 'transparent',
    border: '0',
    margin: '0',
    lineHeight: 'inherit',
    color: 'inherit',
    fontSize: 'inherit',
    fontFamily: 'inherit',
    outline: 'none',
    resize: 'none',
    boxSizing: 'border-box',
    // why: 为了让滚动条的轨道不遮盖右上角和右下角的圆角; 注: chrome >= 121才支持scrollbar-color
    scrollbarColor: `${token.inputBorderColor} transparent`,
    '&$resize': {
      resize: 'vertical',
    },

    '&:not($shadow)': {
      // 非 Safari 浏览器使用 -webkit-fill-available
      '@supports not ((-webkit-hyphens: none))': {
        minHeight: '-webkit-fill-available',
      },
      // Safari 使用 100%（Safari 支持 -webkit-hyphens）
      '@supports (-webkit-hyphens: none)': {
        minHeight: 'unset',
      },
    }
  },
  resize: {
    resize: 'vertical',
  },
  info: {
    background: token.textareaInfoBackgroundColor,
    color: token.textareaInfoFontColor,
  },
  shadow: {
    position: 'absolute',
    top: '0',
    left: '0',
    zIndex: 0,
    visibility: 'hidden',
  },
  footer: {
    borderTop: `1px solid ${token.textareaBorderColor}`,
    borderRadius: 0,
    width: '100%',
    boxSizing: 'border-box',
  },
  limit: {
    position: 'absolute',
    right: 12,
    bottom: 6,
    color: token.textareaLimitFontColor,
    fontSize: token.textareaLimitFontSize,
    '$resize + &': {
      right: 16,
    }
  },
  clear: {
    position: 'absolute',
    right: token.inputPaddingX,
    top: token.inputPaddingY,
    cursor: 'pointer',
    padding: 4,
    color: token.inputClearColor,
    opacity: 0,

    '$wrapperWithClear:hover &, $wrapperWithClear$wrapperFocus &': {
      opacity: 1,
    },

    '$wrapperSmall &': {
      top: token.inputSmallPaddingY,
    },
    '$wrapperLarge &': {
      top: token.inputLargePaddingY,
    },

    '&:hover': {
      color: token.inputHoverClearColor,
    },

    '& > svg': {
      display: 'block',
      width: token.inputFontSize,
      height: token.inputFontSize,

      '$wrapperSmall &': {
        width: token.inputSmallFontSize,
        height: token.inputSmallFontSize,
      },
      '$wrapperLarge &': {
        width: token.inputLargeFontSize,
        height: token.inputLargeFontSize,
      },
    },
    '[dir="rtl"] &': {
      right: 'auto',
      left: token.inputPaddingX,
    }
  },
  wrapperWithClear: {
    '&& $textarea': {
      paddingRight: `calc(${token.inputPaddingX} + ${token.inputFontSize} + 12px)`,
    },
    '&&$wrapperSmall > $textarea': {
      paddingRight: `calc(${token.inputSmallPaddingX} + ${token.inputSmallFontSize} + 12px)`,
    },
    '&&$wrapperLarge > $textarea': {
      paddingRight: `calc(${token.inputLargePaddingX} + ${token.inputLargeFontSize} + 12px)`,
    },
  },
  wrapperShowClear: {
    '& $clear': {
      display: 'block',
      opacity: 1,
    },
  },
  wrapperHasValue: {}
};

export default input;
