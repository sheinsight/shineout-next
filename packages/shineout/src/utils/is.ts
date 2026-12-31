import { util } from '@sheinx/hooks';
import React from 'react'
import { curry } from './func'

const nameIs = curry((name: unknown, val: unknown) => {
  if (typeof val === 'object') {
    return val && val.constructor && val.constructor.name === name
  }
  return false
})
export const isArray = util.isArray;
export const isUndef = (v: unknown): boolean => v == null
export const isNotUndef = (v: unknown): boolean => v != null
export const isNan = util.isNan;
export const isFunc = util.isFunc;
export const isNumber = util.isNumber;
export const isObject: (val: unknown) => val is Object = util.isObject;
export const isString = util.isString;
export const isDate: (val: unknown) => boolean = util.isDate;
export const isError = util.isError;
export const isRegexp = util.isRegexp;
export const isMap = nameIs('Map')
export const isSet = nameIs('Set')
export const isSymbol = nameIs('Symbol')
export const isPromise = (p: unknown): p is Promise<any> =>
  p && (nameIs('Promise', p) || isFunc((p as Promise<unknown>).then))

export const isValidKey = (key: string | number | symbol, object: object): key is keyof typeof object => key in object

export const isInPath = (val: unknown, path: string): boolean => {
  if (val === path) return true
  return path.indexOf(`${val}[`) === 0 || path.indexOf(`${val}.`) === 0
}
export const isEmpty = util.isEmpty;
export const isBuffer = util.isBuffer;
export const isMergeable = util.isMergeable;

export const isOne = (val: unknown): boolean => {
  if (val === 1) return true
  return typeof val === 'string' && val.indexOf('.') !== -1 && parseFloat(val) === 1
}

// /\d{1,3}%$/
export const isPercent = (n: unknown): boolean => typeof n === 'string' && /\d{1,3}%$/.test(n)
export const isInseparable = (val: unknown): boolean =>
  Object(val) !== val || isFunc(val) || isDate(val) || isError(val) || isSet(val) || isMap(val) || isRegexp(val)

export const isLink: (el: unknown) => el is React.ReactElement = util.isLink;

type EnterPress = {
  keyCode: number
}

export const isEnterPress = (e: unknown): boolean => {
  if (typeof e !== 'object') return false
  return (e as EnterPress).keyCode === 13
}

export const isMacOS = (): boolean => /macintosh|mac os x/i.test(navigator.userAgent)

export const isFirefox = (): boolean => navigator.userAgent.toLowerCase().indexOf('firefox') > -1
