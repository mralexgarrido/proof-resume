import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const source=readFileSync(new URL('../src/core.js',import.meta.url),'utf8');
const C=vm.runInNewContext(source+'\nProofCore;', {crypto});
const plain=value=>JSON.parse(JSON.stringify(value));
function fixture(...texts) {
  const state=C.blank(),experience=C.experience();
  state.experiences.push(experience);
  const claims=experience.contributions=texts.map(text=>({...C.contribution(),text}));
  return {state,claims,current:C.variant(state)};
}

test('suggestions distinguish actual wording, links, private tags and related signals without selecting any work',()=>{
  const {state,claims}=fixture('Compared orders with pivot tables.','Reviewed invoices.','Organized data.','Tracked expenses using Excel.','Used Excel twice in Excel.','Verified customer names.');
  const [nearby,linked,tagged,exact,second,other]=claims;
  tagged.tags=['Excel']; other.tags=['VLOOKUP'];
  state.skills.push({id:C.id(),name:'Excel (formulas)',category:'tools',practice:'guided',contributionIds:[linked.id,exact.id]});
  const before=JSON.stringify(state);
  const result=plain(C.requirementSuggestions(state,'Experience with Excel'));
  assert.deepEqual(result.map(x=>x.id),[exact.id,second.id,linked.id,tagged.id,nearby.id,other.id]);
  assert.match(result[0].reason,/wording.*excel/i);
  assert.match(result[2].reason,/linked skill.*excel/i);
  assert.match(result[3].reason,/private tag.*excel/i);
  assert.match(result[4].reason,/related wording.*pivot tables.*excel/i);
  assert.match(result[5].reason,/related private tag.*vlookup.*excel/i);
  assert.deepEqual(plain(C.requirementMatches(state,'Experience with Excel')),result.map(x=>x.id));
  assert.equal(JSON.stringify(state),before);
});

test('matcher respects active wording, including hidden shared bullets, tailored-only claims, and blank overrides',()=>{
  const {state,claims:[a,b,c],current}=fixture('Prepared tables with Excel.','','Presented results using Excel.');
  const tailored=C.variantFactory('Second version');
  tailored.overrides={[a.id]:'Prepared tables with SQL.',[b.id]:'Prepared an Excel report.',[c.id]:' '};
  c.tags=['Excel'];
  state.variants.push(tailored);
  const general=C.requirementMatcher(state);
  state.selectedVariantId=tailored.id;
  const focused=C.requirementMatcher(state);
  assert.deepEqual(plain(focused('Excel').map(x=>x.id)),[b.id]);
  assert.deepEqual(plain(focused('SQL').map(x=>x.id)),[a.id]);
  assert.deepEqual(plain(general('Excel').map(x=>x.id)),[a.id,c.id]);
  assert.equal(general('SQL').length,0);
  assert.deepEqual(plain(current.contributionIds),[]);
});

test('matches stay within word and field boundaries and exclude private facts and notes',()=>{
  const {state,claims:[card]}=fixture('Delivered excellent materials for a digital');
  Object.assign(card,{action:'Excel',method:'Excel',result:'Excel',evidence:'Excel',reflection:'Excel',tags:['story','local','podcast']});
  card.interview.result='Excel';
  const match=C.requirementMatcher(state);
  for(const term of ['Excel','digital story','local podcast','   ','***'])assert.equal(match(term).length,0,term);
  assert.match(match('podcast')[0].reason,/private tag/i);
});

test('short marked requirements survive extraction without headings, duplicates or conflated programming languages',()=>{
  const lines='Preferred Qualifications\r\n•SQL\n- C++\n• C#\n◦ C\n• R\n• Skills:\n• Responsibilities\nShort\r1) SEO\n• sql\na. Excel';
  assert.deepEqual(plain(C.extractRequirements(lines,['EXCEL'])),['SQL','C++','C#','C','R','SEO']);
  const {state,claims}=fixture('Used C++ for class.','Built a C# tool.','Studied C.');
  const match=C.requirementMatcher(state);
  for(const [index,term] of ['C++','C#','C'].entries())assert.deepEqual(plain(match(term).map(x=>x.id)),[claims[index].id]);
});
