import React from 'react';
import classNames from 'classnames';
import { util } from '@sheinx/hooks';
import { VirtualScrollList } from '../virtual-scroll';
import { BaseListProps, SelectClasses } from './select.type';
import ListColumnsOption from './list-columns-option';
import Checkbox from '../checkbox/simple-checkbox';
import { getLocale, useConfig } from '../config';

const ColumnsList = <DataItem, Value>(props: BaseListProps<DataItem, Value>) => {
  const {
    jssStyle,
    data,
    keygen,
    datum,
    multiple,
    itemsInView = 10,
    lineHeight: lineHeightProp,
    value,
    size,
    columns = 1,
    columnWidth,
    columnsTitle,
    groupKey: groupKeyProp,
    renderItem: renderItemProp,
    semClass,
    semStyle,
  } = props;

  const groupKey = groupKeyProp as keyof DataItem;
  const getGroupTitle = (item: DataItem) => groupKey && item[groupKey];
  const styles = jssStyle?.select?.() as SelectClasses;
  const { locale } = useConfig();

  // columns 模式无上下边距，故而 lineHeight 需要调整
  const getLineHeight = () => {
    if (lineHeightProp && lineHeightProp !== 'auto') return lineHeightProp;
    if (size === 'small') return 24;
    if (size === 'large') return 40;
    return 32;
  };
  const lineHeight = getLineHeight();

  const height = props.height || lineHeight * 7;

  const getChecked = () => {
    if (!value || !data.length || (util.isArray(value) && !value.length)) return false;

    let selected = false;
    let unselected = false;
    const mixed = data.some((item) => {
      if (getGroupTitle(item)) return false;
      if (datum.check(item)) selected = true;
      else unselected = true;
      return selected && unselected;
    });
    return mixed ? 'indeterminate' : selected;
  };

  const handleChange = (isChecked: boolean) => {
    const next = data.filter(
      (item) =>
        !getGroupTitle(item) && datum.check(item) !== isChecked && !datum.disabledCheck(item),
    );
    if (isChecked) datum.add(next);
    else datum.remove(next);
  };

  const renderItem = (data: DataItem[], currentIndex: number) => {
    return (
      <div className={styles?.columns} key={currentIndex} style={{ height: lineHeight }}>
        {data.map((item, index) => {
          const title = getGroupTitle(item);
          if (title) {
            return (
              <div
                className={styles.optionGroupTitle}
                key={`__${currentIndex}__${index}__${title}__`}
                title={typeof title === 'string' ? title : undefined}
                style={{ height: 'var(--group-title-height)' }}
              >
                {title as React.ReactNode}
              </div>
            );
          }
          const key = util.getKey(keygen, item, currentIndex + index);

          return (
            <ListColumnsOption<DataItem, Value>
              jssStyle={jssStyle}
              key={key}
              data={item}
              size={size}
              datum={datum}
              columns={columns}
              multiple={multiple}
              columnWidth={columnWidth}
              renderItem={renderItemProp}
              semClass={semClass}
              semStyle={semStyle}
            />
          );
        })}
      </div>
    );
  };

  const renderList = () => {
    // Group headings occupy their own row, even when the previous row is not full.
    const rows: DataItem[][] = [];
    let row: DataItem[] | undefined;
    data.forEach((item) => {
      if (getGroupTitle(item)) {
        rows.push([item]);
        row = undefined;
      } else {
        if (!row || row.length >= columns) {
          row = [];
          rows.push(row);
        }
        row.push(item);
      }
    });

    return (
      <VirtualScrollList
        data={rows}
        tag='ul'
        tagClassName={styles.virtualList}
        height={height}
        lineHeight={lineHeight}
        rowsInView={itemsInView}
        renderItem={renderItem}
        paddingY={4}
      />
    );
  };

  const renderSelectAll = () => {
    return (
      <div className={styles.header}>
        <Checkbox
          className={styles.columnsCheckbox}
          size={size}
          jssStyle={jssStyle}
          checked={getChecked()}
          onChange={handleChange}
        >
          {getLocale(locale, 'selectAll')}
        </Checkbox>
        {columnsTitle && <div className={styles.columnsTitle}>{columnsTitle}</div>}
      </div>
    );
  };

  return (
    <div className={classNames(styles.list, semClass?.('list'))} style={semStyle?.('list')}>
      {multiple && renderSelectAll()}
      {renderList()}
    </div>
  );
};

export default ColumnsList;
