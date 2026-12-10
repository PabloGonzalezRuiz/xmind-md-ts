// Experimental inbound topology projection. Inputs must pass their original schemas.
type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
type Obj = { [key: string]: Json };
type Link = { id?: string; kind: string; target: string; title?: string | null };
type Topic = { id: string; title: string; semanticRole?: string; kind?: string; children: Topic[]; links: Link[]; structure?: { type: 'treeTable'; rows: string[][] } };
export type Candidate = { profile: 'convergence-topology-draft'; origin: 'python-ir-1.0' | 'python-ir-1.1' | 'typescript-ir-1.0'; documentId: string; sheets: { id: string; title: string; root: Topic }[]; legacySource: Obj };

function object(value: Json | undefined): Obj {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Expected object');
  return value;
}
function string(value: Json | undefined): string {
  if (typeof value !== 'string') throw new Error('Expected string');
  return value;
}
function array(value: Json | undefined): Json[] {
  if (!Array.isArray(value)) throw new Error('Expected array');
  return value;
}

export function migrateTopology(input: Obj): Candidate {
  const py = input.ir_version === '1.0.0' || input.ir_version === '1.1.0';
  if (!py && input.irVersion !== '1.0.0') throw new Error('Unsupported source IR');
  if (py && input.irVersion !== undefined) throw new Error('Ambiguous source IR');
  const ids = new Set<string>();
  const references: Link[] = [];
  function visit(value: Json | undefined): Topic {
    const node = object(value);
    const id = string(node.id);
    if (!id || ids.has(id)) throw new Error('Duplicate or empty topic ID: ' + id);
    ids.add(id);
    const links: Link[] = py ? array(node.links).map((value) => {
      const l = object(value);
      return { id: string(l.id), kind: string(l.kind), target: string(l.target), ...(typeof l.title==='string'||l.title===null?{title:l.title}:{}) };
    }) : typeof node.hyperlink === 'string' ? [{ kind: node.hyperlink.startsWith('topic:') ? 'topic' : 'uri', target: node.hyperlink.startsWith('topic:') ? node.hyperlink.slice(6) : node.hyperlink }] : [];
    references.push(...links);
    const topic: Topic = { id, title: string(node.title), children: array(node.children).map(visit), links };
    const role = py ? node.semantic_role : node.role;
    if (typeof role === 'string') topic.semanticRole = role;
    if (py && typeof node.kind === 'string') topic.kind = node.kind;
    if (py && node.structure !== undefined) {
      const s = object(node.structure);
      if (s.type !== 'tree_table') throw new Error('Unsupported compound structure');
      const rows = array(s.rows).map((row) => array(object(row).cells).map((cell) => string(object(cell).topic_id)));
      const children = new Set(topic.children.map((c) => c.id));
      const cells = rows.flat();
      if (!rows.length || rows.some((r) => !r.length) || cells.length !== children.size || new Set(cells).size !== cells.length || cells.some((c) => !children.has(c))) throw new Error('Invalid TreeTable membership: ' + id);
      topic.structure = { type: 'treeTable', rows };
    }
    return topic;
  }
  const sheet = object(input.sheet);
  const root = visit(py ? sheet.root_topic : sheet.rootTopic);
  for (const link of references) {
    if (link.kind === 'topic' && !ids.has(link.target)) throw new Error('Unresolved topic link: ' + link.target);
  }
  return {
    profile: 'convergence-topology-draft',
    origin: py ? input.ir_version === '1.1.0' ? 'python-ir-1.1' : 'python-ir-1.0' : 'typescript-ir-1.0',
    documentId: string(py ? input.id : object(input.document).id),
    sheets: [{ id: string(sheet.id), title: string(sheet.title), root }],
    legacySource: JSON.parse(JSON.stringify(input)) as Obj,
  };
}
