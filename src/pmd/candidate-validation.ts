import { createRequire } from 'node:module';
import { isDeepStrictEqual } from 'node:util';
import type { AnySchema } from 'ajv2020';
import type { JsonValue } from '../../spec/ir-v1.types.js';
import sharedSchema from '../../research/ir-comparison/convergence/styles.schema.json' with { type: 'json' };
import pmdSchema from '../../spec/pmd-convergent.schema.json' with { type: 'json' };
import type { PmdBlock } from './content.js';
import type { PmdNormalizedTopic } from './document.js';
import { buildPmdCandidate } from './candidate-builder.js';
import { jsonObject, nestStyleValues, sourceDigest } from './candidate-json.js';
import type {
  PmdCandidateDiagnostic,
  PmdCandidateValidationResult,
  PmdConvergentCandidate,
} from './candidate-types.js';

const require = createRequire(import.meta.url);
type SchemaCheck = ((value: unknown) => boolean) & {
  errors?: { instancePath: string; message?: string }[];
};
const Ajv = require('ajv2020/dist/2020.js') as new (options: object) => {
  addSchema(schema: AnySchema, key: string): unknown;
  compile(schema: AnySchema): SchemaCheck;
};
let validator: SchemaCheck | undefined;
function schema(): SchemaCheck {
  if (!validator) {
    const ajv = new Ajv({
      strict: false,
      allErrors: true,
      coerceTypes: false,
      removeAdditional: false,
      useDefaults: false,
    });
    ajv.addSchema(sharedSchema as AnySchema, 'urn:xmind-md:convergence-style-draft');
    validator = ajv.compile(pmdSchema as AnySchema);
  }
  return validator;
}

/** Schema, entity references and independent style-trace replay; no canonical values are inferred from the source snapshot. */
export function validatePmdCandidateStructure(input: unknown): PmdCandidateValidationResult {
  const diagnostics: PmdCandidateDiagnostic[] = [];
  const issue = (code: string, path: string, message: string) =>
    diagnostics.push({ code, path, message });
  let candidate: PmdConvergentCandidate;
  try {
    const data = jsonObject(input);
    const check = schema();
    if (!check(data))
      return {
        valid: false,
        diagnostics: (check.errors ?? []).map((error) => ({
          code: 'PMD_CANDIDATE_SCHEMA',
          path: error.instancePath,
          message: error.message ?? 'Invalid candidate',
        })),
      };
    candidate = data as unknown as PmdConvergentCandidate;
  } catch (error) {
    issue('PMD_CANDIDATE_JSON', '$', String(error));
    return { valid: false, diagnostics };
  }
  const names = new Set<string>();
  const register = (id: string, path: string) => {
    if (typeof id !== 'string' || !id || names.has(id))
      issue('PMD_CANDIDATE_ID', path, `Missing or duplicate ID: ${id}`);
    names.add(id);
  };
  register(candidate.documentId, '$.documentId');
  const sheet = candidate.sheets[0];
  register(sheet.id, '$.sheets[0].id');
  const assets = new Map<string, string>();
  for (const [i, asset] of candidate.assets.entries()) {
    register(asset.id, `$.assets[${i}]`);
    assets.set(asset.id, asset.kind);
    if (asset.kind !== 'image')
      issue('PMD_CANDIDATE_ASSET', `$.assets[${i}]`, 'Unsupported PMD asset kind');
  }
  const nodes = new Map<string, { path: string; parent: string | null; index: number }>();
  const references: { id: string; path: string }[] = [];
  const usedAssets = new Set<string>();
  const ref = (id: string, path: string) => references.push({ id, path });
  function scanBlocks(blocks: PmdBlock[], path: string, images: Set<string>): void {
    for (const [i, block] of blocks.entries()) {
      const current = `${path}[${i}]`;
      if (block.type === 'paragraph')
        for (const [j, run] of block.runs.entries()) {
          if (run.link?.kind === 'topic') ref(run.link.target, `${current}.runs[${j}].link`);
        }
      else if (block.type === 'image') {
        images.add(block.assetId);
        usedAssets.add(block.assetId);
        if (assets.get(block.assetId) !== 'image')
          issue('PMD_CANDIDATE_ASSET', current, `Unresolved image: ${block.assetId}`);
      } else if (block.type === 'quote') scanBlocks(block.blocks, `${current}.blocks`, images);
      else if (block.type === 'list')
        block.items.forEach((item, j) =>
          scanBlocks(item.blocks, `${current}.items[${j}].blocks`, images),
        );
      else if (block.type === 'table')
        block.rows.forEach((row, j) =>
          row.cells.forEach((cell, k) =>
            scanBlocks(cell.blocks, `${current}.rows[${j}].cells[${k}].blocks`, images),
          ),
        );
      else if (block.type !== 'code' && block.type !== 'thematicBreak')
        issue('PMD_CANDIDATE_BLOCK', current, 'Unsupported PMD block');
    }
  }
  function visit(
    topic: PmdNormalizedTopic,
    path: string,
    parent: string | null,
    index: number,
  ): void {
    register(topic.id, path);
    nodes.set(topic.id, { path, parent, index });
    if (
      topic.source?.file !== candidate.document.source ||
      !Number.isInteger(topic.source?.startLine) ||
      topic.source.startLine < 1
    )
      issue('PMD_CANDIDATE_SOURCE', path, 'Invalid topic source position');
    const images = new Set<string>();
    scanBlocks(topic.content, `${path}.content`, images);
    for (const [i, note] of topic.annotations.notes.entries()) {
      register(note.id, `${path}.annotations.notes[${i}]`);
      scanBlocks(note.blocks, `${path}.annotations.notes[${i}].blocks`, images);
    }
    for (const [key, items] of [
      ['labels', topic.annotations.labels],
      ['markers', topic.annotations.markers],
      ['links', topic.links],
    ] as const)
      for (const [i, item] of items.entries()) register(item.id, `${path}.${key}[${i}]`);
    for (const [i, link] of topic.links.entries())
      if (link.kind === 'topic') ref(link.target, `${path}.links[${i}]`);
    if (
      !isDeepStrictEqual([...images], topic.resources.images) ||
      topic.resources.attachments.length ||
      topic.resources.audio.length
    )
      issue(
        'PMD_CANDIDATE_RESOURCES',
        path,
        'Resource registry differs from actual PMD image uses',
      );
    if (topic.structure) {
      const cells = topic.structure.rows.flat(),
        children = topic.children.map((child) => child.id);
      if (
        cells.length !== children.length ||
        new Set(cells).size !== cells.length ||
        cells.some((id) => !children.includes(id))
      )
        issue(
          'PMD_CANDIDATE_TREE_TABLE',
          path,
          'TreeTable must cover each direct child exactly once',
        );
    }
    topic.children.forEach((child, i) => visit(child, `${path}.children[${i}]`, topic.id, i));
  }
  visit(sheet.root, '$.sheets[0].root', null, 0);
  for (const [i, rel] of sheet.relationships.entries()) {
    register(rel.id, `$.sheets[0].relationships[${i}]`);
    ref(rel.sourceTopicId, rel.id);
    ref(rel.targetTopicId, rel.id);
    if (rel.sourceTopicId === rel.targetTopicId)
      issue('PMD_CANDIDATE_GROUP', rel.id, 'Self relationship');
  }
  for (const [kind, groups] of [
    ['boundaries', sheet.boundaries],
    ['summaries', sheet.summaries],
  ] as const)
    for (const [i, group] of groups.entries()) {
      const path = `$.sheets[0].${kind}[${i}]`;
      register(group.id, path);
      group.topicIds.forEach((id) => ref(id, path));
      const positions = group.topicIds.map((id) => nodes.get(id));
      if (positions.every((p) => p !== undefined)) {
        const order = positions.map((p) => p!.index).sort((a, b) => a - b);
        const contiguous =
          positions[0]!.parent !== null &&
          positions.every((p) => p!.parent === positions[0]!.parent) &&
          order.every((n, i) => n === order[0]! + i);
        if (group.nativeRangeStatus !== (contiguous ? 'contiguous' : 'requiresReview'))
          issue('PMD_CANDIDATE_GROUP', path, 'Incorrect native range status');
      }
    }
  for (const reference of references)
    if (!nodes.has(reference.id))
      issue('PMD_CANDIDATE_REFERENCE', reference.path, `Unknown topic: ${reference.id}`);
  for (const id of assets.keys())
    if (!usedAssets.has(id)) issue('PMD_CANDIDATE_ASSET', '$.assets', `Unused PMD resource: ${id}`);
  const styleIds = new Set<string>();
  const priority = [
    'default',
    'structural_rule',
    'first_child',
    'semantic_rule',
    'explicit_style',
    'local_override',
  ];
  for (const [i, style] of candidate.styleRecords.entries()) {
    const path = `$.styleRecords[${i}]`;
    if (
      styleIds.has(style.id) ||
      nodes.get(style.id)?.path !== style.path ||
      style.target !== 'topic'
    )
      issue('PMD_CANDIDATE_STYLE_TARGET', path, 'Invalid or duplicate style target');
    styleIds.add(style.id);
    const defaults = new Map<string, JsonValue>(),
      values = new Map<string, JsonValue>(),
      provenance = new Map<string, string>();
    let previous = -1;
    for (const layer of style.layers) {
      const group = layer.source.split(':')[0]!,
        rank = priority.indexOf(group);
      if (rank < 0 || rank < previous)
        issue('PMD_CANDIDATE_STYLE_ORDER', path, 'Invalid cascade layer order');
      previous = rank;
      for (const op of layer.operations) {
        if (
          op.path.length < 2 ||
          op.path[0] !== 'topic' ||
          op.path.some(
            (part) =>
              !part ||
              part.includes('.') ||
              ['__proto__', 'constructor', 'prototype'].includes(part),
          )
        ) {
          issue('PMD_CANDIDATE_STYLE_PATH', path, 'Invalid property path');
          continue;
        }
        const key = op.path.join('.');
        if (op.action === 'set') {
          values.set(key, op.value);
          if (group === 'default') defaults.set(key, op.value);
        } else if (op.action === 'reset') {
          if (defaults.has(key)) values.set(key, defaults.get(key)!);
          else values.delete(key);
        } else {
          issue('PMD_CANDIDATE_STYLE_OPERATION', path, 'PMD supports set/reset operations only');
          continue;
        }
        provenance.set(key, layer.source);
      }
    }
    try {
      if (!isDeepStrictEqual(nestStyleValues(Object.fromEntries(values)), style.values))
        issue('PMD_CANDIDATE_STYLE_VALUES', path, 'Effective values do not match trace replay');
      const actual = new Map(style.provenance.map((entry) => [entry.path.join('.'), entry.source]));
      if (actual.size !== style.provenance.length || !isDeepStrictEqual(actual, provenance))
        issue('PMD_CANDIDATE_STYLE_PROVENANCE', path, 'Provenance does not match trace replay');
    } catch (error) {
      issue('PMD_CANDIDATE_STYLE_PATH', path, String(error));
    }
  }
  for (const id of nodes.keys())
    if (!styleIds.has(id))
      issue('PMD_CANDIDATE_STYLE_TARGET', '$.styleRecords', `Missing topic style: ${id}`);
  if (
    candidate.pmdSource.path !== candidate.document.source ||
    sourceDigest(candidate.pmdSource.text) !== candidate.pmdSource.sha256
  )
    issue('PMD_CANDIDATE_SOURCE_DIGEST', '$.pmdSource', 'Source identity or digest differs');
  const catalog = candidate.styleDefinitions.catalog;
  if (
    catalog &&
    (catalog.data.catalog_id !== catalog.id || catalog.data.catalog_version !== catalog.version)
  )
    issue(
      'PMD_CANDIDATE_CATALOG',
      '$.styleDefinitions.catalog',
      'Catalog identity/version differs',
    );
  return { valid: diagnostics.length === 0, diagnostics };
}

/** Also reparse the exact PMD and catalog retained in the envelope to reject semantic drift. */
export function validatePmdConvergentCandidate(input: unknown): PmdCandidateValidationResult {
  const result = validatePmdCandidateStructure(input);
  if (!result.valid) return result;
  const candidate = jsonObject(input) as unknown as PmdConvergentCandidate;
  try {
    const { candidate: expected } = buildPmdCandidate(
      candidate.pmdSource.text,
      candidate.pmdSource.path,
      candidate.styleDefinitions.catalog
        ? { catalog: candidate.styleDefinitions.catalog.data }
        : {},
    );
    if (!isDeepStrictEqual(expected, candidate))
      return {
        valid: false,
        diagnostics: [
          {
            code: 'PMD_CANDIDATE_SOURCE_MISMATCH',
            path: '$',
            message: 'Candidate differs from the original PMD and catalog',
          },
        ],
      };
  } catch (error) {
    return {
      valid: false,
      diagnostics: [
        { code: 'PMD_CANDIDATE_SOURCE_REPLAY', path: '$.pmdSource', message: String(error) },
      ],
    };
  }
  return result;
}
