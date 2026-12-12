/**
 * API portable. No ejecuta operaciones de E/S ni importa los adaptadores Node.
 */
export const applicationName = 'xmind-md-ts';
export const applicationVersion = '0.2.0';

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

export { renderSvg, SvgExportError } from './adapters/svg/svg-renderer.js';
export type {
  SvgDiagnosticSeverity,
  SvgExportDiagnostic,
  SvgExportMode,
  SvgRenderResult,
} from './adapters/svg/svg-renderer.js';

export { CONVERGENCE_PROFILE, ConvergenceError, importConvergentIr } from './convergence/index.js';
export type { ConvergenceOptions, ConvergenceResult } from './convergence/index.js';
export {
  parsePmdConvergent,
  validatePmdConvergentCandidate,
  PmdConvergenceError,
  PmdSyntaxError,
} from './pmd/index.js';
export { parsePmdDraft } from './pmd/index.js';
export type { IrDocument, JsonValue } from '../spec/ir-v1.types.js';

/** Version of the library surface, independent of the IR schema/profile. */
export const coreApiVersion = applicationVersion;
export { readNativeXMind, NativeReadError } from './adapters/xmind/native-reader.js';
export {
  DESCRIPTIVE_MARKER_SHA256,
  descriptiveMarkerPng,
  projectNativeDescriptiveTreeTable,
  applyNativeDescriptiveTreeTable,
  applyNativeDescriptiveMetadata,
} from './adapters/xmind/native-descriptive.js';
export type {
  DescriptiveTreeTableProjection,
  NativeDescriptiveWriteOptions,
} from './adapters/xmind/native-descriptive.js';
export {
  ORIGINAL_ENUMERATION_MARKER_SHA256,
  originalEnumerationMarkerPng,
  projectNativeEnumerationTreeTable,
  applyNativeOriginalEnumeration,
} from './adapters/xmind/native-enumeration.js';
export type { NativeEnumerationProjection } from './adapters/xmind/native-enumeration.js';
export {
  exportNativeTreeTablePmd,
  restoreNativeTreeTablePmd,
  editNativeTreeTablePmd,
} from './adapters/xmind/native-treetable-pmd.js';
export type { NativeTreeTablePmd } from './adapters/xmind/native-treetable-pmd.js';
export { appendNativeTopics } from './adapters/xmind/native-writer.js';
export type {
  NativeAppendTopic,
  NativeAppendRelationship,
  NativeWriteOptions,
} from './adapters/xmind/native-writer.js';
export { readNativeEnvelope } from './adapters/xmind/native-envelope.js';
export {
  NATIVE_MATRIX_STRUCTURE,
  NATIVE_MATRIX_COLUMN_STRUCTURE,
  projectNativeMatrices,
  createNativeMatrixTransport,
  parseNativeMatrixTransport,
  formatNativeMatrixMarkdown,
  parseNativeMatrixMarkdown,
} from './adapters/xmind/native-matrix.js';
export { writeNativeMatrixTransport } from './adapters/xmind/native-matrix-writer.js';
export type {
  NativeMatrix,
  NativeMatrixColumn,
  NativeMatrixRow,
  NativeMatrixCell,
  NativeMatrixSlot,
  NativeMatrixTransport,
  MatrixDiagnostic,
} from './adapters/xmind/native-matrix.js';
export {
  indexNativeIdentities,
  compareNativeTopicIdentities,
} from './adapters/xmind/native-identities.js';
export type {
  NativeIdentityKind,
  NativeIdentityRecord,
  NativeIdentityReference,
  NativeGroupMembership,
  NativeIdentityIssue,
  NativeIdentityIndex,
  NativeIdentityChange,
  NativePath,
} from './adapters/xmind/native-identities.js';
export type {
  NativeEnvelope,
  NativeObject,
  NativeValue,
  NativeField,
  NativeFieldKind,
  NativeEntity,
  NativeModelSheet,
  NativeModelTopic,
  NativeReference,
  NativeResourceReference,
} from './adapters/xmind/native-envelope.js';
export type {
  NativeReadOptions,
  NativeEntry,
  NativeTopicIndex,
  NativeSheet,
  NativeReadDiagnostic,
  NativeXMindDocument,
  NativeJsonObject,
} from './adapters/xmind/native-reader.js';
export type {
  PmdDraft,
  PmdParserOptions,
  PmdConvergentCandidate,
  PmdConvergenceResult,
  PmdCandidateCoverage,
  PmdCandidateValidationResult,
  PmdCandidateDiagnostic,
} from './pmd/index.js';

export { createNativeTreeTable } from './adapters/xmind/native-treetable-create.js';
export type {
  NativeTreeTableCell,
  NativeTreeTableCreation,
} from './adapters/xmind/native-treetable-create.js';
