import { strToU8, zipSync } from 'fflate';
import { readNativeXMind } from './native-reader.js';
import type { NativeJsonObject, NativeReadOptions, NativeTopicIndex } from './native-reader.js';

export interface NativeAppendTopic {
  id: string;
  title: string;
  notes?: string;
  labels?: readonly string[];
  structureClass?: 'org.xmind.ui.treetable.toptitle' | 'org.xmind.ui.treetable';
  style?: { id: string; properties: Readonly<Record<string, string>> };
  children?: readonly NativeAppendTopic[];
}

export interface NativeAppendRelationship {
  id: string;
  end1Id: string;
  end2Id: string;
  title?: string;
}

export interface NativeWriteOptions extends NativeReadOptions {
  relationships?: readonly NativeAppendRelationship[];
}

/** Experimental append-only writer. Never mutates the source archive or existing topics. */
export function appendNativeTopics(
  input: Uint8Array,
  target: { sheetId: string; parentId: string },
  topics: readonly NativeAppendTopic[],
  { relationships = [], ...options }: NativeWriteOptions = {},
): Uint8Array {
  const doc = readNativeXMind(input, options);
  if (doc.diagnostics.some((d) => ['XMIND_SHEET_ID', 'XMIND_TOPIC_ID'].includes(d.code)))
    throw new Error('Identidades nativas ausentes o ambiguas.');
  const sheet = doc.sheets.find((s) => s.id === target.sheetId);
  const parentIndex = sheet?.topics.findIndex((t) => t.id === target.parentId) ?? -1;
  const parent = sheet?.topics[parentIndex];
  if (!sheet || !parent) throw new Error('Destino nativo no encontrado.');
  for (let cursor: number | null = parentIndex; cursor !== null;) {
    const ancestor: NativeTopicIndex = sheet.topics[cursor]!;
    if (ancestor.structureClass?.startsWith('org.xmind.ui.spreadsheet'))
      throw new Error('La edición de Matrix requiere un escritor específico.');
    cursor = ancestor.parentIndex;
  }
  if (parent.raw.boundaries || parent.raw.summaries)
    throw new Error('Destino con agrupaciones: edición no admitida.');
  const occupied = new Set(doc.sheets.flatMap((s) => [s.id, ...s.topics.map((t) => t.id)]));
  const reserveExisting = (value: unknown) => {
    const stack = [value];
    while (stack.length) {
      const current = stack.pop();
      if (!current || typeof current !== 'object') continue;
      const fields = Object.entries(current);
      for (const [key, field] of fields) {
        if (key === 'id' && typeof field === 'string') occupied.add(field);
        else if (field && typeof field === 'object') stack.push(field);
      }
    }
  };
  reserveExisting(doc.content);
  const topicIds = new Set(sheet.topics.map((t) => t.id));
  const reserve = (id: string) => {
    if (typeof id !== 'string' || !id.trim() || occupied.has(id))
      throw new Error('Identidad nueva inválida o repetida.');
    occupied.add(id);
  };
  const make = (topic: NativeAppendTopic, depth: number): NativeJsonObject => {
    if (depth > (options.maxDepth ?? 100)) throw new Error('Profundidad excedida.');
    reserve(topic.id);
    if (typeof topic.title !== 'string') throw new Error('Título inválido.');
    topicIds.add(topic.id);
    const result: NativeJsonObject = {
      id: topic.id,
      class: 'topic',
      title: topic.title,
      titleUnedited: false,
    };
    if (topic.structureClass) {
      if (
        !['org.xmind.ui.treetable.toptitle', 'org.xmind.ui.treetable'].includes(
          topic.structureClass,
        )
      )
        throw new Error('Estructura nueva no admitida.');
      result.structureClass = topic.structureClass;
    }
    if (topic.notes !== undefined) {
      if (typeof topic.notes !== 'string') throw new Error('Nota inválida.');
      result.notes = {
        plain: { content: topic.notes },
        html: { content: { paragraphs: [{ spans: [{ text: topic.notes }] }] } },
        ops: { ops: [{ insert: topic.notes }] },
      };
    }
    if (topic.labels) {
      if (!topic.labels.every((label) => typeof label === 'string'))
        throw new Error('Etiqueta inválida.');
      result.labels = [...topic.labels];
    }
    if (topic.style) {
      reserve(topic.style.id);
      if (!Object.values(topic.style.properties).every((value) => typeof value === 'string'))
        throw new Error('Propiedad de estilo inválida.');
      result.style = { id: topic.style.id, properties: { ...topic.style.properties } };
    }
    if (topic.children?.length)
      result.children = { attached: topic.children.map((child) => make(child, depth + 1)) };
    return result;
  };
  if (!topics.length && !relationships.length) return doc.originalBytes();
  const additions = topics.map((topic) => make(topic, 1));
  if (relationships.length) {
    const existing = sheet.raw.relationships ?? [];
    if (!Array.isArray(existing)) throw new Error('Colección de relaciones inválida.');
    const added = relationships.map((relation) => {
      reserve(relation.id);
      if (!topicIds.has(relation.end1Id) || !topicIds.has(relation.end2Id))
        throw new Error('Extremo de relación no encontrado en la hoja.');
      if (relation.title !== undefined && typeof relation.title !== 'string')
        throw new Error('Título de relación inválido.');
      return {
        id: relation.id,
        end1Id: relation.end1Id,
        end2Id: relation.end2Id,
        ...(relation.title !== undefined ? { title: relation.title } : {}),
      };
    });
    sheet.raw.relationships = [...existing, ...added];
  }
  const children = parent.raw.children ?? {};
  if (typeof children !== 'object' || children === null || Array.isArray(children))
    throw new Error('Colección de hijos nativa inválida.');
  const attached = children.attached ?? [];
  if (!Array.isArray(attached)) throw new Error('Colección attached inválida.');
  if (additions.length)
    parent.raw.children = { ...children, attached: [...attached, ...additions] };
  const entries = Object.create(null) as Record<string, Uint8Array>;
  for (const entry of doc.entries) entries[entry.name] = entry.readBytes();
  entries['content.json'] = strToU8(JSON.stringify(doc.content));
  const output = zipSync(entries);
  // Verify the output with the same bounded reader before returning it.
  const reread = readNativeXMind(output, options);
  for (const entry of doc.entries) {
    if (
      entry.name !== 'content.json' &&
      !reread.entries.some((e) => e.name === entry.name && e.sha256 === entry.sha256)
    )
      throw new Error('Pérdida de una entrada nativa.');
  }
  return output;
}
