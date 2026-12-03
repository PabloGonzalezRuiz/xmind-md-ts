import { describe, expect, it } from 'vitest';
import { zipSync, strToU8 } from 'fflate';
import fixture from '../fixtures/native-matrix.json' with { type: 'json' };
import {
  readNativeEnvelope,
  projectNativeMatrices,
  createNativeMatrixTransport,
  parseNativeMatrixTransport,
  compareNativeTopicIdentities,
  writeNativeMatrixTransport,
  readNativeXMind,
  formatNativeMatrixMarkdown,
  parseNativeMatrixMarkdown,
} from '../src/core-api.js';
import type { NativeMatrix } from '../src/core-api.js';

const make = (content: unknown) =>
  readNativeEnvelope(
    zipSync({
      'content.json': strToU8(JSON.stringify(content)),
      'resources/demo.bin': Uint8Array.of(0, 255),
    }),
  );
const cloned = () => structuredClone(fixture);
const root = (data: ReturnType<typeof cloned>) => data[0]!.rootTopic.children.attached[0]!;
const columnDefinitions = (data: ReturnType<typeof cloned>) =>
  root(data).extensions![0]!.content as {
    name: string;
    content: { name: string; content: string; future?: string }[];
  }[];
const associations = (m: NativeMatrix) =>
  Object.fromEntries(
    m.rows.flatMap((row) =>
      row.cells.map((c) => [c.topic.id, m.columns.find((col) => col.key === c.columnKey)?.label]),
    ),
  );

describe('06.4 native Matrix codec candidate', () => {
  it('recognizes nested Matrix only by explicit structure and separates declared from visual order', () => {
    const model = make(fixture);
    const matrices = projectNativeMatrices(model);
    expect(matrices).toHaveLength(1);
    const m = matrices[0]!;
    expect(m.root.id).toBe('matrix-root');
    expect(m.root.path).toEqual([0, 'rootTopic', 'children', 'attached', 0]);
    expect(m.columns.map((c) => c.label)).toEqual(['Estado', 'Activo', 'Referencia']);
    expect(m.visualColumns.map((c) => c.label)).toEqual(['Referencia', 'Estado', 'Activo']);
    expect(m.valid).toBe(true);
    expect(m.rows.map((r) => r.topic.id)).toEqual(['row-1', 'row-2']);
    expect(m.rows[0]!.slots.map((s) => s.topics.map((t) => t.id))).toEqual([
      ['cell-state-1'],
      ['cell-active-1'],
      ['row-1'],
    ]);
  });
  it('associates by labels rather than physical cell or column order', () => {
    const original = make(fixture);
    const changed = cloned();
    columnDefinitions(changed)[0]!.content.reverse();
    const reordered = make(changed);
    const a = projectNativeMatrices(original)[0]!,
      b = projectNativeMatrices(reordered)[0]!;
    expect(associations(a)).toEqual(associations(b));
    expect(b.columns.map((c) => c.label)).toEqual(['Referencia', 'Activo', 'Estado']);
    expect(b.rows.map((r) => r.topic.raw)).toEqual(a.rows.map((r) => r.topic.raw));
    expect(
      compareNativeTopicIdentities(original, reordered).every(
        (c) => c.status === 'matched' && !c.pathChanged,
      ),
    ).toBe(true);
  });
  it('retains native properties, style, note, marker, resource and opaque payload in JSON transport', () => {
    const model = make(fixture);
    const m = projectNativeMatrices(model)[0]!;
    const transport = createNativeMatrixTransport(model, m);
    const decoded = parseNativeMatrixTransport(JSON.stringify(transport));
    expect(decoded).toEqual(transport);
    expect(decoded.rootTopic).toEqual(root(fixture));
    expect(decoded.sheetMetadata.theme).toEqual(fixture[0]!.theme);
    expect(decoded.entries.find((e) => e.name === 'resources/demo.bin')?.bytes).toBe(2);
    expect(Object.isFrozen(decoded.rootTopic)).toBe(true);
    expect(() => createNativeMatrixTransport(make(fixture), m)).toThrow('MATRIX_TRANSPORT_SOURCE');
    expect(() =>
      parseNativeMatrixTransport(JSON.stringify({ ...transport, profile: 'other' })),
    ).toThrow('MATRIX_TRANSPORT_SHAPE');
  });
  it('diagnoses duplicate column labels and does not assign ambiguous cells', () => {
    const changed = cloned();
    columnDefinitions(changed)[0]!.content.push({ name: 'column', content: 'Activo' });
    const m = projectNativeMatrices(make(changed))[0]!;
    expect(m.valid).toBe(false);
    expect(m.diagnostics.some((d) => d.code === 'MATRIX_COLUMN_DUPLICATE')).toBe(true);
    expect(m.rows[0]!.cells.find((c) => c.topic.id === 'cell-active-1')?.status).toBe('ambiguous');
  });
  it('diagnoses unknown labels, missing and multiply assigned slots without dropping cells', () => {
    const changed = cloned();
    const row = root(changed).children!.attached[0]!;
    if (!('children' in row) || !row.children) throw new Error('Fixture sin fila');
    const cells = row.children.attached;
    cells[0]!.labels = ['Estado'];
    cells[1]!.labels = ['Estado', 'Inesperado'];
    const m = projectNativeMatrices(make(changed))[0]!;
    expect(m.valid).toBe(false);
    expect(m.rows[0]!.cells).toHaveLength(2);
    expect(m.rows[0]!.slots.map((s) => s.status)).toEqual(['ambiguous', 'missing', 'resolved']);
    expect(m.diagnostics.map((d) => d.code)).toContain('MATRIX_LABEL_UNKNOWN');
  });
  it('does not infer Matrix from labeled branches or repair missing schemas', () => {
    const changed = cloned();
    root(changed).structureClass = 'org.xmind.ui.map.clockwise';
    expect(projectNativeMatrices(make(changed))).toEqual([]);
    root(changed).structureClass = 'org.xmind.ui.spreadsheet';
    root(changed).extensions = [];
    const m = projectNativeMatrices(make(changed))[0]!;
    expect(m.valid).toBe(false);
    expect(m.diagnostics[0]?.code).toBe('MATRIX_COLUMN_DEFINITION');
  });
  it('also recognizes Matrix at sheet root and preserves all nested data', () => {
    const model = make([{ ...fixture[0], rootTopic: root(fixture) }]);
    const m = projectNativeMatrices(model)[0]!;
    expect(m.root.path).toEqual([0, 'rootTopic']);
    expect(m.valid).toBe(true);
    expect(createNativeMatrixTransport(model, m).rootTopic).toEqual(root(fixture));
  });
  it('projects positional columns and valid empty slots without generating native labels', () => {
    const model = make([
      {
        id: 's',
        rootTopic: {
          id: 'm',
          structureClass: 'org.xmind.ui.spreadsheet.column',
          extensions: [
            {
              provider: 'org.xmind.ui.extended-style',
              content: { 'matrix-cell-merging': 'unmerged' },
            },
          ],
          children: {
            attached: [
              { id: 'a', title: 'A' },
              { id: 'b', title: 'B', children: { attached: [{ id: 'c', title: 'C' }] } },
            ],
          },
        },
      },
    ]);
    const m = projectNativeMatrices(model)[0]!;
    expect([m.orientation, m.layout, m.cellMerging, m.valid]).toEqual([
      'columns',
      'positional',
      'unmerged',
      true,
    ]);
    expect(m.rows.map((r) => r.slots.map((s) => s.topics.map((t) => t.id)))).toEqual([
      [['a'], []],
      [['b'], ['c']],
    ]);
    const transport = createNativeMatrixTransport(model, m);
    expect(
      readNativeXMind(writeNativeMatrixTransport(model.originalBytes(), JSON.stringify(transport)))
        .content,
    ).toEqual(model.content);
  });
  it('round-trips an opaque subtree and edits only an existing title, preserving other entries', () => {
    const model = make(fixture);
    const transport = createNativeMatrixTransport(model, projectNativeMatrices(model)[0]!);
    const edit = JSON.parse(JSON.stringify(transport));
    edit.rootTopic.children.attached[0].children.attached[0].title = 'Modificado';
    const result = readNativeEnvelope(
      writeNativeMatrixTransport(model.originalBytes(), JSON.stringify(edit)),
    );
    expect(projectNativeMatrices(result)[0]!.root.raw).toEqual(edit.rootTopic);
    expect(
      compareNativeTopicIdentities(model, result).every(
        (c) => c.status === 'matched' && !c.pathChanged,
      ),
    ).toBe(true);
    expect(result.entries.find((e) => e.name === 'resources/demo.bin')?.sha256).toBe(
      model.entries.find((e) => e.name === 'resources/demo.bin')?.sha256,
    );
    expect(() =>
      writeNativeMatrixTransport(
        model.originalBytes(),
        JSON.stringify({ ...edit, archiveSha256: '0'.repeat(64) }),
      ),
    ).toThrow('MATRIX_WRITE_SOURCE');
    edit.rootTopic.children.attached[0].id = 'changed';
    expect(() => writeNativeMatrixTransport(model.originalBytes(), JSON.stringify(edit))).toThrow(
      'MATRIX_WRITE_IDENTITY',
    );
  });
  it('round-trips the provisional Markdown block without interpreting embedded text', () => {
    const model = make(fixture);
    const transport = createNativeMatrixTransport(model, projectNativeMatrices(model)[0]!);
    const markdown = formatNativeMatrixMarkdown(transport);
    expect(parseNativeMatrixMarkdown(markdown.replace(/\n/g, '\r\n'))).toEqual(transport);
    expect(() => parseNativeMatrixMarkdown('Other content\n' + markdown)).toThrow(
      'MATRIX_MARKDOWN_SHAPE',
    );
    expect(
      readNativeXMind(
        writeNativeMatrixTransport(
          model.originalBytes(),
          JSON.stringify(parseNativeMatrixMarkdown(markdown)),
        ),
      ).content,
    ).toEqual(model.content);
  });
});
