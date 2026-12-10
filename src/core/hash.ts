import { sha256 } from '@noble/hashes/sha2.js';
import { sha1 } from '@noble/hashes/legacy.js';
import { bytesToHex, hexToBytes, utf8ToBytes } from '@noble/hashes/utils.js';

export function sha256Hex(value: string): string {
  return bytesToHex(sha256(utf8ToBytes(value)));
}

/** Historical URI-based asset UUIDv5, not a cryptographic security primitive. */
export function assetIdentity(uri: string): string {
  const bytes = sha1
    .create()
    .update(hexToBytes('6ba7b8119dad11d180b400c04fd430c8'))
    .update(utf8ToBytes(uri))
    .digest();
  bytes[6] = (bytes[6]! & 0x0f) | 0x50;
  return `asset_${bytesToHex(bytes).slice(0, 16)}`;
}
