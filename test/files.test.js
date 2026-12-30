import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const root = new URL('../', import.meta.url);
const read = file => readFileSync(new URL(file, root), 'utf8');
const modules = globSync('src/**/*.js', { cwd: root }).map(file => file.replaceAll('\\', '/')).sort();

test('sw.js bewaart elk bestand voor gebruik zonder internet', () => {
  const list = read('sw.js').match(/const FILES = \[([^\]]*)\]/)[1];
  const files = [...list.matchAll(/'([^']+)'/g)].map(m => m[1]);
  assert.deepEqual(files.filter(file => file.endsWith('.js')).sort(), modules);
  for (const file of files) assert.ok(read(file === './' ? 'index.html' : file).length, file);
});

test('index.html haalt elke module vooraf op', () => {
  const files = [...read('index.html').matchAll(/(?:modulepreload" href|module" src)="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(files.sort(), modules);
});
