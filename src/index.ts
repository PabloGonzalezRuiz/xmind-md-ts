/**
 * Punto de entrada provisional del proyecto.
 *
 * La lógica de dominio se incorporará en fases posteriores.
 */
export const applicationName = 'xmind-md-ts';
export const applicationVersion = '0.1.0';

export {
  MarkdownParseError,
  parseMarkdown,
  parseMarkdownWithDiagnostics,
} from './markdown/parser.js';
export type {
  MarkdownParserOptions,
  MarkdownParseResult,
  ParserDiagnostic,
} from './markdown/parser.js';

export { validateIrDocument } from './validation/semantic-validator.js';
export type {
  IrValidationDiagnostic,
  IrValidationOptions,
  IrValidationResult,
} from './validation/semantic-validator.js';

export { resolveIrStyles } from './styles/style-engine.js';
export type {
  ResolvedStyle,
  StyleLayer,
  StyleProvenance,
  StyleResolutionDiagnostic,
  StyleResolutionResult,
} from './styles/style-engine.js';
export {
  getSystemStyleDefaults,
  isStylePropertyApplicable,
  STYLE_PROPERTY_CATALOG,
  validateStyleProperty,
} from './styles/catalog.js';
export type {
  StyleElementType,
  StylePropertyDefinition,
  StylePropertyKind,
  StylePropertyName,
} from './styles/catalog.js';

export { validateIrSchema } from './validation/schema-validator.js';
export type {
  IrSchemaDiagnostic,
  IrSchemaValidationResult,
} from './validation/schema-validator.js';

export { validateIrDocumentComplete } from './validation/complete-validator.js';
export type { IrCompleteValidationResult } from './validation/complete-validator.js';

export { serializeIrJson } from './adapters/json/json-adapter.js';

export { exportXMindFile, XMindExportError } from './adapters/xmind/xmind-adapter.js';
export type {
  XMindDiagnosticSeverity,
  XMindExportDiagnostic,
  XMindExportMode,
  XMindExportOptions,
  XMindExportResult,
} from './adapters/xmind/xmind-adapter.js';

export { exportSvgFile, SvgExportError } from './adapters/svg/svg-adapter.js';
export type {
  SvgDiagnosticSeverity,
  SvgExportDiagnostic,
  SvgExportMode,
  SvgExportOptions,
  SvgExportResult,
} from './adapters/svg/svg-adapter.js';

export { CONVERGENCE_PROFILE, ConvergenceError, importConvergentIr } from './convergence/index.js';
export type { ConvergenceOptions, ConvergenceResult } from './convergence/index.js';
export {
  parsePmdConvergent,
  validatePmdConvergentCandidate,
  PmdConvergenceError,
  PmdSyntaxError,
} from './pmd/index.js';
export type {
  PmdParserOptions,
  PmdConvergentCandidate,
  PmdConvergenceResult,
  PmdCandidateCoverage,
  PmdCandidateValidationResult,
  PmdCandidateDiagnostic,
} from './pmd/index.js';
