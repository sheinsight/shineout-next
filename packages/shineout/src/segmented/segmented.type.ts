import { SegmentedProps as UnStyledSegmentedProps } from '@sheinx/base';
import { GetWithFieldProps } from '../hooks/use-field-common';

export type BaseSegmentedProps<DataItem, Value> = Omit<
  UnStyledSegmentedProps<DataItem, Value>,
  'jssStyle'
>;

/**
 * @title Segmented
 */
export type SegmentedProps<DataItem, Value> = GetWithFieldProps<
  BaseSegmentedProps<DataItem, Value>,
  BaseSegmentedProps<DataItem, Value>['value']
>;
