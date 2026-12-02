import { createRequire } from 'node:module';
import type { AnySchema } from 'ajv2020';
import type { JsonValue } from '../../spec/ir-v1.types.js';
import defaultCatalog from '../../spec/legacy/python-style-catalog.json' with { type: 'json' };
import catalogSchema from '../../spec/legacy/python-style-catalog.schema.json' with { type: 'json' };
import { PmdSyntaxError, type PmdSyntax } from './syntax.js';

type Mapping = Record<string, JsonValue>;
type ValueKind = 'string' | 'number' | 'boolean' | 'array';
type Shape = Map<string, Shape | Set<ValueKind>>;

export interface PmdStyleDeclaration {
  topicId: string;
  semanticRole?: string;
  styleRef?: string;
  roleStyleRef?: string;
  overrides?: Mapping;
}

export interface PmdStyleProjection {
  catalog?: { id: string; version: string };
  inheritance: 'catalog' | 'none';
  topics: PmdStyleDeclaration[];
}

function bad(line: number, message: string): never {
  throw new PmdSyntaxError('PMD_CATALOG', line, message);
}

function record(value: unknown): Mapping | undefined {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Mapping)
    : undefined;
}

function kind(value: JsonValue): ValueKind | undefined {
  if (Array.isArray(value)) return 'array';
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean')
    return typeof value as ValueKind;
  return undefined;
}

function mergeShape(shape: Shape, data: unknown, depth = 0): void {
  if (depth > 64) bad(2, 'Catalog property nesting limit');
  const values = record(data);
  if (!values) return;
  for (const [key, value] of Object.entries(values)) {
    const type = kind(value);
    if (type) {
      const current = shape.get(key) ?? new Set<ValueKind>();
      if (!(current instanceof Set)) bad(2, `Conflicting catalog property: ${key}`);
      current.add(type);
      shape.set(key, current);
    } else if (record(value)) {
      const current = shape.get(key) ?? new Map();
      if (!(current instanceof Map)) bad(2, `Conflicting catalog property: ${key}`);
      shape.set(key, current);
      mergeShape(current, value, depth + 1);
    }
  }
}

function validateOverrides(value: Mapping, shape: Shape, path: string, line: number): void {
  for (const [key, item] of Object.entries(value)) {
    const expected = shape.get(key);
    const name = `${path}.${key}`;
    if (!expected) bad(line, `Unknown catalog property: ${name}`);
    if (item === null) continue;
    if (expected instanceof Map) {
      const nested = record(item);
      if (!nested) bad(line, `Expected mapping: ${name}`);
      validateOverrides(nested, expected, name, line);
    } else {
      const actual = kind(item);
      if (!actual || !expected.has(actual)) bad(line, `Invalid type: ${name}`);
    }
  }
}

const require = createRequire(import.meta.url);
const Ajv = require('ajv2020/dist/2020.js') as new (options: object) => {
  compile(schema: AnySchema): ((input: unknown) => boolean) & { errors?: unknown };
};
const validateReferenceTopic = new Ajv({ strict: false, allErrors: true }).compile({
  $defs: catalogSchema.$defs,
  $ref: '#/$defs/topicProperties',
} as AnySchema);

function validateReferenceOverrides(value: Mapping, line: number): void {
  // Whole-group null is a supported reset; the reference schema defines leaf constraints.
  const checked = Object.fromEntries(
    Object.entries(value).map(([key, item]) => [key, item === null ? {} : item]),
  );
  if (!validateReferenceTopic(checked))
    bad(
      line,
      `Invalid reference catalog property: ${JSON.stringify(validateReferenceTopic.errors)}`,
    );
}

/** Validate catalog declarations and preserve unresolved style inputs. No visual cascade is claimed. */
export function projectPmdStyles(
  syntax: PmdSyntax,
  suppliedCatalog: unknown = defaultCatalog,
): PmdStyleProjection {
  const reference = record(syntax.metadata.catalog);
  const referenceProfile = reference?.id === 'xmind-md.study' && reference.version === '1.0.0';
  const inheritance = record(syntax.metadata.inheritance)?.mode === 'none' ? 'none' : 'catalog';
  const roles = new Map<string, string | undefined>();
  const styles = new Set<string>();
  const shape: Shape = new Map();
  if (reference) {
    const catalog = record(suppliedCatalog);
    if (
      !catalog ||
      catalog.catalog_id !== reference.id ||
      catalog.catalog_version !== reference.version
    )
      bad(2, 'Catalog identity/version mismatch');
    if (!Array.isArray(catalog.roles) || !Array.isArray(catalog.styles))
      bad(2, 'Catalog roles and styles must be lists');
    mergeShape(shape, record(catalog.defaults)?.topic);
    const defaultTopic = record(record(catalog.defaults)?.topic);
    if (referenceProfile && defaultTopic) validateReferenceOverrides(defaultTopic, 2);
    const applicable = (definition: Mapping, type: string) => {
      if (
        definition.applies_to !== undefined &&
        (!Array.isArray(definition.applies_to) || !definition.applies_to.includes('topic'))
      )
        bad(2, `${type} is not applicable to topics`);
    };
    for (const item of catalog.styles) {
      const style = record(item);
      if (!style || typeof style.id !== 'string' || !style.id || styles.has(style.id))
        bad(2, 'Invalid or duplicate catalog style ID');
      applicable(style, style.id);
      styles.add(style.id);
      mergeShape(shape, record(style.properties)?.topic);
      const styleTopic = record(record(style.properties)?.topic);
      if (referenceProfile && styleTopic) validateReferenceOverrides(styleTopic, 2);
    }
    for (const item of catalog.roles) {
      const role = record(item);
      if (!role || typeof role.id !== 'string' || !role.id || roles.has(role.id))
        bad(2, 'Invalid or duplicate catalog role ID');
      applicable(role, role.id);
      const styleRef = role.style_ref;
      if (
        styleRef !== undefined &&
        styleRef !== null &&
        (typeof styleRef !== 'string' || !styles.has(styleRef))
      )
        bad(2, `Unknown role style: ${role.id}`);
      roles.set(role.id, typeof styleRef === 'string' ? styleRef : undefined);
    }
  }
  const topics = syntax.topics.map((topic): PmdStyleDeclaration => {
    const { role, style_ref: styleRef, style_overrides: overrides } = topic.properties;
    const result: PmdStyleDeclaration = { topicId: topic.id };
    if (typeof role === 'string') {
      if (!roles.has(role)) bad(topic.line, `Unknown catalog role: ${role}`);
      result.semanticRole = role;
      const roleStyleRef = roles.get(role);
      if (roleStyleRef !== undefined) result.roleStyleRef = roleStyleRef;
    }
    if (typeof styleRef === 'string') {
      if (!styles.has(styleRef)) bad(topic.line, `Unknown catalog style: ${styleRef}`);
      result.styleRef = styleRef;
    }
    if (overrides !== undefined) {
      const declared = record(overrides)!;
      const topicOverrides = record(declared.topic);
      if (reference && topicOverrides) {
        if (referenceProfile) validateReferenceOverrides(topicOverrides, topic.line);
        else validateOverrides(topicOverrides, shape, 'style_overrides.topic', topic.line);
      }
      result.overrides = declared;
    }
    return result;
  });
  return {
    ...(reference
      ? { catalog: { id: reference.id as string, version: reference.version as string } }
      : {}),
    inheritance,
    topics,
  };
}
