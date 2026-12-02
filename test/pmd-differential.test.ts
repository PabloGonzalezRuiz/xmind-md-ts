import { describe, expect, it } from 'vitest';
import { parsePmdDraft } from '../src/pmd/index.js';

const front = '---\npmd_version: "1.0.0"\n---\n';
const declared = (id: string, title: string, level = 2) =>
  `:::pmd\nid: ${id}\n:::\n${'#'.repeat(level)} ${title}\n`;

describe('04C.4 identity and contract regression', () => {
  it('preserves explicit node IDs and references when reordering, renaming or moving topics', () => {
    const root = front + declared('root', 'Root', 1) + '\n[Reference](topic:target)\n\n';
    const before = parsePmdDraft(
      root + declared('target', 'Target') + declared('parent', 'Parent'),
    );
    const after = parsePmdDraft(
      root + declared('parent', 'Parent') + declared('target', 'Renamed', 3),
    );
    expect(before.normalized.sheet.root.children[0]?.id).toBe('target');
    expect(after.normalized.sheet.root.children[0]?.children[0]).toMatchObject({
      id: 'target',
      title: 'Renamed',
    });
    expect(after.projection.references[0]).toMatchObject({ targetId: 'target' });
  });
  it('matches topic identities across path separators and LF/CRLF while distinguishing repeated NFC titles', () => {
    const source = front + '# Raíz\n## Café\n## Café\n';
    const a = parsePmdDraft(source, 'maps/identidad.pmd.md').syntax.topics.map((t) => t.id);
    const b = parsePmdDraft(
      source.replaceAll('\n', '\r\n'),
      'maps\\identidad.pmd.md',
    ).syntax.topics.map((t) => t.id);
    expect(a).toEqual(b);
    expect(new Set(a).size).toBe(3);
  });
  it('keeps reference-compatible image identity after insertion and reordering', () => {
    const source = front + '# Root\n\n![A](assets/a.png)\n\n![B](assets/b.png)\n';
    const before = parsePmdDraft(source).normalized;
    const after = parsePmdDraft(
      front + '# Root\n\n![C](assets/c.png)\n\n![B](assets/b.png)\n\n![A](assets/a.png)\n',
    ).normalized;
    const id = (doc: typeof before, uri: string) => doc.assets.find((a) => a.uri === uri)?.id;
    expect(id(before, 'assets/a.png')).toBe('asset_924169ca9d5e5248');
    expect(id(after, 'assets/a.png')).toBe(id(before, 'assets/a.png'));
    expect(id(after, 'assets/b.png')).toBe(id(before, 'assets/b.png'));
    expect(after.sheet.root.resources.images).toEqual(after.assets.map((a) => a.id));
  });
  it.each([
    'text: {font_size: 0}',
    'text: {font_weight: 1000}',
    'text: {font_style: strange}',
    'text: {color: red}',
    'fill: {opacity: 1.5}',
    'border: {width: -1}',
  ])('rejects invalid reference property range or enum: %s', (prop) => {
    const source =
      '---\npmd_version: "1.0.0"\ncatalog: {id: xmind-md.study, version: "1.0.0"}\n---\n:::pmd\nstyle_overrides: {topic: {' +
      prop +
      '}}\n:::\n# Root\n';
    expect(() => parsePmdDraft(source)).toThrowError(
      expect.objectContaining({ code: 'PMD_CATALOG' }),
    );
  });
  it('accepts valid reference values beyond observed catalog defaults', () => {
    const source =
      '---\npmd_version: "1.0.0"\ncatalog: {id: xmind-md.study, version: "1.0.0"}\n---\n:::pmd\nstyle_overrides: {topic: {text: {font_weight: 700, align: center}, shape: {type: ellipse}}}\n:::\n# Root\n';
    expect(parsePmdDraft(source).effectiveStyles[0]?.values).toMatchObject({
      'topic.text.font_weight': 700,
      'topic.text.align': 'center',
      'topic.shape.type': 'ellipse',
    });
  });
  it('rejects reserved PMD metadata and non-string inheritance mode', () => {
    expect(() =>
      parsePmdDraft('---\npmd_version: "1.0.0"\nextensions: {pmd: {x: 1}}\n---\n# Root\n'),
    ).toThrowError(expect.objectContaining({ code: 'PMD_EXTENSION_RESERVED' }));
    expect(() =>
      parsePmdDraft('---\npmd_version: "1.0.0"\ninheritance: {mode: [catalog]}\n---\n# Root\n'),
    ).toThrowError(expect.objectContaining({ code: 'PMD_INHERITANCE' }));
  });
});
