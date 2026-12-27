import type { CSSProperties, ReactNode } from 'react';
import classNames from 'classnames';
import type { SpinClasses, SpinNameType, SpinProps } from './spin.type';
import { formatSize } from './utils';

type IndicatorProps = Pick<SpinProps, 'size' | 'color' | 'style' | 'className'> & {
  name: SpinNameType;
  classes: SpinClasses;
  configuredSize?: number;
};

const Indicator = ({
  name,
  classes,
  size,
  configuredSize,
  color,
  style,
  className,
}: IndicatorProps) => {
  // The global size sets the outer box. Item geometry uses the variant's own default.
  const box = size ?? configuredSize ?? 40;
  const { value, unit, expression } = formatSize(size ?? 40);
  const wrapper = (variant: string, children?: ReactNode, overrides = style) => (
    <div
      style={{ width: box, height: box, ...overrides }}
      className={classNames(className, classes.rootClass, classes.spin, variant)}
    >
      {children}
    </div>
  );

  const blocks = (count: number, itemStyle?: CSSProperties) =>
    Array.from({ length: count }, (_, index) => (
      <div key={index} style={{ backgroundColor: color, ...itemStyle }} className={classes.item} />
    ));

  const dots = (count: number, diameter?: string, animation?: string) => {
    // WebKit rejects CSS functions in SVG length attributes.
    const dimensions = { width: diameter, height: diameter };
    const svgProps = diameter?.startsWith('calc(') ? { style: dimensions } : dimensions;
    return Array.from({ length: count }, (_, index) => (
      <div key={index} className={classNames(classes.item, animation)}>
        <svg {...svgProps} viewBox='0 0 100 100'>
          <circle fill={color} cx={50} cy={50} r={50} />
        </svg>
      </div>
    ));
  };

  switch (name) {
    case 'default': {
      // With no explicit size, let the stylesheet size the spokes proportionally.
      const thickness = value / 12.5;
      const width =
        size === undefined || expression || unit === '%'
          ? undefined
          : (unit === 'px' ? Math.ceil(thickness) : thickness) + unit;
      return wrapper(
        classes.default,
        Array.from({ length: 12 }, (_, index) => (
          <div key={index} className={classNames(classes.item)}>
            <div style={{ backgroundColor: color, width, borderRadius: width }} />
          </div>
        )),
      );
    }
    case 'chasing-dots':
      return wrapper(classes.chasingDots, dots(2));
    case 'four-dots':
      return wrapper(classes.fourDots, dots(4));
    case 'cube-grid':
      return wrapper(classes.cubeGrid, blocks(9));
    case 'double-bounce':
      return wrapper(classes.doubleBounce, blocks(2));
    case 'fading-circle':
    case 'scale-circle':
      return wrapper(
        classes.fadingCircle,
        dots(
          12,
          (value / 7).toFixed(3) + unit,
          name === 'scale-circle' ? classes.scaleCircle : classes.fade,
        ),
      );
    case 'plane':
    case 'pulse':
      return wrapper(classes[name], undefined, { backgroundColor: color });
    case 'ring':
      return wrapper(classes.ring, undefined, {
        ...style,
        borderWidth: value / 10 + unit,
        borderLeftColor: color,
        borderRightColor: color,
        borderBottomColor: color,
      });
    case 'three-bounce':
      return wrapper(
        classes.threeBounce,
        dots(3, expression ? `calc(${size} / 2)` : value / 2 + unit),
        {
          width: expression ? `calc(${size} * 2)` : value * 2 + unit,
          height: 'auto',
        },
      );
    case 'wave':
      return wrapper(
        classes.wave,
        blocks(5, {
          width: (unit === 'px' ? Math.floor(value / 7) : value / 7) + unit,
          marginRight: unit === 'px' ? Math.ceil(value / 20) + unit : '2px',
        }),
      );
    case 'chasing-ring':
      return wrapper(
        classes.chasingRing,
        blocks(4, {
          borderWidth: value / 10 + unit,
          borderTopColor: color,
          backgroundColor: 'transparent',
        }),
      );
    default:
      return null;
  }
};

export default Indicator;
