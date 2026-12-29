import { FormItemRule, RuleResultValue, ValidFunc } from '../rule/rule.type';
import { ObjectType } from '../../common/type';
import nullable from './nullable';
import { isEmpty } from '../is';
import typeOf from './type';
import { FormError } from './error';
import { substitute } from '../string';

export default function getRule<Value>(
  rule: FormItemRule<Value>[number],
  props: ObjectType,
): ValidFunc<Value> {
  let rulePo = rule;
  if (typeof rulePo === 'function') {
    if ((rulePo as RuleResultValue).isInnerValidator) rulePo = (rulePo as RuleResultValue)();
    else return rulePo as ValidFunc;
  }

  const { type = props.type, message, regExp, func, required, min, max, args } = rulePo;

  const po: ObjectType = Object.assign({}, props, { min, max, args });
  po.message = typeof message === 'function' ? message(po) : substitute(message!, po);
  if (func) return (value, formData, callback) => func(value, formData, callback, po);

  const error = () => new FormError(po.message, po);
  if (required !== undefined) {
    return (value, _formData, callback) => {
      // eslint-disable-next-line eqeqeq
      const missing = required !== false && (value == null || (value as any[]).length === 0);
      callback(missing ? error() : true);
    };
  }
  if (regExp) {
    return nullable((value, _formData, callback) => {
      const reg = typeof regExp === 'string' ? new RegExp(regExp) : regExp;
      if (reg.global) reg.lastIndex = 0;
      callback(reg.test(value as string) ? true : error());
    });
  }
  if (min !== undefined || max !== undefined) {
    const outside = (n: number) =>
      (typeof min === 'number' && n < min) || (typeof max === 'number' && n > max);
    if (type === 'number' || type === 'integer') {
      return nullable((value, _formData, callback) => {
        const num = parseFloat(String(value));
        callback(Number.isNaN(num) || outside(num) ? error() : true);
      });
    }
    return (value, _formData, callback) => {
      if (isEmpty(value)) {
        callback(min ? error() : true);
        return;
      }
      const len = typeof value === 'number' ? value.toString().length : (value as string).length;
      callback(len !== undefined && outside(len) ? error() : true);
    };
  }
  if (type) return typeOf(type, po.message);
  const err = new FormError(`[shineout] Rule ${JSON.stringify(rule)} is not valid.`, po);
  console.error(err);
  throw err;
}
