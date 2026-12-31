import { toVariables } from './variables';

const { figma, compile } = require('./figma.js');

export interface Token {
  name: string;
  type: string;
  value: string;
  describe: string;
}

const Tokens: any = {};

compile(figma).forEach((item: any) => {
  Tokens[item.token] = {
    type: item.type,
    name: item.name,
    value: item.value,
    describe: item.describe,
  };
});

export const tokenToVars = <T extends object>(
  componentToken: T,
  tokens?: { [key: string]: Token },
): T => {
  const source = tokens || Tokens;
  return toVariables(componentToken, (name) => source[name]?.value);
};

export default Tokens;
