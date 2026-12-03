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
});
