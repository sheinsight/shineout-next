import React, { useEffect, useLayoutEffect, useState } from 'react';
import { getPositionStyle } from './get-position-style';
import { getBoundaryStyle, adjustPositionByBoundary } from './get-boundary-style'
import { useCheckElementPosition, type Position } from './check-position'
import { useCheckElementBorderWidth } from './check-border';
import { useCheckElementSize } from './check-element-size'
import { compareProps } from '../../utils/compare-props';
import usePersistFn from '../use-persist-fn';
import { getScrollPosition, getRelativeZoom } from '../../utils';
import { docSize } from '../../utils';

export type HorizontalPosition =
  | 'left-bottom'
  | 'left-top'
  | 'right-bottom'
  | 'right-top'
  | 'left'
  | 'right';
export type VerticalPosition =
  | 'bottom-left'
  | 'bottom-right'
  | 'top-left'
  | 'top-right'
  | 'top'
  | 'bottom';

const horizontalPosition = [
  'left-bottom',
  'left-top',
  'right-bottom',
  'right-top',
  'left',
  'right',
];
const verticalPosition = ['bottom-left', 'bottom-right', 'top-left', 'top-right', 'bottom', 'top'];

export type PositionType = HorizontalPosition | VerticalPosition | 'cover';
export interface PositionStyleConfig {
  position: PositionType | undefined;
  absolute: boolean;
  show: boolean;
  // 弹出层的目标元素scrollElRef
  parentElRef: React.RefObject<HTMLElement>;
  // 弹出层
  popupElRef: React.RefObject<HTMLElement>;
  // 可视区域
  scrollElRef?: React.RefObject<HTMLElement>;
  getContainer: () => HTMLElement | null | undefined;
  zIndex?: number;
  popupGap?: number;
  fixedWidth?: boolean | 'min';
  updateKey?: number | string;
  adjust?: boolean;
  onAdjust?: (position: HorizontalPosition | VerticalPosition) => void;
  // 是否监测父元素位置的变化
  checkPosition?: boolean;
  offset?: [number, number];
  boundary?: () => HTMLElement | null;
  setBoundaryStyle?: (v?: React.CSSProperties) => void;
}

const hideStyle: React.CSSProperties = {
  pointerEvents: 'none',
  position: 'fixed',
  visibility: 'hidden',
};

function setTransform(style: React.CSSProperties, transform: string, addon?: boolean) {
  if (addon) {
    style.transform += ' ' + transform;
  } else {
    style.transform = transform;
  }
  // 提供给动画侧合并使用
  if(addon){
    (style as any)['--soui-popup-transform'] += ' ' + transform;
  } else {
    (style as any)['--soui-popup-transform'] = transform;
  }
}

export const usePositionStyle = (config: PositionStyleConfig) => {
  const {
    absolute,
    show,
    position = 'bottom-left',
    zIndex,
    fixedWidth,
    popupGap = 2,
    getContainer,
    parentElRef,
    popupElRef,
    scrollElRef,
    boundary,
    updateKey,
    adjust,
    offset,
    checkPosition,
    setBoundaryStyle,
  } = config || {};
  // 初次渲染无样式的时候， 隐藏展示
  const [style, setStyle] = useState<React.CSSProperties>(hideStyle);

  const { current: context } = React.useRef({
    containerRect: { left: 0, width: 0 } as DOMRect,
    containerScroll: { left: 0, width: 0 } as DOMRect,
    parentRect: { left: 0, width: 0 } as DOMRect,
    popUpHeight: 0,
    popUpWidth: 0,
    prevParentPosition: null as (Position | null),
  });

  const parentElNewPosition = useCheckElementPosition(parentElRef, {scrollContainer: scrollElRef?.current, enable: show && (adjust || checkPosition || !!boundary)});

  const parentElBorderWidth = useCheckElementBorderWidth(parentElRef, {direction: 'horizontal', enable: show});

  const popupElSize = useCheckElementSize(popupElRef, { enable: show });

  const [popupElWidth, setPopupElWidth] = useState(0);
  useLayoutEffect(() => {
    if (!show || !popupElRef.current) return;
    if (popupElRef.current) {
      // 二次打开弹出层时，元素被之前的动画设置了display: none，重新获取元素尺寸时，需要立即设置display: block
      if (popupElRef.current.style.display === 'none') {
        popupElRef.current.style.display = 'block';
      }
      setPopupElWidth(popupElRef.current.getBoundingClientRect().width);
    }
  }, [show, popupElRef.current])

  const adjustHorizontalPosition = (position: PositionType) => {
    const winWidth = docSize.width;
    const winHeight = docSize.height;
    let newPosition = position
    const [h, v] = position.split('-');
    if (h === 'right') {
      const horizontalPoint = context.parentRect.left + context.parentRect.width;
      if (horizontalPoint / winWidth > 0.5 && horizontalPoint + context.popUpWidth > winWidth) {
        newPosition = position.replace('right', 'left') as HorizontalPosition;
      }
    } else if (h === 'left') {
      const horizontalPoint = context.parentRect.left;
      if (horizontalPoint / winWidth < 0.5 && horizontalPoint < context.popUpWidth) {
        newPosition = position.replace('left', 'right') as HorizontalPosition;
      }
    }

    if(v === 'top'){
      const verticalPoint = context.parentRect.top;
      if (verticalPoint / winHeight > 0.5 && verticalPoint + context.popUpHeight > winHeight) {
        newPosition = newPosition.replace('top', 'bottom') as HorizontalPosition;
      }
    } else if (v === 'bottom') {
      const verticalPoint = context.parentRect.bottom;
      if (verticalPoint / winHeight < 0.5 && verticalPoint < context.popUpHeight) {
        newPosition = newPosition.replace('bottom', 'top') as HorizontalPosition;
      }
    }

    config?.onAdjust?.(newPosition as HorizontalPosition);
    return newPosition as HorizontalPosition;
  }

  const adjustVerticalPosition = (position: PositionType) => {
    let newPosition = position;
    const winHeight = docSize.height;
    const verticalPoint = context.parentRect.top + context.parentRect.height / 2;
    if (position.startsWith('top')) {
      if (
        verticalPoint / winHeight < 0.5 &&
        context.parentRect.top - context.popUpHeight - popupGap < 0
      ) {
        newPosition = newPosition.replace('top', 'bottom') as VerticalPosition;
      }
    } else {
      if (
        verticalPoint / winHeight > 0.5 &&
        context.parentRect.bottom + context.popUpHeight + popupGap > winHeight
      ) {
        newPosition = newPosition.replace('bottom', 'top') as VerticalPosition;
      }
    }
    if (!absolute) {
      const winWidth = docSize.width;
      const horizontalPoint = context.parentRect.left + context.parentRect.width / 2;
      if (newPosition.endsWith('right')) {
        if (horizontalPoint / winWidth < 0.5 && context.parentRect.right - context.popUpWidth < 0) {
          newPosition = newPosition.replace('right', 'left') as VerticalPosition;
        }
      } else {
        if (
          horizontalPoint / winWidth > 0.5 &&
          context.parentRect.left + context.popUpWidth > winWidth
        ) {
          newPosition = newPosition.replace('left', 'right') as VerticalPosition;
        }
      }
    } else {
      // absolute 场景下，右侧溢出判断需要考虑弹出层元素的尺寸
      const [, horizontalPosition] = position.split('-');
      const bodyZoom = getRelativeZoom(document.body);
      if (horizontalPosition === 'left' && context.parentRect.left + (popupElWidth || context.popUpWidth) > docSize.width * bodyZoom) {
        newPosition = newPosition.replace('left', 'right') as VerticalPosition;
      }
    }

    return newPosition;
  }

  const adjustPosition = (position: PositionType) => {
    if (!verticalPosition.includes(position)) {
      return adjustHorizontalPosition(position);
    }
    return adjustVerticalPosition(position);
  };

  const getPopUpInfo = (parentRect: DOMRect) => {
    if (!popupElRef.current) return { width: 0, height: 0 };
    const el = popupElRef.current.cloneNode(true) as HTMLElement;
    el.style.visibility = 'true';
    el.style.opacity = '0';
    el.style.pointerEvents = 'none';
    el.style.display = '';
    if (absolute && fixedWidth) {
      const widthKey = fixedWidth === 'min' ? 'minWidth' : 'width';
      el.style[widthKey] = parentRect.width + 'px';
    }
    popupElRef.current.parentElement?.appendChild(el);
    const height = el.offsetHeight;
    const width = el.offsetWidth;
    el.remove();
    return { height, width };
  };

  const getAbsolutePositionStyle = (rect: DOMRect, position: string) => {
    const style: React.CSSProperties = {
      position: 'absolute',
      zIndex,
    };

    if (fixedWidth) {
      const widthKey = fixedWidth === 'min' ? 'minWidth' : 'width';
      style[widthKey] = rect.width;
    }
    let targetPosition = position;
    const rootContainer = getContainer() || document.body;

    const containerRect = rootContainer.getBoundingClientRect();
    const bodyRect = (document.documentElement || document.body).getBoundingClientRect();
    const containerScrollBarWidth = rootContainer.offsetWidth - rootContainer.clientWidth;
    const targetRect = popupElRef.current?.getBoundingClientRect();
    const containerScroll = {
      left: rootContainer.scrollLeft,
      top: rootContainer.scrollTop,
    } as DOMRect;

    context.containerRect = containerRect;
    context.containerScroll = containerScroll;
    if (verticalPosition.includes(targetPosition)) {
      const [v, h] = targetPosition.split('-');
      let overRight = 0;
      let overLeft = 0;
      if (h === 'left') {
        style.left = rect.left - containerRect.left + containerScroll.left - (offset ? offset[0] : 0);
        setTransform(style, '');
        if (adjust) {
          overRight = rect.left + context.popUpWidth - bodyRect.right + containerScrollBarWidth;
          // 触发器已超出视口左侧时，回退到 auto（贴挂载容器左边缘），避免弹出层被视口裁切。
          // 只看 style.left < 0 不够：挂载容器不在视口原点时（如挂载到 Modal 内部），
          // style.left 为负仅表示触发器在容器左侧，弹出层仍在视口内，回退 auto 会让弹出层偏到容器左边缘。
          if (style.left < 0 && rect.left < 0 && targetRect) {
            style.left = 'auto';
          }
        }
      } else if (h === 'right') {
        style.right =
          containerRect.right - rect.right + containerScrollBarWidth - containerScroll.left - (offset ? offset[0] : 0);

        style.left = 'auto';
        setTransform(style, '');
      } else {
        // 居中对齐
        style.left = rect.left + rect.width / 2 - containerRect.left + containerScroll.left;
        setTransform(style, 'translateX(-50%)')
        if (adjust) {
          overRight =
            rect.left +
            rect.width / 2 +
            context.popUpWidth / 2 -
            bodyRect.width +
            containerScrollBarWidth;
          overLeft = bodyRect.left - (rect.left + rect.width / 2 - context.popUpWidth / 2);
        }
      }
      if (adjust) {
        // 调节左右溢出
        if (overRight > 0) {
          const toRightDistance = bodyRect.right - rect.right;
          (style.left as number) -= overRight;
          // 扣除触发器距离页面右侧的距离，以保证从右侧弹出的窗口最右边对齐触发器最右边
          (style.left as number) -= toRightDistance;
        }
        if (overLeft > 0) {
          (style.left as number) += overLeft;
        }
      }
      if (v === 'bottom') {
        style.top = rect.bottom - containerRect.top + containerScroll.top + popupGap;
      } else {
        style.top = rect.top - containerRect.top + containerScroll.top - popupGap;
        setTransform(style, 'translateY(-100%)', true);
      }
    } else if (horizontalPosition.includes(targetPosition)) {
      const [h, v] = targetPosition.split('-');
      if (v === 'top') {
        style.top = rect.top - containerRect.top + containerScroll.top - (offset ? offset[1] : 0);
        setTransform(style, 'translateX(0%)');
      } else if (v === 'bottom') {
        style.top = rect.bottom - containerRect.top + containerScroll.top + (offset ? offset[1] : 0);
        setTransform(style, 'translateY(-100%)');
      } else {
        // 居中对齐
        style.top = rect.top - containerRect.top + containerScroll.top + rect.height / 2;

        setTransform(style, 'translateY(-50%)');
      }
      if (h === 'right') {
        style.left = rect.right - containerRect.left + containerScroll.left + popupGap;
      } else {
        style.right = containerRect.right - rect.left + popupGap;
      }
    } else if (position === 'cover') {
      style.top = rect.top - containerRect.top + containerScroll.top;
      style.left = rect.left - containerRect.left + containerScroll.left;
    }
    return { style };
  };

  const getAbsoluteStyle = (position: string) => {
    if (!parentElRef.current) return { style: hideStyle };
    const rect = context.parentRect;

    const needCheck = !show || !compareProps(context.prevParentPosition, parentElNewPosition)
    const { scrollTop, scrollLeft } = getScrollPosition(scrollElRef?.current);

    if (needCheck && scrollElRef?.current && scrollElRef.current?.contains(parentElRef.current)) {
      const rawVisibleRect = scrollElRef.current?.getBoundingClientRect() || {};
      // 当 scrollElRef 是 html/body 时，若内容全为 fixed 定位，其 getBoundingClientRect 高度会变为 0
      // 此时应使用 window.innerHeight/innerWidth 作为可视区域判断依据
      const isDocumentRoot =
        scrollElRef.current === document.documentElement || scrollElRef.current === document.body;
      const visibleRect =
        isDocumentRoot && rawVisibleRect.height === 0
          ? { top: 0, left: 0, bottom: window.innerHeight, right: window.innerWidth }
          : rawVisibleRect;
      if (
        rect.bottom < visibleRect.top ||
        rect.top > (visibleRect.bottom + scrollTop) ||
        rect.right < visibleRect.left ||
        rect.left > (visibleRect.right + scrollLeft)
      ) {
        return { style: hideStyle };
      }
    }
    const { style } = getAbsolutePositionStyle(rect, position);

    // 计算从触发元素到挂载容器之间的相对 zoom 值
    const rootContainer = getContainer() || document.body;
    const relativeZoom = getRelativeZoom(parentElRef.current, rootContainer);

    if (relativeZoom && relativeZoom !== 1) {
      const zoomRatio = 1 / relativeZoom;
      if (style.left && typeof style.left === 'number') {
        style.left = style.left * zoomRatio;
      }
      if (style.top && typeof style.top === 'number') {
        style.top = style.top * zoomRatio;
      }
      if (style.right && typeof style.right === 'number') {
        style.right = style.right * zoomRatio;
      }
      if (style.bottom && typeof style.bottom === 'number') {
        style.bottom = style.bottom * zoomRatio;
      }
    }
    return { style };
  };

  const getStyle = () => {
    let newStyle: React.CSSProperties = {};
    const { position, absolute } = config || {};
    if (!position || !show || !parentElRef.current) return { newStyle: style};
    context.parentRect = parentElRef.current.getBoundingClientRect();

    let realPosition = position

    // 运行时检测 boundary 是否返回有效元素
    const boundaryAvailable = typeof boundary === 'function' && boundary() !== null;

    if (boundaryAvailable) {
      // boundary 模式：基于边界容器的可用空间调整方向
      realPosition = adjustPositionByBoundary(realPosition, { boundary, parentRect: context.parentRect, popupGap }) as PositionType;
    } else if (adjust) {
      // 无 boundary 或 boundary 返回 null 时，fallback 到视口调整
      const popupInfo = getPopUpInfo(context.parentRect);
      context.popUpHeight = popupInfo.height;
      context.popUpWidth = popupInfo.width;
      realPosition = adjustPosition(position);
    }

    if (!absolute) {
      newStyle = getPositionStyle(realPosition, { popupGap, zIndex, fixedWidth, parentBorderWidth: parentElBorderWidth });
    } else {
      const { style: nextStyle } = getAbsoluteStyle(realPosition)!;
      newStyle = nextStyle;
    }
    // for animation
    if (realPosition.indexOf('top') === 0) {
      newStyle.transformOrigin = 'center bottom';
    } else if(realPosition.indexOf('bottom') === 0){
      newStyle.transformOrigin = 'center top';
    }
    if (boundaryAvailable && show && popupElRef.current) {
      const newBoundaryStyle = getBoundaryStyle(realPosition, { boundary, parentRect: context.parentRect, popupGap });
      return { newStyle, newBoundaryStyle };
    }
    return { newStyle };
  };

  const updateStyle = usePersistFn(() => {
    const { newStyle, newBoundaryStyle } = getStyle();
    if (newStyle && !compareProps(style, newStyle)) {
      setStyle(newStyle);
    }
    setBoundaryStyle?.(newBoundaryStyle);

    // 当父元素的滚动容器滚动时，判断是否需要更新弹出层位置，包括是否隐藏弹出层（通过hideStyle隐藏，不是show状态）
    if (show) {
      context.prevParentPosition = parentElNewPosition;
    }
  });



  useEffect(updateStyle, [
    show,
    position,
    absolute,
    updateKey,
    fixedWidth,
    parentElNewPosition,
    popupElSize,
  ]);

  return { style };
};

export default usePositionStyle;
