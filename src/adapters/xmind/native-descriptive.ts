import { strToU8, zipSync } from 'fflate';
import type { Zippable } from 'fflate';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex } from '@noble/hashes/utils.js';
import { readNativeXMind } from './native-reader.js';
import type { NativeJsonObject, NativeReadOptions, NativeSheet } from './native-reader.js';

export const DESCRIPTIVE_MARKER_SHA256 =
  'e1a9859295bc8056f6e3311d05836f1ed4925535b35e479e004c050fe4d04e50';
const legacyMarkerSha256 = [
  '44dcb8a06a7d0dbfc3e44e07d773dcd71a54c19f623fca13f16b10412119340c',
  '15b46ef3c6e077442cd753e8c01c360b959b7503cb9d9c59c9024e56fb0ebc4d',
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

function markerIds(sheet: NativeSheet, resources: ReadonlyMap<string, string>): string[] {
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
  const ids = markerIds(sheet, new Map(doc.entries.map((e) => [e.name, e.sha256])));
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

/** Apply only descriptive metadata to bound existing cells; other edits fail closed. */
export function applyNativeDescriptiveTreeTable(
  input: Uint8Array,
  transport: DescriptiveTreeTableProjection,
  markdown: string,
  markerPng: Uint8Array = descriptiveMarkerPng(),
  options: NativeReadOptions = {},
): Uint8Array {
  if (digest(markerPng) !== DESCRIPTIVE_MARKER_SHA256) throw new Error('DESCRIPTIVE_RESOURCE');
  const expected = projectNativeDescriptiveTreeTable(
    input,
    transport.sheetId,
    transport.rootId,
    options,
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
  const doc = readNativeXMind(input, options);
  const { sheet, nodes } = table(doc, transport.sheetId, transport.rootId);
  const entries = new Map(doc.entries.map((e) => [e.name, e.sha256]));
  const ids = markerIds(sheet, entries);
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
      const style = obj(node.raw.style) ? node.raw.style : {};
      node.raw.style = {
        id: typeof style.id === 'string' ? style.id : crypto.randomUUID(),
        properties: { ...profile },
      };
      node.raw.title = text(node.title!).split(' ').join('\n');
      delete node.raw.attributedTitle;
      delete node.raw.customWidth;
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
    options,
  );
  if (
    reread.topicIds.some((id, i) => id !== transport.topicIds[i]) ||
    reread.markdown.split('\n').some((line, i) => split(line).marked !== after[i]!.marked)
  )
    throw new Error('DESCRIPTIVE_ROUNDTRIP');
  return output;
}
