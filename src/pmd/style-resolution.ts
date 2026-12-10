import type { JsonValue } from '../../spec/ir-v1.types.js';
import defaultCatalog from '../../spec/legacy/python-style-catalog.json' with { type: 'json' };
import type { PmdNormalizedDocument, PmdNormalizedTopic } from './document.js';
import { PmdSyntaxError } from './syntax.js';

type Mapping = Record<string, JsonValue>;
type Layer =
  | 'default'
  | 'structural_rule'
  | 'first_child'
  | 'semantic_rule'
  | 'explicit_style'
  | 'local_override';
export interface PmdStyleProvenance {
  layer: Layer;
  sourceId: string;
  reset?: true;
}
export interface PmdEffectiveStyle {
  topicId: string;
  values: Mapping;
  provenance: Record<string, PmdStyleProvenance>;
}
export type PmdStyleOperation =
  { path: string[]; action: 'set'; value: JsonValue } | { path: string[]; action: 'reset' };
export interface PmdStyleTraceLayer {
  source: string;
  operations: PmdStyleOperation[];
}
type Rule = {
  id: string;
  kind: 'semantic' | 'structural';
  match: Mapping;
  style: string;
  priority: number;
};

function bad(line: number, message: string): never {
  throw new PmdSyntaxError('PMD_STYLE_RESOLUTION', line, message);
}
function record(v: unknown): Mapping | undefined {
  return v !== null && typeof v === 'object' && !Array.isArray(v) ? (v as Mapping) : undefined;
}
function flatten(value: unknown, prefix = 'topic', depth = 0): Map<string, JsonValue> {
  if (depth > 64) bad(2, 'Style nesting limit');
  const result = new Map<string, JsonValue>();
  for (const [key, item] of Object.entries(record(value) ?? {})) {
    if (key.includes('.') || ['__proto__', 'constructor', 'prototype'].includes(key))
      bad(2, 'Invalid style path segment');
    const path = `${prefix}.${key}`;
    if (record(item)) for (const [p, v] of flatten(item, path, depth + 1)) result.set(p, v);
    else result.set(path, item);
  }
  return result;
}

/** Experimental PMD cascade, independent from the historical IR-v1 style engine. */
export function resolvePmdEffectiveStyles(
  document: PmdNormalizedDocument,
  suppliedCatalog: unknown = defaultCatalog,
  traces?: Map<string, PmdStyleTraceLayer[]>,
): PmdEffectiveStyle[] {
  const catalog = document.catalog ? record(suppliedCatalog) : undefined;
  const defaults = flatten(record(catalog?.defaults)?.topic);
  const styles = new Map<string, Map<string, JsonValue>>();
  for (const item of Array.isArray(catalog?.styles) ? catalog.styles : []) {
    const style = record(item)!;
    styles.set(style.id as string, flatten(record(style.properties)?.topic));
  }
  const rules: Rule[] = [];
  const ruleIds = new Set<string>();
  if (catalog?.rules !== undefined && !Array.isArray(catalog.rules))
    bad(2, 'Catalog rules must be a list');
  for (const raw of Array.isArray(catalog?.rules) ? catalog.rules : []) {
    const rule = record(raw);
    if (
      !rule ||
      typeof rule.id !== 'string' ||
      !rule.id ||
      ruleIds.has(rule.id) ||
      (rule.kind !== 'semantic' && rule.kind !== 'structural') ||
      typeof rule.style_ref !== 'string' ||
      !styles.has(rule.style_ref) ||
      typeof rule.priority !== 'number' ||
      !Number.isInteger(rule.priority)
    )
      bad(2, 'Invalid or duplicate catalog rule');
    const match = record(rule.match);
    if (
      !match ||
      !Object.keys(match).length ||
      Object.entries(match).some(
        ([k, v]) =>
          !['semantic_role', 'structure_type', 'relation'].includes(k) ||
          typeof v !== 'string' ||
          !v,
      )
    )
      bad(2, `Unsupported rule predicate: ${rule.id}`);
    ruleIds.add(rule.id);
    rules.push({
      id: rule.id,
      kind: rule.kind,
      match,
      style: rule.style_ref,
      priority: rule.priority,
    });
  }
  const policy = record(catalog?.inheritance);
  const inheritance = document.inheritance === 'catalog' && policy?.enabled === true;
  if (
    inheritance &&
    (policy.mode !== 'first_child' ||
      policy.property_mode !== 'missing_only' ||
      policy.source !== 'first_child_resolved_style' ||
      !Array.isArray(policy.scopes) ||
      policy.scopes.some(
        (scope) => scope !== 'direct_children' && scope !== 'tree_table_row_cells',
      ))
  )
    bad(2, 'Unsupported catalog inheritance policy');
  const scopes = new Set(Array.isArray(policy?.scopes) ? policy.scopes : []);
  const knownPaths = new Set([
    ...defaults.keys(),
    ...[...styles.values()].flatMap((values) => [...values.keys()]),
  ]);
  const resolved: PmdEffectiveStyle[] = [];

  function resolve(
    topic: PmdNormalizedTopic,
    isCell: boolean,
    source?: PmdEffectiveStyle,
  ): PmdEffectiveStyle {
    const values = new Map<string, JsonValue>();
    const provenance = new Map<string, PmdStyleProvenance>();
    const layers: PmdStyleTraceLayer[] = [];
    const note = (path: string, value: JsonValue, layer: Layer, sourceId: string) => {
      if (!traces) return;
      const source = `${layer}:${sourceId}`;
      let current = layers.at(-1);
      if (current?.source !== source) {
        current = { source, operations: [] };
        layers.push(current);
      }
      current.operations.push(
        value === null
          ? { path: path.split('.'), action: 'reset' }
          : { path: path.split('.'), action: 'set', value },
      );
    };
    const write = (path: string, value: JsonValue, layer: Layer, sourceId: string) => {
      const paths =
        value === null ? [...knownPaths].filter((known) => known.startsWith(path + '.')) : [];
      for (const actual of paths.length ? paths : [path]) {
        note(actual, value, layer, sourceId);
        if (value === null) {
          if (defaults.has(actual) && defaults.get(actual) !== null)
            values.set(actual, defaults.get(actual)!);
          else values.delete(actual);
          provenance.set(actual, { layer, sourceId, reset: true });
        } else {
          values.set(actual, value);
          provenance.set(actual, { layer, sourceId });
        }
      }
    };
    const apply = (entries: Map<string, JsonValue>, layer: Layer, sourceId: string) => {
      for (const [path, value] of entries) write(path, value, layer, sourceId);
    };
    const applyRules = (family: Rule['kind']) => {
      const context: Record<string, string | undefined> = {
        semantic_role: topic.semanticRole,
        structure_type: isCell ? 'tree_table' : undefined,
        relation: isCell ? 'cell' : undefined,
      };
      const matches = rules.filter(
        (rule) =>
          rule.kind === family &&
          Object.entries(rule.match).every(([key, value]) => context[key] === value),
      );
      if (!matches.length) return;
      const priority = Math.max(...matches.map((rule) => rule.priority));
      const selected = new Map<string, { value: JsonValue; sources: string[] }>();
      for (const rule of matches.filter((rule) => rule.priority === priority))
        for (const [path, value] of styles.get(rule.style)!) {
          const existing = selected.get(path);
          if (existing && JSON.stringify(existing.value) !== JSON.stringify(value))
            bad(
              topic.source.startLine,
              `Ambiguous ${family} rule property ${path}: ${[...existing.sources, rule.id].join(', ')}`,
            );
          if (existing) existing.sources.push(rule.id);
          else selected.set(path, { value, sources: [rule.id] });
        }
      for (const [path, { value, sources }] of selected)
        write(
          path,
          value,
          family === 'semantic' ? 'semantic_rule' : 'structural_rule',
          sources.sort().join(','),
        );
    };
    apply(defaults, 'default', document.catalog?.id ?? 'no-catalog');
    applyRules('structural');
    if (source)
      for (const [path, value] of Object.entries(source.values)) {
        values.set(path, value);
        provenance.set(path, { layer: 'first_child', sourceId: source.topicId });
        note(path, value, 'first_child', source.topicId);
      }
    applyRules('semantic');
    if (topic.style.styleRef !== undefined)
      apply(styles.get(topic.style.styleRef)!, 'explicit_style', topic.style.styleRef);
    apply(flatten(record(topic.style.overrides)?.topic), 'local_override', topic.id);
    const result = {
      topicId: topic.id,
      values: Object.fromEntries(values),
      provenance: Object.fromEntries(provenance),
    };
    resolved.push(result);
    traces?.set(topic.id, layers);
    const childById = new Map(topic.children.map((child) => [child.id, child]));
    const groups = topic.structure
      ? topic.structure.rows.map((row) => row.map((id) => childById.get(id)!))
      : [topic.children];
    const groupInheritance =
      inheritance && scopes.has(topic.structure ? 'tree_table_row_cells' : 'direct_children');
    for (const group of groups) {
      let first: PmdEffectiveStyle | undefined;
      for (const child of group) {
        const own = resolve(child, !!topic.structure, groupInheritance ? first : undefined);
        first ??= own;
      }
    }
    return result;
  }
  resolve(document.sheet.root, false);
  return resolved;
}
