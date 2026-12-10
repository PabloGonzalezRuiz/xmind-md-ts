// Experimental style convergence: canonical ordered operations, target-aware legacy adapter.
// TS engine remains authoritative for TS semantics; Python compatibility is resolved in TS.
import { migrateContent } from './content.ts';
import type { RichCandidate } from './content.ts';
type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
type Obj = { [key: string]: Json };
type Operation = { path: string[]; action: 'set' | 'explicitNull' | 'reset' | 'inheritLiteral'; value?: Json };
type Layer = { source: string; operations: Operation[] };
type StyleRecord = { id: string; target: string; path: string; effectiveSet?: string; layers: Layer[]; values: Obj; provenance: { path: string[]; source: string }[] };
type Resolver = (source: Obj) => {styles: {elementId:string;elementType:string;values:Obj;provenance:Record<string,{layer:string;sourceId:string}>}[];diagnostics:Json[]};
export type StyledCandidate = Omit<RichCandidate,'profile'> & {profile:'convergence-style-draft';styleRecords:StyleRecord[];styleDefinitions:Obj;styleDiagnostics:Json[]};

function obj(v: Json | undefined): Obj {
  if (!v || typeof v !== 'object' || Array.isArray(v)) throw Error('Expected style object');
  return v;
}
function opt(v: Json | undefined): Obj {return v===undefined ? {} : obj(v);}
function own(v:Obj,k:string):Json|undefined {return Object.hasOwn(v,k)?v[k]:undefined;}
function clone<T>(v:T):T {return JSON.parse(JSON.stringify(v)) as T;}
function text(v:Json|undefined):string {if(typeof v!=='string')throw Error('Expected string');return v;}
function arr(v:Json|undefined):Json[]{if(!Array.isArray(v))throw Error('Expected array');return v;}
function isObj(v:Json|undefined):v is Obj {return !!v&&typeof v==='object'&&!Array.isArray(v);}
function operations(v:Obj,python:boolean,path:string[]=[]):Operation[]{
  return Object.entries(v).flatMap(([k,x])=>{
    const p=[...path,k];
    if(isObj(x)&&Object.keys(x).length) return operations(x,python,p);
    if(x===null) return [{path:p,action:python?'explicitNull':'reset'} as Operation];
    if(python&&x==='inherited')return [{path:p,action:'inheritLiteral'} as Operation];
    return [{path:p,action:'set',value:clone(x)} as Operation];
  });
}
function merge(base:Obj,next:Obj):Obj {
  const entries=new Map(Object.entries(clone(base)));
  for(const [k,v] of Object.entries(next)){const old=entries.get(k);entries.set(k,isObj(old)&&isObj(v)?merge(old,v):clone(v));}
  return Object.fromEntries(entries);
}
function getTarget(v:Obj,target:string):Obj{return obj(own(v,target)??v);}
function flatten(v:Obj,path:string[]=[]):string[][] {return Object.entries(v).flatMap(([k,x])=>isObj(x)&&Object.keys(x).length?flatten(x,[...path,k]):[[...path,k]]);}
function hasPrefix(a:string[],b:string[]):boolean{return b.length<=a.length&&b.every((x,i)=>a[i]===x);}

export function migrateStyles(input:Obj,resolveTs:Resolver,options:{external?:Obj;defaults?:Obj}={}):StyledCandidate {
  const candidate=migrateContent(input);
  const records:StyleRecord[]=[];
  let definitions:Obj;
  let diagnostics:Json[]=[];
  if(candidate.origin.startsWith('python')){
    const metadata=opt(input.metadata),external=options.external??{};
    const sets=Object.fromEntries([...Object.entries(opt(external.style_sets)),...Object.entries(opt(input.style_sets))]);
    const named=Object.fromEntries([...Object.entries(opt(external.styles)),...Object.entries(opt(input.styles))]);
    const globalDefaults=opt(metadata.style_defaults),system=options.defaults??{};
    const globalSet=metadata.style_set===null||metadata.style_set===undefined?undefined:text(metadata.style_set);
    if(globalSet&&!Object.hasOwn(sets,globalSet))throw Error('Missing style set: '+globalSet);
    definitions={...candidate.styleDefinitions,effectiveSets:sets,effectiveNamed:named,globalDefaults,systemDefaults:system,...(globalSet?{globalSet}:{})};
    function resolve(id:string,target:string,path:string,state:Obj,inherited?:string):string|undefined {
      const setId=typeof state.style_set==='string'&&state.style_set?state.style_set:inherited??globalSet;
      const ref=typeof state.ref==='string'&&state.ref?state.ref:undefined;
      const layers:Layer[]=[];
      let values:Obj={};
      let provenance:{path:string[];source:string}[]=[];
      function apply(source:string,props:Obj){
        const ops=operations(props,true);
        layers.push({source,operations:ops});
        // Provenance is derived from actual merge, including scalar/object replacement.
        values=merge(values,props);
        for(const op of ops){
          provenance=provenance.filter(p=>!hasPrefix(p.path,op.path)&&!hasPrefix(op.path,p.path));
          provenance.push({path:op.path,source});
        }
      }
      apply('system',opt(own(system,target)));
      apply('map',opt(own(globalDefaults,target)));
      let set:Obj={};
      if(setId){
        if(!Object.hasOwn(sets,setId))throw Error('Missing style set: '+setId);
        set=obj(sets[setId]);
        apply('set:'+setId,getTarget(opt(own(set,target)),target));
      }
      if(ref){
        const global=own(named,ref),local=own(opt(set.styles),ref);
        if(global===undefined&&local===undefined)throw Error('Missing named style: '+ref);
        apply((global!==undefined?'global:':'set:'+setId+':')+ref,getTarget(obj(global??local),target));
      }
      apply('override:'+id,opt(state.overrides));
      // Drop obsolete provenance paths after an object/scalar transition.
      const leaves=flatten(values);
      provenance=provenance.filter(p=>leaves.some(l=>JSON.stringify(l)===JSON.stringify(p.path)));
      records.push({id,target,path,...(setId?{effectiveSet:setId}:{}),layers,values,provenance});
      return setId;
    }
    function visit(t:Obj,path:string,inherited?:string){
      const id=text(t.id),set=resolve(id,'topic',path,opt(t.style),inherited);
      arr(obj(t.annotations).notes).forEach((n,i)=>{const note=obj(n);resolve(text(note.id),'notes',path+'.notes['+i+']',opt(note.style),set);});
      arr(t.children).forEach((c,i)=>visit(obj(c),path+'.children['+i+']',set));
    }
    const sheet=obj(input.sheet);
    visit(obj(sheet.root_topic),'$.sheet.root_topic');
    for(const [key,target] of [['relationships','relationship'],['boundaries','boundary'],['summaries','summary']] as const){
      arr(sheet[key]).forEach((v,i)=>{const item=obj(v);resolve(text(item.id),target,'$.sheet.'+key+'['+i+']',opt(item.style),globalSet);});
    }
  } else {
    if(options.external||options.defaults)throw Error('External Python style config not applicable to TS');
    const sheet=obj(input.sheet);
    definitions={...candidate.styleDefinitions,mapDefaults:opt(sheet.settings).styleDefaults??{},...(sheet.defaultStyleSetId!==undefined?{globalSet:sheet.defaultStyleSetId}:{})};
    // Keep declarations independently from resolved values. Actual resolution uses the pinned TS implementation.
    function declared(id:string,target:string,path:string,state:Obj,inherited?:string){
      const set=typeof state.setId==='string'?state.setId:inherited;
      const layers:Layer[]=[{source:'override:'+id,operations:operations(opt(state.overrides),false)}];
      records.push({id,target,path,...(set?{effectiveSet:set}:{}),layers,values:{},provenance:[]});
      return set;
    }
    const rootSet=typeof sheet.defaultStyleSetId==='string'?sheet.defaultStyleSetId:undefined;
    function visit(t:Obj,path:string,inherited?:string){const set=declared(text(t.id),'topic',path,opt(t.style),inherited);arr(t.children).forEach((c,i)=>visit(obj(c),path+'.children['+i+']',set));}
    visit(obj(sheet.rootTopic),'$.sheet.rootTopic',rootSet);
    for(const [key,target] of [['relationships','relationship'],['boundaries','boundary'],['summaries','summary']] as const){
      arr(sheet[key]).forEach((v,i)=>{const item=obj(v);declared(text(item.id),target,'$.sheet.'+key+'['+i+']',opt(item.style),rootSet);});
    }
    const result=resolveTs(clone(input));
    diagnostics=result.diagnostics;
    for(const s of result.styles){
      let r=records.find(x=>x.id===s.elementId&&x.target===s.elementType);
      if(!r){r={id:s.elementId,target:s.elementType,path:s.elementId,layers:[],values:{},provenance:[]};records.push(r);}
      r.values=s.values;
      r.provenance=Object.entries(s.provenance).map(([path,p])=>({path:path.split('.'),source:p.layer+':'+p.sourceId}));
    }
  }
  return clone({...candidate,profile:'convergence-style-draft',styleRecords:records,styleDefinitions:definitions,styleDiagnostics:diagnostics});
}
