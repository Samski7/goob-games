/* localStorage kan geblokkeerd of vol zijn: de app moet dan blijven werken. */
export function readLocal(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** Geeft terug of het gelukt is. Zonder waarde wordt de sleutel gewist. */
export function writeLocal(key, value) {
  try {
    if (value) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}
