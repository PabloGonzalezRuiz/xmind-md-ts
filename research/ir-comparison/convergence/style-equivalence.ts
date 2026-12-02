// Conservative equivalence inventory: no lossy aliases or inferred visual equivalence.
type Json = null | boolean | number | string | Json[] | { [key:string]:Json };
type Obj = { [key:string]:Json };
type Row = { path:string[]; value:Json; status:'mapped'|'deferred'|'invalid'; canonical?:string; reason?:string };
const topicMap = new Map([
 ['text.color','color'],['text.font_family','fontFamily'],['text.font_size','fontSize'],
 ['text.font_weight','fontWeight'],['text.font_style','fontStyle'],['text.text_decoration','textDecoration'],
 ['text.text_align','textAlign'],['fill.color','fill']
]);
export function auditStyle(values:Obj,target:string,validate:(target:string,key:string,value:Json)=>string|undefined):Row[]{
 const rows:Row[]=[];
 function walk(v:Obj,p:string[]){
  for(const [k,x] of Object.entries(v)){
   const path=[...p,k];
   if(x!==null&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length){walk(x,path);continue;}
   const name=target==='topic'?topicMap.get(path.join('.')):undefined;
   if(!name){rows.push({path,value:x,status:'deferred',reason:'No established target/property equivalence'});continue;}
   if(x===null||x==='inherited'){rows.push({path,value:x,status:'deferred',canonical:name,reason:'Legacy declaration must not become TS reset or ordinary value'});continue;}
   const error=validate(target,name,x);
   rows.push(error?{path,value:x,status:'invalid',canonical:name,reason:error}:{path,value:x,status:'mapped',canonical:name});
  }
 }
 walk(values,[]);return rows;
}
