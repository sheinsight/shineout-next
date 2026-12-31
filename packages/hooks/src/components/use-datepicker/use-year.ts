import type { UseYearProps } from './use-year.type';
import usePeriodPick from './use-period';
import useLatestObj from '../../common/use-latest-obj';
import utils from './util';

export default function useYear(props: UseYearProps) {
  const { current, startYear, func } = usePeriodPick('year', props);
  const { getItems, getLabel, handleClick, ...shared } = func;
  return {
    current,
    currentStart: startYear,
    currentEnd: startYear + 9,
    currentMonth: utils.getDateInfo(current, 'month', props.options) + 1,
    func: useLatestObj({
      ...shared,
      getYears: getItems,
      handleYearClick: handleClick,
      getYearStr: getLabel,
    }),
  };
}
