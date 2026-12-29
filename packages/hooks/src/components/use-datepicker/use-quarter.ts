import type { UseMonthProps } from './use-month.type';
import usePeriodPick from './use-period';
import useLatestObj from '../../common/use-latest-obj';

export default function useQuarter(props: UseMonthProps) {
  const { current, startYear, func } = usePeriodPick('quarter', props);
  const { getItems, getLabel, handleClick, ...shared } = func;
  return {
    current,
    currentYear: String(startYear),
    func: useLatestObj({
      ...shared,
      getQuarters: getItems,
      handleQuarterClick: handleClick,
      getQuarterStr: getLabel,
    }),
  };
}
