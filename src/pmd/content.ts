import { createHash } from 'node:crypto';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';

import type { Asset, ContentBlock, TextRun } from '../../spec/ir-v1.types.js';
import { projectMarkdownFragments, type MarkdownFragment } from '../markdown/parser.js';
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

export type PmdRun = Omit<TextRun, 'link'> & {
  link?: { kind: 'topic' | 'uri'; target: string };
};

export type PmdBlock =
  | (Omit<Extract<ContentBlock, { type: 'paragraph' }>, 'runs'> & { runs: PmdRun[] })
  | (Omit<Extract<ContentBlock, { type: 'list' }>, 'items'> & { items: { blocks: PmdBlock[] }[] })
  | (Omit<Extract<ContentBlock, { type: 'table' }>, 'rows'> & {
      rows: { cells: { blocks: PmdBlock[] }[] }[];
    })
  | (Omit<Extract<ContentBlock, { type: 'quote' }>, 'blocks'> & { blocks: PmdBlock[] })
  | Extract<ContentBlock, { type: 'code' | 'image' | 'thematicBreak' }>;

function canonicalBlocks(blocks: ContentBlock[], assetIds: Map<string, string>): PmdBlock[] {
  return blocks.map((block): PmdBlock => {
    switch (block.type) {
      case 'paragraph':
        return {
          ...block,
          runs: block.runs.map(({ link, ...run }): PmdRun => ({
            ...run,
            ...(link === undefined
              ? {}
              : {
                  link: link.startsWith('topic:')
                    ? { kind: 'topic', target: link.slice(6) }
                    : { kind: 'uri', target: link },
                }),
          })),
        };
      case 'list':
        return {
          ...block,
          items: block.items.map(({ blocks }) => ({ blocks: canonicalBlocks(blocks, assetIds) })),
        };
      case 'table':
        return {
          ...block,
          rows: block.rows.map((row) => ({
            cells: row.cells.map(({ blocks }) => ({ blocks: canonicalBlocks(blocks, assetIds) })),
          })),
        };
      case 'quote':
        return { ...block, blocks: canonicalBlocks(block.blocks, assetIds) };
      case 'image':
        return { ...block, assetId: assetIds.get(block.assetId)! };
      default:
        return block;
    }
  });
}

export interface PmdContentProjection {
  profile: 'pmd-content-projection-draft';
  topics: { id: string; content: PmdBlock[]; notes: { line: number; blocks: PmdBlock[] }[] }[];
  assets: Asset[];
  references: PmdContentReference[];
}

/** Project rich content only. Topology and directives remain in the separate syntax model. */
export function projectPmdContent(
  syntax: PmdSyntax,
  sourcePath = '<memory>',
): PmdContentProjection {
  const references = collectPmdContentReferences(syntax);
  const fragments: MarkdownFragment[] = [];
  for (const topic of syntax.topics) {
    fragments.push({
      source: topic.content.join('\n'),
      lineAt: (line) => topic.contentLines[line - 1] ?? topic.contentLines.at(-1) ?? topic.line,
    });
    for (const note of topic.notes)
      fragments.push({ source: note.text, lineAt: (line) => note.line + line });
  }
  const projected = projectMarkdownFragments(fragments, sourcePath);
  // Match the reference URI-based UUIDv5 identity, independent of discovery order.
  const assetIds = new Map(
    projected.assets.map((asset) => {
      const bytes = createHash('sha1')
        .update(Buffer.from('6ba7b8119dad11d180b400c04fd430c8', 'hex'))
        .update(asset.uri)
        .digest();
      bytes[6] = (bytes[6]! & 0x0f) | 0x50;
      return [asset.id, `asset_${bytes.toString('hex').slice(0, 16)}`];
    }),
  );
  let index = 0;
  const topics = syntax.topics.map((topic) => ({
    id: topic.id,
    content: canonicalBlocks(projected.content[index++]!, assetIds),
    notes: topic.notes.map((note) => ({
      line: note.line,
      blocks: canonicalBlocks(projected.content[index++]!, assetIds),
    })),
  }));
  return {
    profile: 'pmd-content-projection-draft',
    topics,
    assets: projected.assets.map((asset) => ({ ...asset, id: assetIds.get(asset.id)! })),
    references,
  };
}
