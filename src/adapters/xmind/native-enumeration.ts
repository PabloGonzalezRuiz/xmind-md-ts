import { strToU8, zipSync } from 'fflate';
import type { Zippable } from 'fflate';
import { readNativeXMind } from './native-reader.js';
import type { NativeJsonObject, NativeReadOptions, NativeSheet } from './native-reader.js';
import { nativeDescriptiveMarkerIds } from './native-descriptive.js';

export const ORIGINAL_ENUMERATION_MARKER_SHA256 =
  '3d5fc304e406fec5674e3201b318c98317d95a454153170991e43d8156299bf6';
const legacyMarkerSha256 = 'a2a6b5d10310c22dd90368b3e290a330e1a46846a5d2c0578093368e20536431';
const markerResource = `resources/${ORIGINAL_ENUMERATION_MARKER_SHA256}.png`;
const markerBase64 =
  'iVBORw0KGgoAAAANSUhEUgAAAGQAAABkCAYAAABw4pVUAAAA20lEQVR4nO3awQ6CMBBF0dH/ZsWH68rEkGiClvCGnrOVRe3tsGioAgAAAAAAAAAAAAAAAAAAiHY7ewH/WJbl8em3dV1b/reWi/4WYqtbmPvZC9hrT4xfnj9bm9MzYmM7TEu7Cbm6FkFGvXY6vL7ig4zexPQo8UFmEx3kqNOcPCXRQWYkSBhBwggSRpAwgoSJDnLU3VPynVZ0kBnFBxl9mpOno6pBkKpxm5geo6pJkJnEn5itX+6hOkzGS7sJ2bu5nWJUNZyQd1f86gQAAAAAAAAAAAAAAAAAANh6AlfINCpctU51AAAAAElFTkSuQmCC';
export const originalEnumerationMarkerPng = () =>
  Uint8Array.from(atob(markerBase64), (c) => c.charCodeAt(0));
const obj = (v: unknown): v is NativeJsonObject =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const records = (v: unknown): NativeJsonObject[] => (Array.isArray(v) ? v.filter(obj) : []);
const prefix =
  /^((?:\d+(?:\.\d+)*[.)]|[A-Za-zÁÉÍÓÚÜÑáéíóúüñ][.)]|[IVXLCDMivxlcdm]+[.)]|[•◦▪‣–—]))\s+(?=\S)/u;
const structuralProvider = 'org.astroxmind.pmd.numbering';
export const isStructuralNumber = (title: string) =>
  /^(?:[1-9]\d*\.[ºª]|(?:\d+(?:\.\d+)*|[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]|[IVXLCDMivxlcdm]+)[.)])$/u.test(
    title.trim(),
  );
const structuralOriginal = (topic: NativeJsonObject) =>
  records(topic.extensions).some(
    (e) =>
      e.provider === structuralProvider &&
      obj(e.content) &&
      e.content.origin === 'original' &&
      e.content.layout === 'structural',
  );
const numberExtension = (topic: NativeJsonObject) =>
  records(topic.extensions).find((e) => e.provider === 'org.xmind.ui.numbering');

function markedIds(sheet: NativeSheet, hashes: ReadonlyMap<string, string>): string[] {
  return records(sheet.raw.customMarkerGroups).flatMap((g) =>
    records(g.markers).flatMap((m) =>
      typeof m.id === 'string' &&
      typeof m.resource === 'string' &&
      [ORIGINAL_ENUMERATION_MARKER_SHA256, legacyMarkerSha256].includes(
        hashes.get(m.resource.replace(/^xap:/, '')) ?? '',
      )
        ? [m.id]
        : [],
    ),
  );
}
function getTable(doc: ReturnType<typeof readNativeXMind>, sheetId: string, rootId: string) {
  if (doc.diagnostics.some((d) => ['XMIND_TOPIC_ID', 'XMIND_SHEET_ID'].includes(d.code)))
    throw Error('ENUM_IDENTITY');
  const sheet = doc.sheets.find((s) => s.id === sheetId);
  const root = sheet?.topics.find((t) => t.id === rootId);
  if (
    !sheet ||
    !root ||
    !['org.xmind.ui.treetable.toptitle', 'org.xmind.ui.treetable'].includes(
      root.structureClass ?? '',
    )
  )
    throw Error('ENUM_TABLE');
  const nodes = sheet.topics.filter((t) => root.path.every((p, i) => t.path[i] === p));
  if (nodes.some((t) => !t.id || t.title === null || (t !== root && t.collection !== 'attached')))
    throw Error('ENUM_TOPIC');
  return { sheet, root, nodes };
}
export interface NativeEnumerationProjection {
  archiveSha256: string;
  sheetId: string;
  rootId: string;
  topics: {
    id: string;
    title: string;
    original: boolean;
    descriptive: boolean;
    numbering: NativeJsonObject | undefined;
  }[];
  markdown: string;
  diagnostics: { id: string; code: string }[];
}

/** Projection for TreeTable; the raw title and numbering extension remain authoritative. */
export function projectNativeEnumerationTreeTable(
  input: Uint8Array,
  sheetId: string,
  rootId: string,
  options: NativeReadOptions = {},
): NativeEnumerationProjection {
  const doc = readNativeXMind(input, options);
  const { sheet, root, nodes } = getTable(doc, sheetId, rootId);
  const hashes = new Map(doc.entries.map((e) => [e.name, e.sha256]));
  const ids = markedIds(sheet, hashes);
  const descriptiveIds = nativeDescriptiveMarkerIds(sheet, hashes);
  const topics = nodes.map((n) => ({
    id: n.id!,
    title: n.title!,
    original:
      structuralOriginal(n.raw) ||
      records(n.raw.markers).some((m) => ids.includes(String(m.markerId))),
    descriptive: records(n.raw.markers).some((m) => descriptiveIds.includes(String(m.markerId))),
    numbering: numberExtension(n.raw),
  }));
  const diagnostics: NativeEnumerationProjection['diagnostics'] = [];
  const counters = new Map<string, number>();
  const paths = new Map<string, string>();
  const markdown = topics
    .map((t, i) => {
      const node = nodes[i]!;
      const level = (node.path.length - root.path.length) / 3;
      const attrs: string[] = [];
      const content = t.numbering?.content;
      const mapped =
        obj(content) &&
        content.pattern === 'numeral-arabic' &&
        Object.keys(content).every((k) => k === 'pattern' || k === 'tiered') &&
        (content.tiered === undefined || typeof content.tiered === 'boolean');
      let displayTitle = t.title;
      if (mapped && obj(content)) {
        const parent = JSON.stringify(node.path.slice(0, -3));
        const ordinal = (counters.get(parent) ?? 0) + 1;
        counters.set(parent, ordinal);
        const parentNumber = paths.get(parent);
        const value =
          content.tiered === true && parentNumber ? `${parentNumber}.${ordinal}` : String(ordinal);
        paths.set(JSON.stringify(node.path), value);
        if (t.original) {
          attrs.push('numberingOrigin=original', 'numbering=none');
          displayTitle = `${value}. ${t.title}`;
          if (prefix.test(t.title))
            diagnostics.push({ id: t.id, code: 'ENUM_MARKER_COUNTER_CONFLICT' });
        } else {
          attrs.push('numbering=arabic');
          if (ordinal !== 1) attrs.push(`start=${ordinal}`);
          if (content.tiered === true) attrs.push('tiered=true');
        }
      } else {
        if (t.original) {
          attrs.push('numberingOrigin=original', 'numbering=none');
          if (!prefix.test(t.title) && !isStructuralNumber(t.title))
            diagnostics.push({ id: t.id, code: 'ENUM_AMBIGUOUS_PREFIX' });
        } else attrs.push('numbering=none');
        if (t.numbering) diagnostics.push({ id: t.id, code: 'ENUM_NATIVE_UNMAPPED' });
      }
      if (t.descriptive) attrs.push('role=descriptor');
      else if (i === 0 && root.structureClass === 'org.xmind.ui.treetable.toptitle')
        attrs.push('role=heading');
      // Escaping prevents a literal numeric prefix from becoming a nested list.
      const title = displayTitle
        .split('\n')
        .map((line) =>
          line
            .trim()
            .replace(/\s+/gu, ' ')
            .replaceAll('&', '&amp;')
            .replace(/[\\[\]*_<>~`]/g, '\\$&')
            .replace(/^([+#-])(?=\s)/, '\\$1')
            .replace(/^(\d+)([.)])(?=\s|$)/, '$1\\$2'),
        )
        .join('<br />');
      return `${'  '.repeat(level)}- ${title} [${attrs.join('; ')}]`;
    })
    .join('\n');
  return { archiveSha256: doc.archiveSha256, sheetId, rootId, topics, markdown, diagnostics };
}

/** Bound marker-only writer: does not edit titles, style, topology or existing numbering. */
export function applyNativeOriginalEnumeration(
  input: Uint8Array,
  projection: NativeEnumerationProjection,
  originalTopicIds: readonly string[],
  options: NativeReadOptions = {},
): Uint8Array {
  const expected = projectNativeEnumerationTreeTable(
    input,
    projection.sheetId,
    projection.rootId,
    options,
  );
  if (JSON.stringify(expected) !== JSON.stringify(projection)) throw Error('ENUM_SOURCE');
  const requested = new Set(originalTopicIds);
  if (
    requested.size !== originalTopicIds.length ||
    [...requested].some((id) => !expected.topics.some((t) => t.id === id))
  )
    throw Error('ENUM_SCOPE');
  if (
    expected.topics.some(
      (t) => requested.has(t.id) && !t.original && t.numbering && prefix.test(t.title),
    )
  )
    throw Error('ENUM_COUNTER_CONFLICT');
  if (expected.topics.every((t) => t.original === requested.has(t.id))) return input;
  const doc = readNativeXMind(input, options);
  const { sheet, nodes } = getTable(doc, projection.sheetId, projection.rootId);
  const hashes = new Map(doc.entries.map((e) => [e.name, e.sha256]));
  const ids = markedIds(sheet, hashes);
  const create =
    expected.topics.some((t) => requested.has(t.id) && !isStructuralNumber(t.title)) && !ids.length;
  if (create) {
    if (
      hashes.has(markerResource) &&
      hashes.get(markerResource) !== ORIGINAL_ENUMERATION_MARKER_SHA256
    )
      throw Error('ENUM_RESOURCE_COLLISION');
    if (sheet.raw.customMarkerGroups !== undefined && !Array.isArray(sheet.raw.customMarkerGroups))
      throw Error('ENUM_GROUP');
    const id = crypto.randomUUID();
    ids.push(id);
    sheet.raw.customMarkerGroups = [
      ...(sheet.raw.customMarkerGroups ?? []),
      {
        id: crypto.randomUUID(),
        markers: [{ id, name: 'Enumeración original', resource: `xap:${markerResource}` }],
      },
    ];
  }
  for (const node of nodes) {
    const existing = node.raw.markers ?? [];
    if (!Array.isArray(existing)) throw Error('ENUM_MARKERS');
    const previous = existing.find((m) => obj(m) && ids.includes(String(m.markerId)));
    const wanted = requested.has(node.id!);
    const structural = isStructuralNumber(node.title!);
    if (structural || structuralOriginal(node.raw)) {
      const extensions = records(node.raw.extensions).filter(
        (e) => e.provider !== structuralProvider,
      );
      if (wanted && structural)
        extensions.push({
          provider: structuralProvider,
          content: { origin: 'original', layout: 'structural' },
        });
      if (extensions.length) node.raw.extensions = extensions;
      else delete node.raw.extensions;
    }
    const visual = wanted && !structural;
    if (Boolean(previous) === visual) continue;
    if (visual) node.raw.markers = [...existing, { markerId: ids[0]! }];
    else {
      const remaining = existing.filter((m) => !obj(m) || !ids.includes(String(m.markerId)));
      if (remaining.length) node.raw.markers = remaining;
      else delete node.raw.markers;
    }
  }
  const addResource = create && !hashes.has(markerResource);
  const manifest = doc.manifest ?? {};
  if (addResource) {
    const listed = manifest['file-entries'];
    if (listed !== undefined && !obj(listed)) throw Error('ENUM_MANIFEST');
    manifest['file-entries'] = { ...listed, [markerResource]: {} };
  }
  const archive = Object.create(null) as Zippable;
  for (const e of doc.entries)
    archive[e.name] = [
      e.name === 'content.json'
        ? strToU8(JSON.stringify(doc.content))
        : e.name === 'manifest.json' && addResource
          ? strToU8(JSON.stringify(manifest))
          : e.readBytes(),
      { level: e.compression === 0 ? 0 : 6, os: 0, attrs: e.directory ? 16 : 0 },
    ];
  if (addResource) {
    archive[markerResource] = originalEnumerationMarkerPng();
    if (!hashes.has('manifest.json')) archive['manifest.json'] = strToU8(JSON.stringify(manifest));
  }
  const output = zipSync(archive);
  const reread = projectNativeEnumerationTreeTable(
    output,
    projection.sheetId,
    projection.rootId,
    options,
  );
  if (
    reread.topics.length !== expected.topics.length ||
    reread.topics.some(
      (t, i) =>
        t.id !== expected.topics[i]!.id ||
        t.title !== expected.topics[i]!.title ||
        t.original !== requested.has(t.id) ||
        JSON.stringify(t.numbering) !== JSON.stringify(expected.topics[i]!.numbering),
    )
  )
    throw Error('ENUM_ROUNDTRIP');
  return output;
}
