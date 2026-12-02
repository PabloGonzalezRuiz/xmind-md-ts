import { describe, expect, it } from 'vitest';
import { collectPmdContentReferences } from '../src/pmd/content.js';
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
