export const $ = selector => document.querySelector(selector);

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = x => String(x ?? '').replace(/[&<>"']/g, c => ENTITIES[c]);
