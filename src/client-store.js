const cache = new Map();
export function readStore(key) {
  for (const name of ['localStorage', 'sessionStorage']) {
    try { const value = window[name].getItem(key); if (value !== null) return value; } catch { /* Temporary memory still works. */ }
  }
  return cache.get(key) ?? null;
}
export function writeStore(key, value) {
  cache.set(key, value);
  for (const name of ['localStorage', 'sessionStorage']) {
    try { window[name].setItem(key, value); return; } catch { /* Try the next store. */ }
  }
}
export function randomKey() {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), n => n.toString(16).padStart(2, '0')).join('');
}
