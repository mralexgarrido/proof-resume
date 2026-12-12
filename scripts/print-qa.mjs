// Optional browser checks. Supply Playwright, Chromium and Poppler (pdfinfo and pdftotext).
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const modulePath=process.env.PROOF_PLAYWRIGHT_MODULE || (process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES ? process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/playwright' : 'playwright');
const {chromium}=require(modulePath);
const browser=await chromium.launch({headless:true,executablePath:process.env.PROOF_CHROMIUM_PATH});

try {
  const page=await browser.newPage({acceptDownloads:true});
  page.setDefaultTimeout(6000);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(new URL('../index.html',import.meta.url).href);
  // Chromium invokes the real beforeprint/afterprint events for PDF creation.
  async function printPDF(size) {
    const input=await page.pdf({preferCSSPageSize:true});
    const info=execFileSync('pdfinfo',['-'],{input,encoding:'utf8'});
    assert.match(info,/Pages:\s+1\b/);
    assert.match(info,size==='a4'?/Page size:.*\(A4\)/i:/Page size:.*\(letter\)/i);
    const text=execFileSync('pdftotext',['-','-'],{input,encoding:'utf8'});
    assert.doesNotMatch(text,/PRIVATE|UNSELECTED|Your name|Your story starts here|Resume workshop/i);
    assert.equal(await page.locator('#print-root').textContent(),'');
    assert.equal(await page.locator('#print-page-style').count(),0);
    return text.trim();
  }

  assert.equal(await printPDF('letter'),'');
  await page.evaluate(()=>{
    const C=ProofCore,project=C.blank(),general=C.variant(project),adapted=C.variantFactory('Application');
    project.contact.name='Fictional Student';
    const e=C.experience('course'),claim=C.contribution(),hidden=C.contribution();
    e.status='simulation';
    claim.text='General wording';
    claim.evidence='PRIVATE evidence';
    claim.reflection='PRIVATE reflection';
    claim.interview.action='PRIVATE answer';
    hidden.text='UNSELECTED work';
    e.contributions=[claim,hidden];
    project.experiences=[e];
    general.contributionIds=[claim.id];
    adapted.contributionIds=[claim.id];
    adapted.overrides[claim.id]='Tailored wording';
    adapted.jobDescription='PRIVATE posting';
    adapted.paperSize='a4';
    project.variants.push(adapted);
    localStorage.setItem('proof-resume-v2',JSON.stringify(project));
  });
  await page.reload();
  await page.locator('#steps [data-page="interview"]').click();
  const general=await printPDF('letter');
  assert.match(general,/General wording/);
  assert.match(general,/Simulation/);
  assert.doesNotMatch(general,/Tailored wording/);
  console.log('PASS Native print without a prior Export uses only public fields, even during interview practice.');

  await page.locator('#steps [data-page="finish"]').click();
  await page.locator('#quick-version-switch').selectOption({index:1});
  const adapted=await printPDF('a4');
  assert.match(adapted,/Tailored wording/);
  assert.doesNotMatch(adapted,/General wording/);
  await page.locator('#steps [data-page="details"]').click();
  await page.locator('[data-entity="contact"][data-key="name"]').fill('Updated Student');
  assert.match(await printPDF('a4'),/Updated Student/);
  console.log('PASS Changing versions or editing the draft refreshes wording, identity and paper size.');

  // Keep a simulated print dialog open to check the app button and the clean offline copy.
  await page.evaluate(()=>{window.print=()=>window.dispatchEvent(new Event('beforeprint'));});
  await page.locator('#steps [data-page="finish"]').click();
  await page.locator('#editor [data-action="print"]').click();
  assert.match(await page.locator('#print-root').textContent(),/Tailored wording/);
  await page.locator('#save-state').click();
  const downloading=page.waitForEvent('download');
  await page.locator('#modal [data-action="offline"]').click();
  const offline=await readFile(await (await downloading).path(),'utf8');
  assert.doesNotMatch(offline,/<style id="print-page-style"|Updated Student|Tailored wording|PRIVATE answer/);
  await page.evaluate(()=>window.dispatchEvent(new Event('afterprint')));
  assert.deepEqual(errors,[]);
  console.log('PASS Export and offline download both respect the print boundary.');
} finally {
  await browser.close();
}
