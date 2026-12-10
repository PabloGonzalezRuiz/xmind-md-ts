// Experimental canonical content projection. Original fields remain in the audit snapshot.
// Inputs are validated against their source schema by the laboratory.
import { normalizeGroups } from './groups.ts';
import type { Relationship, Group } from './groups.ts';
import { migrateTopology } from './topology.ts';
import type { Candidate } from './topology.ts';

type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
type Obj = { [key: string]: Json };
type Block = { type: string; [key: string]: Json };
type Asset = { id: string; uri: string; kind: string; [key: string]: Json };
type Topic = Candidate['sheets'][number]['root'];
type RichTopic = Omit<Topic, 'children'> & { children: RichTopic[]; content: Block[]; annotations: Obj; resources: Obj; extensions?: Obj; source?: Obj; layout?: Obj; style?: Obj };
export type RichCandidate = Omit<Candidate, 'profile' | 'sheets'> & { profile: 'convergence-content-draft'; sheets: { id: string; title: string; root: RichTopic; metadata?: Obj; layout?: Obj; settings?: Obj; defaultStyleSetId?: string; relationships: Relationship[]; boundaries: Group[]; summaries: Group[] }[]; assets: Asset[]; document: Obj; styleDefinitions: Obj; extensions?: Obj };

function obj(v: Json | undefined): Obj {
  if (!v || typeof v !== 'object' || Array.isArray(v)) throw Error('Expected object');
  return v;
}
function arr(v: Json | undefined): Json[] {
  if (!Array.isArray(v)) throw Error('Expected array');
  return v;
}
function str(v: Json | undefined): string {
  if (typeof v !== 'string') throw Error('Expected string');
  return v;
}
function copyFields(source: Obj, keys: string[]): Obj {
  return Object.fromEntries(keys.filter(k => source[k] !== undefined).map(k => [k, source[k]!]));
}
function rename(source: Obj, pairs: [string, string][]): Obj {
  return Object.fromEntries(pairs.filter(([k]) => source[k] !== undefined).map(([k, v]) => [v, source[k]!]));
}

export function migrateContent(input: Obj): RichCandidate {
  const topology = migrateTopology(input);
  const py = topology.origin.startsWith('python');
  const ids = new Set<string>();
  const declaredAssets = new Map<string, Asset>();
  const uses: { id: string; kind?: string }[] = [];
  const topicLinks: string[] = [];
  function register(id: string) {
    if (!id || ids.has(id)) throw Error('Duplicate or empty entity ID: ' + id);
    ids.add(id);
  }
  register(topology.documentId);
  register(topology.sheets[0]!.id);
  function collect(t: Topic) { register(t.id); t.children.forEach(collect); }
  collect(topology.sheets[0]!.root);
  const topicIds = new Set<string>();
  function collectTopics(t: Topic) { topicIds.add(t.id); t.children.forEach(collectTopics); }
  collectTopics(topology.sheets[0]!.root);
  const entries: [string, Obj][] = py ? Object.entries(obj(input.assets)).map(([id,a]) => [id,obj(a)]) : arr(input.assets).map(a => [str(obj(a).id),obj(a)]);
  for (const [id,a] of entries) {
    register(id);
    declaredAssets.set(id,{id,uri:str(py?a.path:a.uri),kind:py?str(a.kind):'unspecified',...copyFields(a,['name','size','sha256','metadata','alt','title','mediaType']),...rename(a,[['mime_type','mediaType']])});
  }
  function link(v: Json): Obj {
    if (typeof v === 'string') {
      if (v.startsWith('topic:')) { const target=v.slice(6); topicLinks.push(target); return {kind:'topic',target}; }
      return {kind:'uri',target:v};
    }
    const l=obj(v);
    const kind=str(l.kind), target=str(l.target);
    if (kind==='topic') topicLinks.push(target);
    return {kind,target,...copyFields(l,['title'])};
  }
  function run(v: Json): Obj {
    const r=obj(v);
    const out: Obj={text:str(r.text),...copyFields(r,['marks','style'])};
    if (r.link!==undefined) out.link=r.link===null?null:link(r.link);
    return out;
  }
  function blocks(v: Json | undefined): Block[] { return arr(v).map(block); }
  function item(v: Json): Obj {
    const i=obj(v);
    const out: Obj={blocks:blocks(py?i.content:i.blocks)};
    if (py) out.children=arr(i.children).map(item);
    return out;
  }
  function block(v: Json): Block {
    const b=obj(v), type=str(b.type);
    const common=copyFields(b,['id','style','sourcePosition']);
    if (typeof b.id==='string') register(b.id);
    switch(type) {
      case 'paragraph': return {type,...common,runs:b.runs!==undefined?arr(b.runs).map(run):[{text:str(b.text)}],...copyFields(b,['text'])};
      case 'list': return {type,...common,ordered:b.ordered!,items:arr(b.items).map(item),...copyFields(b,['start'])};
      case 'table': return {type,...common,...copyFields(b,['columns','alignments']),rows:arr(b.rows).map(row=>{const r=obj(row);return {...copyFields(r,['header']),cells:arr(r.cells).map(cell=>{const c=obj(cell);return {blocks:blocks(py?c.content:c.blocks),...copyFields(c,['colspan','rowspan','style'])};})};})};
      case 'code': return {type,...common,value:str(py?b.code:b.value),...copyFields(b,['language','caption'])};
      case 'quote': return {type,...common,blocks:py?[{type:'paragraph',runs:[{text:str(b.text)}]}]:blocks(b.blocks),...copyFields(b,['attribution'])};
      case 'image': {const assetId=str(py?b.asset_id:b.assetId);uses.push({id:assetId,kind:'image'});return {type,...common,assetId,...copyFields(b,['alt','title','caption'])};}
      case 'equation': return {type,...common,expression:str(b.expression),...copyFields(b,['notation'])};
      case 'raw': return {type,...common,format:str(b.format),data:b.data!,...rename(b,[['mime_type','mediaType']])};
      case 'divider': case 'thematicBreak': return {type:'thematicBreak',...common};
      default: throw Error('Unsupported content block: '+type);
    }
  }
  function visit(t:Topic, raw:Obj):RichTopic {
    const content=blocks(raw.content);
    const annotations:Obj={notes:[],labels:[],markers:[]};
    const resources:Obj={images:[],attachments:[],audio:[]};
    if (py) {
      const a=obj(raw.annotations);
      annotations.notes=arr(a.notes).map(n=>{const x=obj(n);register(str(x.id));return {id:x.id!,blocks:blocks(x.content),...copyFields(x,['style'])};});
      annotations.labels=arr(a.labels).map(n=>{const x=obj(n);register(str(x.id));return copyFields(x,['id','text']);});
      annotations.markers=arr(a.markers).map(n=>{const x=obj(n);register(str(x.id));return copyFields(x,['id','group','value']);});
      if (a.task!==undefined) annotations.task=a.task===null?null:{...copyFields(obj(a.task),['status','progress','assignee']),...rename(obj(a.task),[['start_date','startDate'],['due_date','dueDate']])};
      const r=obj(raw.resources);
      for(const [field,kind] of [['images','image'],['attachments','attachment'],['audio','audio']] as const) {
        const refs=arr(r[field]).map(str);resources[field]=refs;refs.forEach(id=>uses.push({id,kind}));
      }
      for(const l of arr(raw.links)) register(str(obj(l).id));
    } else {
      if(raw.notes!==undefined) annotations.notes=[{blocks:blocks(raw.notes)}];
      if(raw.labels!==undefined) annotations.labels=arr(raw.labels).map(x=>({text:str(x)}));
      if(raw.markers!==undefined) annotations.markers=arr(raw.markers).map(x=>({value:str(x)}));
    }
    const result:RichTopic={...t,content,annotations,resources,children:t.children.map((c,i)=>visit(c,obj(arr(raw.children)[i])))};
    if(raw.extensions!==undefined) result.extensions=obj(raw.extensions);
    if(raw.layout!==undefined) result.layout=obj(raw.layout);
    if(raw.style!==undefined) result.style=obj(raw.style);
    const source=py?raw.source:raw.sourcePosition;
    if(source!==undefined) result.source=obj(source);
    return result;
  }
  const sheet=obj(input.sheet);
  const root=visit(topology.sheets[0]!.root,obj(py?sheet.root_topic:sheet.rootTopic));
  const groups=normalizeGroups(input,register);
  // Preserve editable document declarations before resolution, independently of the snapshot.
  const styleDefinitions:Obj=py?{named:obj(input.styles),sets:obj(input.style_sets)}:{sets:arr(input.styleSets)};
  for(const use of uses) {
    const a=declaredAssets.get(use.id);
    if(!a) throw Error('Missing asset: '+use.id);
    if(use.kind && a.kind!=='unspecified' && a.kind!==use.kind) throw Error('Asset kind mismatch: '+use.id);
    if(use.kind && a.kind==='unspecified') a.kind=use.kind;
  }
  for(const target of topicLinks) if(!topicIds.has(target)) throw Error('Unresolved inline topic link: '+target);
  return JSON.parse(JSON.stringify({...topology,profile:'convergence-content-draft',sheets:[{...topology.sheets[0],root,...groups,...copyFields(sheet,['metadata','layout','settings','defaultStyleSetId'])}],assets:[...declaredAssets.values()],styleDefinitions,...copyFields(input,['extensions']),document:py?copyFields(input,['title','metadata']):copyFields(obj(input.document),['title','source','metadata'])})) as RichCandidate;
}
