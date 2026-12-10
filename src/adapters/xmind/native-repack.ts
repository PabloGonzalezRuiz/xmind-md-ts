import { strToU8, zipSync } from 'fflate';
import type { Zippable } from 'fflate';
import type { NativeXMindDocument } from './native-reader.js';

/** Preserve each entry's storage method and explicit DOS directory flag. */
export function repackNativeContent(doc: NativeXMindDocument): Uint8Array {
  const entries = Object.create(null) as Zippable;
  for (const entry of doc.entries) {
    entries[entry.name] = [
      entry.name === 'content.json' ? strToU8(JSON.stringify(doc.content)) : entry.readBytes(),
      { level: entry.compression === 0 ? 0 : 6, os: 0, attrs: entry.directory ? 0x10 : 0 },
    ];
  }
  return zipSync(entries);
}
