import {writeFileSync,readFileSync} from 'node:fs';
import {parseMarkdown,validateIrDocumentComplete,resolveIrStyles,exportXMindFile} from './baselines/typescript/dist/src/index.js';
const rows={};
async function probe(name,fn){try{rows[name]={status:'returned',value:await fn()}}catch(e){rows[name]={status:'raised',error:e.constructor.name,message:e.message}}}
const parse=s=>parseMarkdown(s,{sourcePath:'maps/shared.md'});
const tree=t=>[t.title,t.children.map(tree)];
const ids=t=>[t.id,t.children.map(ids)];
const source='# Root\n\n## Alpha\n\nText.\n\n### Nested\n\n## Beta\n';
await probe('C01-tree',()=>tree(parse(source).sheet.rootTopic));
await probe('C03-repeat',()=>JSON.stringify(ids(parse(source).sheet.rootTopic))===JSON.stringify(ids(parse(source).sheet.rootTopic)));
await probe('C03-reorder-stability',()=>{const m=s=>JSON.stringify(Object.fromEntries(parse(s).sheet.rootTopic.children.map(c=>[c.title,c.id]).sort()));return m(source)===m('# Root\n\n## Beta\n\n## Alpha\n\n### Nested\n')});
await probe('C03-explicit-id',()=>parse('# Root\n\n## Child {#explicit}').sheet.rootTopic.children[0].id);
await probe('C03-duplicate',()=>{const d=parse(source);d.sheet.rootTopic.children[0].id=d.sheet.rootTopic.id;return validateIrDocumentComplete(d)});
await probe('C04-dangling-link',()=>{const d=parse(source);d.sheet.rootTopic.hyperlink='topic:missing';return validateIrDocumentComplete(d)});
await probe('C04-heading-gap',()=>tree(parse('# Root\n\n#### Gap').sheet.rootTopic));
function styles(reset=false){const d=parse(source);d.styleSets=[{id:'base',defaults:{color:'#333333',fontSize:16},styles:{focus:{color:'#666666'}}}];d.sheet.defaultStyleSetId='base';const r=d.sheet.rootTopic;r.style={styleId:'focus',overrides:{color:reset?null:'#888888'}};const out=resolveIrStyles(d);return {root:out.styles.find(x=>x.elementId===r.id),child:out.styles.find(x=>x.elementId===r.children[0].id),diagnostics:out.diagnostics}}
await probe('C05-cascade',()=>styles());
await probe('C05-null',()=>styles(true));
await probe('C06-pmd-tree-table',()=>parseMarkdown(readFileSync('baselines/python/examples/pmd/tabla-arbol-tema1.pmd.md','utf8'),{mode:'strict'}));
const rich='# Root\n\n**bold** *italic* ~~strike~~ `code` [link](https://example.com)\n\n5. first\n6. second\n\n| A | B |\n|:--|--:|\n| x | y |\n\n> quoted\n';
await probe('C08-rich',()=>parse(rich).sheet.rootTopic.content);
await probe('C10-image-dedup',()=>parse('# Root\n\n![A](images/a.png)\n\n![B](images/a.png)').assets.length);
await probe('C12-source',()=>parse(source).sheet.rootTopic.children[0].sourcePosition);
await probe('C14-duplicate-yaml',()=>parseMarkdown('---\ntitle: First\ntitle: Second\n---\n# Root',{mode:'strict'}));
await probe('C16-export',async()=>{const d=parse('# Root\n\n## Alpha\n\n### Nested\n');for(const n of [1,2])await exportXMindFile(d,{outputPath:process.cwd()+'/typescript-'+n+'.xmind',mode:'strict'});return true});
writeFileSync('typescript-runtime.json',JSON.stringify(rows,null,2));
