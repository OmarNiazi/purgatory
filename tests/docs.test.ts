import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';

const read = (path: string) => readFileSync(path, 'utf8');
const docs = [...readdirSync('.').filter((f) => f.endsWith('.md')), ...readdirSync('docs').map((f) => `docs/${f}`)];

test('the documentation names only files, commands and constants that exist', () => {
  const { scripts } = JSON.parse(read('package.json')) as { scripts: Record<string, string> };
  const code = ['src', 'shared', 'server'].flatMap((d) => readdirSync(d).map((f) => read(`${d}/${f}`))).join('\n');
  for (const doc of docs) {
    const text = read(doc);
    for (const [path] of text.matchAll(/\b(?:src|shared|server|tests|scripts|docs|public)\/[\w-]+(?:\.\w+)*/g)) assert.ok(existsSync(path), `${doc}: ${path}`);
    for (const [, name] of text.matchAll(/npm (?:run )?(\w+)/g)) assert.ok(name === 'install' || name! in scripts, `${doc}: npm run ${name}`);
    for (const [, name] of text.matchAll(/`([A-Z][A-Z_]{2,})`/g)) assert.ok(new RegExp(`\\b${name}\\b`).test(code), `${doc}: ${name}`);
  }
});
