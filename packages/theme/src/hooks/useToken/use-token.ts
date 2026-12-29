import Token, { colorAliases } from '../../token/token';
import { getTokenValue } from '../../token/variables';
import { replaceNonAlphanumeric } from '../../utils/css-var';
import { getConfig } from '../../config';
import { resolveTokenAlias } from '../../utils/token-alias';
import { useTokenProps, ColorToken, BaseToken } from './use-token.type';

const useToken = (props?: useTokenProps) => {
  const { token: tokenProps } = props || {};
  const { prefix } = getConfig();

  const colorToken: Partial<ColorToken> = {};
  Object.keys(colorAliases).forEach((name) => {
    const token = colorAliases[name as keyof typeof colorAliases];
    const value = resolveTokenAlias(Token[token as keyof typeof Token], getTokenValue);
    colorToken[name as keyof ColorToken] = `var(--${prefix}-${replaceNonAlphanumeric(token)},${value})`;
  });
  if (tokenProps) {
    return {
      token: {
        ...colorToken,
        ...tokenProps,
      },
    };
  }

  const baseToken: { [token: string]: string } = {};

  Object.keys(Token).forEach((key: string) => {
    const k = key.replace(/-/g, '_').toLocaleLowerCase();
    if (/^\d/.test(k)) {
      return;
    }
    const token = `var(--${prefix}-${replaceNonAlphanumeric(key)})`;
    baseToken[k] = token;
  });

  const token = Object.assign({}, colorToken, baseToken) as Partial<ColorToken & BaseToken>;

  return {
    token,
  };
};

export default useToken;
