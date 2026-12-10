import { describe, expect, it } from 'vitest';
import { parsePmdDraft } from '../src/pmd/index.js';

const front = '---\npmd_version: "1.0.0"\ncatalog: {id: xmind-md.study, version: "1.0.0"}\n---\n';
const topic = (id: string, title: string, props = '') =>
  `:::pmd\nid: ${id}\n${props}\n:::\n## ${title}\n`;
const find = (source: string, id: string) =>
  parsePmdDraft(source).effectiveStyles.find((s) => s.topicId === id)!;
const tree =
  front +
  ':::pmd\nid: root\nstructure: {type: tree_table, rows: [{cells: [a, b]}, {cells: [c, d]}]}\n:::\n# Root\n' +
  topic('a', 'A', 'role: table.header_cell\nstyle_overrides: {topic: {text: {font_size: 19}}}') +
  topic('b', 'B', 'role: table.body_cell') +
  topic('c', 'C', 'style_overrides: {topic: {text: {font_size: 12}}}') +
  topic('d', 'D');

describe('PMD effective style cascade', () => {
  it('applies semantic rules above structural fallback and inherits only within a table row', () => {
    const a = find(tree, 'a'),
      b = find(tree, 'b'),
      c = find(tree, 'c'),
      d = find(tree, 'd');
    expect(a.values['topic.fill.color']).toBe('#EEEEEE');
    expect(a.provenance['topic.fill.color']).toEqual({
      layer: 'semantic_rule',
      sourceId: 'semantic.table-header',
    });
    expect(b.values['topic.fill.color']).toBe('#F6A04D');
    expect(b.values['topic.text.font_size']).toBe(19);
    expect(b.provenance['topic.text.font_size']).toEqual({ layer: 'first_child', sourceId: 'a' });
    expect(c.provenance['topic.fill.color']).toEqual({
      layer: 'structural_rule',
      sourceId: 'structural.tree-table-cell',
    });
    expect(d.values['topic.text.font_size']).toBe(12);
    expect(d.provenance['topic.text.font_size']).toEqual({ layer: 'first_child', sourceId: 'c' });
  });
  it('disables inheritance with mode none', () => {
    const source = tree.replace('---\n:::pmd', 'inheritance: {mode: none}\n---\n:::pmd');
    expect(find(source, 'b').values['topic.text.font_size']).toBe(14);
    expect(find(source, 'b').provenance['topic.text.font_size']).toEqual({
      layer: 'default',
      sourceId: 'xmind-md.study',
    });
  });
  it('supports explicit reference then local override and reset with provenance', () => {
    const source =
      front +
      '# Root\n' +
      topic(
        'a',
        'A',
        'role: legal.document_title\nstyle_ref: visual.legal.hierarchy\nstyle_overrides: {topic: {text: {font_size: 15}, fill: {color: null}}}',
      );
    const a = find(source, 'a');
    expect(a.values['topic.text.font_size']).toBe(15);
    expect(a.provenance['topic.text.font_size']).toEqual({
      layer: 'local_override',
      sourceId: 'a',
    });
    expect(a.values['topic.fill.color']).toBe('#FFFFFF');
    expect(a.provenance['topic.fill.color']).toEqual({
      layer: 'local_override',
      sourceId: 'a',
      reset: true,
    });
  });
  it('recurses through independent sibling groups', () => {
    const source =
      front +
      '# Root\n' +
      topic('a', 'A', 'style_overrides: {topic: {text: {font_size: 18}}}') +
      '### A1\n### A2\n' +
      topic('b', 'B') +
      ':::pmd\nid: b1\nstyle_overrides: {topic: {text: {font_size: 11}}}\n:::\n### B1\n:::pmd\nid: b2\n:::\n### B2\n';
    expect(find(source, 'b').values['topic.text.font_size']).toBe(18);
    expect(find(source, 'b2').values['topic.text.font_size']).toBe(11);
    expect(find(source, 'b2').provenance['topic.text.font_size']).toEqual({
      layer: 'first_child',
      sourceId: 'b1',
    });
  });
  it('rejects equal-priority conflicting rules deterministically', () => {
    const source = front + '# Root\n' + topic('a', 'A', 'role: role');
    const catalog = {
      catalog_id: 'xmind-md.study',
      catalog_version: '1.0.0',
      roles: [{ id: 'role' }],
      styles: [
        { id: 's1', properties: { topic: { text: { color: '#111111' } } } },
        { id: 's2', properties: { topic: { text: { color: '#222222' } } } },
      ],
      rules: [
        {
          id: 'r1',
          kind: 'semantic',
          match: { semantic_role: 'role' },
          priority: 1,
          style_ref: 's1',
        },
        {
          id: 'r2',
          kind: 'semantic',
          match: { semantic_role: 'role' },
          priority: 1,
          style_ref: 's2',
        },
      ],
    };
    expect(() => parsePmdDraft(source, '<memory>', { catalog })).toThrowError(
      expect.objectContaining({ code: 'PMD_STYLE_RESOLUTION' }),
    );
    const reverse = { ...catalog, rules: [...catalog.rules].reverse() };
    expect(() => parsePmdDraft(source, '<memory>', { catalog: reverse })).toThrowError(
      expect.objectContaining({ code: 'PMD_STYLE_RESOLUTION' }),
    );
  });
  it('does not invent a value for a null reset without a catalog default', () => {
    const source =
      '---\npmd_version: "1.0.0"\n---\n:::pmd\nid: root\nstyle_overrides: {topic: {future: null}}\n:::\n# Root\n';
    const root = find(source, 'root');
    expect(root.values).not.toHaveProperty('topic.future');
    expect(root.provenance['topic.future']).toEqual({
      layer: 'local_override',
      sourceId: 'root',
      reset: true,
    });
  });
});
