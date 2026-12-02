import { createHash } from 'node:crypto';
import type { Asset, JsonValue } from '../../spec/ir-v1.types.js';
import type { PmdTopicAnnotations, PmdTopicLink } from './annotations.js';
import type { PmdStyleDeclaration, PmdStyleProjection } from './catalog.js';
import type { PmdBlock, PmdContentProjection } from './content.js';
import { PmdSyntaxError, type PmdSyntax } from './syntax.js';

type Mapping = Record<string, JsonValue>;
type Source = { file: string; startLine: number };
type GlobalBase = {
  id: string;
  label?: string | null;
  style?: { ref: string | null };
  extensions?: Mapping;
  sourcePosition: Source;
};
export type PmdRelationship = GlobalBase & { sourceTopicId: string; targetTopicId: string };
export type PmdGroup = GlobalBase & {
  topicIds: string[];
  nativeRangeStatus: 'contiguous' | 'requiresReview';
};

export interface PmdNormalizedTopic {
  id: string;
  title: string;
  kind: string;
  children: PmdNormalizedTopic[];
  content: PmdBlock[];
  annotations: Omit<PmdTopicAnnotations, 'topicId' | 'links'>;
  links: PmdTopicLink[];
  resources: { images: string[]; attachments: string[]; audio: string[] };
  structure?: { type: 'treeTable'; rows: string[][] };
  semanticRole?: string;
  style: Omit<PmdStyleDeclaration, 'topicId' | 'semanticRole'>;
  layout?: Mapping;
  extensions?: Mapping;
  source: Source;
}

export interface PmdNormalizedDocument {
  profile: 'pmd-normalized-draft';
  document: { id: string; title: string; source: string; declarations: Mapping };
  sheet: {
    id: string;
    title: string;
    root: PmdNormalizedTopic;
    relationships: PmdRelationship[];
    boundaries: PmdGroup[];
    summaries: PmdGroup[];
  };
  assets: (Asset & { kind: 'image' })[];
  catalog?: PmdStyleProjection['catalog'];
  inheritance: PmdStyleProjection['inheritance'];
}

function bad(line: number, message: string): never {
  throw new PmdSyntaxError('PMD_DOCUMENT', line, message);
}

function mapping(value: JsonValue, line: number, field: string): Mapping {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    bad(line, `${field} must be a mapping`);
  return value;
}

function imageIds(blocks: PmdBlock[], ids: Set<string>): void {
  for (const block of blocks) {
    if (block.type === 'image') ids.add(block.assetId);
    else if (block.type === 'quote') imageIds(block.blocks, ids);
    else if (block.type === 'list') for (const item of block.items) imageIds(item.blocks, ids);
    else if (block.type === 'table')
      for (const row of block.rows) for (const cell of row.cells) imageIds(cell.blocks, ids);
  }
}

function generated(kind: string, value: string): string {
  return `${kind}-${createHash('sha256').update(value).digest('hex').slice(0, 24)}`;
}

/** Assemble a single nested, independently inspectable PMD candidate; no final IR schema/version yet. */
export function assemblePmdDocument(
  syntax: PmdSyntax,
  projection: PmdContentProjection,
  annotations: PmdTopicAnnotations[],
  styles: PmdStyleProjection,
  sourcePath: string,
): PmdNormalizedDocument {
  const root = syntax.topics[0]!;
  const title = typeof syntax.metadata.title === 'string' ? syntax.metadata.title : root.title;
  const documentId =
    typeof syntax.metadata.id === 'string'
      ? syntax.metadata.id
      : generated('doc', sourcePath.replaceAll('\\', '/').normalize('NFC') + '\0' + root.id);
  const sheetId = generated('sheet', documentId);
  const used = new Set([documentId, sheetId]);
  const register = (id: string, line: number) => {
    if (used.has(id)) throw new PmdSyntaxError('PMD_DUPLICATE_ID', line, id);
    used.add(id);
  };
  const childrenByParent = new Map<string, PmdNormalizedTopic[]>();
  const nodes = new Map<string, PmdNormalizedTopic>();
  const positions = new Map<string, { parent: string | null; index: number }>();
  const contentById = new Map(projection.topics.map((topic) => [topic.id, topic]));
  const annotationsById = new Map(annotations.map((topic) => [topic.topicId, topic]));
  const stylesById = new Map(styles.topics.map((topic) => [topic.topicId, topic]));
  const assets = projection.assets.map((asset) => {
    register(asset.id, 1);
    return { ...asset, kind: 'image' as const };
  });
  for (const topic of syntax.topics) {
    register(topic.id, topic.line);
    const content = contentById.get(topic.id)!.content;
    const { topicId: _annotationTopic, links, ...annotation } = annotationsById.get(topic.id)!;
    const { topicId: _styleTopic, semanticRole, ...style } = stylesById.get(topic.id)!;
    for (const entry of [
      ...annotation.notes,
      ...annotation.labels,
      ...annotation.markers,
      ...links,
    ])
      register(entry.id, topic.line);
    const properties = topic.properties;
    const images = new Set<string>();
    imageIds(content, images);
    for (const note of annotation.notes) imageIds(note.blocks, images);
    const node: PmdNormalizedTopic = {
      id: topic.id,
      title: topic.title,
      kind: typeof properties.kind === 'string' ? properties.kind : 'attached',
      children: [],
      content,
      annotations: annotation,
      links,
      resources: { images: [...images], attachments: [], audio: [] },
      style,
      source: { file: sourcePath, startLine: topic.line },
      ...(semanticRole === undefined ? {} : { semanticRole }),
    };
    if (properties.layout !== undefined)
      node.layout = mapping(properties.layout, topic.line, 'layout');
    if (properties.extensions !== undefined)
      node.extensions = mapping(properties.extensions, topic.line, 'extensions');
    if (properties.structure !== undefined) {
      const structure = mapping(properties.structure, topic.line, 'structure');
      node.structure = {
        type: 'treeTable',
        rows: (structure.rows as Mapping[]).map((row) => row.cells as string[]),
      };
    }
    nodes.set(node.id, node);
    if (topic.parent !== null) {
      const siblings = childrenByParent.get(topic.parent) ?? [];
      positions.set(topic.id, { parent: topic.parent, index: siblings.length });
      siblings.push(node);
      childrenByParent.set(topic.parent, siblings);
    } else positions.set(topic.id, { parent: null, index: 0 });
  }
  for (const [id, children] of childrenByParent) nodes.get(id)!.children = children;
  const relationships: PmdRelationship[] = [];
  const boundaries: PmdGroup[] = [];
  const summaries: PmdGroup[] = [];
  for (const entity of syntax.globals) {
    const { id, title, style, extensions, source, target, topics } = entity.properties;
    register(id as string, entity.line);
    const common: GlobalBase = {
      id: id as string,
      sourcePosition: { file: sourcePath, startLine: entity.line },
    };
    if (title !== undefined) {
      if (title !== null && typeof title !== 'string')
        bad(entity.line, 'Global title must be text or null');
      common.label = title;
    }
    if (style !== undefined) {
      if (style !== null && typeof style !== 'string')
        bad(entity.line, 'Global style must be text or null');
      common.style = { ref: style };
    }
    if (extensions !== undefined)
      common.extensions = mapping(extensions, entity.line, 'Global extensions');
    if (entity.name === 'pmd-relationship') {
      relationships.push({
        ...common,
        sourceTopicId: source as string,
        targetTopicId: target as string,
      });
      continue;
    }
    const topicIds = topics as string[];
    const members = topicIds.map((id) => positions.get(id)!);
    const order = members.map((member) => member.index).sort((a, b) => a - b);
    const contiguous =
      members[0]!.parent !== null &&
      members.every((member) => member.parent === members[0]!.parent) &&
      order.every((index, i) => index === order[0]! + i);
    (entity.name === 'pmd-boundary' ? boundaries : summaries).push({
      ...common,
      topicIds,
      nativeRangeStatus: contiguous ? 'contiguous' : 'requiresReview',
    });
  }
  return {
    profile: 'pmd-normalized-draft',
    document: { id: documentId, title, source: sourcePath, declarations: syntax.metadata },
    sheet: { id: sheetId, title, root: nodes.get(root.id)!, relationships, boundaries, summaries },
    assets,
    inheritance: styles.inheritance,
    ...(styles.catalog ? { catalog: styles.catalog } : {}),
  };
}
