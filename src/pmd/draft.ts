import { projectPmdAnnotations, type PmdTopicAnnotations } from './annotations.js';
import { projectPmdStyles, type PmdStyleProjection } from './catalog.js';
import { projectPmdContent, type PmdContentProjection } from './content.js';
import { assemblePmdDocument, type PmdNormalizedDocument } from './document.js';
import {
  resolvePmdEffectiveStyles,
  type PmdEffectiveStyle,
  type PmdStyleTraceLayer,
} from './style-resolution.js';
import { parsePmdSyntax, type PmdSyntax } from './syntax.js';

export interface PmdDraft {
  profile: 'pmd-parser-draft';
  syntax: PmdSyntax;
  projection: PmdContentProjection;
  annotations: PmdTopicAnnotations[];
  styles: PmdStyleProjection;
  normalized: PmdNormalizedDocument;
  effectiveStyles: PmdEffectiveStyle[];
}
export interface PmdParserOptions {
  catalog?: unknown;
}

/** Experimental internal entry point; no changes to the legacy CLI or IR v1. */
export function parsePmdDraft(
  source: string,
  sourcePath = '<memory>',
  options: PmdParserOptions = {},
): PmdDraft {
  return buildPmdDraft(source, sourcePath, options);
}

export function buildPmdDraft(
  source: string,
  sourcePath: string,
  options: PmdParserOptions,
  traces?: Map<string, PmdStyleTraceLayer[]>,
): PmdDraft {
  const syntax = parsePmdSyntax(source, sourcePath);
  const projection = projectPmdContent(syntax, sourcePath);
  const annotations = projectPmdAnnotations(syntax, projection);
  const styles = projectPmdStyles(syntax, options.catalog);
  const normalized = assemblePmdDocument(syntax, projection, annotations, styles, sourcePath);
  return {
    profile: 'pmd-parser-draft',
    syntax,
    projection,
    annotations,
    styles,
    normalized,
    effectiveStyles: resolvePmdEffectiveStyles(normalized, options.catalog, traces),
  };
}
