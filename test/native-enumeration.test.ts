import { describe, expect, it } from 'vitest';
import { strToU8, zipSync } from 'fflate';
import {
  applyNativeOriginalEnumeration,
  projectNativeEnumerationTreeTable,
  ORIGINAL_ENUMERATION_MARKER_SHA256,
  readNativeXMind,
} from '../src/core-api.js';

const source = zipSync({
  'content.json': strToU8(
    JSON.stringify([
      {
        id: 's',
        rootTopic: {
          id: 'r',
          title: 'Artículo',
          structureClass: 'org.xmind.ui.treetable.toptitle',
          children: {
            attached: [
              {
                id: 'a',
                title: '1.  Texto literal',
                markers: [{ markerId: 'star-red' }],
                style: { id: 's-a', properties: { 'svg:fill': '#ff0000' } },
                children: { attached: [{ id: 'a1', title: 'a) Hijo' }] },
              },
              {
                id: 'b',
                title: 'Editorial',
                extensions: [
                  {
                    provider: 'org.xmind.ui.numbering',
                    content: { pattern: 'numeral-arabic', tiered: true },
                  },
                ],
              },
              { id: 'c', title: 'IV. Romano' },
              { id: 'd', title: '• Viñeta' },
              { id: 'e', title: 'Sin prefijo' },
              {
                id: 'f',
                title: 'Otro formato',
                extensions: [
                  {
                    provider: 'org.xmind.ui.numbering',
                    content: { pattern: 'unknown-native', custom: 'preserve' },
                  },
                ],
              },
            ],
          },
        },
      },
    ]),
  ),
  'manifest.json': strToU8(JSON.stringify({ 'file-entries': { 'content.json': {} } })),
  'resources/example.bin': Uint8Array.of(1, 2, 3),
});

describe('Native original enumeration', () => {
  it('uses the resource identity, preserves titles, IDs, styles, attached branches and native extensions', () => {
    const before = projectNativeEnumerationTreeTable(source, 's', 'r');
    const selected = ['a', 'a1', 'c', 'd', 'e'];
    const output = applyNativeOriginalEnumeration(source, before, selected);
    const after = projectNativeEnumerationTreeTable(output, 's', 'r');
    expect(after.topics.map((t) => [t.id, t.title, t.numbering])).toEqual(
      before.topics.map((t) => [t.id, t.title, t.numbering]),
    );
    expect(after.topics.filter((t) => t.original).map((t) => t.id)).toEqual(selected);
    expect(after.markdown).toContain(
      '1\\. Texto literal [numberingOrigin=original; numbering=none]',
    );
    expect(after.diagnostics).toEqual([
      { id: 'e', code: 'ENUM_AMBIGUOUS_PREFIX' },
      { id: 'f', code: 'ENUM_NATIVE_UNMAPPED' },
    ]);
    const doc = readNativeXMind(output);
    expect(doc.entries.some((e) => e.sha256 === ORIGINAL_ENUMERATION_MARKER_SHA256)).toBe(true);
    expect(doc.sheets[0]!.topics.find((t) => t.id === 'a')!.raw.markers).toContainEqual({
      markerId: 'star-red',
    });
    expect(doc.sheets[0]!.topics.find((t) => t.id === 'b')!.raw).toEqual(
      readNativeXMind(source).sheets[0]!.topics.find((t) => t.id === 'b')!.raw,
    );
    expect(applyNativeOriginalEnumeration(output, after, selected)).toEqual(output);
    const removed = applyNativeOriginalEnumeration(output, after, []);
    expect(projectNativeEnumerationTreeTable(removed, 's', 'r').markdown).toEqual(before.markdown);
  });
  it('rejects unknown identities and stale projections; accepts marked native counters', () => {
    const p = projectNativeEnumerationTreeTable(source, 's', 'r');
    expect(() => applyNativeOriginalEnumeration(source, p, ['unknown'])).toThrow('ENUM_SCOPE');
    expect(() =>
      applyNativeOriginalEnumeration(source, { ...p, archiveSha256: 'bad' }, ['a']),
    ).toThrow('ENUM_SOURCE');
    const output = applyNativeOriginalEnumeration(source, p, ['b']);
    const after = projectNativeEnumerationTreeTable(output, 's', 'r');
    expect(after.markdown).toContain('1\\. Editorial [numberingOrigin=original; numbering=none]');
    expect(after.topics.find((t) => t.id === 'b')?.title).toBe('Editorial');
    expect(after.diagnostics).toEqual([{ id: 'f', code: 'ENUM_NATIVE_UNMAPPED' }]);
    expect(after.topics.find((t) => t.id === 'b')?.numbering).toEqual(
      p.topics.find((t) => t.id === 'b')?.numbering,
    );
  });
});

describe('Invisible structural original enumeration', () => {
  it('roundtrips standalone Arabic, alphabetic and Roman cells without markers', () => {
    const titles = ['1.', 'a)', 'IV.', '1.2.'];
    const input = zipSync({
      'content.json': strToU8(
        JSON.stringify([
          {
            id: 's',
            rootTopic: {
              id: 'r',
              title: 'Artículo',
              structureClass: 'org.xmind.ui.treetable.toptitle',
              children: {
                attached: titles.map((title, i) => ({
                  id: String(i),
                  title,
                  style: { id: 'style-' + i, properties: { 'svg:fill': '#263544' } },
                  children: { attached: [{ id: 'child-' + i, title: 'Texto' }] },
                })),
              },
            },
          },
        ]),
      ),
    });
    const before = projectNativeEnumerationTreeTable(input, 's', 'r');
    const ids = titles.map((_, i) => String(i));
    const output = applyNativeOriginalEnumeration(input, before, ids);
    const after = projectNativeEnumerationTreeTable(output, 's', 'r');
    expect(after.diagnostics).toEqual([]);
    expect(after.topics.filter((t) => t.original).map((t) => t.title)).toEqual(titles);
    const doc = readNativeXMind(output);
    expect(doc.entries.some((e) => e.sha256 === ORIGINAL_ENUMERATION_MARKER_SHA256)).toBe(false);
    for (const id of ids) {
      const node = doc.sheets[0]!.topics.find((t) => t.id === id)!;
      expect(node.raw.markers).toBeUndefined();
      expect(node.raw.style).toEqual(
        readNativeXMind(input).sheets[0]!.topics.find((t) => t.id === id)!.raw.style,
      );
    }
    expect(applyNativeOriginalEnumeration(output, after, ids)).toEqual(output);
    const removed = applyNativeOriginalEnumeration(output, after, []);
    expect(projectNativeEnumerationTreeTable(removed, 's', 'r').markdown).toEqual(before.markdown);
  });
});
