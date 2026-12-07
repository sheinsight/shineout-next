import { Segmented as UnStyledSegmented } from '@sheinx/base';
import { useSegmentedStyle } from '@sheinx/shineout-style';
import useFieldCommon from '../hooks/use-field-common';
import { BaseSegmentedProps, SegmentedProps } from './segmented.type';

const jssStyle = {
  segmented: useSegmentedStyle,
};

const BaseSegmented = <DataItem, Value>(props: BaseSegmentedProps<DataItem, Value>) => {
  return <UnStyledSegmented {...props} jssStyle={jssStyle} />;
};

const Segmented = <DataItem, Value>(props: SegmentedProps<DataItem, Value>) => {
  return useFieldCommon(props, BaseSegmented<DataItem, Value>, 'array');
};

export default Segmented;
