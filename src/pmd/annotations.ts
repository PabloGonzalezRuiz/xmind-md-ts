import { createHash } from 'node:crypto';

import type { JsonValue } from '../../spec/ir-v1.types.js';
import type { PmdBlock, PmdContentProjection } from './content.js';
import { PmdSyntaxError, type PmdSyntax } from './syntax.js';

type Mapping = Record<string, JsonValue>;
type Scalar = string | number | boolean;

export interface PmdTask {
  status?: string | null;
  progress?: number | null;
  assignee?: string | null;
  startDate?: string | null;
  dueDate?: string | null;
}

export interface PmdTopicLink {
  id: string;
  kind: 'web' | 'topic' | 'file' | 'internal';
  target: string;
  title?: string | null;
}

export interface PmdTopicAnnotations {
  topicId: string;
  notes: { id: string; blocks: PmdBlock[] }[];
  labels: { id: string; text: string }[];
  markers: { id: string; group: string; value: Scalar }[];
  task?: PmdTask;
  links: PmdTopicLink[];
}

function bad(line: number, message: string): never {
  throw new PmdSyntaxError('PMD_ANNOTATION', line, message);
}

function object(value: JsonValue | undefined, line: number, field: string): Mapping {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    bad(line, `${field} must be a mapping`);
  return value;
}

function array(value: JsonValue | undefined, line: number, field: string): JsonValue[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) bad(line, `${field} must be a list`);
  return value;
}

function validId(value: JsonValue | undefined, line: number): string {
  if (typeof value !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9._:-]*$/.test(value))
    bad(line, 'Invalid annotation identifier');
  return value;
}

function allowedKeys(value: Mapping, allowed: string[], line: number, field: string): void {
  for (const key of Object.keys(value))
    if (!allowed.includes(key)) bad(line, `${field}.${key} is not supported`);
}

function date(value: JsonValue, line: number, field: string): string | null {
  if (value === null) return null;
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000-'))
    bad(line, `${field} must be an ISO date`);
  const parsed = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value)
    bad(line, `${field} is not a calendar date`);
  return value;
}

function task(value: JsonValue, line: number): PmdTask {
  const raw = object(value, line, 'task');
  allowedKeys(raw, ['status', 'progress', 'assignee', 'start_date', 'due_date'], line, 'task');
  const result: PmdTask = {};
  for (const key of ['status', 'assignee'] as const) {
    const item = raw[key];
    if (item === undefined) continue;
    if (item !== null && typeof item !== 'string') bad(line, `task.${key} must be text or null`);
    result[key] = item;
  }
  if (raw.progress !== undefined) {
    if (
      raw.progress !== null &&
      (typeof raw.progress !== 'number' ||
        !Number.isInteger(raw.progress) ||
        raw.progress < 0 ||
        raw.progress > 100)
    )
      bad(line, 'task.progress must be an integer from 0 to 100 or null');
    result.progress = raw.progress;
  }
  if (raw.start_date !== undefined)
    result.startDate = date(raw.start_date, line, 'task.start_date');
  if (raw.due_date !== undefined) result.dueDate = date(raw.due_date, line, 'task.due_date');
  return result;
}

function generatedId(kind: string, topic: string, index: number, payload: JsonValue): string {
  return `${kind}-${createHash('sha256')
    .update(JSON.stringify([topic, index, payload]))
    .digest('hex')
    .slice(0, 24)}`;
}

/** Normalize declarations without changing the historical parser or assigning a stable IR version. */
export function projectPmdAnnotations(
  syntax: PmdSyntax,
  projection: PmdContentProjection,
): PmdTopicAnnotations[] {
  const targets = new Set(syntax.topics.map((topic) => topic.id));
  const used = new Set<string>();
  const register = (id: string, line: number): string => {
    if (used.has(id)) throw new PmdSyntaxError('PMD_DUPLICATE_ID', line, id);
    used.add(id);
    return id;
  };
  if (typeof syntax.metadata.id === 'string') register(syntax.metadata.id, 2);
  for (const topic of syntax.topics) register(topic.id, topic.line);
  for (const entity of syntax.globals)
    register(validId(entity.properties.id, entity.line), entity.line);
  for (const asset of projection.assets) register(asset.id, 1);
  const content = new Map(projection.topics.map((topic) => [topic.id, topic]));
  return syntax.topics.map((topic): PmdTopicAnnotations => {
    const p = topic.properties;
    const line = topic.line;
    const notes = content.get(topic.id)?.notes ?? [];
    const labels = array(p.labels, line, 'labels').map((text, index) => {
      if (typeof text !== 'string') bad(line, 'labels must contain text');
      return { id: register(generatedId('label', topic.id, index, text), line), text };
    });
    const markers = array(p.markers, line, 'markers').map((item, index) => {
      const marker = object(item, line, 'marker');
      allowedKeys(marker, ['id', 'group', 'value'], line, 'marker');
      if (typeof marker.group !== 'string' || !marker.group)
        bad(line, 'marker.group must be nonempty text');
      if (
        typeof marker.value !== 'string' &&
        typeof marker.value !== 'number' &&
        typeof marker.value !== 'boolean'
      )
        bad(line, 'marker.value must be scalar');
      const id =
        marker.id === undefined
          ? generatedId('marker', topic.id, index, [marker.group, marker.value])
          : validId(marker.id, line);
      return { id: register(id, line), group: marker.group, value: marker.value };
    });
    const links = array(p.links, line, 'links').map((item, index): PmdTopicLink => {
      const link = object(item, line, 'link');
      allowedKeys(link, ['id', 'kind', 'target', 'title'], line, 'link');
      const kind = link.kind;
      if (kind !== 'web' && kind !== 'topic' && kind !== 'file' && kind !== 'internal')
        bad(line, 'Invalid link.kind');
      if (typeof link.target !== 'string' || !link.target)
        bad(line, 'link.target must be nonempty text');
      if (kind === 'topic' && !targets.has(link.target))
        throw new PmdSyntaxError('PMD_CONTENT_REFERENCE', line, `Unknown topic: ${link.target}`);
      if (link.title !== undefined && link.title !== null && typeof link.title !== 'string')
        bad(line, 'link.title must be text or null');
      const id =
        link.id === undefined
          ? generatedId('link', topic.id, index, [kind, link.target])
          : validId(link.id, line);
      return {
        id: register(id, line),
        kind,
        target: link.target,
        ...(link.title === undefined ? {} : { title: link.title }),
      };
    });
    return {
      topicId: topic.id,
      notes: notes.map((note, index) => ({
        id: register(generatedId('note', topic.id, index, topic.notes[index]!.text), note.line),
        blocks: note.blocks,
      })),
      labels,
      markers,
      links,
      ...(p.task === undefined ? {} : { task: task(p.task, line) }),
    };
  });
}
