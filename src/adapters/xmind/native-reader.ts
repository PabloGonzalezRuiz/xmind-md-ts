import { Unzip, UnzipInflate, unzipSync } from 'fflate';
import type { UnzipFileInfo } from 'fflate';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex } from '@noble/hashes/utils.js';
import type { JsonValue } from '../../../spec/ir-v1.types.js';

export type NativeJsonObject = { [key: string]: JsonValue };
export interface NativeReadOptions {
  maxArchiveBytes?: number;
  maxEntryBytes?: number;
  maxTotalBytes?: number;
  maxEntries?: number;
  maxJsonBytes?: number;
  maxTopics?: number;
  maxDepth?: number;
}
export interface NativeEntry {
  readonly name: string;
  readonly directory: boolean;
  readonly compressedBytes: number;
  readonly bytes: number;
  readonly compression: number;
  readonly sha256: string;
  readBytes(): Uint8Array;
}
export interface NativeTopicIndex {
  readonly path: readonly (string | number)[];
  readonly id: string | null;
  readonly title: string | null;
  readonly structureClass: string | null;
  readonly parentIndex: number | null;
  readonly collection: string | null;
  readonly raw: NativeJsonObject;
}
export interface NativeSheet {
  readonly id: string | null;
  readonly title: string | null;
  readonly topics: readonly NativeTopicIndex[];
  readonly raw: NativeJsonObject;
}
export interface NativeReadDiagnostic {
  readonly code: string;
  readonly message: string;
  readonly entry?: string;
}
export interface NativeXMindDocument {
  readonly format: 'xmind-json';
  readonly archiveSha256: string;
  readonly entries: readonly NativeEntry[];
  readonly content: readonly JsonValue[];
  readonly metadata: NativeJsonObject | null;
  readonly manifest: NativeJsonObject | null;
  readonly sheets: readonly NativeSheet[];
  readonly diagnostics: readonly NativeReadDiagnostic[];
  originalBytes(): Uint8Array;
}

export class NativeReadError extends Error {
  constructor(
    readonly code: string,
    message: string,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = 'NativeReadError';
  }
}

const defaultLimits = {
  maxArchiveBytes: 32 * 1024 * 1024,
  maxEntryBytes: 32 * 1024 * 1024,
  maxTotalBytes: 128 * 1024 * 1024,
  maxEntries: 10000,
  maxJsonBytes: 8 * 1024 * 1024,
  maxTopics: 100000,
  maxDepth: 100,
};

/** Host adapters check the size before materializing the archive. */
export function checkNativeArchiveSize(size: number, options: NativeReadOptions = {}): void {
  const max = options.maxArchiveBytes ?? defaultLimits.maxArchiveBytes;
  if (!Number.isSafeInteger(max) || max <= 0)
    fail('XMIND_LIMIT_OPTION', 'Límite de archivo inválido.');
  if (!Number.isSafeInteger(size) || size < 22 || size > max)
    fail('XMIND_ARCHIVE_SIZE', 'Tamaño del archivo fuera del rango permitido.');
}
const digest = (bytes: Uint8Array) => bytesToHex(sha256(bytes));
const object = (v: unknown): v is NativeJsonObject =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const string = (v: unknown): string | null => (typeof v === 'string' ? v : null);
function fail(code: string, message: string): never {
  throw new NativeReadError(code, message);
}

/** Read an in-memory modern XMind archive without filesystem access or mutation. */
export function readNativeXMind(
  input: Uint8Array,
  options: NativeReadOptions = {},
): NativeXMindDocument {
  const limits = { ...defaultLimits, ...options };
  for (const [name, value] of Object.entries(limits))
    if (!Number.isSafeInteger(value) || value <= 0)
      fail('XMIND_LIMIT_OPTION', `Límite inválido: ${name}`);
  if (input.length < 22 || input.length > limits.maxArchiveBytes)
    fail('XMIND_ARCHIVE_SIZE', 'Tamaño del archivo fuera del rango permitido.');
  const original = Uint8Array.from(input);
  const index = new Map<string, UnzipFileInfo>();
  const files = new Map<string, Uint8Array>();
  let declaredTotal = 0;
  let actualTotal = 0;
  try {
    // Inspect central metadata before starting decompression; no paths are extracted to disk.
    unzipSync(original, {
      filter(info) {
        if (index.size >= limits.maxEntries) fail('XMIND_ENTRY_LIMIT', 'Demasiadas entradas.');
        if (index.has(info.name)) fail('XMIND_DUPLICATE_ENTRY', 'Nombre de entrada duplicado.');
        if (!info.name || info.name.length > 4096 || info.name.includes('\0'))
          fail('XMIND_ENTRY_NAME', 'Nombre de entrada inválido.');
        if (info.compression !== 0 && info.compression !== 8)
          fail('XMIND_COMPRESSION', 'Compresión ZIP no admitida.');
        if (
          !Number.isSafeInteger(info.originalSize) ||
          info.originalSize < 0 ||
          info.originalSize > limits.maxEntryBytes
        )
          fail('XMIND_ENTRY_LIMIT', 'Entrada fuera del límite.');
        declaredTotal += info.originalSize;
        if (declaredTotal > limits.maxTotalBytes)
          fail('XMIND_TOTAL_LIMIT', 'Tamaño total fuera del límite.');
        index.set(info.name, info);
        return false;
      },
    });
    if (!index.has('content.json'))
      fail(
        'XMIND_UNSUPPORTED_FORMAT',
        'No se encontró content.json; el formato XML histórico no se admite.',
      );
    const seen = new Set<string>();
    const decoder = new Unzip((file) => {
      const info = index.get(file.name);
      if (!info || seen.has(file.name) || info.compression !== file.compression)
        fail('XMIND_ZIP_INDEX', 'El índice ZIP no coincide con sus entradas.');
      seen.add(file.name);
      const chunks: Uint8Array[] = [];
      let size = 0;
      file.ondata = (error, bytes, final) => {
        if (error) throw error;
        size += bytes.length;
        actualTotal += bytes.length;
        if (
          size > info.originalSize ||
          size > limits.maxEntryBytes ||
          actualTotal > limits.maxTotalBytes
        )
          fail('XMIND_ENTRY_LIMIT', 'Tamaño real de entrada fuera del límite.');
        if (bytes.length) chunks.push(Uint8Array.from(bytes));
        if (final) {
          if (size !== info.originalSize)
            fail('XMIND_ZIP_SIZE', 'El tamaño real no coincide con el índice.');
          const output = new Uint8Array(size);
          let offset = 0;
          for (const chunk of chunks) {
            output.set(chunk, offset);
            offset += chunk.length;
          }
          files.set(file.name, output);
        }
      };
      file.start();
    });
    decoder.register(UnzipInflate);
    for (let offset = 0; offset < original.length; offset += 16384)
      decoder.push(original.subarray(offset, offset + 16384), offset + 16384 >= original.length);
    if (files.size !== index.size) fail('XMIND_ZIP_INDEX', 'Inventario ZIP incompleto.');
  } catch (error) {
    if (error instanceof NativeReadError) throw error;
    throw new NativeReadError('XMIND_ZIP_INVALID', 'No se pudo interpretar el ZIP.', {
      cause: error,
    });
  }

  const diagnostics: NativeReadDiagnostic[] = [];
  const json = (name: string): JsonValue => {
    const data = files.get(name);
    if (!data) fail('XMIND_JSON_MISSING', `Falta ${name}.`);
    if (data.length > limits.maxJsonBytes)
      fail('XMIND_JSON_LIMIT', `JSON fuera del límite: ${name}.`);
    try {
      return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(data)) as JsonValue;
    } catch (error) {
      throw new NativeReadError('XMIND_JSON_INVALID', `JSON inválido: ${name}.`, { cause: error });
    }
  };
  const optionalJson = (name: string): NativeJsonObject | null => {
    if (!files.has(name)) {
      diagnostics.push({
        code: 'XMIND_OPTIONAL_MISSING',
        message: `No se encontró ${name}.`,
        entry: name,
      });
      return null;
    }
    const value = json(name);
    if (!object(value)) fail('XMIND_JSON_SHAPE', `${name} no contiene un objeto JSON.`);
    return value;
  };
  const content = json('content.json');
  if (!Array.isArray(content) || !content.length)
    fail('XMIND_JSON_SHAPE', 'content.json debe contener un array no vacío de hojas.');
  const metadata = optionalJson('metadata.json');
  const manifest = optionalJson('manifest.json');
  if (manifest && object(manifest['file-entries'])) {
    for (const name of Object.keys(manifest['file-entries'])) {
      if (!files.has(name))
        diagnostics.push({
          code: 'XMIND_MANIFEST_ENTRY_MISSING',
          message: `Entrada declarada no encontrada: ${name}.`,
          entry: name,
        });
    }
  }
  let totalTopics = 0;
  const sheetIds = new Set<string>();
  const sheets: NativeSheet[] = content.map((sheet, sheetIndex) => {
    if (!object(sheet) || !object(sheet.rootTopic))
      fail('XMIND_JSON_SHAPE', 'Hoja sin topic raíz válido.');
    const sheetId = string(sheet.id);
    if (!sheetId || sheetIds.has(sheetId))
      diagnostics.push({
        code: 'XMIND_SHEET_ID',
        message: 'Identidad de hoja ausente o repetida.',
      });
    if (sheetId) sheetIds.add(sheetId);
    const topics: NativeTopicIndex[] = [];
    const ids = new Set<string>();
    const visit = (
      raw: NativeJsonObject,
      parentIndex: number | null,
      collection: string | null,
      depth: number,
      path: readonly (string | number)[],
    ) => {
      if (depth > limits.maxDepth || ++totalTopics > limits.maxTopics)
        fail('XMIND_TOPIC_LIMIT', 'Límite de topics superado.');
      const id = string(raw.id);
      if (!id || ids.has(id))
        diagnostics.push({
          code: 'XMIND_TOPIC_ID',
          message: 'Identidad de topic ausente o repetida.',
        });
      if (id) ids.add(id);
      const position = topics.length;
      topics.push({
        path,
        id,
        title: string(raw.title),
        structureClass: string(raw.structureClass),
        parentIndex,
        collection,
        raw,
      });
      if (object(raw.children))
        for (const [kind, children] of Object.entries(raw.children)) {
          if (!Array.isArray(children)) continue;
          for (const [index, child] of children.entries())
            if (object(child))
              visit(child, position, kind, depth + 1, [...path, 'children', kind, index]);
        }
    };
    visit(sheet.rootTopic, null, null, 0, [sheetIndex, 'rootTopic']);
    return { id: string(sheet.id), title: string(sheet.title), topics, raw: sheet };
  });
  const entries = [...index.values()].map((info) => {
    const data = files.get(info.name)!;
    return {
      name: info.name,
      directory: info.name.endsWith('/'),
      compressedBytes: info.size,
      bytes: data.length,
      compression: info.compression,
      sha256: digest(data),
      readBytes: () => Uint8Array.from(data),
    };
  });
  return {
    format: 'xmind-json',
    archiveSha256: digest(original),
    entries,
    content,
    metadata,
    manifest,
    sheets,
    diagnostics,
    originalBytes: () => Uint8Array.from(original),
  };
}
