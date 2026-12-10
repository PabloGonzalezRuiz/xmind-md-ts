import path from 'path-browserify';

const portable = (value: string) => value.replaceAll('\\', '/');
export const basename = (value: string, suffix?: string) => path.basename(portable(value), suffix);
export const extname = (value: string) => path.extname(portable(value));

/** Lexical virtual paths, independent of host CWD. No file access. */
export function virtualAssetWithinRoot(uri: string, source: unknown, root: string): boolean {
  const absolute = (value: string) => path.resolve('/', portable(value));
  const from = typeof source === 'string' ? path.dirname(absolute(source)) : '/';
  const target = path.resolve(from, portable(uri));
  const relation = path.relative(absolute(root), target);
  return (
    relation === '' ||
    (!path.isAbsolute(relation) && relation !== '..' && !relation.startsWith('../'))
  );
}
