import { cssvar } from '../utils/css-var';
import { resolveTokenAlias } from '../utils/token-alias';
import Token from './token';

export const getTokenValue = (name: string) =>
  Object.prototype.hasOwnProperty.call(Token, name) ? Token[name as keyof typeof Token] : undefined;

type Lookup = (name: string) => string | undefined;

// The standalone build can bind static style references to the same values
// it writes into the public token object. Keep alias resolution in one place.
function createVariableStore<T extends object>(base: object, lookup: Lookup) {
  const variables = { ...base } as T;
  const size = lookup('Size');
  const set = (key: string, token: string) => {
    const value = resolveTokenAlias(lookup(token) || token, lookup);
    const resolved = cssvar(token, value, key, size);
    variables[key as keyof T] = resolved as T[keyof T];
    return resolved;
  };
  const add = (tokens: Partial<T>) => {
    Object.keys(tokens).forEach((key) => set(key, tokens[key as keyof T] as string));
  };
  return { variables, set, add };
}

// Build CSS variables directly in declaration order. Only consumers of the
// raw component aliases need the separate merged ComponentTokenMap.
export function createVariables<T extends object>(
  base: object,
  groups: Partial<T>[],
  lookup: Lookup = getTokenValue,
): T {
  const { variables, add } = createVariableStore<T>(base, lookup);
  groups.forEach(add);
  return variables;
}

export function toVariables<T extends object>(tokens: T, lookup: Lookup): T {
  return createVariables<T>({}, [tokens], lookup);
}
