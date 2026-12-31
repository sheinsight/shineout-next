import classNames from 'classnames';
import React, { useRef, useEffect, useState, useContext, useLayoutEffect } from 'react';
import AlertIcon, { AlertIconMap } from '../alert/alert-icon';
import Icons from '../icons';
import { popupContext, useDragMove, useDragResize, usePersistFn, util } from '@sheinx/hooks';
import { createStore } from '../common/store';
import { FormFooterProvider } from '../form/form-footer-context';

import type { ModalContentProps } from './modal-content.type';
import type { ModalClassNamesInfo, ModalSemanticKey } from './modal.type';
import { useConfig } from '../config';
import { useSemantic } from '../common';

// The first masked portal owns the original page styles. Other portals can
// close in any order, including while a different one is animating out.
let scrollLocks = 0;
let restoreScroll: () => void;

function lockScroll() {
  if (scrollLocks === 0) {
    const { style } = document.documentElement;
    const gap = window.innerWidth - util.docSize.width;
    const keys = ['overflow', 'overflow-x', 'overflow-y'];
    const addPadding =
      gap > 0 &&
      !style.paddingRight &&
      !getComputedStyle(document.documentElement).scrollbarGutter?.includes('stable');
    const previous = keys.map((key) => ({
      key,
      value: style.getPropertyValue(key),
      priority: style.getPropertyPriority(key),
    }));
    style.overflow = 'hidden';
    if (addPadding) style.paddingRight = `${gap}px`;
    restoreScroll = () => {
      style.removeProperty('overflow');
      for (const { key, value, priority } of previous) {
        if (value) style.setProperty(key, value, priority);
      }
      if (addPadding) style.removeProperty('padding-right');
    };
  }
  scrollLocks += 1;
  return () => {
    scrollLocks -= 1;
    if (!scrollLocks) restoreScroll();
  };
}

interface Layer {
  id: string;
  parent?: string;
  mask: boolean;
  side?: 'left' | 'right';
}

const ParentLayer = React.createContext<{ id: string; visible: boolean } | undefined>(undefined);
const stacks = createStore<{ layers: Layer[] }>({ layers: [] });

// Updating a drawer's side or mask must not move it in front of later portals.
function useStack({ id, parent, mask, side }: Layer, active: boolean) {
  useEffect(() => {
    if (!active) return;
    return () => {
      stacks.update({ layers: stacks.getSnapshot().layers.filter((layer) => layer.id !== id) });
    };
  }, [active, id]);

  useEffect(() => {
    if (!active) return;
    const layers = stacks.getSnapshot().layers.slice();
    const index = layers.findIndex((layer) => layer.id === id);
    const entry = { id, parent, mask, side };
    if (index >= 0) {
      layers[index] = entry;
    } else {
      // A nested portal can run its effect before the parent in the same commit.
      const child = layers.findIndex((layer) => layer.parent === id);
      layers.splice(child < 0 ? layers.length : child, 0, entry);
    }
    stacks.update({ layers });
  }, [id, parent, active, mask, side]);

  return stacks.useSnapshot().layers;
}

let mousePosition: { x: number; y: number } | null = null;

const getClickPosition: EventListener = (e: any) => {
  mousePosition = {
    x: e.clientX,
    y: e.clientY,
  };
  setTimeout(() => {
    mousePosition = null;
  }, 100);
};

if (util.isBrowser()) {
  document.addEventListener('click', getClickPosition, true);
}

const Modal = (props: ModalContentProps) => {
  const modalClasses = props.jssStyle?.modal?.();
  const alertClasses = props.jssStyle?.alert?.();
  const panelRef = useRef<HTMLDivElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const popupCtx = useContext(popupContext);

  const side = props.position === 'left' || props.position === 'right' ? props.position : undefined;
  const isPositionX = !!side;
  const isPositionY = ['top', 'bottom'].includes(props.position || '');

  const defaultWidth = isPositionX ? 'auto' : 500;
  const { events = {}, maskCloseAble = true, esc = true, top = '10vh', style = {} } = props;

  const globalConfig = useConfig()

  // Semantic DOM
  const semInfo: ModalClassNamesInfo = { visible: !!props.visible };
  const [semClass, semStyle] = useSemantic<ModalSemanticKey, ModalClassNamesInfo>(
    props.classNames,
    props.styles,
    globalConfig.modal,
    semInfo,
  );

  const width = style.width || props.width || defaultWidth;
  const height = style.height || props.height;
  const [origin, setOrigin] = useState('');
  const { current: context } = useRef({
    renderEd: false,
    mouseDownTarget: null as HTMLElement | null,
    mouseUpTarget: null as HTMLElement | null,
    content: null as React.ReactNode,
    instanceId: util.generateUUID(),
  });

  // Closing parents keep their last children mounted during the animation.
  // Pass visibility through context so nested portals also receive the close.
  const parent = useContext(ParentLayer);
  const requested = parent?.visible !== false && !!props.visible;
  const [animation, setAnimation] = useState(requested || props.autoShow);
  const [visible, setVisible] = useState(requested || props.autoShow);
  const layer = React.useMemo(() => ({ id: context.instanceId, visible: !!visible }), [
    context.instanceId,
    visible,
  ]);

  const moveInfo = useDragMove();

  const resizeInfo = useDragResize({
    defaultWidth: width,
    defaultHeight: height,
    panelRef,
  });

  const updateOrigin = () => {
    // 更新transform-origin
    if (props.position || props.moveable || !props.zoom) return;
    if (!props.visible) return;
    if (!panelRef.current) return;
    const node = panelRef.current;
    if (mousePosition) {
      const { left, top } = node.getBoundingClientRect();
      const ol = mousePosition.x - left;
      const ot = mousePosition.y - top;
      setOrigin(`${ol}px ${ot}px`);
    } else {
      setOrigin('');
    }
  };

  const handleAnimationEnd = usePersistFn(() => {
    setAnimation(false);
    if (props.zoom && !visible) {
      setOrigin('');
    }
  });

  const handleClose = usePersistFn(() => {
    if (!visible) return;
    if (props.autoShow) {
      setVisible(false);
      setAnimation(true);
    }
    props.onClose?.();
  });

  const handleMaskClick = (e: React.MouseEvent) => {
    if (e.currentTarget !== e.target) return;
    if (context.mouseDownTarget !== context.mouseUpTarget) return;
    if (maskCloseAble) {
      handleClose();
    }
  };

  const handleMaskMouseDown = (e: React.MouseEvent) => {
    context.mouseDownTarget = e.target as HTMLElement;
  };

  const handleMaskMouseUp = (e: React.MouseEvent) => {
    context.mouseUpTarget = e.target as HTMLElement;
  };

  // logic
  useEffect(() => {
    // bind esc events
    if (esc) {
      const handleEsc = (e: KeyboardEvent) => {
        if (e.keyCode === 27 || e.key === 'Escape') {
          handleClose();
        }
      };
      document.addEventListener('keydown', handleEsc);
      return () => {
        document.removeEventListener('keydown', handleEsc);
      };
    }
  }, []);

  useEffect(() => {
    // A portal first mounted inside a hidden parent has no exit to animate.
    if (!props.autoShow && requested !== !!visible) {
      setVisible(requested);
      setAnimation(true);
    }
  }, [requested, visible, props.autoShow]);

  const maskProp = props.mask ?? globalConfig.modal?.mask;
  const hideMask = props.hideMask || maskProp === false;
  const maskBlur = typeof maskProp === 'object' && maskProp?.blur;

  // Keep the portal and its scroll lock through the exit animation. The
  // next visible mask and the drawer offsets must update when closing starts.
  const { instanceId } = context;
  const canDestroy = !visible && !animation;
  const follows = !!(props.maskFollowTop && visible && !hideMask);
  const layers = useStack(
    { id: instanceId, parent: parent?.id, mask: follows, side: visible ? side : undefined },
    !canDestroy,
  );
  const index = layers.findIndex((layer) => layer.id === instanceId);
  const above = layers.slice(index + 1);
  const showMask = props.maskFollowTop
    ? follows && index >= 0 && !above.some((layer) => layer.mask)
    : props.forceMask
      ? index >= 0
      : index === 0;

  const lock = !hideMask && !canDestroy;
  useEffect(() => {
    if (lock) return lockScroll();
  }, [lock]);

  useEffect(() => {
    // notify parent destroy
    props.shouldDestroy?.(canDestroy);
  }, [canDestroy]);

  useEffect(() => {
    // unmount
    return () => {
      props.shouldDestroy?.(true);
    };
  }, []);

  useEffect(() => {
    if (props.setInnerClose) {
      props.setInnerClose(() => {
        setVisible(false);
        setAnimation(true);
      });
    }
  }, [props.setInnerClose]);

  // 将 Modal 的 ref 注册到父 Popover 的 chain 中，防止点击 Modal 时关闭 Popover
  useLayoutEffect(() => {
    // Modal 显示或关闭动画播放期间，都需要在 chain 中
    if (wrapperRef.current) {
      if(visible) {
      popupCtx.bindChild(wrapperRef);
      } else {
        popupCtx.removeChild(wrapperRef);
      }
    }
    return () => {
      // 确保清理时移除
      popupCtx.removeChild(wrapperRef);
    };
  }, [visible]);

  // render
  const { icon } = props;
  const isCustomIcon = icon !== undefined && icon !== null && typeof icon !== 'boolean';
  const hasIcon = icon !== false && (isCustomIcon || (!!props.type && !!AlertIconMap[props.type]));

  const renderIcon = (isEmptyTitle?: boolean) => {
    if (icon === false) return null;
    const iconRoot = classNames(modalClasses?.headerIcon, isEmptyTitle && modalClasses?.emptyIcon);
    if (isCustomIcon) {
      return <span className={classNames(iconRoot, alertClasses?.icon)}>{icon}</span>;
    }
    return <AlertIcon jssStyle={props.jssStyle} type={props.type} className={iconRoot} />;
  };
  const renderHeader = () => {
    let showCloseIcon = maskCloseAble === null || !!maskCloseAble;
    if (props.hideClose !== undefined) {
      showCloseIcon = !props.hideClose;
    }

    const isEmptyTitle = !props.title && props.title !== 0;

    if (isEmptyTitle) {
      const closeRoot = classNames(modalClasses?.headerClose, modalClasses?.emptyClose, semClass('close'));

      return (
        <>
          {renderIcon(isEmptyTitle)}
          {showCloseIcon && (
            <div className={closeRoot} style={semStyle('close')} onClick={handleClose}>
              {Icons.modal.Close}
            </div>
          )}
        </>
      );
    }

    return (
      <div
        className={classNames(modalClasses?.header, semClass('header'))}
        onMouseDown={props.moveable && !props.fullScreen ? moveInfo.handleMouseDown : undefined}
        style={{ ...props.headerStyle, ...semStyle('header') }}
      >
        {renderIcon()}
        <div className={modalClasses?.headerTitle}>{props.title}</div>
        {showCloseIcon && (
          <div className={classNames(modalClasses?.headerClose, semClass('close'))} style={semStyle('close')} onClick={handleClose}>
            {Icons.modal.Close}
          </div>
        )}
      </div>
    );
  };

  const renderBody = () => {
    const bodyStyle = {
      padding: props.padding,
      ...props.bodyStyle,
      ...semStyle('body'),
    };
    return (
      <div
        className={classNames(
          modalClasses?.body,
          hasIcon && modalClasses?.bodyWithIcon,
          semClass('body'),
        )}
        style={bodyStyle}
      >
        {props.children}
      </div>
    );
  };

  const renderFooter = () => {
    if (!props.footer) return null;
    return <div className={classNames(modalClasses?.footer, semClass('footer'))} style={{ ...props.footerStyle, ...semStyle('footer') }}>{props.footer}</div>;
  };

  const renderResize = () => {
    if (!props.resizable) return null;
    return (
      <>
        {!isPositionY && (
          <div
            className={modalClasses?.resizeX}
            data-position={props.position}
            onMouseDown={resizeInfo.handleXMouseDown}
          ></div>
        )}
        {!isPositionX && (
          <div
            className={modalClasses?.resizeY}
            data-position={props.position}
            onMouseDown={resizeInfo.handleYMouseDown}
          ></div>
        )}
        {!isPositionX && !isPositionY && (
          <div className={modalClasses?.resizeXY} onMouseDown={resizeInfo.handleXYMouseDown}></div>
        )}
      </>
    );
  };

  if (!context.renderEd && !visible) return null;

  context.renderEd = true;

  const panelStyle: React.CSSProperties = {
    transformOrigin: origin,
    top: props.fullScreen ? undefined : top,
    ...props.style,
    width: props.fullScreen ? undefined : width,
    height: props.fullScreen ? undefined : height,
  };
  if (props.cascade && side) {
    const offset = typeof props.cascade === 'object' ? props.cascade.width || 180 : 180;
    const displaced = visible && index >= 0 && above.some((layer) => layer.side === side);
    panelStyle.willChange = 'margin';
    panelStyle[side === 'left' ? 'marginLeft' : 'marginRight'] = displaced ? `${offset}px` : '0px';
    panelStyle.transition = displaced ? 'margin 0.3s ease 0.05s' : 'margin 0.2s ease';
  }
  if (props.resizable) {
    panelStyle.width = resizeInfo.width;
    panelStyle.height = resizeInfo.height;
  }

  if (isPositionX) {
    panelStyle.top = undefined;
    panelStyle.height = undefined;
  }
  if (isPositionY) {
    panelStyle.top = undefined;
    panelStyle.width = undefined;
  }
  if (props.moveable && !props.fullScreen) {
    panelStyle.transform = `translate(${moveInfo.pos.x}px, ${moveInfo.pos.y}px)`;
  }

  const renderContent = () => {
    if (!props.visible && context.content !== null) return context.content;

    return (
      <React.Fragment>
        {renderHeader()}
        {renderBody()}
        {renderFooter()}
        {renderResize()}
      </React.Fragment>
    );
  };

  const content = renderContent();

  context.content = content;

  return (
    <FormFooterProvider>
      <div
        ref={wrapperRef}
        onClick={(e) => {
          e.stopPropagation();
        }}
        className={classNames(
          props.rootClassName,
          modalClasses?.rootClass,
          modalClasses?.wrapper,
          animation && modalClasses?.wrapperAnimation,
          visible ? modalClasses?.wrapperShow : modalClasses?.wrapperHide,
          showMask && modalClasses?.wrapperIsMask,
          props.fullScreen && modalClasses?.wrapperFullScreen,
          props.moveable && modalClasses?.wrapperMoveable,
          hideMask && modalClasses?.wrapperHideMask,
          maskBlur && modalClasses?.wrapperMaskBlur,
          props.zoom && !props.moveable && modalClasses?.wrapperZoom,
          (isPositionX || isPositionY) && modalClasses?.wrapperDrawer,
          props.position === 'left' && modalClasses?.wrapperDrawerLeft,
          props.position === 'right' && modalClasses?.wrapperDrawerRight,
          props.position === 'top' && modalClasses?.wrapperDrawerTop,
          props.position === 'bottom' && modalClasses?.wrapperDrawerBottom,
          semClass('root'),
        )}
        onAnimationEnd={handleAnimationEnd}
        style={{
          background: props.maskBackground,
          zIndex: props.zIndex,
          display: !visible && !animation ? 'none' : undefined,
          transition: props.maskFollowTop ? 'background 0.3s ease' : undefined,
          ...semStyle('root'),
        }}
        dir={globalConfig.direction}
      >
        <div
          className={classNames(modalClasses?.mask, semClass('mask'))}
          {...events}
          onMouseDown={handleMaskMouseDown}
          onMouseUp={handleMaskMouseUp}
          onClick={handleMaskClick}
          onAnimationStart={updateOrigin}
          style={semStyle('mask')}
        >
          <div
            ref={panelRef}
            className={classNames(modalClasses?.panel, props.className, semClass('container'))}
            style={{ ...panelStyle, ...semStyle('container') }}
          >
            <ParentLayer.Provider value={layer}>{content}</ParentLayer.Provider>
          </div>
        </div>
      </div>
    </FormFooterProvider>
  );
};

export default Modal;
