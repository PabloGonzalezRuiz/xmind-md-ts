import { strToU8, zipSync } from 'fflate';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex } from '@noble/hashes/utils.js';
import { readNativeXMind } from './native-reader.js';
import type { NativeJsonObject, NativeReadOptions } from './native-reader.js';
import {
  applyNativeDescriptiveMetadata,
  projectNativeDescriptiveTreeTable,
} from './native-descriptive.js';

const structuralNumber = /^(?:\d+(?:\.\d+)*|[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]|[IVXLCDMivxlcdm]+)[.)]$/u;

export interface NativeTreeTableCell {
  id: string;
  parentId: string | null;
  title: string;
  style?: { id: string; properties: Record<string, string> };
  numbering?: 'original-structural' | 'editorial-arabic' | 'none';
  descriptive?: boolean;
}

export interface NativeTreeTableCreation {
  sheetId: string;
  title: string;
  pmd: string;
  promptVersion?: string;
  mapStyle: { id: string; properties: Record<string, string> };
  cells: readonly NativeTreeTableCell[];
}

/** Create a new table, never overwrite an imported workbook. Styles are caller-resolved. */
export function createNativeTreeTable(
  request: NativeTreeTableCreation,
  options: NativeReadOptions = {},
): Uint8Array {
  const { cells, sheetId, title, mapStyle } = request;
  if (!sheetId.trim() || !title.trim() || !request.pmd.trim() || !cells.length)
    throw Error('NATIVE_CREATE_INPUT');
  if (cells.length > (options.maxTopics ?? 100000)) throw Error('NATIVE_CREATE_LIMIT');
  const ids = new Set([sheetId, mapStyle.id]);
  if (!mapStyle.id.trim() || sheetId === mapStyle.id) throw Error('NATIVE_CREATE_ID');
  const nodes = new Map<string, NativeJsonObject>();
  const depths = new Map<string, number>();
  const descriptors = new Set<string>();
  const rootId = cells[0]!.id;
  for (const [index, cell] of cells.entries()) {
    if (!cell.id.trim() || ids.has(cell.id)) throw Error('NATIVE_CREATE_ID');
    ids.add(cell.id);
    if (!cell.title.trim() || cell.title.includes('\r')) throw Error('NATIVE_CREATE_TITLE');
    if (
      (index === 0 && cell.parentId !== null) ||
      (index !== 0 && (cell.parentId === null || !nodes.has(cell.parentId)))
    )
      throw Error('NATIVE_CREATE_TOPOLOGY');
    const depth = cell.parentId === null ? 0 : depths.get(cell.parentId)! + 1;
    if (depth > (options.maxDepth ?? 100)) throw Error('NATIVE_CREATE_LIMIT');
    depths.set(cell.id, depth);
    const node: NativeJsonObject = { id: cell.id, title: cell.title };
    if (index === 0) node.structureClass = 'org.xmind.ui.treetable.toptitle';
    if (cell.style) {
      if (!cell.style.id.trim() || ids.has(cell.style.id)) throw Error('NATIVE_CREATE_ID');
      ids.add(cell.style.id);
      node.style = { id: cell.style.id, properties: { ...cell.style.properties } };
    }
    if (cell.numbering === 'original-structural') {
      if (!structuralNumber.test(cell.title.trim())) throw Error('NATIVE_CREATE_NUMBER');
      node.extensions = [
        {
          provider: 'org.astroxmind.pmd.numbering',
          content: { origin: 'original', layout: 'structural' },
        },
      ];
    } else if (cell.numbering === 'editorial-arabic') {
      node.extensions = [
        { provider: 'org.xmind.ui.numbering', content: { pattern: 'numeral-arabic' } },
      ];
    }
    if (cell.descriptive) descriptors.add(cell.id);
    nodes.set(cell.id, node);
    if (cell.parentId !== null) {
      const parent = nodes.get(cell.parentId)!;
      const children = (parent.children ??= { attached: [] }) as { attached: NativeJsonObject[] };
      children.attached.push(node);
    }
  }
  const pmdSha256 = bytesToHex(sha256(strToU8(request.pmd)));
  let archive: Uint8Array = zipSync({
    'content.json': strToU8(
      JSON.stringify([
        {
          id: sheetId,
          title,
          rootTopic: nodes.get(rootId),
          theme: { map: mapStyle },
        },
      ]),
    ),
    'metadata.json': strToU8(
      JSON.stringify({
        creator: { name: 'AstroXmind' },
        ...(request.promptVersion ? { promptVersion: request.promptVersion } : {}),
        pmdSha256,
      }),
    ),
    'manifest.json': strToU8(
      JSON.stringify({ 'file-entries': { 'content.json': {}, 'metadata.json': {} } }),
    ),
  });
  const doc = readNativeXMind(archive, options);
  const actual = doc.sheets[0]!.topics.map((node) => node.id);
  if (actual.length !== cells.length || actual.some((id, i) => id !== cells[i]!.id))
    throw Error('NATIVE_CREATE_ORDER');
  if (descriptors.size) {
    const projection = projectNativeDescriptiveTreeTable(archive, sheetId, rootId, options);
    const markdown = projection.markdown
      .split('\n')
      .map((line, i) =>
        descriptors.has(projection.topicIds[i]!)
          ? line.replace(/\]$/, '; descriptive=true]')
          : line,
      )
      .join('\n');
    archive = applyNativeDescriptiveMetadata(archive, projection, markdown, options);
  }
  return archive;
}
