import type { NativeEnvelope, NativeObject, NativeValue } from './native-envelope.js';

export type NativeIdentityKind =
  | 'sheet'
  | 'topic'
  | 'relationship'
  | 'summary'
  | 'boundary'
  | 'marker-group'
  | 'marker'
  | 'style'
  | 'theme-style';
export type NativePath = readonly (string | number)[];
export interface NativeIdentityRecord {
  readonly kind: NativeIdentityKind;
  readonly scope: string;
  readonly id: string | null;
  readonly key: string;
  readonly path: NativePath;
  readonly ownerKey: string;
}
export interface NativeIdentityReference {
  readonly ownerKey: string;
  readonly path: NativePath;
  readonly kind: 'topic' | 'marker' | 'resource';
  readonly value: string;
  readonly status: 'resolved' | 'missing' | 'ambiguous' | 'unclassified';
  readonly targets: readonly string[];
}
export interface NativeGroupMembership {
  readonly key: string;
  readonly kind: 'summary' | 'boundary';
  readonly range: NativeValue | undefined;
  readonly status: 'resolved' | 'invalid' | 'unclassified';
  readonly memberKeys: readonly string[];
}
export interface NativeIdentityIssue {
  readonly code: string;
  readonly key: string;
  readonly detail: string;
}
export interface NativeIdentityIndex {
  readonly profile: 'xmind-native-identities-draft-1';
  readonly archiveSha256: string;
  readonly identities: readonly NativeIdentityRecord[];
  readonly references: readonly NativeIdentityReference[];
  readonly groups: readonly NativeGroupMembership[];
  readonly resources: readonly {
    readonly name: string;
    readonly sha256: string;
    readonly bytes: number;
  }[];
  readonly issues: readonly NativeIdentityIssue[];
  find(kind: NativeIdentityKind, scope: string, id: string): readonly NativeIdentityRecord[];
}

const object = (v: NativeValue | undefined): v is NativeObject =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const records = (v: NativeValue | undefined): [number, NativeObject][] =>
  Array.isArray(v)
    ? v.flatMap((item, i) => (object(item) ? [[i, item] as [number, NativeObject]] : []))
    : [];
const idOf = (value: NativeValue | undefined): string | null =>
  typeof value === 'string' && value.length ? value : null;
const lookupKey = (kind: NativeIdentityKind, scope: string, id: string) =>
  JSON.stringify([kind, scope, id]);
function freeze<T>(value: T): T {
  const pending: unknown[] = [value];
  while (pending.length) {
    const item = pending.pop();
    if (!item || typeof item !== 'object' || Object.isFrozen(item)) continue;
    Object.freeze(item);
    for (const child of Object.values(item))
      if (child && typeof child === 'object') pending.push(child);
  }
  return value;
}

/** Index only explicitly observed identity/reference fields, never opaque extension values or labels. */
export function indexNativeIdentities(model: NativeEnvelope): NativeIdentityIndex {
  const identities: NativeIdentityRecord[] = [];
  const references: NativeIdentityReference[] = [];
  const groups: NativeGroupMembership[] = [];
  const issues: NativeIdentityIssue[] = [];
  const lookup = new Map<string, NativeIdentityRecord[]>();
  const issue = (code: string, key: string, detail: string) => issues.push({ code, key, detail });
  const register = (
    kind: NativeIdentityKind,
    scope: string,
    id: NativeValue | undefined,
    path: NativePath,
    ownerKey: string,
    key = `${kind}:${JSON.stringify(path)}`,
  ) => {
    const record = { kind, scope, id: idOf(id), path: [...path], ownerKey, key };
    identities.push(record);
    if (record.id === null) issue('XMIND_ID_MISSING', key, kind);
    else {
      const k = lookupKey(kind, scope, record.id);
      const list = lookup.get(k) ?? [];
      list.push(record);
      lookup.set(k, list);
    }
    return record;
  };
  const find = (
    kind: NativeIdentityKind,
    scope: string,
    id: string,
  ): readonly NativeIdentityRecord[] =>
    Object.freeze([...(lookup.get(lookupKey(kind, scope, id)) ?? [])]);
  const typedRef = (
    kind: 'topic' | 'marker',
    scope: string,
    ownerKey: string,
    path: NativePath,
    value: NativeValue | undefined,
  ) => {
    if (typeof value !== 'string' || !value) {
      issue('XMIND_REFERENCE_INVALID', ownerKey, JSON.stringify(path));
      return;
    }
    const matches = find(kind, scope, value);
    const status =
      matches.length > 1
        ? 'ambiguous'
        : matches.length === 1
          ? 'resolved'
          : kind === 'marker'
            ? 'unclassified'
            : 'missing';
    references.push({
      kind,
      ownerKey,
      path: [...path],
      value,
      status,
      targets: matches.map((m) => m.key),
    });
    if (status === 'missing' || status === 'ambiguous')
      issue(
        status === 'missing' ? 'XMIND_REFERENCE_MISSING' : 'XMIND_REFERENCE_AMBIGUOUS',
        ownerKey,
        value,
      );
  };
  const resourceNames = new Set(model.entries.filter((e) => !e.directory).map((e) => e.name));
  const resourceRef = (ownerKey: string, path: NativePath, value: NativeValue | undefined) => {
    if (typeof value !== 'string') return;
    const entry =
      value.startsWith('xap:resources/') || value.startsWith('xap:attachments/')
        ? value.slice(4)
        : value.startsWith('resources/') || value.startsWith('attachments/')
          ? value
          : null;
    const status =
      entry === null ? 'unclassified' : resourceNames.has(entry) ? 'resolved' : 'missing';
    references.push({
      kind: 'resource',
      ownerKey,
      path: [...path],
      value,
      status,
      targets: status === 'resolved' ? [entry!] : [],
    });
    if (status === 'missing') issue('XMIND_RESOURCE_MISSING', ownerKey, value);
  };
  // Pass 1: inventory, using sheet scope even where IDs repeat in other sheets.
  for (const sheet of model.sheets) {
    register('sheet', 'document', sheet.raw.id, sheet.path, sheet.key, sheet.key);
    for (const topic of sheet.topics) {
      register('topic', sheet.key, topic.raw.id, topic.path, topic.key, topic.key);
      if (object(topic.raw.style))
        register('style', topic.key, topic.raw.style.id, [...topic.path, 'style'], topic.key);
      for (const [i, s] of records(topic.raw.summaries))
        register('summary', sheet.key, s.id, [...topic.path, 'summaries', i], topic.key);
      for (const [i, b] of records(topic.raw.boundaries))
        register('boundary', sheet.key, b.id, [...topic.path, 'boundaries', i], topic.key);
    }
    if (object(sheet.raw.style))
      register('style', sheet.key, sheet.raw.style.id, [...sheet.path, 'style'], sheet.key);
    if (object(sheet.raw.theme))
      for (const [name, value] of Object.entries(sheet.raw.theme))
        if (object(value) && Object.hasOwn(value, 'id'))
          register(
            'theme-style',
            `${sheet.key}:theme:${name}`,
            value.id,
            [...sheet.path, 'theme', name],
            sheet.key,
          );
    for (const [i, r] of records(sheet.raw.relationships))
      register('relationship', sheet.key, r.id, [...sheet.path, 'relationships', i], sheet.key);
    for (const [i, g] of records(sheet.raw.customMarkerGroups)) {
      const group = register(
        'marker-group',
        sheet.key,
        g.id,
        [...sheet.path, 'customMarkerGroups', i],
        sheet.key,
      );
      for (const [j, m] of records(g.markers))
        register('marker', sheet.key, m.id, [...group.path, 'markers', j], group.key);
    }
  }
  for (const list of lookup.values())
    if (list.length > 1)
      for (const item of list) issue('XMIND_ID_DUPLICATE', item.key, `${item.kind}:${item.id}`);
  // Pass 2: resolve references and interval membership against exact native positions.
  for (const sheet of model.sheets) {
    const topicByPath = new Map(sheet.topics.map((t) => [JSON.stringify(t.path), t.key]));
    const topicByKey = new Map(sheet.topics.map((t) => [t.key, t]));
    const groupMembership = (
      kind: 'summary' | 'boundary',
      ownerKey: string,
      ownerPath: NativePath,
      raw: NativeObject,
      path: NativePath,
      descriptor: NativeObject,
    ) => {
      const key = `${kind}:${JSON.stringify(path)}`;
      const range = descriptor.range;
      const match = typeof range === 'string' ? /^\((\d+),(\d+)\)$/.exec(range) : null;
      const attached =
        object(raw.children) && Array.isArray(raw.children.attached) ? raw.children.attached : [];
      const members: string[] = [];
      let status: NativeGroupMembership['status'] = 'unclassified';
      if (match) {
        const start = Number(match[1]),
          end = Number(match[2]);
        status =
          Number.isSafeInteger(start) &&
          Number.isSafeInteger(end) &&
          start <= end &&
          end < attached.length
            ? 'resolved'
            : 'invalid';
        if (status === 'resolved')
          for (let i = start; i <= end; i++) {
            const member = topicByPath.get(
              JSON.stringify([...ownerPath, 'children', 'attached', i]),
            );
            if (!member) {
              status = 'invalid';
              break;
            }
            members.push(member);
          }
      }
      if (status !== 'resolved') issue('XMIND_GROUP_RANGE', key, status);
      groups.push({ key, kind, range, status, memberKeys: status === 'resolved' ? members : [] });
      if (kind === 'summary') {
        typedRef('topic', sheet.key, key, [...path, 'topicId'], descriptor.topicId);
        const target =
          typeof descriptor.topicId === 'string'
            ? find('topic', sheet.key, descriptor.topicId)
            : [];
        if (
          target.length === 1 &&
          !(
            topicByKey.get(target[0]!.key)?.parentKey === ownerKey &&
            topicByKey.get(target[0]!.key)?.collection === 'summary'
          )
        )
          issue(
            'XMIND_SUMMARY_OWNER',
            key,
            'El topic de resumen no pertenece a la colección summary del propietario.',
          );
      }
    };
    for (const [i, r] of records(sheet.raw.relationships)) {
      const path = [...sheet.path, 'relationships', i],
        key = `relationship:${JSON.stringify(path)}`;
      typedRef('topic', sheet.key, key, [...path, 'end1Id'], r.end1Id);
      typedRef('topic', sheet.key, key, [...path, 'end2Id'], r.end2Id);
    }
    for (const topic of sheet.topics) {
      for (const [i, m] of records(topic.raw.markers))
        typedRef(
          'marker',
          sheet.key,
          topic.key,
          [...topic.path, 'markers', i, 'markerId'],
          m.markerId,
        );
      if (object(topic.raw.image))
        resourceRef(topic.key, [...topic.path, 'image', 'src'], topic.raw.image.src);
      resourceRef(topic.key, [...topic.path, 'href'], topic.raw.href);
      for (const [i, s] of records(topic.raw.summaries))
        groupMembership(
          'summary',
          topic.key,
          topic.path,
          topic.raw,
          [...topic.path, 'summaries', i],
          s,
        );
      for (const [i, b] of records(topic.raw.boundaries))
        groupMembership(
          'boundary',
          topic.key,
          topic.path,
          topic.raw,
          [...topic.path, 'boundaries', i],
          b,
        );
    }
    for (const [i, g] of records(sheet.raw.customMarkerGroups))
      for (const [j, m] of records(g.markers)) {
        const path = [...sheet.path, 'customMarkerGroups', i, 'markers', j];
        resourceRef(`marker:${JSON.stringify(path)}`, [...path, 'resource'], m.resource);
      }
  }
  return freeze({
    profile: 'xmind-native-identities-draft-1' as const,
    archiveSha256: model.archiveSha256,
    identities,
    references,
    groups,
    resources: model.entries
      .filter((e) => !e.directory)
      .map((e) => ({ name: e.name, sha256: e.sha256, bytes: e.bytes })),
    issues,
    find,
  });
}

export interface NativeIdentityChange {
  readonly sheetId: string;
  readonly topicId: string;
  readonly status: 'matched' | 'new' | 'absent' | 'ambiguous';
  readonly beforeKeys: readonly string[];
  readonly afterKeys: readonly string[];
  readonly pathChanged: boolean | null;
  readonly titleChanged: boolean | null;
}
/** Compare snapshots only when both sheet and topic identities are unambiguous. Absence is not a deletion decision. */
export function compareNativeTopicIdentities(
  before: NativeEnvelope,
  after: NativeEnvelope,
): readonly NativeIdentityChange[] {
  const grouped = (model: NativeEnvelope) => {
    const sheets = new Map<string, (typeof model.sheets)[number][]>();
    for (const sheet of model.sheets)
      if (sheet.id) {
        const list = sheets.get(sheet.id) ?? [];
        list.push(sheet);
        sheets.set(sheet.id, list);
      }
    return sheets;
  };
  const a = grouped(before),
    b = grouped(after);
  const result: NativeIdentityChange[] = [];
  for (const sheetId of new Set([...a.keys(), ...b.keys()])) {
    const left = a.get(sheetId) ?? [],
      right = b.get(sheetId) ?? [];
    const topics = (sheets: typeof left) => {
      const index = new Map<string, (typeof left)[number]['topics'][number][]>();
      for (const s of sheets)
        for (const t of s.topics)
          if (t.id) {
            const list = index.get(t.id) ?? [];
            list.push(t);
            index.set(t.id, list);
          }
      return index;
    };
    const t1 = topics(left),
      t2 = topics(right);
    for (const topicId of new Set([...t1.keys(), ...t2.keys()])) {
      const l = t1.get(topicId) ?? [],
        r = t2.get(topicId) ?? [];
      const status: NativeIdentityChange['status'] =
        left.length > 1 || right.length > 1 || l.length > 1 || r.length > 1
          ? 'ambiguous'
          : l.length && r.length
            ? 'matched'
            : l.length
              ? 'absent'
              : 'new';
      result.push({
        sheetId,
        topicId,
        status,
        beforeKeys: l.map((t) => t.key),
        afterKeys: r.map((t) => t.key),
        pathChanged:
          status === 'matched' ? JSON.stringify(l[0]!.path) !== JSON.stringify(r[0]!.path) : null,
        titleChanged: status === 'matched' ? l[0]!.title !== r[0]!.title : null,
      });
    }
  }
  return freeze(result);
}
