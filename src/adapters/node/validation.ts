import { dirname, isAbsolute, relative, resolve, sep } from 'node:path';
import { validateIrDocument as validatePortable } from '../../validation/semantic-validator.js';
import type { IrValidationOptions } from '../../validation/semantic-validator.js';
import { validateIrDocumentComplete as validateCompletePortable } from '../../validation/complete-validator.js';

/** Preserve historical Node CLI lexical path semantics (not a filesystem sandbox). */
function assetWithinRoot(uri: string, source: unknown, root: string): boolean {
  const from = typeof source === 'string' ? dirname(resolve(source)) : resolve('.');
  const relation = relative(resolve(root), resolve(from, uri));
  return (
    relation === '' ||
    (!isAbsolute(relation) && relation !== '..' && !relation.startsWith(`..${sep}`))
  );
}

export function validateIrDocument(input: unknown, options: IrValidationOptions = {}) {
  return validatePortable(input, options, assetWithinRoot);
}
export function validateIrDocumentComplete(input: unknown, options: IrValidationOptions = {}) {
  return validateCompletePortable(input, options, assetWithinRoot);
}
