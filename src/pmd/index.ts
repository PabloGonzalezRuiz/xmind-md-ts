import { projectPmdContent, type PmdContentProjection } from './content.js';
import { parsePmdSyntax, type PmdSyntax } from './syntax.js';

export interface PmdDraft {
  profile: 'pmd-parser-draft';
  syntax: PmdSyntax;
  projection: PmdContentProjection;
}

/** Experimental internal entry point; no changes to the legacy CLI or IR v1. */
export function parsePmdDraft(source: string, sourcePath = '<memory>'): PmdDraft {
  const syntax = parsePmdSyntax(source, sourcePath);
  return { profile: 'pmd-parser-draft', syntax, projection: projectPmdContent(syntax, sourcePath) };
}
