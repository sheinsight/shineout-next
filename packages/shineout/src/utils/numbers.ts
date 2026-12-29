import { util } from "@sheinx/hooks";

const { devUseWarning } = util;

export const range = util.range;

export function split(total: number, nums: number[]) {
  if (typeof total !== 'number' || total === 0) {
    devUseWarning.error('total mast be a number(not equal 0)');
  }
  let remain = 1
  let nilCount = 0
  const ratios = nums.map(n => {
    if (n) {
      const r = n / total
      remain -= n
      return r
    }
    nilCount += 1
    return null
  })

  return ratios.map((r) => total * (r || remain / nilCount));
}

export const toPrecision = util.toPrecision;
export const validateNumber = util.validateNumber;
export const isE = util.isE;
export const getNumberPrecision = util.getNumberPrecision;
export const sub = util.sub;
