export * from './core-api.js';
import { serializeIrJson } from './adapters/json/json-adapter.js';
import { renderSvg } from './adapters/svg/svg-renderer.js';
import type { SvgExportMode } from './adapters/svg/svg-renderer.js';
import type { IrDocument } from '../spec/ir-v1.types.js';

export function createJsonBlob(ir: IrDocument): Blob {
  return new Blob([serializeIrJson(ir)], { type: 'application/json;charset=utf-8' });
}
export function createSvgBlob(ir: IrDocument, options: { mode?: SvgExportMode } = {}) {
  const { svg, ...result } = renderSvg(ir, options);
  return { blob: new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }), ...result };
}
