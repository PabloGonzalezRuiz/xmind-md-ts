import { readFileSync, writeFileSync } from 'node:fs';
import { parsePmdDraft } from '../../dist/src/pmd/index.js';

const cases=JSON.parse(readFileSync('pmd-differential-input.json','utf8'));
const rows=cases.map(c=>{
  try {const draft=parsePmdDraft(c.source,c.path);return {id:c.id,accepted:true,draft,deterministic:JSON.stringify(draft)===JSON.stringify(parsePmdDraft(c.source,c.path))};}
  catch(e){return {id:c.id,accepted:false,code:e.code,message:e.message,line:e.line};}
});
writeFileSync('pmd-differential-typescript.json',JSON.stringify(rows,null,2));
