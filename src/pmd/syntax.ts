import { createHash } from 'node:crypto';
import { isAlias, isMap, isScalar, parseDocument, visit } from 'yaml';

import type { JsonValue } from '../../spec/ir-v1.types.js';

type Mapping = Record<string, JsonValue>;

export class PmdSyntaxError extends Error {
  constructor(
    public readonly code: string,
    public readonly line: number,
    message: string,
  ) {
    super(message);
    this.name = 'PmdSyntaxError';
  }
}

export interface PmdTopicSyntax {
  id: string;
  title: string;
  level: number;
  line: number;
  parent: string | null;
  properties: Mapping;
  content: string[];
  contentLines: number[];
  notes: { line: number; text: string }[];
}

export interface PmdSyntax {
  metadata: Mapping;
  topics: PmdTopicSyntax[];
  globals: { name: string; line: number; properties: Mapping }[];
}

const frontKeys = [
  'pmd_version',
  'title',
  'id',
  'author',
  'description',
  'catalog',
  'inheritance',
  'metadata',
  'extensions',
];
const topicKeys = [
  'id',
  'parent',
  'kind',
  'role',
  'style_ref',
  'style_overrides',
  'structure',
  'labels',
  'markers',
  'task',
  'layout',
  'links',
  'extensions',
];

function fail(code: string, line: number, message: string): never {
  throw new PmdSyntaxError(code, line, message);
}

function mapping(value: unknown, line: number): Mapping {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    fail('PMD_MAPPING', line, 'Expected a mapping');
  }
  return value as Mapping;
}

function keys(value: Mapping, allowed: string[], line: number): void {
  for (const key of Object.keys(value)) {
    if (!allowed.includes(key)) fail('PMD_UNKNOWN_KEY', line, key);
  }
}

function yaml(source: string, line: number): Mapping {
  const doc = parseDocument(source, { uniqueKeys: true, strict: true });
  if (doc.errors.length || doc.warnings.length) {
    fail('PMD_YAML', line, 'Invalid YAML');
  }
  visit(doc, {
    Alias() {
      fail('PMD_YAML_ALIAS', line, 'Aliases are not permitted');
    },
    Node(_, node) {
      if (isAlias(node)) fail('PMD_YAML_ALIAS', line, 'Aliases are not permitted');
      if (node.tag) fail('PMD_YAML_TAG', line, 'Explicit tags are not permitted');
      if (isScalar(node)) {
        if (typeof node.value === 'number' && !Number.isFinite(node.value)) {
          fail('PMD_YAML_NUMBER', line, 'Non-finite number');
        }
        if (node.type === 'PLAIN' && /^\d{4}-\d{2}-\d{2}(?:$|[Tt \t])/.test(node.source ?? '')) {
          fail('PMD_YAML_DATE', line, 'Quote ISO dates');
        }
      }
      if (isMap(node)) {
        for (const pair of node.items) {
          if (!isScalar(pair.key) || typeof pair.key.value !== 'string') {
            fail('PMD_YAML_KEY', line, 'Mapping keys must be strings');
          }
          if (['__proto__', 'constructor', 'prototype'].includes(pair.key.value)) {
            fail('PMD_YAML_KEY', line, 'Reserved mapping key');
          }
        }
      }
    },
  });
  return mapping(doc.toJS({ maxAliasCount: 0 }) ?? {}, line);
}

function identifier(value: unknown, line: number): string {
  if (typeof value !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9._:-]*$/.test(value)) {
    fail('PMD_ID', line, 'Invalid identifier');
  }
  return value;
}

function containsInherited(value: JsonValue): boolean {
  if (value === 'inherited') return true;
  if (value && typeof value === 'object') {
    return Object.values(value).some(containsInherited);
  }
  return false;
}

export function parsePmdSyntax(source: string, sourcePath = '<memory>'): PmdSyntax {
  const lines = source.split(/\r?\n/);
  if (lines[0]?.trim() !== '---') fail('PMD_FRONTMATTER', 1, 'Front matter required');
  const end = lines.findIndex((line, i) => i > 0 && /^(---|\.\.\.)$/.test(line.trim()));
  if (end < 0) fail('PMD_FRONTMATTER', 1, 'Unclosed front matter');
  const metadata = yaml(lines.slice(1, end).join('\n'), 2);
  keys(metadata, frontKeys, 2);
  if (metadata.pmd_version !== '1.0.0') fail('PMD_VERSION', 2, 'Unsupported PMD version');
  if (metadata.id !== undefined) identifier(metadata.id, 2);
  for (const field of ['title', 'author', 'description']) {
    if (metadata[field] !== undefined && typeof metadata[field] !== 'string') {
      fail('PMD_FIELD', 2, field);
    }
  }
  for (const field of ['metadata', 'extensions']) {
    if (metadata[field] !== undefined) mapping(metadata[field], 2);
  }
  if (metadata.extensions !== undefined && Object.hasOwn(mapping(metadata.extensions, 2), 'pmd')) {
    fail('PMD_EXTENSION_RESERVED', 2, 'extensions.pmd is reserved');
  }
  if (metadata.catalog !== undefined) {
    const catalog = mapping(metadata.catalog, 2);
    keys(catalog, ['id', 'version'], 2);
    if (
      !catalog.id ||
      !catalog.version ||
      typeof catalog.id !== 'string' ||
      typeof catalog.version !== 'string'
    ) {
      fail('PMD_CATALOG', 2, 'Catalog identity and version required');
    }
  }
  if (metadata.inheritance !== undefined) {
    const inheritance = mapping(metadata.inheritance, 2);
    keys(inheritance, ['mode'], 2);
    if (
      inheritance.mode !== undefined &&
      inheritance.mode !== 'catalog' &&
      inheritance.mode !== 'none'
    ) {
      fail('PMD_INHERITANCE', 2, 'Unknown inheritance mode');
    }
  }
  const topics: PmdTopicSyntax[] = [];
  const globals: PmdSyntax['globals'] = [];
  const stack: { topic: PmdTopicSyntax; route: string[] }[] = [];
  const ids = new Set<string>();
  const counts = new Map<string, number>();
  let pending: Mapping | undefined;
  let fence: { char: string; length: number } | undefined;
  let current: PmdTopicSyntax | undefined;
  const path = (['<string>', '<memory>'].includes(sourcePath) ? '<memory>' : sourcePath)
    .replaceAll('\\', '/')
    .normalize('NFC');
  for (let i = end + 1; i < lines.length; i++) {
    const raw = lines[i]!;
    const line = i + 1;
    const trimmed = raw.trim();
    const marker = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(raw);
    if (fence) {
      current!.content.push(raw);
      current!.contentLines.push(line);
      if (
        marker &&
        marker[1]![0] === fence.char &&
        marker[1]!.length >= fence.length &&
        !marker[2]!.trim()
      ) {
        fence = undefined;
      }
      continue;
    }
    const heading = /^(#{1,6})[ \t]+(.+?)\s*#*\s*$/.exec(raw);
    if (heading) {
      const level = heading[1]!.length;
      const title = heading[2]!.trim();
      if (!title || (!topics.length && level !== 1) || (topics.length && level === 1)) {
        fail('PMD_ROOT', line, 'A single H1 root is required');
      }
      const properties = pending ?? {};
      pending = undefined;
      while (stack.length && stack.at(-1)!.topic.level >= level) stack.pop();
      const inferred = stack.at(-1);
      const route = [...(inferred?.route ?? []), title.normalize('NFC')];
      const countKey = JSON.stringify([inferred?.topic.id ?? null, title.normalize('NFC')]);
      const ordinal = (counts.get(countKey) ?? 0) + 1;
      counts.set(countKey, ordinal);
      const id =
        properties.id === undefined
          ? 'auto-' +
            createHash('sha256')
              .update([path, ...route, String(ordinal)].join('\0'))
              .digest('hex')
              .slice(0, 16)
          : identifier(properties.id, line);
      if (ids.has(id)) fail('PMD_DUPLICATE_ID', line, id);
      ids.add(id);
      const parent =
        properties.parent === undefined
          ? (inferred?.topic.id ?? null)
          : identifier(properties.parent, line);
      if (level === 1 && parent !== null) fail('PMD_PARENT', line, 'Root cannot have a parent');
      const kind = properties.kind ?? 'attached';
      if (
        typeof kind !== 'string' ||
        !['attached', 'detached', 'callout', 'summary'].includes(kind) ||
        (level === 1 && kind !== 'attached')
      ) {
        fail('PMD_KIND', line, 'Invalid topic kind');
      }
      for (const field of ['role', 'style_ref']) {
        if (
          properties[field] !== undefined &&
          (typeof properties[field] !== 'string' || !properties[field] || !metadata.catalog)
        ) {
          fail('PMD_CATALOG_REFERENCE', line, field);
        }
      }
      if (properties.style_overrides !== undefined) {
        const overrides = mapping(properties.style_overrides, line);
        keys(overrides, ['topic'], line);
        if (overrides.topic !== undefined) mapping(overrides.topic, line);
        if (containsInherited(overrides)) fail('PMD_INHERITED', line, 'Invalid inherited literal');
      }
      current = {
        id,
        title,
        level,
        line,
        parent,
        properties,
        content: [],
        contentLines: [],
        notes: [],
      };
      topics.push(current);
      stack.push({ topic: current, route });
      continue;
    }
    if (!trimmed) {
      if (current && !pending) {
        current.content.push(raw);
        current.contentLines.push(line);
      }
      continue;
    }
    const directive = /^:::([a-z][a-z0-9-]*)$/.exec(trimmed);
    if (pending) fail('PMD_PENDING', line, 'Topic directive must precede heading');
    if (directive) {
      const name = directive[1]!;
      if (!['pmd', 'pmd-note', 'pmd-relationship', 'pmd-boundary', 'pmd-summary'].includes(name)) {
        fail('PMD_DIRECTIVE', line, name);
      }
      const close = lines.findIndex((value, j) => j > i && value.trim() === ':::');
      if (close < 0) fail('PMD_DIRECTIVE_CLOSE', line, name);
      const body = lines.slice(i + 1, close).join('\n');
      if (name === 'pmd-note') {
        if (!current) fail('PMD_NOTE_ROOT', line, 'Note requires topic');
        current.notes.push({ line, text: body });
      } else {
        const properties = yaml(body, line + 1);
        if (name === 'pmd') {
          keys(properties, topicKeys, line);
          pending = properties;
        } else {
          const allowed =
            name === 'pmd-relationship'
              ? ['id', 'source', 'target', 'title', 'style', 'extensions']
              : ['id', 'topics', 'title', 'style', 'extensions'];
          keys(properties, allowed, line);
          globals.push({ name, line, properties });
        }
      }
      i = close;
      continue;
    }
    if (!current) fail('PMD_CONTENT_ROOT', line, 'Content before root');
    if (trimmed.startsWith(':::') || /^@(conjunto|estilo)\(/.test(trimmed)) {
      fail('PMD_DIRECTIVE', line, 'Unsupported directive');
    }
    if (marker) fence = { char: marker[1]![0]!, length: marker[1]!.length };
    current.content.push(raw);
    current.contentLines.push(line);
  }
  if (fence) fail('PMD_FENCE', lines.length, 'Unclosed code fence');
  if (pending) fail('PMD_PENDING', lines.length, 'Missing heading');
  if (!topics.length) fail('PMD_ROOT', 1, 'Missing root');
  const byId = new Map(topics.map((topic) => [topic.id, topic]));
  for (const topic of topics) {
    if (
      topic.properties.parent !== undefined &&
      byId.get(topic.parent!)?.properties.id !== topic.parent
    ) {
      fail('PMD_PARENT', topic.line, 'Explicit parent must reference an explicit topic ID');
    }
    const seen = new Set([topic.id]);
    let parent = topic.parent;
    while (parent !== null) {
      const ancestor = byId.get(parent);
      if (!ancestor || seen.has(parent)) fail('PMD_PARENT', topic.line, 'Missing parent or cycle');
      seen.add(parent);
      parent = ancestor.parent;
    }
    if (topic.properties.structure !== undefined) {
      const structure = mapping(topic.properties.structure, topic.line);
      keys(structure, ['type', 'rows'], topic.line);
      if (
        structure.type !== 'tree_table' ||
        !Array.isArray(structure.rows) ||
        !structure.rows.length
      ) {
        fail('PMD_STRUCTURE', topic.line, 'Invalid tree table');
      }
      const cells = new Set<string>();
      for (const row of structure.rows) {
        const r = mapping(row, topic.line);
        keys(r, ['cells'], topic.line);
        if (!Array.isArray(r.cells) || !r.cells.length)
          fail('PMD_STRUCTURE', topic.line, 'Empty row');
        for (const cell of r.cells) {
          const id = identifier(cell, topic.line);
          if (
            cells.has(id) ||
            byId.get(id)?.parent !== topic.id ||
            byId.get(id)?.properties.id !== id
          ) {
            fail('PMD_STRUCTURE', topic.line, 'Invalid cell reference');
          }
          cells.add(id);
        }
      }
      if (topics.filter((t) => t.parent === topic.id).length !== cells.size) {
        fail('PMD_STRUCTURE', topic.line, 'Missing cell');
      }
    }
  }
  for (const entity of globals) {
    const id = identifier(entity.properties.id, entity.line);
    if (ids.has(id)) fail('PMD_DUPLICATE_ID', entity.line, id);
    ids.add(id);
    const refs =
      entity.name === 'pmd-relationship'
        ? [entity.properties.source, entity.properties.target]
        : entity.properties.topics;
    if (!Array.isArray(refs) || !refs.length || new Set(refs).size !== refs.length) {
      fail('PMD_REFERENCE', entity.line, 'Invalid references');
    }
    for (const ref of refs) {
      const target = identifier(ref, entity.line);
      if (byId.get(target)?.properties.id !== target) fail('PMD_REFERENCE', entity.line, target);
    }
  }
  return { metadata, topics, globals };
}
