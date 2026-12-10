import { describe, expect, it } from 'vitest';
import { strToU8, zipSync } from 'fflate';
import { appendNativeTopics, readNativeXMind } from '../src/core-api.js';

const source = zipSync({
  'content.json': strToU8(
    JSON.stringify([
      {
        id: 's',
        rootTopic: {
          id: 'r',
          title: 'Root',
          children: {
            attached: [
              { id: 'a', title: 'Existing', custom: { unknown: true } },
              { id: 'm', structureClass: 'org.xmind.ui.spreadsheet.column' },
            ],
          },
        },
      },
    ]),
  ),
  'metadata.json': strToU8('{}'),
  'manifest.json': strToU8('{}'),
  'resources/example.bin': Uint8Array.of(0, 255),
});

describe('06.5 append-only native writer', () => {
  it('preserves existing topics and resources, then supports a second append', () => {
    const before = readNativeXMind(source);
    const first = appendNativeTopics(source, { sheetId: 's', parentId: 'r' }, [
      { id: 'b', title: 'Pregunta', children: [{ id: 'c', title: 'Respuesta' }] },
    ]);
    const second = appendNativeTopics(first, { sheetId: 's', parentId: 'r' }, [
      { id: 'd', title: 'Otra pregunta' },
    ]);
    const after = readNativeXMind(second);
    expect(after.sheets[0]?.topics.map((t) => t.id)).toEqual(['r', 'a', 'm', 'b', 'c', 'd']);
    expect(after.sheets[0]?.topics[1]?.raw).toEqual(before.sheets[0]?.topics[1]?.raw);
    expect(after.sheets[0]?.topics[2]?.raw).toEqual(before.sheets[0]?.topics[2]?.raw);
    expect(after.entries.find((e) => e.name === 'resources/example.bin')?.sha256).toBe(
      before.entries.find((e) => e.name === 'resources/example.bin')?.sha256,
    );
    expect(readNativeXMind(source).content).toEqual(before.content);
  });
  it('rejects duplicate IDs, missing targets and Matrix mutation', () => {
    expect(() =>
      appendNativeTopics(source, { sheetId: 's', parentId: 'r' }, [
        { id: 'a', title: 'Duplicate' },
      ]),
    ).toThrow();
    expect(() => appendNativeTopics(source, { sheetId: 's', parentId: 'missing' }, [])).toThrow();
    expect(() =>
      appendNativeTopics(source, { sheetId: 's', parentId: 'm' }, [
        { id: 'new', title: 'Matrix row' },
      ]),
    ).toThrow();
  });
  it('returns the original archive for an empty append', () => {
    expect(appendNativeTopics(source, { sheetId: 's', parentId: 'r' }, [])).toEqual(source);
  });
  it('retains stored and deflated entry methods and records directories as directories', () => {
    const bytes = zipSync({
      'content.json': [
        strToU8(JSON.stringify([{ id: 's', rootTopic: { id: 'r', title: 'Root' } }])),
        { level: 0 },
      ],
      'Thumbnails/': [new Uint8Array(), { level: 0, attrs: 16 }],
      'Thumbnails/thumbnail.png': [Uint8Array.of(1, 2, 3), { level: 6 }],
    });
    const out = appendNativeTopics(bytes, { sheetId: 's', parentId: 'r' }, [
      { id: 'a', title: 'Added' },
    ]);
    const before = readNativeXMind(bytes),
      after = readNativeXMind(out);
    expect(after.entries.map((e) => [e.name, e.compression, e.directory])).toEqual(
      before.entries.map((e) => [e.name, e.compression, e.directory]),
    );
    const view = new DataView(out.buffer, out.byteOffset, out.byteLength);
    let offset = view.getUint32(out.length - 6, true);
    let directoryFlag = false;
    while (view.getUint32(offset, true) === 0x02014b50) {
      const length = view.getUint16(offset + 28, true);
      const name = new TextDecoder().decode(out.subarray(offset + 46, offset + 46 + length));
      if (name === 'Thumbnails/') directoryFlag = (view.getUint32(offset + 38, true) & 16) !== 0;
      offset += 46 + length + view.getUint16(offset + 30, true) + view.getUint16(offset + 32, true);
    }
    expect(directoryFlag).toBe(true);
  });
  it('writes styled TreeTable topics, plain notes and native relationships', () => {
    const output = appendNativeTopics(
      source,
      { sheetId: 's', parentId: 'r' },
      [
        {
          id: 'table',
          title: 'Artículo',
          structureClass: 'org.xmind.ui.treetable.toptitle',
          notes: 'Texto íntegro\nSegunda línea',
          labels: ['AP'],
          style: { id: 'style-1', properties: { 'fo:font-weight': '700' } },
          children: [{ id: 'detail', title: 'Detalle' }],
        },
      ],
      { relationships: [{ id: 'rel-1', end1Id: 'a', end2Id: 'detail', title: 'Explica' }] },
    );
    const sheet = readNativeXMind(output).sheets[0]!;
    expect(sheet.topics.find((t) => t.id === 'table')?.raw).toMatchObject({
      structureClass: 'org.xmind.ui.treetable.toptitle',
      notes: { plain: { content: 'Texto íntegro\nSegunda línea' } },
      labels: ['AP'],
      style: { id: 'style-1', properties: { 'fo:font-weight': '700' } },
    });
    expect(sheet.raw.relationships).toEqual([
      { id: 'rel-1', end1Id: 'a', end2Id: 'detail', title: 'Explica' },
    ]);
  });
  it('rejects missing relationship endpoints and style identity collisions', () => {
    const target = { sheetId: 's', parentId: 'r' };
    expect(() =>
      appendNativeTopics(source, target, [], {
        relationships: [{ id: 'rel', end1Id: 'a', end2Id: 'absent' }],
      }),
    ).toThrow('Extremo');
    expect(() =>
      appendNativeTopics(source, target, [
        { id: 'new', title: 'new', style: { id: 'a', properties: {} } },
      ]),
    ).toThrow('Identidad');
  });
});
