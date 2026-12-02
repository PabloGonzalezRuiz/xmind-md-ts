import { readNativeXMind } from './native-reader.js';
import type { NativeReadOptions, NativeEntry, NativeReadDiagnostic } from './native-reader.js';

/** Immutable native JSON; the original archive remains the source of truth. */
export type NativeValue = null | boolean | number | string | readonly NativeValue[] | NativeObject;
export interface NativeObject {
  readonly [key: string]: NativeValue;
}
export type NativeFieldKind =
  | 'identity'
  | 'topology'
  | 'style'
  | 'theme'
  | 'annotation'
  | 'relation'
  | 'resource'
  | 'extension'
  | 'opaque';
export interface NativeField {
  readonly key: string;
  readonly kind: NativeFieldKind;
  readonly value: NativeValue;
}
export interface NativeEntity {
  readonly key: string;
  readonly path: readonly (string | number)[];
  readonly id: string | null;
  readonly title: string | null;
  readonly fields: readonly NativeField[];
  readonly raw: NativeObject;
}
export interface NativeModelTopic extends NativeEntity {
  readonly parentKey: string | null;
  readonly collection: string | null;
  readonly structureClass: string | null;
}
export interface NativeReference {
  readonly ownerKey: string;
  readonly field: string;
  readonly value: string;
  readonly targetKey: string | null;
  readonly status: 'resolved' | 'missing' | 'ambiguous';
}
export interface NativeResourceReference {
  readonly ownerKey: string;
  readonly field: string;
  readonly uri: string;
  readonly entryName: string | null;
  readonly status: 'embedded' | 'missing' | 'external-or-opaque';
}
export interface NativeModelSheet extends NativeEntity {
  readonly topics: readonly NativeModelTopic[];
  readonly references: readonly NativeReference[];
}
export interface NativeEnvelope {
  readonly profile: 'xmind-native-envelope-draft-1';
  readonly archiveSha256: string;
  readonly entries: readonly NativeEntry[];
  readonly content: readonly NativeValue[];
  readonly metadata: NativeObject | null;
  readonly manifest: NativeObject | null;
  readonly sheets: readonly NativeModelSheet[];
  readonly resources: readonly NativeResourceReference[];
  readonly coverage: {
    readonly classified: number;
    readonly opaque: number;
    readonly total: number;
  };
  readonly diagnostics: readonly NativeReadDiagnostic[];
  originalBytes(): Uint8Array;
}

const sheetFields: Readonly<Record<string, NativeFieldKind>> = Object.freeze({
  id: 'identity',
  revisionId: 'identity',
  class: 'identity',
  title: 'identity',
  rootTopic: 'topology',
  arrangeableLayerOrder: 'topology',
  zones: 'topology',
  theme: 'theme',
  floatingTopicAutoColor: 'theme',
  relationshipAutoColor: 'theme',
  topicOverlapping: 'topology',
  customMarkerGroups: 'resource',
  relationships: 'relation',
  extensions: 'extension',
});
const topicFields: Readonly<Record<string, NativeFieldKind>> = Object.freeze({
  id: 'identity',
  title: 'identity',
  class: 'identity',
  titleUnedited: 'identity',
  structureClass: 'topology',
  children: 'topology',
  position: 'topology',
  style: 'style',
  labels: 'annotation',
  markers: 'annotation',
  notes: 'annotation',
  task: 'annotation',
  image: 'resource',
  href: 'resource',
  attachments: 'resource',
  summaries: 'relation',
  boundaries: 'relation',
  extensions: 'extension',
});
const isObject = (value: NativeValue | undefined): value is NativeObject =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const objects = (value: NativeValue | undefined): [number, NativeObject][] =>
  Array.isArray(value)
    ? value.flatMap((item, index) =>
        isObject(item) ? [[index, item] as [number, NativeObject]] : [],
      )
    : [];

/** Freeze the freshly parsed graph iteratively, without reserializing or interpreting values. */
function freezeGraph<T>(value: T): T {
  const pending: unknown[] = [value];
  const visited = new WeakSet<object>();
  while (pending.length) {
    const item = pending.pop();
    if (!item || typeof item !== 'object' || visited.has(item)) continue;
    visited.add(item);
    for (const child of Object.values(item))
      if (child && typeof child === 'object') pending.push(child);
    Object.freeze(item);
  }
  return value;
}

/** Read-only snapshot for future editing plans. Native IDs are never repaired or invented. */
export function readNativeEnvelope(
  bytes: Uint8Array,
  options: NativeReadOptions = {},
): NativeEnvelope {
  const doc = readNativeXMind(bytes, options);
  let classified = 0;
  let opaque = 0;
  const diagnostics = [...doc.diagnostics];
  const resources: NativeResourceReference[] = [];
  const entryNames = new Set(doc.entries.map((entry) => entry.name));
  const entity = (
    key: string,
    path: readonly (string | number)[],
    id: string | null,
    title: string | null,
    raw: NativeObject,
    catalog: Readonly<Record<string, NativeFieldKind>>,
  ): NativeEntity => {
    const fields = Object.entries(raw).map(([field, value]): NativeField => {
      const kind = Object.hasOwn(catalog, field) ? catalog[field]! : 'opaque';
      if (kind === 'opaque') opaque++;
      else classified++;
      return { key: field, kind, value };
    });
    return { key, path, id, title, raw, fields };
  };
  const resource = (ownerKey: string, field: string, value: NativeValue | undefined) => {
    if (typeof value !== 'string') return;
    let entryName: string | null = null;
    if (value.startsWith('xap:resources/') || value.startsWith('xap:attachments/'))
      entryName = value.slice(4);
    else if (value.startsWith('resources/') || value.startsWith('attachments/')) entryName = value;
    const status =
      entryName === null
        ? 'external-or-opaque'
        : entryNames.has(entryName)
          ? 'embedded'
          : 'missing';
    resources.push({ ownerKey, field, uri: value, entryName, status });
    if (status === 'missing')
      diagnostics.push({
        code: 'XMIND_RESOURCE_MISSING',
        message: `Recurso nativo no encontrado: ${value}`,
        entry: entryName!,
      });
  };
  const sheets = doc.sheets.map((sheet, sheetIndex): NativeModelSheet => {
    const key = `sheet:${sheetIndex}`;
    const topics = sheet.topics.map((topic, index): NativeModelTopic => ({
      ...entity(`${key}:topic:${index}`, topic.path, topic.id, topic.title, topic.raw, topicFields),
      parentKey: topic.parentIndex === null ? null : `${key}:topic:${topic.parentIndex}`,
      collection: topic.collection,
      structureClass: topic.structureClass,
    }));
    const byId = new Map<string, string[]>();
    for (const topic of topics)
      if (topic.id !== null) {
        const matches = byId.get(topic.id) ?? [];
        matches.push(topic.key);
        byId.set(topic.id, matches);
      }
    const references: NativeReference[] = [];
    const reference = (ownerKey: string, field: string, value: NativeValue | undefined) => {
      if (typeof value !== 'string') return;
      const matches = byId.get(value) ?? [];
      const status = matches.length === 1 ? 'resolved' : matches.length ? 'ambiguous' : 'missing';
      references.push({
        ownerKey,
        field,
        value,
        targetKey: status === 'resolved' ? matches[0]! : null,
        status,
      });
      if (status !== 'resolved')
        diagnostics.push({
          code: status === 'missing' ? 'XMIND_REFERENCE_MISSING' : 'XMIND_REFERENCE_AMBIGUOUS',
          message: `Referencia nativa ${field}: ${value}`,
        });
    };
    for (const [index, relation] of objects(sheet.raw.relationships)) {
      reference(key, `relationships[${index}].end1Id`, relation.end1Id);
      reference(key, `relationships[${index}].end2Id`, relation.end2Id);
    }
    for (const topic of topics) {
      if (isObject(topic.raw.image)) resource(topic.key, 'image.src', topic.raw.image.src);
      resource(topic.key, 'href', topic.raw.href);
      for (const [i, summary] of objects(topic.raw.summaries))
        reference(topic.key, `summaries[${i}].topicId`, summary.topicId);
    }
    for (const [group, markerGroup] of objects(sheet.raw.customMarkerGroups)) {
      for (const [i, marker] of objects(markerGroup.markers))
        resource(key, `customMarkerGroups[${group}].markers[${i}].resource`, marker.resource);
    }
    return {
      ...entity(key, [sheetIndex], sheet.id, sheet.title, sheet.raw, sheetFields),
      topics,
      references,
    };
  });
  return freezeGraph({
    profile: 'xmind-native-envelope-draft-1' as const,
    archiveSha256: doc.archiveSha256,
    entries: doc.entries,
    content: doc.content,
    metadata: doc.metadata,
    manifest: doc.manifest,
    sheets,
    resources,
    coverage: { classified, opaque, total: classified + opaque },
    diagnostics,
    originalBytes: doc.originalBytes,
  });
}
