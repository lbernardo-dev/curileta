/**
 * Serializes a value as JSON safe to embed inside an inline <script> tag.
 * Escapes characters that could break out of the script or be parsed as HTML.
 */
const SCRIPT_ESCAPE_MAP: Record<string, string> = {
  '<': '\\u003c',
  '>': '\\u003e',
  '&': '\\u0026',
  '\u2028': '\\u2028',
  '\u2029': '\\u2029',
};

export function serializeJsonForScript(value: unknown): string {
  return (JSON.stringify(value) ?? 'null').replace(
    /[<>&\u2028\u2029]/g,
    (character) => SCRIPT_ESCAPE_MAP[character] ?? character,
  );
}
