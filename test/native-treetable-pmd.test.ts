import { describe, expect, it } from 'vitest';
import { strToU8, zipSync } from 'fflate';
import {
  exportNativeTreeTablePmd,
  editNativeTreeTablePmd,
  restoreNativeTreeTablePmd,
  readNativeXMind,
  parsePmdDraft,
} from '../src/core-api.js';

const source = zipSync({
  'content.json': strToU8(
    JSON.stringify([
      {
        id: 's',
        theme: {
          colorThemeId: 'color-fixture',
          skeletonThemeId: 'skeleton-fixture',
          centralTopic: { id: 'style-central', properties: { 'svg:fill': '#000229' } },
          mainTopic: { id: 'style-main', properties: { 'fo:font-size': '20pt' } },
        },
        rootTopic: {
          id: 'r',
          title: 'Artículo #',
          structureClass: 'org.xmind.ui.treetable.toptitle',
          children: {
            attached: [
              {
                id: 'a',
                title: '1.  Texto original',
                style: { id: 'style-a', properties: { 'svg:fill': '#ff0000' } },
                markers: [{ markerId: 'star-red' }],
                children: {
                  attached: [
                    {
                      id: 'a1',
                      title: 'Texto editorial',
                      extensions: [
                        {
                          provider: 'org.xmind.ui.numbering',
                          content: { pattern: 'numeral-arabic', tiered: true },
                        },
                      ],
                    },
                  ],
                },
              },
              {
                id: 'b',
                title: 'Otro  título\n exacto',
                notes: { plain: { content: 'Una nota' } },
                unknownProperty: { keep: true },
              },
              { id: 'c', title: 'Rico', attributedTitle: [{ text: 'Rico' }] },
              {
                id: 'd',
                title: 'No mapear',
                extensions: [
                  {
                    provider: 'org.xmind.ui.numbering',
                    content: { pattern: 'numeral-arabic', suffix: ')' },
                  },
                ],
              },
            ],
          },
        },
      },
      { id: 's2', rootTopic: { id: 'x', title: 'Otra hoja', opaque: ['keep'] } },
    ]),
  ),
  'manifest.json': strToU8(JSON.stringify({ 'file-entries': { 'content.json': {} } })),
  'metadata.json': strToU8(JSON.stringify({ creator: 'fixture' })),
  'resources/example.bin': Uint8Array.of(1, 2, 3),
});

describe('TT-05 bounded native PMD round trip', () => {
  it('exports valid PMD 1.0, preserves IDs and exact unedited archive bytes', () => {
    const result = exportNativeTreeTablePmd(source, 's', 'r');
    expect(parsePmdDraft(result.pmd).syntax.topics.map((t) => [t.id, t.parent])).toEqual([
      ['r', null],
      ['a', 'r'],
      ['a1', 'a'],
      ['b', 'r'],
      ['c', 'r'],
      ['d', 'r'],
    ]);
    expect(result.diagnostics).toEqual([{ id: 'd', code: 'ENUM_NATIVE_UNMAPPED' }]);
    expect(restoreNativeTreeTablePmd(source, result.pmd)).toEqual(source);
    expect(result.markdown).toContain('1\\. Texto original');
  });
  it('applies a bound heading edit and original marker without changing topology, other sheets or resources', () => {
    const p = exportNativeTreeTablePmd(source, 's', 'r');
    const edit = p.pmd
      .replace('## 1. Texto original', '## 1. Texto modificado')
      .replace(
        '"rawTitle":"1.  Texto original","original":false',
        '"rawTitle":"1.  Texto original","original":true',
      );
    const out = restoreNativeTreeTablePmd(source, edit);
    const before = readNativeXMind(source),
      after = readNativeXMind(out);
    expect(after.sheets[0]!.topics.map((t) => [t.id, t.path])).toEqual(
      before.sheets[0]!.topics.map((t) => [t.id, t.path]),
    );
    expect(after.sheets[0]!.topics[1]!.title).toBe('1. Texto modificado');
    expect(after.sheets[0]!.topics[1]!.raw.style).toEqual(before.sheets[0]!.topics[1]!.raw.style);
    expect(after.sheets[0]!.raw.theme).toEqual(before.sheets[0]!.raw.theme);
    for (let i = 2; i < before.sheets[0]!.topics.length; i++)
      expect(after.sheets[0]!.topics[i]!.raw).toEqual(before.sheets[0]!.topics[i]!.raw);
    expect(after.sheets[1]!.raw).toEqual(before.sheets[1]!.raw);
    expect(after.entries.find((e) => e.name === 'resources/example.bin')!.sha256).toBe(
      before.entries.find((e) => e.name === 'resources/example.bin')!.sha256,
    );
    expect(exportNativeTreeTablePmd(out, 's', 'r').markdown).toContain(
      '1\\. Texto modificado [numberingOrigin=original',
    );
    expect(restoreNativeTreeTablePmd(out, exportNativeTreeTablePmd(out, 's', 'r').pmd)).toEqual(
      out,
    );
  });
  it('preserves explicit LF edits and topic identity', () => {
    const baseline = exportNativeTreeTablePmd(source, 's', 'r');
    const title = 'con saltos\ndentro \nde \nla \ncelda';
    const edited = editNativeTreeTablePmd(baseline.pmd, [{ id: 'b', title }]);
    const out = restoreNativeTreeTablePmd(source, edited);
    const result = exportNativeTreeTablePmd(out, 's', 'r');
    expect(result.nodes).toEqual(baseline.nodes);
    expect(readNativeXMind(out).sheets[0]!.topics.find((t) => t.id === 'b')!.title).toBe(title);
    expect(result.markdown).toContain('con saltos<br />dentro<br />de<br />la<br />celda');
    expect(restoreNativeTreeTablePmd(out, result.pmd)).toEqual(out);
  });
  it('rejects stale source metadata, topology edits, opaque property changes and rich-title edits', () => {
    const p = exportNativeTreeTablePmd(source, 's', 'r').pmd;
    expect(() =>
      restoreNativeTreeTablePmd(
        source,
        p.replace(/"archiveSha256":"[a-f0-9]+"/, '"archiveSha256":"bad"'),
      ),
    ).toThrow('TT05_SOURCE');
    expect(() =>
      restoreNativeTreeTablePmd(source, p.replace('parent: "a"', 'parent: "r"')),
    ).toThrow('TT05_TOPOLOGY');
    expect(() =>
      restoreNativeTreeTablePmd(source, p.replace('"suffix":")"', '"suffix":"."')),
    ).toThrow('TT05_UNSUPPORTED_EDIT');
    expect(() => restoreNativeTreeTablePmd(source, p.replace('## Rico', '## Cambiado'))).toThrow(
      'TT05_RICH_TITLE',
    );
  });
});
