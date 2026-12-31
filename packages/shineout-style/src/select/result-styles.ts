import token from '@sheinx/theme';

type Prefix = 'select' | 'treeSelect' | 'cascader';

// Each component owns a fresh rule tree. JSS processes nested declarations in place.
export function resultInput(prefix: Prefix) {
  const isSelect = prefix === 'select';
  return {
    resultTextWrapper: {
      display: 'flex',
      flex: '1',
      minWidth: 0,
      textAlign: 'left',

      '& > input': {
        marginTop: 2,
        marginBottom: 2,
        color: 'inherit',
        padding: 0,
        border: 0,
        outline: 0,
        fontSize: 'inherit',
        lineHeight: token.lineHeightDynamic,
        backgroundColor: 'transparent',
        minWidth: 12,
        maxWidth: '100%',
        ...(isSelect ? {} : { width: 12 }),
        // flex: 1,
        // width: 12,
        overflow: 'hidden',
        whiteSpace: 'nowrap',
        textOverflow: 'ellipsis',
        '&::placeholder': {
          color: token.inputPlaceholderColor,
        },
      },
    },
  } as const;
}

export function resultStyles(prefix: Prefix) {
  const isSelect = prefix === 'select';
  const paddingX = token[`${prefix}ResultTextPaddingX`];
  const hoverColor = token[`${prefix}OptionHoverBackgroundColor`];
  return {
    resultAlignLeft: {
      '& $resultTextWrapper': {
        textAlign: 'left',
      },
    },
    resultAlignRight: {
      '& $resultTextWrapper': {
        textAlign: 'right',
      },
    },
    resultAlignCenter: {
      '& $resultTextWrapper': {
        textAlign: 'center',
      },
    },
    resultText: {
      lineHeight: token.lineHeightDynamic,
      position: 'relative',
      flex: '1',
      minWidth: 0,
      '&::before': {
        content: '""',
        display: 'inline-block',
      },
    },
    resultTextPadding: {
      position: 'absolute',
      padding: `0 ${paddingX}`,
      left: `calc(-1 * ${paddingX})`,
      right: `calc(-1 * ${paddingX})`,
      top: '0',
      bottom: '0',
      borderRadius: token[`${prefix}ResultTextBorderRadius`],
      '& > input': {
        color: 'inherit',
        padding: '0',
        border: '0',
        outline: '0',
        fontSize: 'inherit',
        lineHeight: token.lineHeightDynamic,
        backgroundColor: 'transparent',
        width: '100%',
        '&::placeholder': {
          color: token.inputPlaceholderColor,
        },
      },
    },
    resultTextActive: {
      '& $resultTextPadding': {
        backgroundColor: token[`${prefix}ResultTextActiveBackgroundColor`],
      },
    },
    resultTextDisabled: {
      color: token.inputDisabledFontColor,
      cursor: 'not-allowed',
      '& input::placeholder': {
        color: token.inputDisabledPlaceholderColor,
      },
    },
    compressedWrapper: {
      width: 0,
      overflow: 'hidden',
    },
    compressedBoundWrapper: {
      overflow: 'auto',
    },
    controlMouse: {
      [isSelect
        ? '& $optionInner:not($optionDisabled):not($optionActive):hover'
        : '& $optionInner:hover']: {
        backgroundColor: hoverColor,
      },
    },
    controlKeyboard: {
      '& $optionHover': {
        '& $optionInner': {
          backgroundColor: hoverColor,
        },
      },
    },
  } as const;
}

export function tagStyles(prefix: Prefix) {
  const isSelect = prefix === 'select';
  return {
    tagOnly: {
      flexShrink: 1,
      minWidth: 42,
    },
    space: {
      marginTop: token[`${prefix}PlaceholderMarginY`],
      marginBottom: token[`${prefix}PlaceholderMarginY`],
    },
    inputPlaceholder: {
      pointerEvents: 'none',
      opacity: 0.5,
      inset: 0,
      position: 'absolute',
      padding: `${token.selectOptionInnerPaddingY} ${token.selectOptionInnerPaddingX}`,
    },
    inputMirror: {
      position: 'absolute',
      left: isSelect ? -99999 : 0,
      top: isSelect ? -99999 : 0,
      visibility: 'hidden',
    },
    moreWrapper: {
      width: 'max-content',
      maxWidth: 400,
      maxHeight: 160,
      overflow: 'auto',
      padding: `${token[`${prefix}MorePaddingY`]} ${token[`${prefix}MorePaddingX`]}`,
      '& $tag': {
        maxWidth: 'none',
      },
      ...(isSelect && {
        '&:hover': {
          '& $clearIcon': {
            display: 'inline-block',
          },
        },
      }),
    },
  } as const;
}

export function innerTitleStyles() {
  return {
    '&$wrapperInnerTitle': {
      '& $placeholder,$ellipsis,$space,input': {
        marginTop: 0,
        marginBottom: 0,
      },
      '& $tag': {
        marginTop: 0,
        marginBottom: token.selectInnerTitleMarginY,
        paddingTop: 0,
        paddingBottom: 0,
        border: 'none',
      },
      '&$wrapperSmall $tag': {
        marginBottom: 2,
      },
      '&$wrapperLarge $tag': {
        marginBottom: 2,
      },
    },
  } as const;
}
