import type { UseMonthProps } from './use-month.type';
import usePeriodPick from './use-period';
import useLatestObj from '../../common/use-latest-obj';

export default function useMonth(props: UseMonthProps) {
  const { current, startYear, func } = usePeriodPick('month', props);
  const { getItems, getLabel, handleClick, ...shared } = func;
  return {
    current,
    currentYear: String(startYear),
    func: useLatestObj({
      ...shared,
      getMonths: getItems,
      handleMonthClick: handleClick,
      getMonthStr: getLabel,
    }),
  };
}
