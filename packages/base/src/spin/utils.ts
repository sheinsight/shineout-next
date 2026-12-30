export const formatSize = (size: string | number) => {
  const input = String(size).trim();
  const match = /^(\d+(?:\.\d+)?|\.\d+)(%|[a-z]+)?$/i.exec(input);
  return {
    expression: /^(?:var|calc|min|max|clamp)\(/i.test(input),
    value: match ? parseFloat(match[1]) : 40,
    unit: match?.[2] || 'px',
  };
};
