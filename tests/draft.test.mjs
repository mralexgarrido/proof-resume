import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source=fs.readFileSync(new URL('../src/core.js',import.meta.url),'utf8');
const C=vm.runInNewContext(source+'\nProofCore;', {crypto});

test('rough first-person answers make three editable drafts without changing the source',()=>{
  const card=Object.freeze({
    action:' I helped my classmates prepare a proposal. ',
    method:'I compared 3 local cafés’ profiles.',
    result:'I shared an editorial calendar.',
    evidence:'private details'
  });
  assert.equal(C.draft(card),'Helped my classmates prepare a proposal by comparing 3 local cafés’ profiles; shared an editorial calendar.');
  assert.equal(C.draft(card,'method'),'By comparing 3 local cafés’ profiles, helped my classmates prepare a proposal; shared an editorial calendar.');
  assert.equal(C.draft(card,'result'),'Shared an editorial calendar; helped my classmates prepare a proposal by comparing 3 local cafés’ profiles.');
});

test('methods accept tools, verbal phrases and sentences without doubled connectors',()=>{
  const action='I analyzed survey results';
  for(const method of ['Excel and GA4','Using Excel and GA4','I used Excel and GA4','Used Excel and GA4.']) {
    assert.equal(C.draft({action,method}),'Analyzed survey results using Excel and GA4.');
  }
  for(const method of ['By reviewing the raw responses','Reviewing the raw responses','I reviewed the raw responses.','Reviewed the raw responses']) {
    assert.equal(C.draft({action,method}),'Analyzed survey results by reviewing the raw responses.');
  }
  assert.equal(C.draft({action,method:'my own checklist'}),'Analyzed survey results using my own checklist.');
  assert.equal(C.draft({action,method:'With iOS accessibility tools'},'method'),'With iOS accessibility tools, analyzed survey results.');
});

test('retain who did what when team and personal details differ',()=>{
  assert.equal(C.draft({action:'We built a prototype',method:'I used Figma',result:'I shared it with Alex'}),
    'We built a prototype; I used Figma; I shared it with Alex.');
  assert.equal(C.draft({action:'I prepared a report',method:'Ana reviewed the data',result:'Our team presented it'}),
    'Prepared a report; Ana reviewed the data; Our team presented it.');
  assert.equal(C.draft({action:'I helped Jordan',method:'We compared survey responses',result:'We shared our findings'},'method'),
    'We compared survey responses; helped Jordan; We shared our findings.');
});

test('do not convert uncertainty, negatives or compound actions into stronger claims',()=>{
  const card={action:'I did not launch the ads',method:'I tested a simulation',result:'I estimated potential reach'};
  assert.equal(C.draft(card),'I did not launch the ads; I tested a simulation; I estimated potential reach.');
  for(const method of ['I did not use Excel','I might have used Excel','I reviewed the slides and wrote notes','I used to work with the team']) {
    assert.equal(C.draft({action:'I organized the files',method}),'Organized the files; '+method+'.');
  }
  assert.equal(C.draft({action:'I built a proposal',result:'I never launched it'}),'Built a proposal; I never launched it.');
  assert.equal(C.draft({action:'',method:'I used Excel',result:'a summary'}),'');
});

test('tool names and shared materials are not turned into additional actions',()=>{
  for(const source of Object.values(C.SOURCES)) {
    assert.ok(C.draft(source).includes(' using '+source.method+'; '));
  }
  assert.equal(C.draft({action:'I created a schedule',method:'Shared Google Sheets templates'}),
    'Created a schedule using Shared Google Sheets templates.');
  assert.equal(C.draft({action:'I tested two layouts',result:'iOS users preferred one layout'},'result'),
    'iOS users preferred one layout; tested two layouts.');
});
