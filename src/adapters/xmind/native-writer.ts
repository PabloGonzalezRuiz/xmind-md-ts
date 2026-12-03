import { strToU8, zipSync } from 'fflate';
import { readNativeXMind } from './native-reader.js';
import type { NativeJsonObject, NativeReadOptions, NativeTopicIndex } from './native-reader.js';

export interface NativeAppendTopic {
  id: string;
  title: string;
  children?: readonly NativeAppendTopic[];
}

/** Experimental append-only writer. Never mutates the source archive or existing topics. */
export function appendNativeTopics(
  input: Uint8Array,
  target: { sheetId: string; parentId: string },
  topics: readonly NativeAppendTopic[],
  options: NativeReadOptions = {},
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
  const make = (topic: NativeAppendTopic, depth: number): NativeJsonObject => {
    if (depth > (options.maxDepth ?? 100)) throw new Error('Profundidad excedida.');
    if (!topic.id || occupied.has(topic.id))
      throw new Error('Identidad nueva inválida o repetida.');
    if (typeof topic.title !== 'string') throw new Error('Título inválido.');
    occupied.add(topic.id);
    const result: NativeJsonObject = { id: topic.id, class: 'topic', title: topic.title };
    if (topic.children?.length)
      result.children = { attached: topic.children.map((child) => make(child, depth + 1)) };
    return result;
  };
  if (!topics.length) return doc.originalBytes();
  const additions = topics.map((topic) => make(topic, 1));
  const children = parent.raw.children ?? {};
  if (typeof children !== 'object' || children === null || Array.isArray(children))
    throw new Error('Colección de hijos nativa inválida.');
  const attached = children.attached ?? [];
  if (!Array.isArray(attached)) throw new Error('Colección attached inválida.');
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
