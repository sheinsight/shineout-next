export default function isJson(value: unknown): boolean {
  // The public utility also accepts existing objects, including null.
  if (typeof value === 'object') return true;
  // Skip exceptions for ordinary text. JSON.parse checks the entire grammar.
  if (typeof value !== 'string' || !/^\s*(?:[[{"\d-]|true|false|null)/.test(value)) return false;
  try {
    JSON.parse(value);
    return true;
  } catch {
    return false;
  }
}
