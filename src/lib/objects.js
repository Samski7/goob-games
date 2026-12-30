export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const clone = o => JSON.parse(JSON.stringify(o));
export const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
export const isObject = x => !!x && typeof x === 'object' && !Array.isArray(x);
export const isNum = x => typeof x === 'number' && isFinite(x);
export const sum = o => Object.values(o).reduce((a, b) => a + b, 0);
export const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

export const byName = (a, b) => a.name.localeCompare(b.name);
