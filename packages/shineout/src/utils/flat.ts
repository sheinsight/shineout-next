import { util } from '@sheinx/hooks';
// https://stackoverflow.com/questions/19098797/fastest-way-to-flatten-un-flatten-nested-json-objects

import { isEmpty, isObject } from './is'
import { deepClone } from './clone'

export const insertPoint = util.insertPoint;

type Result = { [x: string]: unknown };
export const flatten: (data: Result, skipArray?: boolean) => Result = util.flat.flatten;

export function unflatten<T extends NonNullable<unknown>>(rawdata: T) {
  if (Object(rawdata) !== rawdata || isEmpty(rawdata) || Array.isArray(rawdata)) {
    return rawdata
  }

  const data: Result = { ...rawdata }

  const result: Result = {}
  // let { cur, prop, idx, last, temp, match } = {}
  let cur: any
  let prop: keyof typeof cur
  let idx: number
  let last: number
  let temp: string
  let match: RegExpExecArray | null

  // eslint-disable-next-line
  Object.keys(data)
    .sort()
    .forEach(p => {
      const pathWithPoint = insertPoint(p)
      cur = result
      prop = ''
      last = 0
      do {
        idx = pathWithPoint.indexOf('.', last)
        temp = pathWithPoint.substring(last, idx !== -1 ? idx : undefined)
        match = /^\[(\d+)\]$/.exec(temp)
        cur = cur[prop] || (cur[prop] = match ? [] : {})
        prop = match ? match[1] : temp
        last = idx + 1
      } while (idx >= 0)
      cur[prop] = deepClone(data[p])
    })
  return result[''] as { [name: string]: any }
}

export const insertValue: (obj: Result, name: string, index: number, value: any) => void =
  util.flat.insertValue;

type SpliceValue = {
  [x: string]: []
}

export function spliceValue(obj: SpliceValue, name: keyof SpliceValue & string, index: number) {
  util.flat.spliceValue(obj, name, index);
}

const isNameWithPath = (name: string, path: string) => {
  if (name.indexOf(path) !== 0) return false
  const remain = name.replace(path, '')[0]
  return [undefined, '[', '.'].includes(remain)
}

type Source = {
  [x: string]: any
}
export const getSthByName = (name: keyof Source & string, source: Source) => {
  if (source[name]) return source[name]

  let result: any = unflatten(source)
  const path = insertPoint(name)

  path.split('.').forEach((n: keyof typeof result) => {
    const match = /^\[(\d+)\]$/.exec(n as string)
    // eslint-disable-next-line
    if (match) n = match[1] as keyof typeof result
    if (result) result = result[n]
    else result = undefined
  })

  // get from form-error
  if (!result && isObject(source[''])) result = source['' as keyof Source][path]

  return result
}

export const removeSthByName = (name: string, source: { [x: string]: any }) => {
  const match = /^(.*)\[(0|[1-9]\d*)\]$/.exec(name)
  if (match && Number.isSafeInteger(Number(match[2]))) {
    spliceValue(source, match[1], Number(match[2]))
  } else {
    Object.keys(source).forEach(n => {
      if (isNameWithPath(n, name)) delete source[n]
    })
  }
}

export const flattenArray = <T>(arr1: any[]): T[] =>
  arr1.reduce((acc, val) => (Array.isArray(val) ? acc.concat(flattenArray(val)) : acc.concat(val)), [])
