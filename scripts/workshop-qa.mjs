// Optional integration checks for the offline student workflow.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PROOF_PLAYWRIGHT_MODULE ||
  (process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES ? process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/playwright' : 'playwright'));
const browser=await chromium.launch({headless:true,executablePath:process.env.PROOF_CHROMIUM_PATH});
const errors=[];
const url=new URL('../index.html',import.meta.url).href;
async function open(width=1440) {
  const p=await browser.newPage({acceptDownloads:true,viewport:{width,height:844}});
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(r.url()!==url)errors.push(r.url());});
  p.setDefaultTimeout(5000);
  await p.goto(url);
  return p;
}
const action=(p,key)=>p.locator('[data-action="'+key+'"]').first();
const nav=(p,key)=>p.locator('#steps [data-page="'+key+'"]').click();
const field=(p,key)=>p.locator('[data-entity="contribution"][data-key="'+key+'"]');
async function stored(p){
  await p.evaluate(()=>window.dispatchEvent(new Event('pagehide')));
  return p.evaluate(()=>JSON.parse(localStorage.getItem('proof-resume-v2')));
}
async function fit(p){
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  assert.equal(await p.evaluate(()=>[...document.querySelectorAll('dialog[open]')].every(el=>el.scrollWidth<=el.clientWidth+1)),true);
}
try {
  {
    const p=await open();
    await p.locator('#example-field').selectOption('1');
    assert.match(await p.locator('#example-story').innerText(),/inventory/);
    assert.equal(await stored(p),null);
    await action(p,'discover-source').press('Enter');
    await action(p,'capture-memory').click();
    assert.match(await p.locator('.dialog-message').textContent(),/Write one thing/);
    await p.locator('#discovery-memory').fill('I compared survey responses');
    await action(p,'capture-memory').click();
    assert.equal(await p.evaluate(()=>document.activeElement.dataset.key),'action');
    assert.equal(await field(p,'reviewed').isDisabled(),true);
    await field(p,'method').fill('I used Excel');
    await field(p,'result').fill('I identified three themes');
    assert.match(await p.locator('.bullet-suggestion').innerText(),/Compared survey responses using Excel; identified three themes/);
    assert.doesNotMatch(await p.locator('#resume-preview').textContent(),/Excel/);
    await action(p,'build-bullet').click();
    const draft=p.locator('#assembled-bullet');
    const choose=key=>p.locator('#modal [data-mode="'+key+'"]').click();
    await draft.fill('Private unfinished draft');
    await choose('method');await draft.fill('Using Excel, compared responses across three groups.');
    await choose('result');assert.match(await draft.inputValue(),/^Identified three themes/);
    await choose('action');assert.equal(await draft.inputValue(),'Private unfinished draft');
    await choose('method');assert.match(await draft.inputValue(),/^Using Excel, compared/);
    await action(p,'apply-bullet').click();
    assert.match(await p.locator('#resume-preview').textContent(),/Using Excel, compared/);
    assert.doesNotMatch(JSON.stringify(await stored(p)),/Private unfinished draft/);
    assert.equal(await field(p,'reviewed').isDisabled(),false);
    await p.close();
    console.log('PASS Fictional examples stay separate and comparing structures retains edits until one is applied.');
  }
  for(const width of [320,390,1280]){
    const p=await open(width);
    await fit(p);await action(p,'paste-bullets').click();
    const input=p.locator('#paste-text');
    await input.fill(' • Compared budgets\n- Compared budgets\n2) Built a model');
    assert.match(await p.locator('#paste-list').innerText(),/duplicate/);
    await fit(p);
    await input.fill('a\n'.repeat(101));
    assert.equal(await action(p,'confirm-paste').isDisabled(),true);
    await input.fill('z'.repeat(12001));
    assert.equal(await action(p,'confirm-paste').isDisabled(),true);
    await input.fill('• Built a campaign plan for Café Azul.\n- Compared <tools> & costs.');
    await p.locator('#paste-status').selectOption('simulation');
    await p.locator('#paste-org').fill('Course exercise');
    await action(p,'confirm-paste').click();
    const original=await stored(p),e=original.experiences[0];
    assert.equal(e.status,'simulation');
    assert.deepEqual(e.contributions.map(c=>c.text),['Built a campaign plan for Café Azul.','Compared <tools> & costs.']);
    assert.ok(e.contributions.every(c=>!c.reviewed));
    assert.deepEqual(original.variants[0].contributionIds,[]);
    assert.doesNotMatch(await p.locator('#resume-preview').textContent(),/Café Azul/);
    await action(p,'paste-bullets').click();await p.locator('#paste-target').selectOption(e.id);
    await input.fill('Reviewed the campaign budget.');await p.locator('#paste-include').check();
    await fit(p);await action(p,'confirm-paste').click();
    assert.match(await p.locator('#resume-preview').textContent(),/Simulation.*Reviewed/);
    await action(p,'undo').click();assert.deepEqual((await stored(p)).experiences,original.experiences);
    await action(p,'redo').click();await stored(p);await p.reload();
    await nav(p,'finish');await fit(p);
    const rect=await action(p,'export-word').boundingBox();
    assert.ok(rect.y+rect.height<844,'Word export should be visible in the first viewport.');
    const download=p.waitForEvent('download');await action(p,'export-text').click();
    const text=await readFile(await (await download).path(),'utf8');
    assert.match(text,/Reviewed the campaign budget/);assert.doesNotMatch(text,/Café Azul|<tools>/);
    await p.close();
    console.log('PASS Paste, preview, limits, inclusion, Undo, reload and export at '+width+'px.');
  }
  {
    const p=await open();
    const id=await p.evaluate(()=>{
      const C=ProofCore,s=C.blank(),e=C.experience('course'),v=C.variant(s),c=C.contribution();
      c.evidence='PRIVATE_NOTE';c.text='Shared language only.';
      e.contributions=[c,...Array.from({length:8},(_,i)=>({...C.contribution(),text:'Alternate '+i}))];
      s.experiences=[e];v.overrides[c.id]='Compared costs using Excel.';
      v.requirements=[{id:C.id(),text:'Excel for weekly reporting',contributionIds:[]}];
      localStorage.setItem('proof-resume-v2',JSON.stringify(s));
      return c.id;
    });
    await p.reload();await nav(p,'versions');await action(p,'find-gap').click();
    const link=p.locator('.requirement-picker [data-entity="requirement-link"]').first();
    await link.waitFor();
    assert.equal(await link.getAttribute('data-key'),id);
    assert.match(await p.locator('.match-reason').first().textContent(),/wording includes “excel”/i);
    await p.locator('.filter-choices').fill('Alternate 2');
    assert.equal(await p.locator('.requirement-picker .check-label:visible').count(),1);
    await p.locator('.filter-choices').fill('');await link.check();
    assert.match(await p.locator('#requirement-coverage').textContent(),/0 of 1/);
    await p.locator('.connected-evidence [data-entity="selection"]').check();
    assert.match(await p.locator('#requirement-coverage').textContent(),/1 of 1/);
    await p.locator('#resume-preview li button').press('Enter');
    await p.locator('[data-entity="override"]').fill('Revised Excel tables.');
    await p.keyboard.press('Escape');
    assert.equal(await p.evaluate(()=>document.activeElement.dataset.action),'preview-edit');
    assert.equal((await stored(p)).experiences[0].contributions[0].text,'Shared language only.');
    await p.locator('.connected-evidence [data-action="practice"]').click();
    assert.match(await p.locator('.practice-requirements').textContent(),/Excel for weekly reporting/);
    await nav(p,'finish');
    const download=p.waitForEvent('download');await action(p,'export-text').click();
    const text=await readFile(await (await download).path(),'utf8');
    assert.match(text,/Revised Excel tables/);assert.doesNotMatch(text,/PRIVATE_NOTE|weekly reporting|Shared language/);
    await p.close();
    console.log('PASS Suggestions, search, coverage, keyboard editing and interview prompts follow the selected wording.');
  }
  {
    const p=await open();
    await p.evaluate(()=>{
      const s=ProofCore.blank();s.contact.name='Another session';
      localStorage.setItem('proof-resume-v2',JSON.stringify(s));
      sessionStorage.setItem('proof-save-mode','session');
    });
    await p.reload();await nav(p,'details');
    assert.equal(await p.locator('[data-key="name"]').first().inputValue(),'');
    assert.equal((await stored(p)).contact.name,'Another session');
    await p.close();
    console.log('PASS A session-only reload does not reopen another tab’s saved project.');
  }
  assert.deepEqual(errors,[]);
}finally{await browser.close();}
