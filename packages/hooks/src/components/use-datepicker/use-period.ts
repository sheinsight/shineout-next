import { useMemo, useState } from 'react';
import useLatestObj from '../../common/use-latest-obj';
import usePersistFn from '../../common/use-persist-fn';
import type { UseMonthProps } from './use-month.type';
import type { DatePickerAreaType } from './use-datepicker-format.type';
import utils from './util';

type Period = 'month' | 'quarter' | 'year';

function getPeriods(mode: Period, year: number, timeZone?: string) {
  const options = { timeZone };
  if (mode === 'quarter') {
    return Array.from({ length: 4 }, (_, index) =>
      utils.parse(`${year}-Q${index + 1}`, 'YYYY-[Q]Q', options),
    );
  }
  // The decade grid includes the last and first years of the adjoining decades.
  const byYear = mode === 'year';
  const start = byYear
    ? utils.parse(`${year - 1}`, 'YYYY', options)
    : utils.parse(`${year}-01`, 'YYYY-MM', options);
  const add = byYear ? utils.addYears : utils.addMonths;
  return Array.from({ length: 12 }, (_, index) => add(start, index, options));
}

export default function usePeriodPick(mode: Period, props: UseMonthProps) {
  const { options = {} } = props;
  const [currentState, setCurrentState] = useState(() => props.defaultCurrent || new Date());
  const current = props.current === undefined ? currentState : props.current;
  const byYear = mode === 'year';
  const startYear = byYear
    ? utils.getStartYear(current, options)
    : utils.getDateInfo(current, 'year', options);
  const periods = useMemo(
    () => getPeriods(mode, startYear, options.timeZone),
    [mode, startYear, options.timeZone],
  );
  const isSame = byYear
    ? utils.isSameYear
    : mode === 'month'
    ? utils.isSameMonth
    : utils.isSameQuarter;
  const compare = byYear
    ? utils.compareYear
    : mode === 'month'
    ? utils.compareMonth
    : utils.compareQuarter;

  const setCurrent = (date: Date, type?: DatePickerAreaType) => {
    if (props.current === undefined) setCurrentState(date);
    props.onCurrentChange?.(date, type);
  };

  const page = (offset: number) => {
    setCurrent(utils.addYears(current, byYear ? offset * 10 : offset, options), 'year');
  };
  const handleNext = usePersistFn(() => page(1));
  const handlePrev = usePersistFn(() => page(-1));

  const isDisabled = (date: Date) => {
    const { min, max, disabled } = props;
    if (typeof disabled === 'function' && disabled(date)) return true;
    if (min && compare(date, min, 0, options) < 0) return true;
    return !!max && compare(date, max, 0, options) > 0;
  };

  const handleClick = (date: Date, noClose?: boolean) => {
    if (isDisabled(date)) return;
    const value = utils.toDate(date);
    props.onChange?.(value, noClose);
    setCurrent(value);
  };

  const isInRange = (date: Date) => {
    const [start, end] = props.rangeDate || [];
    if (!start || !end) return false;
    const compareStart = compare(date, start, 0, options);
    const compareEnd = compare(date, end, 0, options);
    if (compareStart === 0 && compareEnd === 0) return 'start-end';
    if (compareStart === 0) return 'start';
    if (compareEnd === 0) return 'end';
    if (compareStart > 0 && compareEnd < 0) return 'in';
    return false;
  };

  const func = useLatestObj({
    handleNext,
    handlePrev,
    isNow: (date: Date) => isSame(date, utils.newDate(undefined, options), options),
    isDisabled,
    isActive: (date: Date) => !!props.value && isSame(date, props.value, options),
    isInRange,
    getItems: () => periods,
    getLabel: (date: Date) => utils.getDateInfo(date, mode, options) + (mode === 'month' ? 1 : 0),
    handleClick,
  });

  return { current, startYear, func };
}
