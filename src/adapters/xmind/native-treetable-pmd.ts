import { parsePmdSyntax } from '../../pmd/syntax.js';
import { readNativeXMind } from './native-reader.js';
import type { NativeReadOptions, NativeJsonObject } from './native-reader.js';
import {
  projectNativeEnumerationTreeTable,
  applyNativeOriginalEnumeration,
} from './native-enumeration.js';
import { repackNativeContent } from './native-repack.js';
import { sha256Hex } from '../../core/hash.js';

const profile = 'astroxmind-native-treetable-1';
const key = 'astroxmindNativeTreeTable';
const obj = (v: unknown): v is NativeJsonObject =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const canonical = (v: unknown): unknown =>
  Array.isArray(v)
    ? v.map(canonical)
    : obj(v)
      ? Object.fromEntries(
          Object.keys(v)
            .sort()
            .map((k) => [k, canonical(v[k])]),
        )
      : v;
const equal = (a: unknown, b: unknown) =>
  JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));
const json = (v: unknown) => JSON.stringify(v);
// PMD headings are a normalized view. Raw titles remain bound to the source
// archive; terminal hashes must not be interpreted as closing ATX syntax.
const heading = (title: string) =>
  title
    .trim()
    .replace(/\s+/gu, ' ')
    .replace(/#+$/u, (s) => '&#35;'.repeat(s.length)) || '〔sin título〕';
function nativeExtension(value: unknown): NativeJsonObject {
  if (!obj(value) || !obj(value[key])) throw Error('TT05_EXTENSION');
  return value[key];
}

export interface NativeTreeTablePmd {
  pmd: string;
  markdown: string;
  nodes: { id: string; referenceId: string }[];
  diagnostics: { id: string; code: string }[];
}

/** PMD 1.0, with an explicit native-source binding and per-topic identities. */
export function exportNativeTreeTablePmd(
  input: Uint8Array,
  sheetId: string,
  rootId: string,
  options: NativeReadOptions = {},
): NativeTreeTablePmd {
  const projection = projectNativeEnumerationTreeTable(input, sheetId, rootId, options);
  const doc = readNativeXMind(input, options);
  const sheet = doc.sheets.find((s) => s.id === sheetId)!;
  const nodes = projection.topics.map((t) => sheet.topics.find((n) => n.id === t.id)!);
  const front = {
    pmd_version: '1.0.0',
    extensions: { [key]: { profile, archiveSha256: doc.archiveSha256, sheetId, rootId } },
  };
  const lines = ['---', ...Object.entries(front).map(([k, v]) => `${k}: ${json(v)}`), '---', ''];
  for (const [i, t] of projection.topics.entries()) {
    const n = nodes[i]!;
    const parent = i === 0 ? null : sheet.topics[n.parentIndex!]?.id;
    const props: NativeJsonObject = {
      id: t.id,
      extensions: {
        [key]: {
          rawTitle: t.title,
          original: t.original,
          descriptive: t.descriptive,
          numbering: t.numbering ?? null,
        },
      },
    };
    if (parent) props.parent = parent;
    const level = i === 0 ? 1 : Math.min(6, 1 + (n.path.length - nodes[0]!.path.length) / 3);
    lines.push(
      ':::pmd',
      ...Object.entries(props).map(([k, v]) => `${k}: ${json(v)}`),
      ':::',
      `${'#'.repeat(level)} ${heading(t.title)}`,
      '',
    );
  }
  const pmd = lines.join('\n');
  // Use the canonical PMD grammar rather than a second ad-hoc parser.
  const syntax = parsePmdSyntax(pmd);
  if (syntax.topics.length !== nodes.length || syntax.topics.some((t, i) => t.id !== nodes[i]!.id))
    throw Error('TT05_PMD_IDENTITY');
  const bindings = projection.topics.map((t) => ({
    id: t.id,
    referenceId: `ref-xm-${sha256Hex(t.id).slice(0, 32)}`,
  }));
  if (new Set(bindings.map((b) => b.referenceId)).size !== bindings.length)
    throw Error('TT05_REFERENCE_ID');
  const markdown = projection.markdown
    .split('\n')
    .map((line, i) => line.replace(/\]$/, `; id=${bindings[i]!.referenceId}]`))
    .join('\n');
  return { pmd, markdown, nodes: bindings, diagnostics: projection.diagnostics };
}

/** Apply an explicit edit plan from the Astro projection to PMD, preserving bindings. */
export function editNativeTreeTablePmd(
  pmd: string,
  edits: readonly { id: string; title?: string; original?: boolean }[],
): string {
  const syntax = parsePmdSyntax(pmd);
  const changes = new Map(edits.map((e) => [e.id, e]));
  if (changes.size !== edits.length || edits.some((e) => !syntax.topics.some((t) => t.id === e.id)))
    throw Error('TT05_EDIT_ID');
  const lines = [
    '---',
    ...Object.entries(syntax.metadata).map(([k, v]) => `${k}: ${json(v)}`),
    '---',
    '',
  ];
  if (syntax.globals.length) throw Error('TT05_SCOPE');
  for (const t of syntax.topics) {
    if (t.notes.length || t.content.some((c) => c.trim())) throw Error('TT05_SCOPE');
    const change = changes.get(t.id);
    const props = structuredClone(t.properties);
    if (change?.original !== undefined)
      nativeExtension(props.extensions).original = change.original;
    if (change?.title !== undefined && (!change.title.trim() || /\r/.test(change.title)))
      throw Error('TT05_TITLE_AMBIGUOUS');
    if (change?.title !== undefined)
      nativeExtension(props.extensions).editedTitle = change.title;
    const title = change?.title === undefined ? t.title : heading(change.title);
    lines.push(
      ':::pmd',
      ...Object.entries(props).map(([k, v]) => `${k}: ${json(v)}`),
      ':::',
      `${'#'.repeat(t.level)} ${title}`,
      '',
    );
  }
  return lines.join('\n');
}

/** Restore a bound PMD. Its editable fields are headings and original-marker
 * booleans. Any unimplemented structural/style operation fails explicitly. */
export function restoreNativeTreeTablePmd(
  input: Uint8Array,
  pmd: string,
  options: NativeReadOptions = {},
): Uint8Array {
  const edited = parsePmdSyntax(pmd);
  const binding = nativeExtension(edited.metadata.extensions);
  if (
    binding.profile !== profile ||
    typeof binding.sheetId !== 'string' ||
    typeof binding.rootId !== 'string'
  )
    throw Error('TT05_BINDING');
  const baseline = exportNativeTreeTablePmd(input, binding.sheetId, binding.rootId, options);
  const expected = parsePmdSyntax(baseline.pmd);
  if (!equal(edited.metadata, expected.metadata)) throw Error('TT05_SOURCE');
  if (edited.globals.length || edited.topics.length !== expected.topics.length)
    throw Error('TT05_SCOPE');
  const originals: string[] = [];
  const titles = new Map<string, string>();
  for (const [i, t] of edited.topics.entries()) {
    const original = expected.topics[i]!;
    if (
      t.id !== original.id ||
      t.parent !== original.parent ||
      t.level !== original.level ||
      t.notes.length ||
      t.content.some((c) => c.trim())
    )
      throw Error('TT05_TOPOLOGY');
    const ext = nativeExtension(t.properties.extensions);
    const before = nativeExtension(original.properties.extensions);
    if (typeof ext.original !== 'boolean') throw Error('TT05_ORIGIN');
    const comparable = structuredClone(t.properties);
    nativeExtension(comparable.extensions).original = before.original!;
    delete nativeExtension(comparable.extensions).editedTitle;
    if (!equal(comparable, original.properties)) throw Error('TT05_UNSUPPORTED_EDIT');
    if (ext.original) originals.push(t.id);
    if (ext.editedTitle !== undefined) {
      if (
        typeof ext.editedTitle !== 'string' ||
        !ext.editedTitle.trim() ||
        /\r/.test(ext.editedTitle) ||
        heading(ext.editedTitle) !== t.title
      )
        throw Error('TT05_TITLE_AMBIGUOUS');
      if (ext.editedTitle !== before.rawTitle) titles.set(t.id, ext.editedTitle);
    } else if (t.title !== original.title) {
      // Avoid silently substituting escaped display notation or an empty title.
      if (t.title.includes('&#35;') || t.title === '〔sin título〕')
        throw Error('TT05_TITLE_AMBIGUOUS');
      titles.set(t.id, t.title);
    }
  }
  const projection = projectNativeEnumerationTreeTable(
    input,
    binding.sheetId,
    binding.rootId,
    options,
  );
  const sourceDoc = readNativeXMind(input, options);
  const sourceSheet = sourceDoc.sheets.find((s) => s.id === binding.sheetId)!;
  for (const [id, title] of titles) {
    const n = sourceSheet.topics.find((t) => t.id === id)!;
    if (n.raw.attributedTitle !== undefined || n.raw.richTitle !== undefined)
      throw Error('TT05_RICH_TITLE');
    if (!title.trim()) throw Error('TT05_TITLE_EMPTY');
  }
  let output = applyNativeOriginalEnumeration(input, projection, originals, options);
  if (titles.size) {
    const doc = readNativeXMind(output, options);
    const sheet = doc.sheets.find((s) => s.id === binding.sheetId)!;
    for (const n of sheet.topics) {
      if (n.id && titles.has(n.id)) {
        n.raw.title = titles.get(n.id)!;
        if (n.raw.titleUnedited !== undefined) n.raw.titleUnedited = false;
      }
    }
    output = repackNativeContent(doc);
  }
  const after = projectNativeEnumerationTreeTable(output, binding.sheetId, binding.rootId, options);
  if (
    after.topics.length !== projection.topics.length ||
    after.topics.some(
      (t, i) =>
        t.id !== projection.topics[i]!.id ||
        t.title !== (titles.get(t.id) ?? projection.topics[i]!.title) ||
        t.original !== originals.includes(t.id) ||
        !equal(t.numbering, projection.topics[i]!.numbering),
    )
  )
    throw Error('TT05_ROUNDTRIP');
  if (after.diagnostics.some((d) => !projection.diagnostics.some((before) => equal(d, before))))
    throw Error('TT05_NEW_DIAGNOSTIC');
  return Uint8Array.from(output);
}
