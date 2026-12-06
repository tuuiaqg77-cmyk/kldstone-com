import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
const cases=JSON.parse(readFileSync('src/data/cases.json','utf8'));
const refs=JSON.parse(readFileSync('src/data/case-evidence.json','utf8'));
const slugs=new Set();
for(const c of cases){
 if(!/^[a-z0-9-]+$/.test(c.slug)||slugs.has(c.slug))throw Error('Invalid or duplicate slug');
 slugs.add(c.slug);
 if(!c.kind.includes('not a completed installation')||c.buyerChecklist.length<4||c.faq.length<3)throw Error('Missing evidence boundary or buyer content');
 const images=c.sections.flatMap(s=>s.images);
 if(!images.some(i=>i.kind==='Workshop footage')||!images.some(i=>i.kind==='Digital reconstruction')||!images.some(i=>i.kind==='Architectural concept render'))throw Error('Missing evidence types');
 if(!images.some(i=>i.src===c.hero))throw Error('Hero is not in evidence');
 for(const i of images){
  if(!i.src.startsWith('/cases/')||!existsSync('public'+i.src)||!i.alt||!i.caption)throw Error('Incomplete case image '+i.src);
  const r=refs.find(r=>r.asset===i.src);
  if(!r||r.kind!== (i.kind==='Workshop footage'?'original-footage':'visualization'))throw Error('Evidence kind mismatch '+i.src);
  if(createHash('sha256').update(readFileSync('public'+i.src)).digest('hex')!==r.sha256)throw Error('Image provenance hash mismatch');
 }
}
console.log('Case data validation passed:',cases.length,'cases');
