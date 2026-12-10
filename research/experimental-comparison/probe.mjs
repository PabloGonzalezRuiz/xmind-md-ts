import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import { stdout } from 'node:process';
import { URL } from 'node:url';
import JSZip from 'jszip';
import { zipSync, unzipSync, strToU8 } from 'fflate';
import { selectAll } from 'unist-util-select';
import fc from 'fast-check';

const root = new URL('./', import.meta.url);
const file = (name) => new URL(name, root);
const encode = (value) => strToU8(JSON.stringify(value));
const sheet = {
  id: 'sheet-1', title: 'Laboratorio', theme: { id: 'theme-1', opaque: true },
  rootTopic: { id: 'root', title: 'Raíz', structureClass: 'org.xmind.ui.logic.right',
    style: { properties: { 'fo:color': '#abcdef' } },
    children: { attached: [{ id: 'a', title: 'Ley', labels: ['Ley'], markers: [{ markerId: 'AX.TABLE' }],
      notes: { plain: { content: 'Nota' }, html: { content: { paragraphs: [] } } },
      children: { attached: [{ id: 'b', title: 'Artículo', labels: ['Artículo'] }] } },
    { id: 'c', title: 'Matrix', structureClass: 'org.xmind.ui.matrix', extensions: [{ provider: 'example.synthetic', content: { opaque: true } }] }],
    detached: [{ id: 'floating', title: 'Flotante' }] } },
  relationships: [{ id: 'rel', end1Id: 'a', end2Id: 'b', controlPoints: { '0': { x: 1, y: 2 } } }],
};
const entries = {
  'content.json': encode([sheet]), 'metadata.json': encode({ creator: 'synthetic' }),
  'manifest.json': encode({ 'file-entries': { 'content.json': {}, 'resources/demo.bin': {} } }),
  'resources/demo.bin': Uint8Array.of(0, 1, 255, 128),
  'opaque/extra.json': encode({ preserve: true }),
};
const report = { versions: Object.fromEntries(Object.entries(JSON.parse(readFileSync(file('package.json'), 'utf8')).dependencies)), zip: [], selectors: [], generative: {} };
const normalize = (entries) => Object.fromEntries(Object.entries(entries).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => [k, [...v]]));
async function jszipWrite(input) {
  const zip = new JSZip();
  for (const [name, value] of Object.entries(input)) zip.file(name, value, { createFolders: false });
  return zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
}
async function jszipRead(bytes) {
  const zip = await JSZip.loadAsync(bytes, { checkCRC32: true });
  return Object.fromEntries(await Promise.all(Object.values(zip.files).filter((entry) => !entry.dir).map(async (entry) => [entry.name, await entry.async('uint8array')])));
}
const writers = { jszip: jszipWrite, fflate: zipSync };
const readers = { jszip: jszipRead, fflate: unzipSync };
for (const [writer, write] of Object.entries(writers)) {
  const start = performance.now();
  const archive = await write(entries);
  const writeMs = performance.now() - start;
  for (const [reader, read] of Object.entries(readers)) {
    const readStart = performance.now();
    const restored = await read(archive);
    const readMs = performance.now() - readStart;
    assert.deepEqual(normalize(restored), normalize(entries));
    report.zip.push({ writer, reader, entries: Object.keys(restored).length, bytes: archive.length, writeMs, readMs });
  }
  if (writer === 'fflate') writeFileSync(file('synthetic.xmind'), archive);
}
// Compare a second archive already in the public repository, without altering it.
const publicArchive = readFileSync(new URL('../../artifacts/aud-009/aud-009-desktop-validation.xmind', root));
assert.deepEqual(normalize(await jszipRead(publicArchive)), normalize(unzipSync(publicArchive)));
report.publicArchiveEntries = Object.keys(unzipSync(publicArchive));

function tree(size) {
  return { type: 'root', children: Array.from({ length: size }, (_, i) => ({ type: 'topic', id: `t-${i}`, semanticType: i % 3 === 0 ? 'Ley' : 'Artículo', children: [] })) };
}
for (const size of [100, 1000, 10000]) {
  const input = tree(size);
  const before = JSON.stringify(input);
  const start = performance.now();
  const own = input.children.filter((node) => node.semanticType === 'Ley').map((node) => node.id);
  const ownMs = performance.now() - start;
  const selectStart = performance.now();
  const selected = selectAll('topic[semanticType="Ley"]', input).map((node) => node.id);
  const selectorMs = performance.now() - selectStart;
  assert.deepEqual(selected, own);
  assert.equal(JSON.stringify(input), before);
  report.selectors.push({ size, matches: own.length, ownMs, selectorMs });
}
const nested = { type: 'root', children: [{ type: 'topic', semanticType: 'Ley', id: 'parent', children: [{ type: 'topic', semanticType: 'Artículo', id: 'child', children: [] }] }, { type: 'topic', semanticType: 'Artículo', id: 'outside', children: [] }] };
assert.deepEqual(selectAll('topic[semanticType="Ley"] > topic', nested).map((n) => n.id), ['child']);
report.nestedSelector = true;

// Generative tests exercise byte preservation and selection identity, not a future production writer.
const seed = 42004;
await fc.assert(fc.asyncProperty(fc.uint8Array({ maxLength: 1024 }), async (bytes) => {
  const sample = { 'resources/sample.bin': bytes, 'content.json': entries['content.json'] };
  assert.deepEqual(normalize(await jszipRead(zipSync(sample))), normalize(sample));
  assert.deepEqual(normalize(unzipSync(await jszipWrite(sample))), normalize(sample));
}), { seed, numRuns: 100 });
fc.assert(fc.property(fc.array(fc.boolean(), { maxLength: 200 }), (flags) => {
  const input = { type: 'root', children: flags.map((flag, i) => ({ type: 'topic', id: String(i), semanticType: flag ? 'Ley' : 'Otro' })) };
  assert.deepEqual(selectAll('topic[semanticType="Ley"]', input).map((n) => n.id), input.children.filter((n) => n.semanticType === 'Ley').map((n) => n.id));
}), { seed, numRuns: 100 });
report.generative = { seed, zipRuns: 100, selectionRuns: 100 };
writeFileSync(file('report-ts.json'), JSON.stringify(report, null, 2));
stdout.write(JSON.stringify(report, null, 2) + '\n');
