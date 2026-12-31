import type { CommonPickerProps } from './picker.type';
import { usePeriodPick, usePersistFn } from '@sheinx/hooks';
import classNames from 'classnames';
import Icons from '../icons';
import React from 'react';
import { useConfig } from '../config';
import PickerTitle from './pickerTitle';
import Confirm from './confirm';

export default function createPeriodPanel(mode: 'month' | 'year' | 'quarter') {
  const byYear = mode === 'year';
  const byQuarter = mode === 'quarter';
  const colNum = byQuarter ? 4 : 3;
  return function PeriodPanel(props: CommonPickerProps) {
    const { jssStyle } = props;
    const { direction } = useConfig();
    const styles = jssStyle?.datePicker?.();
    const shouldChange = byQuarter || props.type === mode;
    const changeMode = usePersistFn(() => {
      props.setMode(byYear ? 'month' : 'day');
    });

    const setCurrent = usePersistFn((date: Date, type?: string) => {
      props.setCurrent(date, type || mode);
    });
    const { startYear, func } = usePeriodPick(mode, {
      current: props.current,
      rangeDate: shouldChange ? props.rangeDate : undefined,
      onCurrentChange: setCurrent,
      value: shouldChange ? props.value : undefined,
      onChange: shouldChange ? props.onChange : changeMode,
      min: props.min,
      max: props.max,
      disabled: shouldChange ? props.disabled : undefined,
      options: props.options,
    });

    props.registerModeDisabled(props.position, mode, func.isDisabled);

    const items = func.getItems();

    const rowNum = items.length / colNum;

    const renderCell = (item: Date, index: number) => {
      const isInRange = func.isInRange(item);
      const isDisabled = func.isDisabled(item);
      return (
        <td
          dir={direction}
          className={classNames(
            styles?.pickerCell,
            func.isActive(item) && styles?.pickerCellActive,
            byYear && (index === 0 || index === 11) && styles?.pickerCellBound,
            isDisabled && styles?.pickerCellDisabled,
            func.isNow(item) && styles?.pickerCellToday,
            isInRange && styles?.pickerCellInRange,
            (isInRange === 'start' || isInRange === 'start-end') &&
              props.position === 'start' &&
              styles?.pickerCellInRangeStart,
            (isInRange === 'end' || isInRange === 'start-end') &&
              props.position === 'end' &&
              styles?.pickerCellInRangeEnd,
            props.semClass?.('cell'),
          )}
          key={index}
          onMouseEnter={
            isDisabled
              ? undefined
              : () => {
                  props.setTarget(item);
                }
          }
          onMouseLeave={
            isDisabled
              ? undefined
              : () => {
                  props.setTarget(undefined);
                }
          }
          onClick={() => {
            func.handleClick(item, props.needConfirm);
          }}
        >
          <div className={styles?.pickerCellContent}>
            <span>
              {byQuarter && 'Q'}
              {func.getLabel(item)}
            </span>
          </div>
        </td>
      );
    };

    return (
      <div
        onMouseEnter={props.onMouseEnter}
        onMouseLeave={props.onMouseLeave}
        className={classNames(
          byYear ? styles?.yearPicker : byQuarter ? styles?.quarterPicker : styles?.monthPicker,
          styles?.picker,
        )}
      >
        <PickerTitle position={props.position} jssStyle={jssStyle} />
        <div
          className={classNames(styles?.pickerHeader, props.semClass?.('popupHeader'))}
          dir={direction}
          style={props.semStyle?.('popupHeader')}
        >
          <div className={styles?.pickerHeaderLeft}>
            <span className={styles?.pickerHeaderIcon} onClick={func.handlePrev} dir={direction}>
              {Icons.datepicker.ArrowDoubleLeft}
            </span>
          </div>
          <div className={styles?.pickerHeaderMid}>
            {byYear ? (
              <>
                <span>{startYear}</span>
                <strong>-</strong>
                <span>{startYear + 9}</span>
              </>
            ) : (
              <span
                className={styles?.pickerHeaderInfo}
                onClick={() => {
                  props.setMode('year');
                }}
              >
                {startYear}
              </span>
            )}
          </div>
          <div className={styles?.pickerHeaderRight}>
            <span className={styles?.pickerHeaderIcon} onClick={func.handleNext} dir={direction}>
              {Icons.datepicker.ArrowDoubleRight}
            </span>
          </div>
        </div>
        <div className={styles?.pickerBody}>
          <table>
            <tbody>
              {Array.from({ length: rowNum }).map((_, index) => {
                return (
                  <tr key={index} className={styles?.pickerRow}>
                    {items.slice(index * colNum, (index + 1) * colNum).map((item, i) => {
                      return renderCell(item, index * colNum + i);
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {props.needConfirm && !props.range && (
          <div className={props.semClass?.('popupFooter')} style={props.semStyle?.('popupFooter')}>
            <Confirm closeByConfirm={props.closeByConfirm} jssStyle={props.jssStyle} />
          </div>
        )}
      </div>
    );
  };
}
