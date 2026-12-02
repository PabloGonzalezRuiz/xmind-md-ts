import { projectPmdAnnotations, type PmdTopicAnnotations } from './annotations.js';
import { projectPmdStyles, type PmdStyleProjection } from './catalog.js';
import { projectPmdContent, type PmdContentProjection } from './content.js';
import { assemblePmdDocument, type PmdNormalizedDocument } from './document.js';
import { resolvePmdEffectiveStyles, type PmdEffectiveStyle } from './style-resolution.js';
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

/** Experimental internal entry point; no changes to the legacy CLI or IR v1. */
export function parsePmdDraft(
  source: string,
  sourcePath = '<memory>',
  options: { catalog?: unknown } = {},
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
    effectiveStyles: resolvePmdEffectiveStyles(normalized, options.catalog),
  };
}
