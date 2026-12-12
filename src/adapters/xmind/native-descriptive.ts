import { strToU8, zipSync } from 'fflate';
import type { Zippable } from 'fflate';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex } from '@noble/hashes/utils.js';
import { readNativeXMind } from './native-reader.js';
import type { NativeJsonObject, NativeReadOptions, NativeSheet } from './native-reader.js';

export const DESCRIPTIVE_MARKER_SHA256 =
  '1f3cecea5f9de1900a244730bdfca84a716ee33eee3646ab1fccf22fe3f4838f';
const legacyMarkerSha256 = [
  '44dcb8a06a7d0dbfc3e44e07d773dcd71a54c19f623fca13f16b10412119340c',
  '15b46ef3c6e077442cd753e8c01c360b959b7503cb9d9c59c9024e56fb0ebc4d',
  'e1a9859295bc8056f6e3311d05836f1ed4925535b35e479e004c050fe4d04e50',
];
const resourcePath = `resources/${DESCRIPTIVE_MARKER_SHA256}.png`;
// Recurso canónico del catálogo AstroXmind V2 (PNG RGBA, 100 × 100).
const markerBase64 =
  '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';
export const descriptiveMarkerPng = () =>
  Uint8Array.from(atob(markerBase64), (c) => c.charCodeAt(0));
const obj = (v: unknown): v is NativeJsonObject =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const records = (v: unknown): NativeJsonObject[] => (Array.isArray(v) ? v.filter(obj) : []);
const digest = (v: Uint8Array) => bytesToHex(sha256(v));
const text = (v: string) => v.trim().replace(/\s+/gu, ' ');
const escapeMd = (v: string) => v.replace(/[\\[\]*_<>~`]/g, '\\$&');
const profile = {
  'fo:font-family': 'NeverMind Hand,全瀨體',
  'fo:font-size': '13',
  'fo:font-weight': '700',
  'fo:font-style': 'normal',
  'fo:color': '#613204ff',
  'fo:background-color': '#00000000',
  'fo:text-transform': 'uppercase',
  'fo:text-decoration': 'none',
  'fo:text-align': 'left',
  'svg:fill': '#FFFFFF33',
  'fill-pattern': 'hachure-thin',
  'border-line-color': 'inherited',
  'border-line-width': 'inherited',
  'border-line-pattern': 'inherited',
  'shape-class': 'org.xmind.internal.topicShape.treeTableCell',
};

export function nativeDescriptiveMarkerIds(
  sheet: NativeSheet,
  resources: ReadonlyMap<string, string>,
): string[] {
  return records(sheet.raw.customMarkerGroups).flatMap((g) =>
    records(g.markers).flatMap((m) =>
      typeof m.id === 'string' &&
      typeof m.resource === 'string' &&
      [DESCRIPTIVE_MARKER_SHA256, ...legacyMarkerSha256].includes(
        resources.get(m.resource.replace(/^xap:/, '')) ?? '',
      )
        ? [m.id]
        : [],
    ),
  );
}

export interface DescriptiveTreeTableProjection {
  archiveSha256: string;
  sheetId: string;
  rootId: string;
  markdown: string;
  topicIds: string[];
}

function table(doc: ReturnType<typeof readNativeXMind>, sheetId: string, rootId: string) {
  if (doc.diagnostics.some((d) => ['XMIND_TOPIC_ID', 'XMIND_SHEET_ID'].includes(d.code)))
    throw new Error('DESCRIPTIVE_IDENTITY');
  const sheet = doc.sheets.find((s) => s.id === sheetId);
  const root = sheet?.topics.find((t) => t.id === rootId);
  if (
    !sheet ||
    !root ||
    !['org.xmind.ui.treetable.toptitle', 'org.xmind.ui.treetable'].includes(
      root.structureClass ?? '',
    )
  )
    throw new Error('DESCRIPTIVE_TABLE');
  const nodes = sheet.topics.filter((t) => root.path.every((p, i) => t.path[i] === p));
  if (nodes.some((t) => !t.id || t.title === null || (t !== root && t.collection !== 'attached')))
    throw new Error('DESCRIPTIVE_UNSUPPORTED_TOPIC');
  return { sheet, root, nodes };
}

/** Wiki-compatible list, bound to existing native topic identities. No colour inference. */
export function projectNativeDescriptiveTreeTable(
  input: Uint8Array,
  sheetId: string,
  rootId: string,
  options: NativeReadOptions = {},
): DescriptiveTreeTableProjection {
  const doc = readNativeXMind(input, options);
  const { sheet, root, nodes } = table(doc, sheetId, rootId);
  const ids = nativeDescriptiveMarkerIds(
    sheet,
    new Map(doc.entries.map((e) => [e.name, e.sha256])),
  );
  const markdown = nodes
    .map((n) => {
      const level = (n.path.length - root.path.length) / 3;
      const marked = records(n.raw.markers).some((m) => ids.includes(String(m.markerId)));
      const numbering = records(n.raw.extensions).find(
        (e) => e.provider === 'org.xmind.ui.numbering',
      );
      const attrs: string[] = [];
      if (numbering && obj(numbering.content) && numbering.content.pattern === 'numeral-arabic') {
        attrs.push('numbering=arabic');
        if (numbering.content.tiered === true) attrs.push('tiered=true');
      } else {
        attrs.push('numbering=none');
      }
      if (marked) attrs.push('descriptive=true');
      return `${'  '.repeat(level)}- ${escapeMd(text(n.title!))}${attrs.length ? ` [${attrs.join('; ')}]` : ''}`.trimEnd();
    })
    .join('\n');
  return {
    archiveSha256: doc.archiveSha256,
    sheetId,
    rootId,
    topicIds: nodes.map((n) => n.id!),
    markdown,
  };
}

/** Legacy profile is retained for existing callers; new exports use preserveAppearance. */
export interface NativeDescriptiveWriteOptions extends NativeReadOptions {
  preserveAppearance?: boolean;
}

/** Apply descriptive metadata to bound existing cells; other edits fail closed. */
export function applyNativeDescriptiveTreeTable(
  input: Uint8Array,
  transport: DescriptiveTreeTableProjection,
  markdown: string,
  markerPng: Uint8Array = descriptiveMarkerPng(),
  options: NativeDescriptiveWriteOptions = {},
): Uint8Array {
  const { preserveAppearance, ...readOptions } = options;
  if (digest(markerPng) !== DESCRIPTIVE_MARKER_SHA256) throw new Error('DESCRIPTIVE_RESOURCE');
  const expected = projectNativeDescriptiveTreeTable(
    input,
    transport.sheetId,
    transport.rootId,
    readOptions,
  );
  if (
    expected.archiveSha256 !== transport.archiveSha256 ||
    JSON.stringify(expected.topicIds) !== JSON.stringify(transport.topicIds) ||
    expected.markdown !== transport.markdown
  )
    throw new Error('DESCRIPTIVE_SOURCE');
  // Only metadata edits in the final bracket are allowed in this narrowly scoped writer.
  const split = (line: string) => {
    const match = /^(.*) \[([^\][\]]+)\]$/.exec(line);
    if (!match) throw new Error('DESCRIPTIVE_ANNOTATION');
    const attrs = match[2]!.split(';').map((x) => x.trim());
    const desc = attrs.filter((x) => /^descriptive\s*=/.test(x));
    if (desc.length > 1 || desc.some((x) => !/^descriptive\s*=\s*(true|false)$/.test(x)))
      throw new Error('DESCRIPTIVE_ANNOTATION');
    return {
      base: match[1]!,
      rest: attrs.filter((x) => !desc.includes(x)).join(';'),
      marked: desc.some((x) => /true$/.test(x)),
    };
  };
  const before = expected.markdown.split('\n').map(split);
  const after = markdown.trimEnd().split('\n').map(split);
  if (
    before.length !== after.length ||
    before.some((x, i) => x.base !== after[i]!.base || x.rest !== after[i]!.rest)
  )
    throw new Error('DESCRIPTIVE_SCOPE');
  const doc = readNativeXMind(input, readOptions);
  const { sheet, nodes } = table(doc, transport.sheetId, transport.rootId);
  const entries = new Map(doc.entries.map((e) => [e.name, e.sha256]));
  const ids = nativeDescriptiveMarkerIds(sheet, entries);
  const createMarker = after.some((x) => x.marked) && !ids.length;
  if (createMarker) {
    if (entries.has(resourcePath) && entries.get(resourcePath) !== DESCRIPTIVE_MARKER_SHA256)
      throw new Error('DESCRIPTIVE_RESOURCE_COLLISION');
    const markerId = crypto.randomUUID();
    const group = {
      id: crypto.randomUUID(),
      markers: [{ id: markerId, name: 'Descriptivo', resource: `xap:${resourcePath}` }],
    };
    if (sheet.raw.customMarkerGroups !== undefined && !Array.isArray(sheet.raw.customMarkerGroups))
      throw new Error('DESCRIPTIVE_GROUPS');
    sheet.raw.customMarkerGroups = [...(sheet.raw.customMarkerGroups ?? []), group];
    ids.push(markerId);
  }
  for (const [i, node] of nodes.entries()) {
    const marked = after[i]!.marked;
    const existing = node.raw.markers ?? [];
    if (!Array.isArray(existing)) throw new Error('DESCRIPTIVE_MARKERS');
    const other = existing.filter((m) => !obj(m) || !ids.includes(String(m.markerId)));
    const previous = existing.find((m) => obj(m) && ids.includes(String(m.markerId)));
    if (!marked && !previous) continue;
    if (marked) {
      node.raw.markers = [...other, previous ?? { markerId: ids[0]! }];
      if (!preserveAppearance) {
        const style = obj(node.raw.style) ? node.raw.style : {};
        node.raw.style = {
          id: typeof style.id === 'string' ? style.id : crypto.randomUUID(),
          properties: { ...profile },
        };
        node.raw.title = text(node.title!).split(' ').join('\n');
        delete node.raw.attributedTitle;
        delete node.raw.customWidth;
      }
    } else {
      if (other.length) node.raw.markers = other;
      else delete node.raw.markers;
    }
  }
  const archive = Object.create(null) as Zippable;
  const needsResource = createMarker && !entries.has(resourcePath);
  const manifest = doc.manifest ?? {};
  if (needsResource) {
    const listed = manifest['file-entries'];
    if (listed !== undefined && !obj(listed)) throw new Error('DESCRIPTIVE_MANIFEST');
    manifest['file-entries'] = { ...listed, [resourcePath]: {} };
  }
  for (const e of doc.entries)
    archive[e.name] = [
      e.name === 'content.json'
        ? strToU8(JSON.stringify(doc.content))
        : e.name === 'manifest.json' && needsResource
          ? strToU8(JSON.stringify(manifest))
          : e.readBytes(),
      { level: e.compression === 0 ? 0 : 6, os: 0, attrs: e.directory ? 16 : 0 },
    ];
  if (needsResource) {
    archive[resourcePath] = markerPng;
    if (!entries.has('manifest.json')) archive['manifest.json'] = strToU8(JSON.stringify(manifest));
  }
  const output = zipSync(archive);
  const reread = projectNativeDescriptiveTreeTable(
    output,
    transport.sheetId,
    transport.rootId,
    readOptions,
  );
  if (
    reread.topicIds.some((id, i) => id !== transport.topicIds[i]) ||
    reread.markdown.split('\n').some((line, i) => split(line).marked !== after[i]!.marked)
  )
    throw new Error('DESCRIPTIVE_ROUNDTRIP');
  return output;
}

/** Apply descriptive markers only, preserving all caller-supplied appearance and titles. */
export function applyNativeDescriptiveMetadata(
  input: Uint8Array,
  transport: DescriptiveTreeTableProjection,
  markdown: string,
  options: NativeReadOptions = {},
): Uint8Array {
  return applyNativeDescriptiveTreeTable(input, transport, markdown, descriptiveMarkerPng(), {
    ...options,
    preserveAppearance: true,
  });
}
