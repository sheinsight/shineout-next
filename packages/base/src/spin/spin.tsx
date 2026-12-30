import classNames from 'classnames';
import { SpinClassNamesInfo, SpinClasses, SpinProps, SpinSemanticKey } from './spin.type';
import Indicator from './spins';
import { useConfig } from '../config';
import { useSemantic } from '../common';

const Spin = (props: SpinProps = {}) => {
  const {
    jssStyle,
    className,
    children,
    style,
    loading,
    name: nameProps,
    tip: tipProps,
    tipClassName,
    color: colorProps,
    mode: modeProps,
    ignoreConfig = false,
  } = props;

  const { spin } = useConfig();
  const options = spin && typeof spin === 'object' ? spin : undefined;
  const defaults = ignoreConfig ? undefined : options;
  const configuredName = !ignoreConfig && typeof spin === 'string' && spin ? spin : defaults?.name;
  const name = nameProps ?? configuredName ?? 'default';
  const tip = tipProps ?? defaults?.tip;
  const color = colorProps ?? defaults?.color;
  const mode = modeProps ?? defaults?.mode ?? 'vertical';
  const spinStyle = jssStyle?.spin?.() || ({} as SpinClasses);

  const semInfo: SpinClassNamesInfo = {
    loading: children ? !!loading : true,
  };

  const [semClass, semStyle] = useSemantic<SpinSemanticKey, SpinClassNamesInfo>(
    props.classNames,
    props.styles,
    defaults,
    semInfo,
  );

  const renderSpin = (isRoot: boolean) => {
    const indicatorClass = semClass('indicator');
    const indicatorStyle = semStyle('indicator');
    // Changing variants must remount the animation, even when their DOM shapes match.
    return (
      <Indicator
        key={name}
        name={name}
        classes={spinStyle}
        size={props.size}
        configuredSize={options?.size}
        color={color}
        style={indicatorStyle ? { ...style, ...indicatorStyle } : style}
        className={isRoot ? classNames(className, indicatorClass) : indicatorClass}
      />
    );
  };

  const renderTip = () => {
    return (
      <div
        className={classNames(tipClassName, spinStyle.tip, semClass('description'))}
        style={{ color, ...semStyle('description') }}
      >
        {typeof tip === 'string' ? <span>{tip}</span> : tip}
      </div>
    );
  };

  const renderContent = (isRoot: boolean) => {
    const contentClass = classNames(
      isRoot && className,
      {
        [spinStyle.rootClass]: isRoot,
        [spinStyle.vertical]: mode === 'vertical',
        [spinStyle.horizontal]: mode === 'horizontal',
      },
      spinStyle.content,
      isRoot && semClass('root'),
    );

    if (tip) {
      return (
        <div className={contentClass} style={isRoot ? semStyle('root') : undefined}>
          {renderSpin(false)}
          {tip && renderTip()}
        </div>
      );
    }

    return renderSpin(isRoot);
  };
  const renderContainer = () => {
    return (
      <div
        className={classNames(
          className,
          spinStyle.rootClass,
          spinStyle.container,
          semClass('root'),
        )}
        style={semStyle('root')}
      >
        {children}
        {loading && (
          <div
            className={classNames(spinStyle.loading, semClass('section'))}
            style={semStyle('section')}
          >
            {renderContent(false)}
          </div>
        )}
      </div>
    );
  };

  if (children) {
    return renderContainer();
  }

  return renderContent(true);
};

export default Spin;
