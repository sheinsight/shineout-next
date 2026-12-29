import React from 'react';
import type { ViewportProps } from './use-viewport';
import { spacerStyle, useViewport } from './use-viewport';

interface ScrollProps extends ViewportProps {
  keepScrollTop?: boolean;
  scrollerStyle?: React.CSSProperties;
  onMouseMove?: () => void;
}

const Scroll = (props: ScrollProps) => {
  const { height, scroller, container } = useViewport(props);
  const { scrollHeight = 0 } = props;
  const scrollerStyle = props.scrollerStyle || {
    height: '100%',
    width: '100%',
    overflow: 'auto',
  };
  const containerStyle: React.CSSProperties = {
    height: '100%',
    width: '100%',
    display: 'inline-flex',
    position: 'sticky',
    top: 0,
  };

  // During an animation prefer the requested pixel height to intermediate measurements.
  const stableHeight = typeof props.height === 'number' ? props.height : height;
  const paddingTop = props.keepScrollTop || height ? Math.max(0, scrollHeight - stableHeight) : 0;

  return (
    <div className={props.className} style={props.style} onMouseMove={props.onMouseMove}>
      <div {...scroller} style={scrollerStyle}>
        <div {...container} style={containerStyle}>
          <div style={{ flexGrow: 1, ...props.childrenStyle }}>{props.children}</div>
        </div>
        <div style={spacerStyle(props, paddingTop)}>&nbsp;</div>
      </div>
    </div>
  );
};

export default Scroll;
