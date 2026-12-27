import classNames from 'classnames';
import type { StepsClasses, StepsSemanticKey, StepsStatusType } from './steps.type';
import { util } from '@sheinx/hooks';
import type { StepPropsWidthContext, BaseStepProps, StepClassNamesInfo } from './step.type';
import StepsContext from './steps-context';
import Icons from '../icons';
import { useConfig } from '../config';
import { useSemantic } from '../common';

const Arrow = (
  <svg
    viewBox='0 0 40 100'
    xmlns='http://www.w3.org/2000/svg'
    preserveAspectRatio='none'
    aria-hidden='true'
  >
    <path d='M 0 0 L 40 50 L 0 100' fill='currentColor' />
  </svg>
);

const Step = (props: StepPropsWidthContext) => {
  const {
    id,
    jssStyle,
    title,
    type,
    className,
    current = 0,
    index = 0,
    renderIcon,
    description,
    labelPlacement: labelPlacementProp = 'horizontal',
    status: statusProp,
    currentStatus,
    disabled,
    direction,
    onClick,
    onChange,
    classNames: classNamesProp,
    styles: stylesProp,
    globalSemanticConfig,
  } = props;

  const config = useConfig();
  const styles = jssStyle?.steps?.() || ({} as StepsClasses);

  const isDisabled = typeof disabled === 'function' ? disabled(index, id) : disabled;

  const getLabelPlacement = () => {
    // dot 类型只支持 vertical labelPlacement
    if (type === 'dot') {
      if (direction === 'vertical') return 'horizontal';
      return 'vertical';
    }
    return labelPlacementProp;
  };

  const getStatus = (): StepsStatusType => {
    // status 优先级高于 currentStatus
    if (statusProp) return statusProp;
    if (currentStatus && current === index) return currentStatus;

    if (current === index) return 'process';
    if (current > index) return 'finish';
    return 'wait';
  };

  const status = getStatus();
  const labelPlacement = getLabelPlacement();

  // Semantic DOM: Step uses StepsSemanticKey, with 'step' key for its root
  const semInfo: StepClassNamesInfo = { status, index };
  const [semClass, semStyle] = useSemantic<StepsSemanticKey, StepClassNamesInfo>(
    classNamesProp,
    stylesProp,
    globalSemanticConfig,
    semInfo,
  );

  const rootClass = classNames(
    styles.step,
    className,
    styles[status],
    {
      [styles.disabled]: isDisabled,
      // 即便是指定 status 也需要考虑是否为 finish 状态
      [styles.finish]: current > index,
      [styles.horizontalLabel]: labelPlacement === 'horizontal',
      [styles.verticalLabel]: labelPlacement === 'vertical',
      [styles.withDescription]: !!description,
    },
    semClass('step'),
  );

  const handleChange = (e: React.MouseEvent<HTMLElement>) => {
    if (isDisabled) return;
    onClick?.(e, index, id);
    onChange?.(index);
  };

  // Key the inner subtree by variant so changing only the status preserves child state.
  const variant = type === 'dot' || type === 'arrow' ? type : 'default';
  const isDot = variant === 'dot';
  const showTail = labelPlacement === 'vertical' || direction === 'vertical';
  const rootStyle = semStyle('step');
  const label = util.isFunc(title) ? title(index, status) : title;
  const iconClass =
    variant === 'arrow' ? undefined : classNames(styles.icon, styles[status], semClass('icon'));

  const renderMarker = () => {
    if (isDot) return null;
    if (renderIcon) return renderIcon(index, status);
    if (status === 'finish') return Icons.steps.Finish;
    if (status === 'error') return Icons.steps.Error;
    return index + 1;
  };

  const renderContent = () => (
    <div className={classNames(styles.content, semClass('content'))} style={semStyle('content')}>
      <div
        className={classNames(styles.title, semClass('title'))}
        style={semStyle('title')}
        dir={config.direction}
      >
        {label}
      </div>
      {description && (
        <div
          className={classNames(styles.description, semClass('description'))}
          style={semStyle('description')}
        >
          {description}
        </div>
      )}
    </div>
  );

  // Keep the original number of siblings in each layout for server-generated React IDs.
  return (
    <div className={rootClass} style={rootStyle} dir={config.direction}>
      {variant === 'arrow' ? (
        <div key='arrow' className={styles.arrow} onClick={handleChange} dir={config.direction}>
          {renderContent()}
          <div className={styles.arrowIcon}>
            {Arrow}
            {Arrow}
          </div>
        </div>
      ) : (
        <div key={variant} className={styles[variant]} onClick={handleChange}>
          {showTail && (
            <div
              className={classNames(styles.tail, semClass('tail'))}
              style={semStyle('tail')}
              dir={config.direction}
            >
              {' '}
            </div>
          )}
          <div
            className={iconClass}
            style={semStyle('icon')}
            dir={isDot || renderIcon ? config.direction : undefined}
          >
            <span className={styles.iconWrapper}>{renderMarker()}</span>
          </div>
          {renderContent()}
        </div>
      )}
    </div>
  );
};

const StepWidthContext = (props: BaseStepProps) => {
  return (
    <StepsContext.Consumer>
      {(value) => {
        const disabled = 'disabled' in props ? props.disabled : value.disabled;
        return <Step {...props} {...value} disabled={disabled} />;
      }}
    </StepsContext.Consumer>
  );
};

export default StepWidthContext;
