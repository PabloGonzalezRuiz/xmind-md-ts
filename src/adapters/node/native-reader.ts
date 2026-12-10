import { open } from 'node:fs/promises';
import {
  checkNativeArchiveSize,
  readNativeXMind,
  NativeReadError,
} from '../xmind/native-reader.js';
import type { NativeReadOptions } from '../xmind/native-reader.js';

export async function readNativeXMindFile(path: string, options: NativeReadOptions = {}) {
  const file = await open(path, 'r');
  try {
    const stat = await file.stat();
    if (!stat.isFile())
      throw new NativeReadError('XMIND_FILE_TYPE', 'Se requiere un archivo ordinario.');
    checkNativeArchiveSize(stat.size, options);
    const bytes = new Uint8Array(stat.size);
    let offset = 0;
    while (offset < bytes.length) {
      const { bytesRead } = await file.read(bytes, offset, bytes.length - offset, offset);
      if (!bytesRead)
        throw new NativeReadError('XMIND_FILE_CHANGED', 'El archivo cambió durante la lectura.');
      offset += bytesRead;
    }
    if ((await file.stat()).size !== stat.size)
      throw new NativeReadError('XMIND_FILE_CHANGED', 'El archivo cambió durante la lectura.');
    return readNativeXMind(bytes, options);
  } finally {
    await file.close();
  }
}
