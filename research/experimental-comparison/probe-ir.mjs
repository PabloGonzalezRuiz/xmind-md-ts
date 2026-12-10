import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { URL } from 'node:url';
import fc from 'fast-check';
import { parsePmdConvergent, validatePmdConvergentCandidate } from '../../dist/src/index.js';

const seed = 42005;
const topic = (id, title, level) => `:::pmd\nid: ${id}\n:::\n${'#'.repeat(level)} ${title}\n\n`;
const root = '---\npmd_version: "1.0.0"\n---\n' + topic('root', 'Raíz', 1);
fc.assert(fc.property(fc.array(fc.integer({ min: 0, max: 9999 }), { minLength: 2, maxLength: 15 }), (values) => {
  const original = values.map((value, i) => topic(`n-${i}`, `Tema ${value}`, 2));
  const rel = ':::pmd-relationship\nid: rel\nsource: n-0\ntarget: n-1\n:::\n';
  const a = parsePmdConvergent(root + original.join('') + rel, 'synthetic.pmd.md').candidate;
  const b = parsePmdConvergent(root + [...original].reverse().join('') + rel, 'synthetic.pmd.md').candidate;
  const ids = (candidate) => candidate.sheets[0].root.children.map((t) => t.id);
  assert.deepEqual(ids(a), values.map((_, i) => `n-${i}`));
  assert.deepEqual(ids(b), [...ids(a)].reverse());
  assert.equal(a.documentId, b.documentId);
  assert.equal(a.sheets[0].id, b.sheets[0].id);
  assert.equal(a.sheets[0].relationships[0].sourceTopicId, 'n-0');
  assert.equal(b.sheets[0].relationships[0].targetTopicId, 'n-1');
  assert.equal(validatePmdConvergentCandidate(JSON.parse(JSON.stringify(a))).valid, true);
  assert.equal(validatePmdConvergentCandidate(JSON.parse(JSON.stringify(b))).valid, true);
}), { seed, numRuns: 100 });
writeFileSync(new URL('report-ir.json', import.meta.url), JSON.stringify({ seed, runs: 100, property: 'PMD explicit identity and links after reorder and JSON reread' }, null, 2));
