import { describe, expect, it } from 'vitest';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex } from '@noble/hashes/utils.js';
import { strToU8 } from 'fflate';
import {
  createNativeTreeTable,
  DESCRIPTIVE_MARKER_SHA256,
  ORIGINAL_ENUMERATION_MARKER_SHA256,
  projectNativeEnumerationTreeTable,
  readNativeXMind,
} from '../src/core-api.js';
import type { NativeTreeTableCreation } from '../src/core-api.js';

const request: NativeTreeTableCreation = {
  sheetId: 'sheet',
  title: 'Artículo 901',
  pmd: '- Artículo 901\n  - 1\\.\n    - Texto<br />literal.',
  promptVersion: 'fixture',
  mapStyle: { id: 'map', properties: { 'svg:fill': '#000000' } },
  cells: [
    { id: 'root', parentId: null, title: 'Artículo 901' },
    { id: 'number', parentId: 'root', title: '1.', numbering: 'original-structural' },
    {
      id: 'descriptor',
      parentId: 'number',
      title: 'DESCRIPTOR\nDE PRUEBA',
      descriptive: true,
      style: {
        id: 'style',
        properties: {
          'svg:fill': '#536274FF',
          'fo:color': '#FFFFFFFF',
          'fo:font-family': 'Roboto',
          'fo:font-size': '18',
          'fo:font-weight': '700',
          'fill-pattern': 'solid',
        },
      },
    },
    { id: 'text', parentId: 'number', title: 'Texto\nliteral.', numbering: 'editorial-arabic' },
  ],
};

describe('XM-CORE-02 portable creation', () => {
  it.each(['1.º', '1.ª', '12.º', '12.ª'])('preserves isolated ordinal %s', (title) => {
    const bytes = createNativeTreeTable({
      ...request,
      pmd: request.pmd.replace('1\\.', title),
      cells: request.cells.map((cell) => (cell.id === 'number' ? { ...cell, title } : cell)),
    });
    const projection = projectNativeEnumerationTreeTable(bytes, 'sheet', 'root');
    expect(projection.topics[1]).toMatchObject({ id: 'number', title, original: true });
    expect(projection.diagnostics).toEqual([]);
    expect(readNativeXMind(bytes).sheets[0]!.topics[1]!.raw.markers).toBeUndefined();
  });
  it.each(['0.º', '01.º', '1º', '1.°', '1.º texto', '1.ª.'])(
    'rejects invalid ordinal %s',
    (title) => {
      expect(() =>
        createNativeTreeTable({
          ...request,
          cells: [request.cells[0]!, { ...request.cells[1]!, title }],
        }),
      ).toThrow('NATIVE_CREATE_NUMBER');
    },
  );
  it('creates a baseline-compatible archive with exact styles, semantics and PMD hash', () => {
    const bytes = createNativeTreeTable(request);
    const doc = readNativeXMind(bytes);
    const topics = doc.sheets[0]!.topics;
    expect(topics.map((n) => n.id)).toEqual(request.cells.map((c) => c.id));
    expect(topics.map((n) => n.title)).toEqual(request.cells.map((c) => c.title));
    expect(topics.map((n) => n.parentIndex)).toEqual([null, 0, 1, 1]);
    expect(topics[2]!.raw.style).toEqual(request.cells[2]!.style);
    expect(topics[1]!.raw.markers).toBeUndefined();
    expect(doc.sheets[0]!.raw.theme).toEqual({ map: request.mapStyle });
    expect(doc.metadata?.pmdSha256).toBe(bytesToHex(sha256(strToU8(request.pmd))));
    expect(doc.metadata?.promptVersion).toBe('fixture');
    expect(doc.entries.some((e) => e.sha256 === DESCRIPTIVE_MARKER_SHA256)).toBe(true);
    expect(doc.entries.some((e) => e.sha256 === ORIGINAL_ENUMERATION_MARKER_SHA256)).toBe(false);
    const projection = projectNativeEnumerationTreeTable(bytes, 'sheet', 'root');
    expect(projection.topics[1]!.original).toBe(true);
    expect(projection.topics[2]!.descriptive).toBe(true);
    expect(projection.topics[3]!.numbering).toMatchObject({
      content: { pattern: 'numeral-arabic' },
    });
  });
  it('rejects duplicate IDs, missing parents and invalid original numbering', () => {
    const cells = request.cells;
    expect(() => createNativeTreeTable({ ...request, cells: [...cells, cells[1]!] })).toThrow(
      'NATIVE_CREATE_ID',
    );
    expect(() =>
      createNativeTreeTable({
        ...request,
        cells: [cells[0]!, { ...cells[1]!, parentId: 'missing' }],
      }),
    ).toThrow('NATIVE_CREATE_TOPOLOGY');
    expect(() =>
      createNativeTreeTable({ ...request, cells: [cells[0]!, { ...cells[1]!, title: 'Texto' }] }),
    ).toThrow('NATIVE_CREATE_NUMBER');
  });
});
