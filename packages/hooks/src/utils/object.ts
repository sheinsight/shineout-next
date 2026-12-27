import { isMergeable, isObject, isArray } from './is';
import { ObjectType } from '../common/type';

export function insertPoint(name: string) {
  const reg = /(\[\d+\])/gi;
  return name.replace(reg, (s, m, i) => s.replace(m, i === 0 ? m : `.${m}`));
}
const { hasOwnProperty } = Object.prototype;
const PATH_MODE = {
  loose: '?',
  strict: '!',
  insert: '^',
  append: '$',
};

interface deepOptions {
  clone?: boolean;
  forceSet?: boolean;
  strictMode?: boolean;
  defaultValue?: any;
  skipUndefined?: boolean;
  removeUndefined?: boolean;
}

// Object.values()
export const objectValues = (obj: ObjectType) => {
  if (!obj) return [];
  return Object.keys(obj).map((k) => obj[k]);
};

// object only, not handle array.
export const deepMerge = (
  target: ObjectType = {},
  source: ObjectType,
  options: deepOptions = {},
) => {
  const { clone, removeUndefined, skipUndefined } = options;
  if (!isMergeable(source)) return source;

  const dest: ObjectType = {};
  if (isMergeable(target)) {
    Object.keys(target).forEach((k) => {
      dest[k] = clone ? deepMerge({}, target[k], options) : target[k];
      if (removeUndefined && dest[k] === undefined) delete dest[k];
    });
  }

  Object.keys(source).forEach((k) => {
    if (isMergeable(source[k]) && isMergeable(target[k])) {
      dest[k] = deepMerge(target[k], source[k], options);
    } else {
      if (skipUndefined && source[k] === undefined) return;
      dest[k] = deepMerge({}, source[k], options);
      if (removeUndefined && dest[k] === undefined) delete dest[k];
    }
  });

  return dest;
};

export function pathGenerator(raw: string) {
  const path = insertPoint(raw);
  const reg = /^\[(\d+)\]$/;
  const pathModeValues = objectValues(PATH_MODE);
  let index = 0;
  let last = 0;
  let prop: string | number = '';
  const results: Array<[string | number, string | undefined, string | undefined]> = [];
  while (index >= 0) {
    index = path.indexOf('.', last);
    prop = path.substring(last, index === -1 ? undefined : index);

    let mode;
    const lastChar = prop.charAt(prop.length - 1);
    if (pathModeValues.includes(lastChar)) {
      mode = lastChar;
      prop = prop.substring(0, prop.length - 1);
    }

    // array index
    const match = reg.exec(prop);
    // eslint-disable-next-line
    if (match) prop = parseInt(match[1], 10);

    last = index + 1;
    results.push([prop, index === -1 ? undefined : path.substring(last), mode]);
  }
  return results;
}

interface DeepSetOptions {
  removeUndefined?: boolean;
  skipUndefined?: boolean;
  forceSet?: boolean;
}

export const deepSet = (
  target: ObjectType,
  path: string,
  value: any,
  options: DeepSetOptions = {},
) => {
  if (!isObject(target)) throw new Error('Target must be an object.');
  if (typeof path !== 'string') throw new Error('Path must be a string.');

  const { removeUndefined, skipUndefined } = options;
  const mergeOptions = { clone: true, removeUndefined, skipUndefined };

  // empty root
  if (path === '') {
    const dest = deepMerge(target, value, mergeOptions);
    Object.keys(dest).forEach((k) => {
      (target as unknown as ObjectType)[k] = dest[k];
    });
    return target;
  }

  let current: any = target;
  for (const [prop, next, mode] of pathGenerator(path)) {
    if (next) {
      const nextIsArray = /^\[\d+\]/.test(next as string);
      if (!current[prop]) current[prop] = nextIsArray ? [] : {};
      if (nextIsArray && !Array.isArray(current[prop])) {
        throw new Error(`Path ${path} expect an array.`);
      } else if (Array.isArray(current[prop]) && !nextIsArray) {
        throw new Error(`Path ${path} is an array, expect an object.`);
      }

      current = current[prop];
      continue;
    }

    if (options.forceSet) {
      current[prop] = value;
    } else if (mode === PATH_MODE.insert) {
      current.splice(prop, 0, value);
    } else if (mode === PATH_MODE.append) {
      current.splice((prop as number) + 1, 0, value);
    } else {
      if (skipUndefined && value === undefined) break;

      current[prop] =
        isMergeable(current[prop]) && isMergeable(value)
          ? deepMerge(current[prop], value, mergeOptions)
          : value;
    }
    if (removeUndefined && value === undefined) delete current[prop];
  }
  return target;
};

export const deepGet = (target: ObjectType, path: string, options: deepOptions = {}) => {
  if (!isObject(target)) throw new Error('Target must be an object.');
  if (typeof path !== 'string') throw new Error('Path must be a string.');

  // empty root
  if (path === '') return target;
  const { defaultValue, strictMode } = options;

  let current: unknown = target;
  for (const [prop, , mode] of pathGenerator(path)) {
    const isStrict =
      mode === PATH_MODE.strict ||
      (strictMode && defaultValue === undefined && mode !== PATH_MODE.loose);
    // eslint-disable-next-line eqeqeq
    if (current != null && hasOwnProperty.call(current, prop)) {
      current = (current as ObjectType)[prop];
    } else if (isStrict) {
      throw new Error(`Path ${path} is not exist.`);
    } else {
      current = defaultValue;
      break;
    }
  }

  return current;
};

export const deepRemove = (target: ObjectType, path: string) => {
  if (!isObject(target)) throw new Error('Target must be an object.');
  if (typeof path !== 'string' || !path) throw new Error('Path must be a string.');

  let current: ObjectType = target;
  let nextIsArray = false;
  for (const [prop, next] of pathGenerator(path)) {
    // eslint-disable-next-line eqeqeq
    if (current == null || !hasOwnProperty.call(current, prop)) {
      break;
    }
    if (next) {
      current = current[prop as string];
      nextIsArray = /^\[\d+\]/.test(next);
    } else if (isObject(current)) {
      if (nextIsArray) throw new Error('Target is an object, expect array');
      delete (current as ObjectType)[prop];
    } else {
      if (!nextIsArray) {
        throw new Error('Target is an array, expect object');
      }
      (current as any[]).splice(prop as number, 1);
    }
  }

  return target;
};

export const deepHas = (target: ObjectType, path: string) => {
  if (!isObject(target)) throw new Error('Target must be an object.');
  if (typeof path !== 'string') throw new Error('Path must be a string.');

  if (path === '') return true;

  let current: any = target;
  for (const [prop, ,] of pathGenerator(path)) {
    if (!current || !hasOwnProperty.call(current, prop)) return false;
    current = current[prop];
  }

  return true;
};

export const entries = (obj: ObjectType) => {
  if (!obj) return [];
  const keys = Object.keys(obj);
  return keys.map((key) => [key, obj[key]]);
};

export const removeProps = <T extends ObjectType, K extends ObjectType>(target: T, remove: K) => {
  const a: ObjectType = {};
  for (const [key, value] of entries(target)) {
    if (!(key in remove)) {
      a[key] = value;
    }
  }
  return a as Omit<T, keyof K>;
};

/**
 * 收集需要更新的叶子字段。数组项中的字段先更新，再更新数组本身。
 * @example getAllKeyPaths({ rows: [{ name: 'A' }] }) // ['rows[0].name', 'rows']
 */
export const getAllKeyPaths = (obj: ObjectType, parentKey = ''): string[] => {
  const keys: string[] = [];
  const visit = (data: ObjectType, parent: string) => {
    Object.keys(data).forEach((key) => {
      const path = parent ? `${parent}.${key}` : key;
      const value = data[key];
      if (isArray(value)) {
        Array.prototype.forEach.call(value, (item, index) => {
          if (item !== null && typeof item === 'object') visit(item, `${path}[${index}]`);
        });
      } else if (isObject(value)) {
        visit(value, path);
        return;
      }
      keys.push(path);
    });
  };
  visit(obj, parentKey);
  return keys;
};

/**
 * 获取完整的字段key
 * @param fields 字段key
 * @param allFields 所有字段key
 * @returns 完整的字段key
 * @example
 * const fields = ['user']
 * const allFields = ['user', 'user.name', 'user.age', 'user[0].name', 'user[0].age', 'user[1].name', 'user[1].age']
 * const completeFields = getCompleteFieldKeys(fields, allFields)
 * console.log(completeFields) // ['user', 'user.name', 'user.age', 'user[0].name', 'user[0].age', 'user[1].name', 'user[1].age']
 */
export const getCompleteFieldKeys = (fields: string | string[], allFields: string[]): string[] => {
  const fieldsArray = isArray(fields) ? fields : [fields];
  const completeFields = new Set<string>();
  fieldsArray.forEach((field) => {
    const arrayPrefix = field.endsWith(']') ? field : `${field}[`;
    const objectPrefix = `${field}.`;
    completeFields.add(field);
    allFields.forEach((name) => {
      if (name.startsWith(arrayPrefix) || name.startsWith(objectPrefix)) completeFields.add(name);
    });
  });
  return Array.from(completeFields);
};

/**
 * 获取字段的所有父级key数组
 * @param field 字段key
 * @description 获取字段的所有父级key数组，并去掉数组下标部分, 结果按从近及远排序
 * @example a.b[0].c => ['a.b', 'a']
 */
export const getParentKeys = (field: string): string[] => {
  if (!field) return [];
  const parts = field.split('.');
  const parentKeys: string[] = [];
  for (let i = parts.length - 1; i > 0; i--) {
    const parentKey = parts.slice(0, i).join('.');
    const cleanedKey = parentKey.replace(/\[\d+\]/g, '');
    if (cleanedKey && !parentKeys.includes(cleanedKey)) {
      parentKeys.push(cleanedKey);
    }
  }
  return parentKeys;
};

/**
 * 将对象中的所有值设置为空, 如果值是数组，重置为空数组，如果是对象，重置为空对象，如果是基础类型，重置为undefined
 * @param obj 对象
 * @returns 空对象
 */
export const clearValue = (obj: ObjectType): any => {
  if (isArray(obj)) {
    return obj.map((item) => clearValue(item));
  }
  if (isObject(obj)) {
    return Object.keys(obj).reduce((acc: any, key) => {
      acc[key] = clearValue(obj[key]);
      return acc;
    }, {});
  }
  return undefined;
};

/**
 * 遍历 `<Form rules={...}>` 的嵌套 / 路径式声明，收集所有叶子路径（即每个字段对应的 rule 数组）。
 *
 * 用于让 submit 时把"在 props.rules 中声明、但 Form.Item 当前未挂载"的字段也纳入校验，
 * 解决虚拟列表 / 大数据场景未渲染行被漏校验的问题。
 *
 * 叶子判定：value 是数组（即 FormItemRule 数组）。
 * 路径生成规则：
 *   - 字符串 key 直接拼接：`{ user: { name: [...] } }` → `user.name`
 *   - 数字 key 转成 bracket：`{ rows: { 0: { name: [...] } } }` → `rows[0].name`
 *   - 顶层用字符串路径声明：`{ 'rows[0].name': [...] }` → 原样保留为 `rows[0].name`
 *
 * @example
 *   collectFormRulePaths({ rows: { 0: { name: [requiredRule] }, 1: { name: [requiredRule] } } })
 *   // → [
 *   //   { name: 'rows[0].name', rules: [requiredRule] },
 *   //   { name: 'rows[1].name', rules: [requiredRule] },
 *   // ]
 */
export const collectFormRulePaths = (
  rulesObj: ObjectType,
  parentKey = '',
): Array<{ name: string; rules: any }> => {
  const out: Array<{ name: string; rules: any }> = [];
  const visit = (rules: ObjectType, parent: string) => {
    Object.keys(rules).forEach((key) => {
      const value = rules[key];
      let name = key;
      if (parent) name = /^\d+$/.test(key) ? `${parent}[${key}]` : `${parent}.${key}`;
      if (isArray(value)) out.push({ name, rules: value });
      else if (isObject(value)) visit(value, name);
    });
  };
  if (isObject(rulesObj)) visit(rulesObj, parentKey);
  return out;
};
