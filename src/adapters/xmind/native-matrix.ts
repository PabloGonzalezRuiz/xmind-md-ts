import type {
  NativeEnvelope,
  NativeObject,
  NativeModelTopic,
  NativeValue,
} from './native-envelope.js';
import type { NativePath } from './native-identities.js';

export const NATIVE_MATRIX_STRUCTURE = 'org.xmind.ui.spreadsheet';
export const NATIVE_MATRIX_COLUMN_STRUCTURE = 'org.xmind.ui.spreadsheet.column';
const matrixStructure = (value: unknown) =>
  value === NATIVE_MATRIX_STRUCTURE || value === NATIVE_MATRIX_COLUMN_STRUCTURE;
export interface MatrixDiagnostic {
  readonly code: string;
  readonly path: NativePath;
  readonly detail: string;
}
export interface NativeMatrixColumn {
  readonly key: string;
  readonly path: NativePath;
  readonly kind: 'leading-column' | 'column';
  readonly label: string;
  readonly raw: NativeObject;
}
export interface NativeMatrixCell {
  readonly topic: NativeModelTopic;
  readonly labels: readonly string[];
  readonly columnKey: string | null;
  readonly status: 'resolved' | 'unassigned' | 'ambiguous';
}
export interface NativeMatrixSlot {
  readonly columnKey: string;
  readonly status: 'resolved' | 'missing' | 'ambiguous';
  readonly topics: readonly NativeModelTopic[];
}
export interface NativeMatrixRow {
  readonly topic: NativeModelTopic;
  readonly cells: readonly NativeMatrixCell[];
  readonly slots: readonly NativeMatrixSlot[];
}
export interface NativeMatrix {
  readonly kind: 'matrix';
  readonly orientation: 'rows' | 'columns';
  readonly layout: 'labeled' | 'positional';
  readonly cellMerging: 'merged' | 'unmerged';
  readonly sheetKey: string;
  readonly sheetId: string | null;
  readonly root: NativeModelTopic;
  readonly columns: readonly NativeMatrixColumn[];
  readonly visualColumns: readonly NativeMatrixColumn[];
  readonly rows: readonly NativeMatrixRow[];
  readonly diagnostics: readonly MatrixDiagnostic[];
  readonly valid: boolean;
}

const object = (v: NativeValue | undefined): v is NativeObject =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const records = (v: NativeValue | undefined): [number, NativeObject][] =>
  Array.isArray(v)
    ? v.flatMap((item, i) => (object(item) ? [[i, item] as [number, NativeObject]] : []))
    : [];
function freeze<T>(value: T): T {
  const pending: unknown[] = [value];
  while (pending.length) {
    const item = pending.pop();
    if (!item || typeof item !== 'object' || Object.isFrozen(item)) continue;
    Object.freeze(item);
    for (const child of Object.values(item))
      if (child && typeof child === 'object') pending.push(child);
  }
  return value;
}

/** Matrix is recognized only by the explicit native spreadsheet structure, at any tree depth. */
export function projectNativeMatrices(model: NativeEnvelope): readonly NativeMatrix[] {
  const matrices: NativeMatrix[] = [];
  for (const sheet of model.sheets) {
    const children = new Map<string, NativeModelTopic[]>();
    const idCounts = new Map<string, number>();
    for (const topic of sheet.topics)
      if (topic.id) idCounts.set(topic.id, (idCounts.get(topic.id) ?? 0) + 1);
    for (const topic of sheet.topics)
      if (topic.parentKey !== null && topic.collection === 'attached') {
        const list = children.get(topic.parentKey) ?? [];
        list.push(topic);
        children.set(topic.parentKey, list);
      }
    for (const root of sheet.topics) {
      if (!matrixStructure(root.structureClass)) continue;
      const diagnostics: MatrixDiagnostic[] = [];
      const issue = (code: string, path: NativePath, detail: string) =>
        diagnostics.push({ code, path: [...path], detail });
      const checkId = (topic: NativeModelTopic) => {
        if (!topic.id || idCounts.get(topic.id) !== 1)
          issue('MATRIX_TOPIC_ID', topic.path, 'Identidad ausente o ambigua.');
      };
      checkId(root);
      const definitions: { path: NativePath; value: NativeValue | undefined }[] = [];
      for (const [i, extension] of records(root.raw.extensions))
        if (extension.provider === NATIVE_MATRIX_STRUCTURE) {
          for (const [j, item] of records(extension.content))
            if (item.name === 'columns')
              definitions.push({
                path: [...root.path, 'extensions', i, 'content', j, 'content'],
                value: item.content,
              });
        }
      const columns: NativeMatrixColumn[] = [];
      const rowTopics = children.get(root.key) ?? [];
      const positional =
        definitions.length === 0 &&
        rowTopics.every((row) =>
          (children.get(row.key) ?? []).every(
            (cell) => !Array.isArray(cell.raw.labels) || cell.raw.labels.length === 0,
          ),
        );
      if (positional) {
        const width = rowTopics.reduce(
          (max, row) => Math.max(max, (children.get(row.key) ?? []).length),
          0,
        );
        for (let i = 0; i <= width; i++)
          columns.push({
            key: `position:${i}`,
            path: root.path,
            kind: i === 0 ? 'leading-column' : 'column',
            label: '',
            raw: {},
          });
      }
      if (!positional && definitions.length !== 1)
        issue(
          'MATRIX_COLUMN_DEFINITION',
          root.path,
          `Se esperaba una definición de columnas; encontradas: ${definitions.length}.`,
        );
      if (definitions.length === 1) {
        const definition = definitions[0]!;
        if (!Array.isArray(definition.value))
          issue(
            'MATRIX_COLUMN_DEFINITION',
            definition.path,
            'La definición de columnas no es un array.',
          );
        else
          for (const [i, item] of definition.value.entries()) {
            const path = [...definition.path, i];
            if (
              !object(item) ||
              (item.name !== 'leading-column' && item.name !== 'column') ||
              typeof item.content !== 'string' ||
              !item.content.length
            ) {
              issue('MATRIX_COLUMN_INVALID', path, 'Descriptor de columna no reconocido.');
              continue;
            }
            columns.push({
              key: `column:${JSON.stringify(path)}`,
              path,
              kind: item.name,
              label: item.content,
              raw: item,
            });
          }
      }
      const leading = columns.filter((c) => c.kind === 'leading-column');
      if (leading.length !== 1)
        issue(
          'MATRIX_LEADING_COLUMN',
          root.path,
          `Se esperaba una columna principal; encontradas: ${leading.length}.`,
        );
      const byLabel = new Map<string, NativeMatrixColumn[]>();
      for (const col of columns) {
        const arr = byLabel.get(col.label) ?? [];
        arr.push(col);
        byLabel.set(col.label, arr);
      }
      for (const arr of positional ? [] : byLabel.values())
        if (arr.length > 1)
          for (const col of arr) issue('MATRIX_COLUMN_DUPLICATE', col.path, col.label);
      const ordinary = columns.filter((c) => c.kind === 'column');
      const rows: NativeMatrixRow[] = [];
      for (const row of rowTopics) {
        checkId(row);
        const cells: NativeMatrixCell[] = [];
        const assigned = new Map<string, NativeModelTopic[]>();
        for (const [cellIndex, cell] of (children.get(row.key) ?? []).entries()) {
          checkId(cell);
          if (Array.isArray(cell.raw.labels) && cell.raw.labels.some((v) => typeof v !== 'string'))
            issue('MATRIX_LABEL_INVALID', cell.path, 'Etiqueta no textual.');
          const labels = Array.isArray(cell.raw.labels)
            ? cell.raw.labels.filter((v): v is string => typeof v === 'string')
            : [];
          const matches = new Map<string, NativeMatrixColumn>();
          for (const label of labels) {
            const candidates = byLabel.get(label) ?? [];
            if (!candidates.length) issue('MATRIX_LABEL_UNKNOWN', cell.path, label);
            for (const candidate of candidates) matches.set(candidate.key, candidate);
          }
          const candidates = [...matches.values()];
          const matched = positional
            ? columns[cellIndex + 1]
            : candidates.length === 1 && candidates[0]!.kind === 'column'
              ? candidates[0]
              : undefined;
          const status = matched ? 'resolved' : candidates.length ? 'ambiguous' : 'unassigned';
          if (!matched)
            issue(
              status === 'ambiguous' ? 'MATRIX_CELL_AMBIGUOUS' : 'MATRIX_CELL_UNASSIGNED',
              cell.path,
              labels.join(', '),
            );
          else {
            const arr = assigned.get(matched.key) ?? [];
            arr.push(cell);
            assigned.set(matched.key, arr);
          }
          cells.push({ topic: cell, labels, columnKey: matched?.key ?? null, status });
        }
        const slots: NativeMatrixSlot[] = columns.map((column) => {
          const topics =
            column.kind === 'leading-column'
              ? leading.length === 1
                ? [row]
                : []
              : (assigned.get(column.key) ?? []);
          const status =
            topics.length === 1 ? 'resolved' : topics.length > 1 ? 'ambiguous' : 'missing';
          if (
            status === 'ambiguous' ||
            (status === 'missing' &&
              !positional &&
              cells.some((cell) => cell.status !== 'resolved'))
          )
            issue(
              status === 'missing' ? 'MATRIX_CELL_MISSING' : 'MATRIX_CELL_DUPLICATE',
              row.path,
              column.label,
            );
          return { columnKey: column.key, status, topics };
        });
        rows.push({ topic: row, cells, slots });
      }
      const checkArray = (owner: NativeModelTopic) => {
        if (object(owner.raw.children) && Array.isArray(owner.raw.children.attached))
          for (const [i, value] of owner.raw.children.attached.entries())
            if (!object(value))
              issue(
                'MATRIX_CHILD_INVALID',
                [...owner.path, 'children', 'attached', i],
                'Valor no indexado como topic.',
              );
      };
      checkArray(root);
      for (const row of rows) checkArray(row.topic);
      matrices.push({
        kind: 'matrix',
        orientation: root.structureClass === NATIVE_MATRIX_COLUMN_STRUCTURE ? 'columns' : 'rows',
        layout: positional ? 'positional' : 'labeled',
        cellMerging: records(root.raw.extensions).some(
          ([, e]) =>
            e.provider === 'org.xmind.ui.extended-style' &&
            object(e.content) &&
            e.content['matrix-cell-merging'] === 'unmerged',
        )
          ? 'unmerged'
          : 'merged',
        sheetKey: sheet.key,
        sheetId: sheet.id,
        root,
        columns,
        visualColumns: [...leading, ...ordinary],
        rows,
        diagnostics,
        valid: diagnostics.length === 0,
      });
    }
  }
  return freeze(matrices);
}

export interface NativeMatrixTransport {
  readonly profile: 'xmind-matrix-transport-draft-1';
  readonly archiveSha256: string;
  readonly sheetId: string | null;
  readonly rootPath: NativePath;
  readonly sheetMetadata: NativeObject;
  readonly rootTopic: NativeObject;
  readonly entries: readonly {
    readonly name: string;
    readonly sha256: string;
    readonly bytes: number;
  }[];
}

/** Standalone JSON transport, not PMD grammar or an XMind file writer. Binary entries remain in the originating archive. */
export function createNativeMatrixTransport(
  model: NativeEnvelope,
  matrix: NativeMatrix,
): NativeMatrixTransport {
  const sheet = model.sheets.find((s) => s.key === matrix.sheetKey);
  const root = sheet?.topics.find((t) => t.key === matrix.root.key);
  if (!sheet || root !== matrix.root || !matrixStructure(root.structureClass))
    throw new Error('MATRIX_TRANSPORT_SOURCE: la Matrix no pertenece a esta instantánea.');
  const sheetMetadata = Object.fromEntries(
    Object.entries(sheet.raw).filter(([key]) => key !== 'rootTopic'),
  );
  return freeze({
    profile: 'xmind-matrix-transport-draft-1' as const,
    archiveSha256: model.archiveSha256,
    sheetId: sheet.id,
    rootPath: root.path,
    sheetMetadata,
    rootTopic: root.raw,
    entries: model.entries.map((e) => ({ name: e.name, sha256: e.sha256, bytes: e.bytes })),
  });
}

/** Decode the experimental transport only; never execute or resolve embedded extensions. */
export function parseNativeMatrixTransport(text: string): NativeMatrixTransport {
  if (text.length > 16 * 1024 * 1024) throw new Error('MATRIX_TRANSPORT_LIMIT');
  const value: unknown = JSON.parse(text);
  if (!object(value as NativeValue) || value === null) throw new Error('MATRIX_TRANSPORT_SHAPE');
  const doc = value as NativeObject;
  const hash = (v: NativeValue | undefined): v is string =>
    typeof v === 'string' && /^[a-f0-9]{64}$/.test(v);
  const path = doc.rootPath;
  if (
    doc.profile !== 'xmind-matrix-transport-draft-1' ||
    !hash(doc.archiveSha256) ||
    (doc.sheetId !== null && typeof doc.sheetId !== 'string') ||
    !Array.isArray(path) ||
    path.length < 2 ||
    !path.every(
      (p) => typeof p === 'string' || (typeof p === 'number' && Number.isSafeInteger(p) && p >= 0),
    ) ||
    !object(doc.sheetMetadata) ||
    !object(doc.rootTopic) ||
    !matrixStructure(doc.rootTopic.structureClass) ||
    !Array.isArray(doc.entries) ||
    !doc.entries.every(
      (e) =>
        object(e) &&
        typeof e.name === 'string' &&
        hash(e.sha256) &&
        typeof e.bytes === 'number' &&
        Number.isSafeInteger(e.bytes) &&
        e.bytes >= 0,
    )
  )
    throw new Error('MATRIX_TRANSPORT_SHAPE');
  return freeze(doc as unknown as NativeMatrixTransport);
}

/** Experimental fenced Markdown transport; not the final PMD grammar. */
export function formatNativeMatrixMarkdown(transport: NativeMatrixTransport): string {
  return `\`\`\`xmind-matrix\n${JSON.stringify(transport, null, 2)}\n\`\`\`\n`;
}

export function parseNativeMatrixMarkdown(markdown: string): NativeMatrixTransport {
  const text = markdown.replace(/\r\n/g, '\n');
  const prefix = '```xmind-matrix\n';
  const suffix = '\n```';
  const block = text.endsWith('\n') ? text.slice(0, -1) : text;
  if (!block.startsWith(prefix) || !block.endsWith(suffix))
    throw new Error('MATRIX_MARKDOWN_SHAPE');
  return parseNativeMatrixTransport(block.slice(prefix.length, -suffix.length));
}
