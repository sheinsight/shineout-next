import { JsStyles } from '../jss-style';
import token from '@sheinx/theme';
import { TooltipClasses } from '@sheinx/base';

const arrowGap = 12;
const arrowHeight = 8;

// Only the right-hand placements omit the transform fallback.
function move(transformOrigin: string, transform = 'var(--soui-popup-transform, rotate(0deg))') {
  return {
    '0%': { transformOrigin, transform: `${transform} scale(0.5)` },
    '100%': { transformOrigin, transform: `${transform} scale(1)` },
  };
}

// Keep the original animation strings, including their optional trailing semicolon.
export function popupAnimation(direction: string, end: ';' | '' = ';') {
  return `$fadeIn 200ms ease, $move${direction} 200ms cubic-bezier(0.22, 0.61, 0.36, 1)${end}`;
}

// Tooltip matches direction prefixes. Only Popover distinguishes corner placements.
const axisAnimations = {
  '@keyframes fadeIn': {
    '0%': {
      opacity: 0,
    },
    '100%': {
      opacity: 1,
    },
  },
  '@keyframes moveRight': move('left center', 'var(--soui-popup-transform)'),
  '@keyframes moveLeft': move('right center'),
  '@keyframes moveTop': move('center bottom'),
  '@keyframes moveBottom': move('center top'),
};

export const tooltipAnimation = {
  ...axisAnimations,
  '@keyframes moveRightTop': move('left top', 'var(--soui-popup-transform)'),
  '@keyframes moveRightBottom': move('left bottom', 'var(--soui-popup-transform)'),
  '@keyframes moveLeftTop': move('right top'),
  '@keyframes moveLeftBottom': move('right bottom'),
  '@keyframes moveTopLeft': move('left bottom'),
  '@keyframes moveTopRight': move('right bottom'),
  '@keyframes moveBottomLeft': move('left top'),
  '@keyframes moveBottomRight': move('right top'),
};

export const arrowClipPath = 'M 0 8 A 4 4 0 0 0 2.82842712474619 6.82842712474619 L 6.585786437626905 3.0710678118654755 A 2 2 0 0 1 9.414213562373096 3.0710678118654755 L 13.17157287525381 6.82842712474619 A 4 4 0 0 0 16 8 Z';

function tooltipColors(backgroundColor: string, color: string) {
  return { backgroundColor, color, '--tooltip-background-color': backgroundColor };
}

const tooltipStyle: JsStyles<keyof TooltipClasses> = {
  rootClass: {},
  ...axisAnimations,
  wrapper: {
    display: 'none',
    cursor: 'pointer',
    position: 'absolute',
    backgroundColor: token.tooltipBackgroundColor,
    borderRadius: token.tooltipBorderRadius,
    boxShadow: token.tooltipShadow,
    color: token.tooltipColor,
    wordWrap: 'break-word',
    pointerEvents: 'none',
    '--tooltip-background-color': token.tooltipBackgroundColor,
    '&[data-soui-type^="light"]': {
      backgroundColor: token.tooltipLightBackgroundColor,
      color: token.tooltipLightColor,
      border: `1px solid ${token.tooltipLightBorderColor}`,
      boxSizing: 'border-box',
      '--tooltip-background-color': token.tooltipLightBackgroundColor,
      '&[data-soui-position^="top"] $arrow': {
        transform: 'translate(-50%, -1px) rotate(-180deg)',
      },
      '&[data-soui-position^="bottom"] $arrow': {
        transform: 'translate(-50%, calc(-100% + 1px)) rotate(0deg)',
      },
      '& $arrow:before': {
        clipPath: 'none',
        borderTop: `1px solid ${token.tooltipLightBorderColor}`,
        borderLeft: `1px solid ${token.tooltipLightBorderColor}`,
        borderRight: 'transparent',
        borderBottom: 'transparent',
        width: 8.4,
        height: 8.4,
        transform: 'translate(50%, 27.5%) rotate(45deg)',
      },
    },
    '&[data-soui-type^="primary"]': tooltipColors(
      token.tooltipPrimaryBackgroundColor,
      token.tooltipPrimaryColor,
    ),
    '&[data-soui-type^="success"]': tooltipColors(
      token.tooltipSuccessBackgroundColor,
      token.tooltipSuccessColor,
    ),
    '&[data-soui-type^="warning"]': tooltipColors(
      token.tooltipWarningBackgroundColor,
      token.tooltipWarningColor,
    ),
    '&[data-soui-type^="danger"]': tooltipColors(
      token.tooltipDangerBackgroundColor,
      token.tooltipDangerColor,
    ),
    '&[data-soui-position^="bottom"]': {
      marginTop: arrowGap - 2,
    },
    '&[data-soui-position="bottom"]': {
      '& $arrow': {
        left: '50%',
        transform: 'translate(-50%, calc(-100% + 1px)) rotate(0deg)',
      },
    },
    '&[data-soui-position="bottom-left"]': {
      '& $arrow': {
        left: 8,
        transform: 'translate(0, calc(-100% + 1px)) rotate(0deg)',
      },
    },
    '&[data-soui-position="bottom-right"]': {
      '& $arrow': {
        right: 8,
        transform: 'translate(0, calc(-100% + 1px)) rotate(0deg)',
      },
    },
    '&[data-soui-position^="top"]': {
      marginTop: (arrowGap - 2) * -1,
      '& $arrow': {
        top: '100%',
      },
    },
    '&[data-soui-position="top"]': {
      '& $arrow': {
        left: '50%',
        transform: 'translate(-50%, -1px) rotate(-180deg)',
      },
    },
    '&[data-soui-position="top-left"]': {
      '& $arrow': {
        left: 8,
        transform: 'translate(0, -1px) rotate(-180deg)',
      },
    },
    '&[data-soui-position="top-right"]': {
      '& $arrow': {
        right: 8,
        transform: 'translate(0, -1px) rotate(-180deg)',
      },
    },
    '&[data-soui-position^="left"]': {
      '&[dir=ltr]': {
        marginRight: (arrowGap - 2),
      },
      '&[dir=rtl]': {
        'margin-right': (arrowGap - 2),
      },
    },
    '&[data-soui-position="left"]': {
      '& $arrow': {
        right: 0,
        top: '50%',
        transform: 'translate(11px, -50%) rotate(90deg)',
        transformOrigin: 'center center',
      },
    },
    '&[data-soui-position="left-top"]': {
      '& $arrow': {
        right: 0,
        top: 8,
        transform: 'translate(11px, 0) rotate(90deg)',
        transformOrigin: 'center center',
      },
    },
    '&[data-soui-position="left-bottom"]': {
      '& $arrow': {
        right: 0,
        bottom: 8,
        transform: 'translate(11px, 0) rotate(90deg)',
        transformOrigin: 'center center',
      },
    },
    '&[data-soui-position^="right"]': {
      '&[dir=ltr]': {
        marginLeft: arrowGap - 2,
      },
      '&[dir=rtl]': {
        marginRight: arrowGap - 2,
      },
    },
    '&[data-soui-position="right"]': {
      '& $arrow': {
        top: '50%',
        left: 0,
        transform: 'translate(-11px, -50%) rotate(-90deg)',
      },
    },
    '&[data-soui-position="right-top"]': {
      '& $arrow': {
        top: 8,
        left: 0,
        transform: 'translate(-11px, 0) rotate(-90deg)',
      },
    },
    '&[data-soui-position="right-bottom"]': {
      '& $arrow': {
        bottom: 8,
        left: 0,
        transform: 'translate(-11px, 0) rotate(-90deg)',
      },
    },
  },
  wrapperOpen: {
    display: 'block',
    '&::after': {
      content: '""',
      display: 'block',
      position: 'absolute',
    },
    '&[data-soui-position^="bottom"]': {
      animation: popupAnimation('Bottom', ''),
      '&::after': {
        width: '100%',
        height: arrowGap,
        top: 0,
        transform: 'translateY(-100%)',
      },
    },
    '&[data-soui-position^="top"]': {
      animation: popupAnimation('Top'),
      '&::after': {
        width: '100%',
        height: arrowGap,
        bottom: 0,
        transform: 'translateY(100%)',
      },
    },
    '&[data-soui-position^="left"]': {
      animation: popupAnimation('Left'),
      '&::after': {
        width: arrowGap,
        height: '100%',
        top: 0,
        right: 0,
        transform: 'translateX(100%)',
      },
    },
    '&[data-soui-position^="right"]': {
      animation: popupAnimation('Right'),
      '&::after': {
        width: arrowGap,
        height: '100%',
        top: 0,
        left: 0,
        transform: 'translateX(-100%)',
      },
    },
  },
  target: {
    display: 'inline-block',
  },
  arrow: {
    zIndex: 1,
    position: 'absolute',
    overflow: 'hidden',
    width: arrowHeight * 2,
    height: arrowHeight,
    pointerEvents: 'none',
    transformOrigin: 'center center',
    transform: 'translateY(calc(100% + 1px)) rotate(-180deg)',
    '&::before': {
      display: 'block',
      content: '""',
      bottom: 0,
      width: '100%',
      height: '100%',
      backgroundColor: 'var(--tooltip-background-color)',
      clipPath: `path('${arrowClipPath}')`,
    },
  },
  content: {
    padding: `${token.tooltipPaddingY} ${token.tooltipPaddingX}`,
    fontSize: token.tooltipFontSize,
  },
};

export default tooltipStyle;
