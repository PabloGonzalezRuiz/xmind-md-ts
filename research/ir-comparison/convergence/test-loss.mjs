import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import process from 'node:process';
import {auditFields} from './loss-audit.ts';
import {migrateContent} from './content.ts';
const load=p=>JSON.parse(readFileSync(p,'utf8'));
const reports=[];
// Independent source inventory: count each leaf (including empty containers) exactly once.
function sourcePaths(value,path=[]){
 if(Array.isArray(value)&&value.length)return value.flatMap((v,i)=>sourcePaths(v,[...path,i]));
 if(value!==null&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length)
  return Object.entries(value).flatMap(([k,v])=>sourcePaths(v,[...path,k]));
 return [JSON.stringify(path)];
}
for(const file of ['convergence-content-results.json','convergence-style-results.json','convergence-groups-results.json']){
 const data=load(file);
 for(const [engine,candidate] of Object.entries(data)){
  const source=candidate.legacySource,rows=auditFields(source,candidate);
  assert(rows.length>0);
  assert.deepEqual(rows.map(r=>JSON.stringify(r.source)).sort(),sourcePaths(source).sort(),'Every source leaf must be audited exactly once');
  assert(!rows.some(r=>r.status==='missing'||r.status==='mismatch'||r.status==='snapshotOnly'),JSON.stringify(rows.filter(r=>r.status==='missing'||r.status==='mismatch'||r.status==='snapshotOnly')));
  const counts={equal:0,transformed:0,snapshotOnly:0,missing:0,mismatch:0};
  rows.forEach(r=>counts[r.status]++);
  reports.push({file,engine,counts,rows});
  const withoutSnapshot=JSON.parse(JSON.stringify(candidate));delete withoutSnapshot.legacySource;
  assert.deepEqual(auditFields(source,withoutSnapshot),rows);
  const brokenStyles=JSON.parse(JSON.stringify(candidate));delete brokenStyles.styleDefinitions.sets;
  assert(auditFields(source,brokenStyles).some(r=>r.status==='mismatch'&&(r.source[0]==='style_sets'||r.source[0]==='styleSets')));
  const altered=JSON.parse(JSON.stringify(candidate));altered.sheets[0].root.title='__CORRUPTED__';
  assert(auditFields(source,altered).some(r=>r.status==='mismatch'&&r.source.at(-1)==='title'));
 }
}
assert.equal(reports.length,6);
assert.equal(reports.reduce((n,r)=>n+r.rows.length,0),446,'Pinned fixture inventory changed');
const py=load('baselines/python/examples/ir/tree_table.json');
py.sheet.root_topic.content.push({type:'paragraph',text:'audit',unknown_future_field:{sentinel:'unique'}});
py.sheet.root_topic.links.push({id:'link-audit',kind:'web',target:'https://example.org',title:'Example'});
const p=migrateContent(py),rows=auditFields(py,p);
assert(rows.some(r=>r.status==='snapshotOnly'&&r.source.includes('unknown_future_field')));
assert(rows.some(r=>r.status==='equal'&&r.source.includes('links')&&r.source.at(-1)==='title'));
const stripped=JSON.parse(JSON.stringify(p));delete stripped.legacySource;
assert(auditFields(py,stripped).some(r=>r.status==='missing'&&r.source.includes('unknown_future_field')));
writeFileSync('convergence-loss-results.json',JSON.stringify({reports,unknownFieldProbe:rows.filter(r=>r.source.includes('unknown_future_field'))},null,2));
process.stdout.write(JSON.stringify(reports.map(({file,engine,counts})=>({file,engine,counts})))+'\n');
