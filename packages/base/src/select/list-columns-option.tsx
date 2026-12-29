import classNames from 'classnames';
import { SelectClasses } from '../select/select.type';
import { ListColumnsOptionProps } from './list-columns-option.type';
import Checkbox from '../checkbox/simple-checkbox';
import Radio from '../radio/simple-radio';

const ListColumnsOption = <DataItem, Value>(props: ListColumnsOptionProps<DataItem, Value>) => {
  const {
    jssStyle,
    data,
    datum,
    size,
    multiple,
    columns,
    columnWidth = 160,
    renderItem: renderItemProp,
    semClass,
    semStyle,
  } = props;
  const styles = jssStyle?.select?.() as SelectClasses;
  const width = columns && columns <= 1 ? '100%' : columnWidth;

  const isChecked = datum.check(data);
  const isDisabled = datum.disabledCheck(data);

  const handleChange = () => {
    if (isDisabled) return;
    if (isChecked) {
      datum.remove(data);
      return;
    }
    datum.add(data);
  };

  const Control = multiple ? Checkbox : Radio;

  return (
    <div
      style={{ width, ...semStyle?.('option') }}
      className={classNames(styles?.columnsOption, semClass?.('option'))}
      data-disabled={isDisabled || undefined}
    >
      <Control
        theme='dark'
        style={multiple ? undefined : { height: '100%', margin: 0 }}
        className={multiple ? styles.columnsCheckbox : styles.columnsRadio}
        jssStyle={jssStyle}
        size={size}
        checked={isChecked}
        disabled={isDisabled}
        onChange={handleChange}
      >
        {renderItemProp(data)}
      </Control>
    </div>
  );
};

export default ListColumnsOption;
