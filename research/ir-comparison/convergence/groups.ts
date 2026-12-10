// Canonical sheet relations and groups, separate from native range materialization.
type Json=null|boolean|number|string|Json[]|{[key:string]:Json};
type Obj={[key:string]:Json};
export type Relationship={id:string;sourceTopicId:string;targetTopicId:string;label?:Json;kind?:Json;style?:Json;extensions?:Json;sourcePosition?:Json};
export type Group={id:string;topicIds:string[];label?:Json;style?:Json;extensions?:Json;sourcePosition?:Json;nativeRangeStatus:'contiguous'|'requiresReview'};
function obj(v:Json|undefined):Obj{if(!v||typeof v!=='object'||Array.isArray(v))throw Error('Expected object');return v;}
function arr(v:Json|undefined):Json[]{if(!Array.isArray(v))throw Error('Expected array');return v;}
function str(v:Json|undefined):string{if(typeof v!=='string'||!v)throw Error('Expected identifier');return v;}
function fields(v:Obj,keys:string[]):Obj{return Object.fromEntries(keys.filter(k=>Object.hasOwn(v,k)).map(k=>[k,v[k]! ]));}
export function normalizeGroups(input:Obj,register:(id:string)=>void){
 const py=Object.hasOwn(input,'ir_version'),sheet=obj(input.sheet);
 const topics=new Map<string,{parent:string|null;index:number}>();
 function visit(v:Obj,parent:string|null,index:number){const id=str(v.id);topics.set(id,{parent,index});arr(v.children).forEach((c,i)=>visit(obj(c),id,i));}
 visit(obj(py?sheet.root_topic:sheet.rootTopic),null,0);
 function ref(v:Json|undefined){const id=str(v);if(!topics.has(id))throw Error('Missing group topic: '+id);return id;}
 function label(v:Obj):Obj{const k=py?'title':'label';return Object.hasOwn(v,k)?{label:v[k]!}:{};}
 const relationships:Relationship[]=arr(sheet.relationships).map(x=>{const r=obj(x),id=str(r.id);register(id);return {id,sourceTopicId:ref(py?r.source_topic:r.sourceTopicId),targetTopicId:ref(py?r.target_topic:r.targetTopicId),...label(r),...fields(r,['kind','style','extensions','sourcePosition'])};});
 function group(x:Json):Group{
  const g=obj(x),id=str(g.id);register(id);
  const topicIds=arr(py?g.topic_ids:g.topicIds).map(ref);
  if(!topicIds.length||new Set(topicIds).size!==topicIds.length)throw Error('Invalid group membership: '+id);
  const positions=topicIds.map(t=>topics.get(t)!);
  const order=positions.map(t=>t.index).sort((a,b)=>a-b);
  const contiguous=positions[0]!.parent!==null&&positions.every(t=>t.parent===positions[0]!.parent)&&order.every((n,i)=>n===order[0]!+i);
  return {id,topicIds,...label(g),...fields(g,['style','extensions','sourcePosition']),nativeRangeStatus:contiguous?'contiguous':'requiresReview'};
 }
 return {relationships,boundaries:arr(sheet.boundaries).map(group),summaries:arr(sheet.summaries).map(group)};
}
