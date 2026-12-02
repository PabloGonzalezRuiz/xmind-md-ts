import { describe, expect, it } from 'vitest';
import { collectPmdContentReferences, projectPmdContent } from '../src/pmd/content.js';
import { parsePmdSyntax } from '../src/pmd/syntax.js';

const front = '---\npmd_version: "1.0.0"\n---\n# Root\n';
const target = ':::pmd\nid: a\n:::\n## Target\n';

describe('PMD content references (opt-in)', () => {
  it('resolves forward links and reference links with exact source lines', () => {
    const syntax = parsePmdSyntax(
      front + '\n[Target](topic:a)\n\n[Ref][a]\n\n[a]: topic:a\n' + target,
    );
    expect(collectPmdContentReferences(syntax)).toEqual([
      { topicId: syntax.topics[0]!.id, targetId: 'a', line: 6, scope: 'content' },
      { topicId: syntax.topics[0]!.id, targetId: 'a', line: 8, scope: 'content' },
    ]);
  });
  it('rejects dangling topic links (P18)', () => {
    expect(() =>
      collectPmdContentReferences(parsePmdSyntax(front + '\n[Missing](topic:absent)\n')),
    ).toThrowError(expect.objectContaining({ code: 'PMD_CONTENT_REFERENCE', line: 6 }));
  });
  it('retains the source position after a note directive', () => {
    const syntax = parsePmdSyntax(
      front + ':::pmd-note\n[Note](topic:a)\n:::\n\n[Body](topic:a)\n' + target,
    );
    expect(collectPmdContentReferences(syntax).map(({ line, scope }) => ({ line, scope }))).toEqual(
      [
        { line: 9, scope: 'content' },
        { line: 6, scope: 'note' },
      ],
    );
  });
  it('ignores literal code and external links', () => {
    const syntax = parsePmdSyntax(
      front +
        '\n`[Missing](topic:absent)`\n\n~~~md\n[Missing](topic:absent)\n~~~\n\n[Website](https://example.com)\n',
    );
    expect(collectPmdContentReferences(syntax)).toEqual([]);
  });
});

describe('PMD rich content projection (opt-in)', () => {
  it('projects rich inline runs and typed references', () => {
    const syntax = parsePmdSyntax(
      front + '\n**Bold** and *italic* [child][a].\n\n[a]: topic:a\n' + target,
    );
    const result = projectPmdContent(syntax, 'example.pmd.md');
    expect(result.topics[0]?.content).toEqual([
      {
        type: 'paragraph',
        runs: [
          { text: 'Bold', marks: ['strong'] },
          { text: ' and ' },
          { text: 'italic', marks: ['emphasis'] },
          { text: ' ' },
          { text: 'child', link: { kind: 'topic', target: 'a' } },
          { text: '.' },
        ],
        sourcePosition: {
          file: 'example.pmd.md',
          startLine: 6,
          startColumn: 1,
          endLine: 6,
          endColumn: 34,
        },
      },
    ]);
    expect(result.references[0]).toMatchObject({ targetId: 'a', line: 6 });
  });
  it('retains nested lists, ordered list starts, tables, quotations and code', () => {
    const source =
      front +
      '\n3. First\n   - Nested **bold**\n4. Second\n\n| A | B |\n| :-- | --: |\n| 1 | 2 |\n\n> Quoted *text*\n\n~~~js\nconst x = 1;\n~~~\n';
    const result = projectPmdContent(parsePmdSyntax(source));
    expect(result.topics[0]?.content).toMatchObject([
      {
        type: 'list',
        ordered: true,
        start: 3,
        items: [
          {
            blocks: [
              { type: 'paragraph' },
              {
                type: 'list',
                items: [
                  {
                    blocks: [
                      {
                        type: 'paragraph',
                        runs: [{ text: 'Nested ' }, { text: 'bold', marks: ['strong'] }],
                      },
                    ],
                  },
                ],
              },
            ],
          },
          { blocks: [{ type: 'paragraph' }] },
        ],
      },
      {
        type: 'table',
        alignments: ['left', 'right'],
        rows: [
          {
            cells: [
              { blocks: [{ runs: [{ text: 'A' }] }] },
              { blocks: [{ runs: [{ text: 'B' }] }] },
            ],
          },
          {
            cells: [
              { blocks: [{ runs: [{ text: '1' }] }] },
              { blocks: [{ runs: [{ text: '2' }] }] },
            ],
          },
        ],
      },
      {
        type: 'quote',
        blocks: [
          { type: 'paragraph', runs: [{ text: 'Quoted ' }, { text: 'text', marks: ['emphasis'] }] },
        ],
      },
      { type: 'code', language: 'js', value: 'const x = 1;' },
    ]);
  });
  it('deduplicates resources across topics and notes without losing per-use alt or title', () => {
    const source =
      front +
      '\n![First](assets/a.png "Title 1")\n\n:::pmd-note\n![Note](assets/a.png "Title 2")\n:::\n' +
      target +
      '\n![Child][image]\n\n[image]: assets/a.png "Title 3"\n';
    const result = projectPmdContent(parsePmdSyntax(source));
    expect(result.assets).toHaveLength(1);
    const assetId = result.assets[0]?.id;
    expect(result.topics[0]?.content[0]).toMatchObject({
      type: 'image',
      assetId,
      alt: 'First',
      title: 'Title 1',
    });
    expect(result.topics[0]?.notes[0]?.blocks[0]).toMatchObject({
      type: 'image',
      assetId,
      alt: 'Note',
      title: 'Title 2',
    });
    expect(result.topics[1]?.content[0]).toMatchObject({
      type: 'image',
      assetId,
      alt: 'Child',
      title: 'Title 3',
    });
  });
  it('rejects unsupported constructs instead of silently omitting data', () => {
    for (const body of [
      '\n- [x] Completed\n',
      '\n~~~js extra\nx\n~~~\n',
      '\n[Link](https://example.com "Title")\n',
      '\n<div>HTML</div>\n',
    ]) {
      expect(() => projectPmdContent(parsePmdSyntax(front + body))).toThrowError(
        expect.objectContaining({ line: 6 }),
      );
    }
  });
});
