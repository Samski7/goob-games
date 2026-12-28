import { clone, isObject, same } from '../lib/objects.js';

/**
 * De wijzigingen om van a naar b te gaan, in de vorm die ds_patch in server/supabase.sql verwacht:
 *   { p: pad, v: waarde }        zetten
 *   { p: pad, v: waarde, i: 1 }  enkel zetten als het nog niet bestaat
 *   { p: pad, d: 1 }             wissen
 */
export function diff(a, b, path = [], ops = []) {
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const x = a[k], y = b[k], p = [...path, k];
    if (y === undefined) {
      if (x !== undefined) ops.push({ p, d: 1 });
    } else if (same(x, y)) {
      continue;
    } else if (isObject(y) && (x === undefined || isObject(x))) {
      if (!Object.keys(y).length && !x) ops.push({ p, v: {}, i: 1 });
      else diff(x || {}, y, p, ops);
    } else if (k === 'rounds' && !path.length && Array.isArray(y) && (x === undefined || y.length >= x.length)) {
      /* rondes één voor één, zodat twee gsm's elkaars rondes niet overschrijven */
      if (!x) ops.push({ p, v: [], i: 1 });
      y.forEach((round, i) => {
        if (!same(x?.[i], round)) ops.push({ p: [...p, String(i)], v: round });
      });
    } else {
      ops.push({ p, v: y });
    }
  }
  return ops;
}

/** Past de wijzigingen toe op een kopie van het document. */
export function applyOps(doc, ops) {
  const result = clone(doc);
  for (const { p, v, i: onlyIfMissing, d: remove } of ops) {
    const target = parentOf(result, p, !remove);
    if (!target) continue;
    const k = p.at(-1);
    if (remove) delete target[k];
    else if (onlyIfMissing && target[k] !== undefined) continue;
    else if (Array.isArray(target)) target[Math.min(+k, target.length)] = clone(v);
    else target[k] = clone(v);
  }
  return result;
}

function parentOf(doc, path, create) {
  let target = doc;
  for (const k of path.slice(0, -1)) {
    if (target[k] == null) {
      if (!create) return null;
      target[k] = {};
    }
    target = target[k];
  }
  return target;
}
