// Optional browser checks for temporary examples and recovery of local drafts.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const modulePath=process.env.PROOF_PLAYWRIGHT_MODULE || (process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES ? process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/playwright' : 'playwright');
const {chromium}=require(modulePath);
const html=await readFile(new URL('../index.html',import.meta.url));
const server=createServer((req,res)=>{res.setHeader('Content-Type','text/html; charset=utf-8');res.end(html);});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,...(process.env.PROOF_CHROMIUM_PATH?{executablePath:process.env.PROOF_CHROMIUM_PATH}:{}),args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
const errors=[];
const storage=page=>page.evaluate(()=>[localStorage.getItem('proof-resume-v2'),localStorage.getItem('proof-resume-recovery-v2')]);
const click=(page,action,scope='#editor')=>page.locator(scope+' [data-action="'+action+'"]').first().click();
const nav=(page,name)=>page.locator('#steps [data-page="'+name+'"]').click();
const field=(page,key)=>page.locator('#editor [data-key="'+key+'"]').first();
const status=(page,label)=>page.waitForFunction(label=>document.querySelector('#status-label').textContent===label,label);
const flush=page=>page.evaluate(()=>window.dispatchEvent(new Event('pagehide')));
async function setup() {
  const context=await browser.newContext({viewport:{width:1280,height:900}});
  const page=await context.newPage();
  page.setDefaultTimeout(5000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',req=>{if(new URL(req.url()).origin!==origin)errors.push(req.url());});
  await page.goto(origin);
  return page;
}
async function explore(page,existing=true) {
  await nav(page,'discover');
  await click(page,'load-working-example');
  if(existing)await click(page,'confirm-working-example','#modal');
  await status(page,'Example');
  assert.equal(await page.locator('#editor [data-action="undo"]').isDisabled(),true);
  assert.equal(await page.locator('#editor [data-action="snapshot"], #editor [data-action="import-assignment"]').count(),0);
}
try {
  {
    const page=await setup();
    await explore(page,false);
    await nav(page,'details');
    await field(page,'name').fill('Changed only in the example');
    await click(page,'undo');assert.match(await field(page,'name').inputValue(),/Jordan/);
    await click(page,'redo');assert.equal(await field(page,'name').inputValue(),'Changed only in the example');
    await nav(page,'finish');
    assert.equal(await page.locator('#editor [data-action="backup"]').count(),0);
    const download=page.waitForEvent('download');
    await click(page,'export-text');
    assert.match(await readFile(await (await download).path(),'utf8'),/Changed only in the example/i);
    await flush(page);
    await click(page,'start-own-blank');
    assert.deepEqual(await storage(page),[null,null]);
    assert.equal(await page.locator('#editor [data-action="undo"]').isDisabled(),true);
    assert.doesNotMatch(await page.locator('#resume-preview').textContent(),/Jordan|Changed only/);
    await page.context().close();
    console.log('PASS A fresh project stays blank, example history is isolated and text export still works.');
  }
  {
    const page=await setup();
    await nav(page,'details');
    await field(page,'headline').fill('Only a headline');
    await explore(page);
    const initial=await storage(page);
    assert.equal(JSON.parse(initial[0]).variants[0].headline,'Only a headline');
    assert.equal(initial[1],null);
    await nav(page,'details');
    await field(page,'name').fill('Fictional edits');
    await page.reload();
    assert.deepEqual(await storage(page),initial);
    assert.match(await page.locator('#resume-preview').textContent(),/Only a headline/);
    assert.equal(await page.locator('.example-banner').count(),0);
    await page.context().close();
    console.log('PASS Reloading the example reopens the original draft and leaves recovery history untouched.');
  }
  {
    const page=await setup(),downloads=[];
    page.on('download',d=>downloads.push(d.suggestedFilename()));
    await page.locator('#save-state').click();
    await page.locator('#remember-toggle').uncheck();
    await page.keyboard.press('Escape');
    await nav(page,'versions');
    await field(page,'jobDescription').fill('A private opportunity');
    await explore(page);
    await nav(page,'details');
    await field(page,'name').fill('Temporary change');
    await page.locator('#save-state').click();
    assert.equal(await page.locator('#remember-toggle').count(),0);
    await click(page,'exit-example','#modal');
    await status(page,'Session only');
    await nav(page,'versions');
    assert.equal(await field(page,'jobDescription').inputValue(),'A private opportunity');
    await click(page,'undo');assert.equal(await field(page,'jobDescription').inputValue(),'');
    await click(page,'redo');assert.equal(await field(page,'jobDescription').inputValue(),'A private opportunity');
    assert.deepEqual(await storage(page),[null,null]);
    assert.deepEqual(downloads,[]);
    await page.context().close();
    console.log('PASS Session-only work and its undo history return without downloads or stored copies.');
  }
  {
    const page=await setup();
    await page.evaluate(()=>{
      const state=ProofCore.blank();
      state.variants[0].requirements=[{id:ProofCore.id(),text:'Summarize survey responses',contributionIds:[]}];
      localStorage.setItem('proof-resume-v2',JSON.stringify(state));
    });
    await page.reload();
    await explore(page);
    const other=await page.context().newPage();
    await other.goto(origin);
    await nav(other,'details');await field(other,'name').fill('Second tab');await status(other,'Saved');
    await status(page,'Example');
    await click(page,'exit-example');await status(page,'Review changes');
    await nav(page,'versions');
    assert.match(await page.locator('#editor').textContent(),/Summarize survey responses/);
    assert.doesNotMatch(await page.locator('#resume-preview').textContent(),/Second tab|Jordan/);
    assert.equal(JSON.parse((await storage(page))[0]).contact.name,'Second tab');
    await click(page,'load-other');await click(page,'confirm-load-other','#modal');
    assert.match(await page.locator('#resume-preview').textContent(),/Second tab/);
    await page.context().close();
    console.log('PASS Another tab’s save remains available and the original project gets the conflict choice.');
  }
  {
    const page=await setup();
    await page.evaluate(()=>localStorage.setItem('proof-resume-v2','{damaged bytes}'));
    await page.reload();
    await nav(page,'details');await field(page,'name').fill('Replacement draft');
    await page.locator('#save-state').click();await page.locator('#remember-toggle').click();
    await page.locator('#modal [data-action="confirm-enable-saving"]').waitFor();
    const download=page.waitForEvent('download');
    await click(page,'recover-raw','#modal');
    assert.equal(await readFile(await (await download).path(),'utf8'),'{damaged bytes}');
    await page.keyboard.press('Escape');await flush(page);
    assert.equal((await storage(page))[0],'{damaged bytes}');
    await status(page,'Session only');
    await page.locator('#save-state').click();await page.locator('#remember-toggle').click();
    await click(page,'confirm-enable-saving','#modal');await status(page,'Saved');
    assert.equal(JSON.parse((await storage(page))[0]).contact.name,'Replacement draft');
    assert.equal(await page.locator('#editor [data-action="recover-raw"]').count(),0);
    await page.context().close();
    console.log('PASS A damaged draft can be downloaded and is only replaced after explicit confirmation.');
  }
  assert.deepEqual(errors,[]);
} finally {
  await browser.close();server.close();
}
