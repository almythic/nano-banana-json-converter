/**
 * Text matching and detection utilities for the Nano Banana JSON Converter.
 */

/**
 * Check if the text contains any of the given words/phrases.
 * Single words are matched as whole words (with optional plural "s").
 * Multi-word phrases are matched as substrings.
 */
export function has(text, ...words) {
  return words.some((w) => {
    if (w.includes(" ")) return text.includes(w);
    const escaped = w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp("\\b" + escaped + "s?\\b").test(text);
  });
}

/**
 * Return the value from the first matching pattern/string in the map.
 * Each entry is [pattern, value] where pattern is a string (checked via `has`)
 * or a RegExp.
 */
export function first(text, map) {
  for (const [pattern, value] of map) {
    const match =
      typeof pattern === "string" ? has(text, pattern) : pattern.test(text);
    if (match) return value;
  }
  return null;
}

/**
 * Detection log — tracks which fields were detected vs. defaulted.
 */
let detLog = [];

export function getDetLog() {
  return detLog;
}

export function resetDetLog() {
  detLog = [];
}

export function det(label, value, isFound) {
  detLog.push({ label: `${label}: ${value}`, found: isFound });
}

/**
 * Syntax-highlight a JSON string with span classes for keys, strings,
 * numbers, and booleans.
 */
export function highlightJson(json) {
  return json
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(
      /("(?:\\.|[^"\\])*")\s*:/g,
      '<span class="jk">$1</span>:'
    )
    .replace(
      /:\s*("(?:\\.|[^"\\])*")/g,
      ': <span class="js">$1</span>'
    )
    .replace(/:\s*(\d+\.?\d*)/g, ': <span class="jn">$1</span>')
    .replace(/:\s*(true|false)/g, ': <span class="jb">$1</span>');
}
