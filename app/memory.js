// Settings survive a reload. They are kept only in the visitor's browser; if storage is blocked, the app works without memory.
const KEY = 'animal-sprites';
export function recall() { try { const kept = JSON.parse(localStorage.getItem(KEY)); return kept && typeof kept === 'object' ? kept : {}; } catch { return {}; } }
let due = 0;
export function remember(state) { clearTimeout(due); due = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* not allowed, no harm done */ } }, 200); }
/** The saved value if it is still on the list, otherwise the fallback. */
export const oneOf = (value, list, spare) => (list.includes(value) ? value : spare);
export const someOf = (values, list, spare) => (Array.isArray(values) ? values.filter((v) => list.includes(v)) : spare);
export const isColor = (s) => typeof s === 'string' && /^#[0-9a-f]{6}$/i.test(s);
