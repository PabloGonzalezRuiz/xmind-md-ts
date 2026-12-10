import { describe, expect, it } from 'vitest';
import { parsePmdDraft } from '../src/pmd/index.js';

const front = '---\npmd_version: "1.0.0"\nid: study\ntitle: Study\n---\n';

describe('normalized PMD draft document', () => {
  it('assembles forward parent references, treeTable, annotations and relationships into one tree', () => {
    const source =
      front +
      ':::pmd\nid: root\nstructure: {type: tree_table, rows: [{cells: [parent, other]}]}\n:::\n# Root\n:::pmd\nid: child\nparent: parent\nmarkers: [{id: m1, group: priority, value: 1}]\n:::\n## Child\n:::pmd\nid: parent\n:::\n## Parent\n:::pmd\nid: other\n:::\n## Other\n:::pmd-relationship\nid: rel\nsource: child\ntarget: other\ntitle: Related\n:::\n:::pmd-boundary\nid: group\ntopics: [parent, other]\n:::\n:::pmd-summary\nid: sum\ntopics: [child, other]\n:::\n';
    const ir = parsePmdDraft(source).normalized;
    expect(ir.document).toMatchObject({ id: 'study', title: 'Study' });
    expect(ir.sheet.root).toMatchObject({
      id: 'root',
      structure: { type: 'treeTable', rows: [['parent', 'other']] },
      children: [
        {
          id: 'parent',
          children: [
            { id: 'child', annotations: { markers: [{ id: 'm1', group: 'priority', value: 1 }] } },
          ],
        },
        { id: 'other' },
      ],
    });
    expect(ir.sheet.relationships).toMatchObject([
      { id: 'rel', sourceTopicId: 'child', targetTopicId: 'other', label: 'Related' },
    ]);
    expect(ir.sheet.boundaries).toMatchObject([
      { id: 'group', topicIds: ['parent', 'other'], nativeRangeStatus: 'contiguous' },
    ]);
    expect(ir.sheet.summaries).toMatchObject([
      { id: 'sum', topicIds: ['child', 'other'], nativeRangeStatus: 'requiresReview' },
    ]);
    expect(parsePmdDraft(source).normalized).toEqual(ir);
  });
  it('collects shared image resources in topic content and notes', () => {
    const source =
      front +
      '# Root\n\n![A](assets/a.png)\n\n:::pmd-note\n![B](assets/b.png)\n:::\n\n## Child\n\n![A2](assets/a.png)\n';
    const ir = parsePmdDraft(source).normalized;
    expect(ir.assets).toHaveLength(2);
    expect(ir.assets.map((a) => a.kind)).toEqual(['image', 'image']);
    expect(ir.sheet.root.resources.images).toEqual(ir.assets.map((a) => a.id));
    expect(ir.sheet.root.children[0]?.resources.images).toEqual([ir.assets[0]?.id]);
  });
  it('rejects invalid layout and global metadata rather than discarding it', () => {
    expect(() => parsePmdDraft(front + ':::pmd\nlayout: 2\n:::\n# Root\n')).toThrowError(
      expect.objectContaining({ code: 'PMD_DOCUMENT' }),
    );
    expect(() =>
      parsePmdDraft(
        front +
          ':::pmd\nid: root\n:::\n# Root\n:::pmd-boundary\nid: group\ntopics: [root]\nextensions: []\n:::\n',
      ),
    ).toThrowError(expect.objectContaining({ code: 'PMD_DOCUMENT' }));
  });
  it('rejects an explicit parent reference to a generated ID', () => {
    const rootId = parsePmdDraft(front + '# Root\n').syntax.topics[0]!.id;
    expect(() =>
      parsePmdDraft(front + `# Root\n:::pmd\nparent: ${rootId}\n:::\n## Child\n`),
    ).toThrowError(expect.objectContaining({ code: 'PMD_PARENT' }));
  });
});
