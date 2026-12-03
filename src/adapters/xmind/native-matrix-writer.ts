import { strToU8, zipSync } from 'fflate';
import { equalData } from '../../core/equality.js';
import type { JsonValue } from '../../../spec/ir-v1.types.js';
import { readNativeXMind } from './native-reader.js';
import type { NativeJsonObject, NativeReadOptions } from './native-reader.js';
import { parseNativeMatrixTransport } from './native-matrix.js';

const at = (value: unknown, path: readonly (string | number)[]): unknown => {
  for (const key of path) {
    if (!value || typeof value !== 'object' || !Object.hasOwn(value, key)) return undefined;
    value = (value as Record<string | number, unknown>)[key];
  }
  return value;
};
const record = (value: unknown): value is NativeJsonObject =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Restore a bound Matrix JSON transport, allowing only existing topic title edits. */
export function writeNativeMatrixTransport(
  source: Uint8Array,
  transportJson: string,
  options: NativeReadOptions = {},
): Uint8Array {
  const transport = parseNativeMatrixTransport(transportJson);
  const doc = readNativeXMind(source, options);
  if (
    doc.archiveSha256 !== transport.archiveSha256 ||
    !equalData(
      doc.entries.map((e) => ({ name: e.name, sha256: e.sha256, bytes: e.bytes })),
      transport.entries,
    )
  )
    throw new Error('MATRIX_WRITE_SOURCE: origen o inventario distinto.');
  if (doc.diagnostics.some((d) => ['XMIND_TOPIC_ID', 'XMIND_SHEET_ID'].includes(d.code)))
    throw new Error('MATRIX_WRITE_IDENTITY');
  const sheet = doc.sheets.find((s) => s.id === transport.sheetId);
  const root = sheet?.topics.find((t) => equalData(t.path, transport.rootPath));
  if (
    !sheet ||
    !root ||
    !root.id ||
    !['org.xmind.ui.spreadsheet', 'org.xmind.ui.spreadsheet.column'].includes(
      root.structureClass ?? '',
    )
  )
    throw new Error('MATRIX_WRITE_TARGET');
  if (
    !equalData(
      Object.fromEntries(Object.entries(sheet.raw).filter(([key]) => key !== 'rootTopic')),
      transport.sheetMetadata,
    )
  )
    throw new Error('MATRIX_WRITE_METADATA');
  const expected = structuredClone(root.raw);
  for (const topic of sheet.topics) {
    if (!root.path.every((part, i) => topic.path[i] === part)) continue;
    const relative = topic.path.slice(root.path.length);
    const previous = at(expected, relative);
    const edited = at(transport.rootTopic, relative);
    if (!record(previous) || !record(edited) || previous.id !== edited.id)
      throw new Error('MATRIX_WRITE_IDENTITY');
    if (previous.title !== edited.title) {
      if (typeof edited.title !== 'string') throw new Error('MATRIX_WRITE_TITLE');
      previous.title = edited.title;
    }
  }
  if (!equalData(expected, transport.rootTopic))
    throw new Error('MATRIX_WRITE_SCOPE: solo se permiten títulos de topics existentes.');
  const container = at(doc.content, root.path.slice(0, -1));
  const key = root.path.at(-1)!;
  if ((!record(container) && !Array.isArray(container)) || !Object.hasOwn(container, key))
    throw new Error('MATRIX_WRITE_TARGET');
  (container as Record<string | number, JsonValue>)[key] = expected;
  const entries = Object.create(null) as Record<string, Uint8Array>;
  for (const entry of doc.entries) entries[entry.name] = entry.readBytes();
  entries['content.json'] = strToU8(JSON.stringify(doc.content));
  const output = zipSync(entries);
  const checked = readNativeXMind(output, options);
  if (
    !equalData(checked.content, doc.content) ||
    checked.entries.length !== doc.entries.length ||
    doc.entries.some(
      (e) =>
        e.name !== 'content.json' &&
        !checked.entries.some((n) => n.name === e.name && n.sha256 === e.sha256),
    )
  )
    throw new Error('MATRIX_WRITE_LOSS');
  return output;
}
