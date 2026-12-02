// Field-by-field correspondence audit. No global value search; no legacySource lookup
// for canonical evidence. A missing correspondence is a gap, not an automatic loss claim.
type Json=null|boolean|number|string|Json[]|{[key:string]:Json};
type Obj={[key:string]:Json};
type Path=(string|number)[];
type Entry={source:Path;destination?:Path;status:'equal'|'transformed'|'snapshotOnly'|'missing'|'mismatch';reason?:string};
function record(x:Json|undefined):x is Obj{return !!x&&typeof x==='object'&&!Array.isArray(x);}
function at(root:Json|undefined,path:Path):Json|undefined{let v=root;for(const k of path){if(Array.isArray(v)&&typeof k==='number')v=v[k];else if(record(v)&&typeof k==='string'&&Object.hasOwn(v,k))v=v[k];else return undefined;}return v;}
function equal(a:Json|undefined,b:Json|undefined):boolean{
 if(a===b)return true;
 if(Array.isArray(a)&&Array.isArray(b))return a.length===b.length&&a.every((v,i)=>equal(v,b[i]));
 if(record(a)&&record(b))return Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>Object.hasOwn(b,k)&&equal(a[k],b[k]));
 return false;
}
function leaves(v:Json,path:Path=[]):Path[]{
 if(Array.isArray(v)&&v.length)return v.flatMap((x,i)=>leaves(x,[...path,i]));
 if(record(v)&&Object.keys(v).length)return Object.entries(v).flatMap(([k,x])=>leaves(x,[...path,k]));
 return [path];
}
export function auditFields(source:Obj,candidate:Obj):Entry[]{
 const py=Object.hasOwn(source,'ir_version'),out:Entry[]=[],covered=new Set<string>();
 const key=(p:Path)=>JSON.stringify(p);
 const canonical=Object.fromEntries(Object.entries(candidate).filter(([k])=>k!=='legacySource'));
 function check(s:Path,d:Path,transform?:(v:Json)=>Json){
  const v=at(source,s);if(v===undefined)return;
  const actual=at(canonical,d),expected=transform?transform(v):v;
  for(const leaf of leaves(v,s)){covered.add(key(leaf));out.push({source:leaf,destination:d,status:equal(actual,expected)?transform?'transformed':'equal':'mismatch'});}
 }
 function fields(s:Path,d:Path,keys:string[]){for(const k of keys)check([...s,k],[...d,k]);}
 function array(s:Path,d:Path,visit:(s:Path,d:Path,v:Json,i:number)=>void){
  const v=at(source,s);if(!Array.isArray(v))return;
  if(!v.length){check(s,d);return;}
  v.forEach((x,i)=>visit([...s,i],[...d,i],x,i));
 }
 function blocks(s:Path,d:Path){array(s,d,(sp,dp,v)=>{if(!record(v))return;
  fields(sp,dp,['id','style','sourcePosition']);
  check([...sp,'type'],[...dp,'type'],v.type==='divider'?()=> 'thematicBreak':undefined);
  switch(v.type){
   case 'paragraph':
    fields(sp,dp,['text']);
    array([...sp,'runs'],[...dp,'runs'],(a,b,r)=>{
      fields(a,b,['text','marks','style']);
      if(record(r)&&typeof r.link==='string')check([...a,'link'],[...b,'link'],x=>String(x).startsWith('topic:')?{kind:'topic',target:String(x).slice(6)}:{kind:'uri',target:x});
      else if(record(r)&&record(r.link))fields([...a,'link'],[...b,'link'],['kind','target','title']);
      else check([...a,'link'],[...b,'link']);
    });break;
   case 'list': fields(sp,dp,['ordered','start']);items([...sp,'items'],[...dp,'items']);break;
   case 'table':fields(sp,dp,['columns','alignments']);array([...sp,'rows'],[...dp,'rows'],(a,b)=>{fields(a,b,['header']);array([...a,'cells'],[...b,'cells'],(c,e)=>{fields(c,e,['colspan','rowspan','style']);blocks([...c,py?'content':'blocks'],[...e,'blocks']);});});break;
   case 'code':check([...sp,py?'code':'value'],[...dp,'value']);fields(sp,dp,['language','caption']);break;
   case 'quote':if(py)check([...sp,'text'],[...dp,'blocks',0,'runs',0,'text']);else blocks([...sp,'blocks'],[...dp,'blocks']);fields(sp,dp,['attribution']);break;
   case 'image':check([...sp,py?'asset_id':'assetId'],[...dp,'assetId']);fields(sp,dp,['alt','title','caption']);break;
   case 'equation':fields(sp,dp,['expression','notation']);break;
   case 'raw':fields(sp,dp,['format','data']);check([...sp,'mime_type'],[...dp,'mediaType']);break;
  }
 });}
 function items(s:Path,d:Path){array(s,d,(a,b)=>{blocks([...a,py?'content':'blocks'],[...b,'blocks']);if(py)items([...a,'children'],[...b,'children']);});}
 function topic(s:Path,d:Path){
  fields(s,d,['id','title','kind','extensions','layout','style']);
  check([...s,py?'semantic_role':'role'],[...d,'semanticRole']);
  check([...s,py?'source':'sourcePosition'],[...d,'source']);
  blocks([...s,'content'],[...d,'content']);
  const a=[...s,'annotations'],b=[...d,'annotations'];
  if(py){
   array([...a,'notes'],[...b,'notes'],(x,y)=>{fields(x,y,['id','style']);blocks([...x,'content'],[...y,'blocks']);});
   array([...a,'labels'],[...b,'labels'],(x,y)=>fields(x,y,['id','text']));
   array([...a,'markers'],[...b,'markers'],(x,y)=>fields(x,y,['id','group','value']));
   const task=at(source,[...a,'task']);if(record(task)){fields([...a,'task'],[...b,'task'],['status','progress','assignee']);check([...a,'task','start_date'],[...b,'task','startDate']);check([...a,'task','due_date'],[...b,'task','dueDate']);}else check([...a,'task'],[...b,'task']);
   fields(s,d,['resources']);
   array([...s,'links'],[...d,'links'],(x,y)=>fields(x,y,['id','kind','target','title']));
   check([...s,'structure','type'],[...d,'structure','type'],()=> 'treeTable');
   const rows=at(source,[...s,'structure','rows']);if(Array.isArray(rows))rows.forEach((r,i)=>{if(record(r)&&Array.isArray(r.cells))r.cells.forEach((_,j)=>check([...s,'structure','rows',i,'cells',j,'topic_id'],[...d,'structure','rows',i,j]));});
  }else{
   if(at(source,[...s,'notes'])!==undefined)blocks([...s,'notes'],[...b,'notes',0,'blocks']);
   array([...s,'labels'],[...b,'labels'],(x,y)=>check(x,[...y,'text']));
   array([...s,'markers'],[...b,'markers'],(x,y)=>check(x,[...y,'value']));
   check([...s,'hyperlink'],[...d,'links',0],x=>String(x).startsWith('topic:')?{kind:'topic',target:String(x).slice(6)}:{kind:'uri',target:x});
  }
  array([...s,'children'],[...d,'children'],(x,y)=>topic(x,y));
 }
 check([py?'ir_version':'irVersion'],['origin'],v=>(py?'python-ir-':'typescript-ir-')+String(v).split('.').slice(0,2).join('.'));
 check(py?['id']:['document','id'],['documentId']);
 if(py){for(const k of ['title','metadata'])check([k],['document',k]);}
 else for(const k of ['title','source','metadata'])check(['document',k],['document',k]);
 fields(['sheet'],['sheets',0],['id','title','metadata','layout','settings','defaultStyleSetId']);
 topic(['sheet',py?'root_topic':'rootTopic'],['sheets',0,'root']);
 for(const k of ['relationships','boundaries','summaries'])array(['sheet',k],['sheets',0,k],(s,d)=>{
  fields(s,d,['id','kind','style','extensions','sourcePosition']);
  check([...s,py?'title':'label'],[...d,'label']);
  if(k==='relationships'){check([...s,py?'source_topic':'sourceTopicId'],[...d,'sourceTopicId']);check([...s,py?'target_topic':'targetTopicId'],[...d,'targetTopicId']);}
  else check([...s,py?'topic_ids':'topicIds'],[...d,'topicIds']);
 });
 const assets=at(source,['assets']);
 if(record(assets)){const keys=Object.keys(assets);if(!keys.length)check(['assets'],['assets'],()=>[]);keys.forEach((k,i)=>{const s=['assets',k],d=['assets',i];fields(s,d,['kind','name','size','sha256','metadata']);check([...s,'path'],[...d,'uri']);check([...s,'mime_type'],[...d,'mediaType']);});}
 else array(['assets'],['assets'],(s,d)=>fields(s,d,['id','uri','mediaType','alt','title']));
 // The content profile does not yet resolve styles; report its definitions as snapshot-only.
 // In the style profile external definitions may add entries, so compare document entries individually.
 if(record(canonical.styleDefinitions)){
  if(py){
   for(const [src,dst] of [['styles','named'],['style_sets','sets']]){
    const v=at(source,[src]);if(record(v)){
     if(Object.keys(v).length===0){const actual=at(canonical,['styleDefinitions',dst]);if(record(actual)){covered.add(key([src]));out.push({source:[src],destination:['styleDefinitions',dst],status:'transformed',reason:'Empty document declarations; effective definitions may include external entries'});}}
     else for(const k of Object.keys(v))check([src,k],['styleDefinitions',dst,k]);
    }
   }
  }else check(['styleSets'],['styleDefinitions','sets']);
 }
 for(const s of leaves(source))if(!covered.has(key(s))){
  const v=at(source,s),saved=at(candidate,['legacySource',...s]);out.push({source:s,status:equal(v,saved)?'snapshotOnly':'missing',reason:'No explicit canonical correspondence in this audit'});
 }
 return out;
}
