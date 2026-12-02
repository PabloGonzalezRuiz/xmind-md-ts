import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';

import { PmdSyntaxError, type PmdSyntax } from './syntax.js';

interface MarkdownNode {
  type: string;
  url?: string;
  identifier?: string;
  position?: { start: { line: number } };
  children?: MarkdownNode[];
}

export interface PmdContentReference {
  topicId: string;
  targetId: string;
  line: number;
  scope: 'content' | 'note';
}

const processor = unified().use(remarkParse).use(remarkGfm);

function walk(node: MarkdownNode, callback: (node: MarkdownNode) => void): void {
  callback(node);
  for (const child of node.children ?? []) walk(child, callback);
}

/** Validate actual Markdown links, not text resembling links inside literal code. */
export function collectPmdContentReferences(syntax: PmdSyntax): PmdContentReference[] {
  const targets = new Set(syntax.topics.map((topic) => topic.id));
  const references: PmdContentReference[] = [];
  for (const topic of syntax.topics) {
    const scan = (source: string, lineAt: (line: number) => number, scope: 'content' | 'note') => {
      const ast = processor.parse(source) as MarkdownNode;
      const definitions = new Map<string, string>();
      walk(ast, (node) => {
        if (
          node.type === 'definition' &&
          node.identifier &&
          node.url !== undefined &&
          !definitions.has(node.identifier)
        ) {
          definitions.set(node.identifier, node.url);
        }
      });
      walk(ast, (node) => {
        const url =
          node.type === 'link'
            ? node.url
            : node.type === 'linkReference'
              ? definitions.get(node.identifier ?? '')
              : undefined;
        if (!url?.startsWith('topic:')) return;
        const targetId = url.slice('topic:'.length);
        const line = lineAt(node.position?.start.line ?? 1);
        if (!targets.has(targetId)) {
          throw new PmdSyntaxError('PMD_CONTENT_REFERENCE', line, `Unknown topic: ${targetId}`);
        }
        references.push({ topicId: topic.id, targetId, line, scope });
      });
    };
    scan(topic.content.join('\n'), (line) => topic.contentLines[line - 1] ?? topic.line, 'content');
    for (const note of topic.notes) scan(note.text, (line) => note.line + line, 'note');
  }
  return references;
}
