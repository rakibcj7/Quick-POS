/**
 * ID Generator Service
 * Generates client-side unique identifiers in the format: {prefix}_{timestamp}_{random}
 */

export function generateId(prefix = 'rec') {
  const ts = Date.now();
  const rand = Math.random().toString(36).substring(2, 8);
  return `${prefix}_${ts}_${rand}`;
}

export default generateId;
