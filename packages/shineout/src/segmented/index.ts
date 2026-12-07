import Segmented from './segmented';

type RefSegmented = typeof Segmented;

export interface SegmentedComponent extends RefSegmented {
  displayName: string;
}

const SegmentedComp: SegmentedComponent = Segmented as SegmentedComponent;

SegmentedComp.displayName = 'ShineoutSegmented';

export default SegmentedComp;
