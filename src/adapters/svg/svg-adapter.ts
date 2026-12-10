import { basename, dirname, join, resolve } from 'node:path';
import { mkdir, writeFile } from 'node:fs/promises';
import type { IrDocument } from '../../../spec/ir-v1.types.js';
import { renderSvg } from './svg-renderer.js';
import type { SvgExportOptions, SvgExportResult } from './svg-renderer.js';

export { SvgExportError } from './svg-renderer.js';
export type {
  SvgDiagnosticSeverity,
  SvgExportDiagnostic,
  SvgExportMode,
  SvgExportOptions,
  SvgExportResult,
} from './svg-renderer.js';

export async function exportSvgFile(
  document: IrDocument,
  options: SvgExportOptions,
): Promise<SvgExportResult> {
  const outputPath = resolve(options.outputPath);
  const filename = basename(outputPath);
  if (!filename || filename === '.' || filename === '..')
    throw new Error('El nombre del archivo SVG no es válido.');
  const { svg, ...result } = renderSvg(document, options);
  await mkdir(dirname(outputPath), { recursive: true });
  await writeFile(outputPath, svg, 'utf8');
  return { outputPath: join(dirname(outputPath), filename), ...result };
}
