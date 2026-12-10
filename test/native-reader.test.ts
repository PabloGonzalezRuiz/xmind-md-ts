import { describe, expect, it } from 'vitest';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { zipSync, strToU8 } from 'fflate';
import { readNativeXMind, NativeReadError } from '../src/core-api.js';
import { readNativeXMindBlob } from '../src/browser-api.js';
import { readNativeXMindFile } from '../src/node-api.js';

const content = [
  {
    id: 's1',
    title: 'Árbol',
    rootTopic: {
      id: 'r1',
      title: 'Matrix',
      structureClass: 'org.xmind.ui.spreadsheet',
      extensions: [
        {
          provider: 'org.xmind.ui.spreadsheet',
          content: [
            {
              name: 'columns',
              content: [
                { name: 'leading-column', content: 'ID' },
                { name: 'column', content: 'Clase' },
              ],
            },
          ],
        },
      ],
      children: {
        attached: [
          {
            id: 'row',
            title: 'R01',
            children: { attached: [{ id: 'cell', title: 'F01', labels: ['Clase'] }] },
          },
        ],
        detached: [{ id: 'floating', title: 'Flotante' }],
      },
    },
    theme: { custom: true },
    unknown: { value: 'opaque' },
  },
];
const encode = (value: unknown) => strToU8(JSON.stringify(value));
const data = {
  'content.json': encode(content),
  'manifest.json': encode({ 'file-entries': { 'resources/example.bin': {} } }),
  'metadata.json': encode({ creator: 'synthetic' }),
  'resources/example.bin': Uint8Array.of(0, 1, 255),
  'opaque.json': encode({ future: true }),
};

describe('06.1 native XMind reader', () => {
  it('preserves every entry, raw JSON, identity, Matrix structure and original bytes', () => {
    const bytes = zipSync(data);
    const native = readNativeXMind(bytes);
    expect(native.content).toEqual(content);
    expect(native.sheets[0]?.topics.map((t) => [t.id, t.parentIndex, t.collection])).toEqual([
      ['r1', null, null],
      ['row', 0, 'attached'],
      ['cell', 1, 'attached'],
      ['floating', 0, 'detached'],
    ]);
    expect(native.sheets[0]?.topics[0]?.structureClass).toBe('org.xmind.ui.spreadsheet');
    for (const entry of native.entries) {
      expect(entry.readBytes()).toEqual(data[entry.name as keyof typeof data]);
      expect(entry.sha256).toBe(createHash('sha256').update(entry.readBytes()).digest('hex'));
    }
    expect(native.originalBytes()).toEqual(bytes);
    native.originalBytes().fill(0);
    native.entries[0]!.readBytes().fill(0);
    expect(native.originalBytes()).toEqual(bytes);
    expect(native.entries[0]!.readBytes()).toEqual(data['content.json']);
  });
  it('reads stored and deflated archives and preserves directory entries', () => {
    const input = zipSync({ ...data, 'directory/': new Uint8Array() }, { level: 0 });
    const native = readNativeXMind(input);
    expect(native.entries.find((e) => e.name === 'directory/')?.directory).toBe(true);
    expect(native.entries.every((e) => e.compression === 0)).toBe(true);
  });
  it('reads the public Desktop acceptance file without changing it', async () => {
    const path = 'artifacts/aud-009/aud-009-desktop-validation.xmind';
    const before = await readFile(path);
    const doc = await readNativeXMindFile(path);
    expect(doc.sheets[0]?.topics.length).toBeGreaterThan(1);
    expect(doc.entries.some((e) => e.name === 'content.xml')).toBe(true);
    expect(doc.originalBytes()).toEqual(Uint8Array.from(before));
    expect(await readFile(path)).toEqual(before);
  });
  it('reads a browser Blob using the same API', async () => {
    const native = await readNativeXMindBlob(new Blob([zipSync(data)]));
    expect(native.content).toEqual(content);
  });
  it('reports absent optional metadata and unsupported legacy format', () => {
    expect(
      readNativeXMind(zipSync({ 'content.json': data['content.json'] })).diagnostics.map(
        (d) => d.code,
      ),
    ).toEqual(['XMIND_OPTIONAL_MISSING', 'XMIND_OPTIONAL_MISSING']);
    expect(() => readNativeXMind(zipSync({ 'content.xml': strToU8('<xmap/>') }))).toThrow(
      NativeReadError,
    );
  });
  it('applies configured limits to ordinary archives and rejects invalid JSON', () => {
    const input = zipSync(data);
    expect(() => readNativeXMind(input, { maxEntries: 2 })).toThrow(
      expect.objectContaining({ code: 'XMIND_ENTRY_LIMIT' }),
    );
    expect(() => readNativeXMind(input, { maxTopics: 2 })).toThrow(
      expect.objectContaining({ code: 'XMIND_TOPIC_LIMIT' }),
    );
    expect(() => readNativeXMind(zipSync({ 'content.json': strToU8('not json') }))).toThrow(
      expect.objectContaining({ code: 'XMIND_JSON_INVALID' }),
    );
  });
});
