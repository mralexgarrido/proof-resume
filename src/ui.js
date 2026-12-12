/* Proof student workshop. All processing and exports stay in this browser. */
(() => {
  'use strict';
  const C = ProofCore, P = ProofContent, X = ProofExport;
  const $ = s => document.querySelector(s);
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const KEY = 'proof-resume-v2', OLD_KEY = 'proof-resume-v1', HISTORY_KEY = 'proof-resume-recovery-v2', MODE_KEY = 'proof-save-mode';
  const pages = [['discover','Discover'],['details','Your details'],['education','Education'],['library','My evidence'],['skills','Skills'],['versions','Resume versions'],['interview','Interview practice'],['finish','Export']];
  let state = C.blank(), page = 'discover', openExperience = null, openContribution = null, search = '', filter = 'all', libraryMode = 'all';
  let remember = true, lastStored = null, conflict = false, dirty = false, storageError = '', historyError = '', notice = '', saveTimer, toastTimer;
  let undo = [], redo = [], snapshots = [], pendingImport = null, importMode = 'backup', importRequest = 0, editSession = null, modalReturn = null;
  let discovery = null, lens = null, exampleIndex = 0, interviewId = null, timerHandle = null, elapsed = 0;
  let projectCategory = 'All', hideInterviewNotes = false;
  let guideTab = 'scan', labIndex = 0, sampleXray = true, sampleVariantIndex = 0, exampleMode = null;
  let interviewChecks = new Map(), exportChecks = new Map();
  const labAnswers = new Map();
  try {
    // A different tab may have saved another student's resume since this
    // tab entered session-only mode. Do not open that project on reload.
    const sessionOnly=sessionStorage.getItem(MODE_KEY)==='session';
    lastStored=sessionOnly?null:localStorage.getItem(KEY);
    const old=!sessionOnly&&!lastStored?localStorage.getItem(OLD_KEY):null;
    if (lastStored || old) {
      state = C.normalize(JSON.parse(lastStored || old));
      notice = old ? 'Welcome back. Your existing resume and private notes are ready in the expanded workshop.' : 'Welcome back. Your work was restored on this device.';
    }
    remember = !sessionOnly && state.remember;
  } catch (error) {
    remember = false;
    storageError = 'Saved work could not be opened. It is still in browser storage. Download a copy before clearing it.';
  }
  if(remember)try {
    const storedHistory=localStorage.getItem(HISTORY_KEY);
    if(storedHistory)snapshots=normalizeSnapshots(JSON.parse(storedHistory));
  } catch {
    historyError='Your draft is open and can still save. Older restore points could not be read; their saved copy is available to download.';
  }
  state.remember = remember;
  const v = () => C.variant(state);
  const cards = () => C.cards(state);
  const findCard = id => cards().find(x => x.contribution.id === id);
  const chosen = id => v().contributionIds.includes(id);
  const textFor = c => Object.hasOwn(v().overrides, c.id) ? v().overrides[c.id] : c.text;
  const reviewedFor = c => Object.hasOwn(v().overrides,c.id) ? v().reviewedOverrides.includes(c.id) : c.reviewed;
  const statusLabel = value => P.statuses.find(x => x.value === value)?.label || value;
  const itemOptions = values => values.map(x => [x.value,x.label]);
  function toast(message) {
    $('#toast').textContent = message;
    $('#toast').hidden = $('#modal').open;
    const inline=$('#modal[open] .dialog-message');
    if(inline){
      inline.textContent=message;
      inline.hidden=false;
      inline.scrollIntoView({block:'nearest'});
    }
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { $('#toast').hidden = true; }, 5500);
  }
  function status(message, warn = false) {
    $('#status-label').textContent = message;
    $('#save-state').classList.toggle('conflict',warn);
  }
  function syncHistoryButtons() {
    document.querySelectorAll('[data-action="undo"]').forEach(el=>el.disabled=!undo.length);
    document.querySelectorAll('[data-action="redo"]').forEach(el=>el.disabled=!redo.length);
  }
  function takeUndo(snapshot=JSON.stringify(state)) {
    undo.push(snapshot); if (undo.length > 35) undo.shift();
    redo = []; editSession = null;
    syncHistoryButtons();
  }
  function change(fn, options = {}) {
    const before=JSON.stringify(state),view={page,openExperience,openContribution,search,filter,libraryMode};
    try{fn();C.normalize(state);}catch(error){
      state=JSON.parse(before);({page,openExperience,openContribution,search,filter,libraryMode}=view);
      throw error;
    }
    takeUndo(before);save();render(options.focus || false,options.target);
  }
  function historyButtons() {
    return '<div class="page-actions"><button class="btn compact" data-action="undo" '+(!undo.length?'disabled':'')+'>↶ Undo</button><button class="btn compact" data-action="redo" '+(!redo.length?'disabled':'')+'>↷ Redo</button><button class="btn compact" data-action="snapshot">Save a restore point</button><button class="btn compact" data-action="data">Backup &amp; restore</button></div>';
  }
  function save() {
    if (exampleMode) return;
    state.remember = remember;
    dirty = true;
    clearTimeout(saveTimer);
    if (!remember) { status('Session only'); return; }
    if (conflict) { status('Review changes',true); return; }
    status('Saving'); saveTimer = setTimeout(flush, 400);
  }
  function enableLocalSaving() {
    // Keep the original storage baseline so another tab's work is detected.
    remember=true;
    try{sessionStorage.setItem(MODE_KEY,'local');}catch{}
    save();
    toast('Saving on this device is enabled.');
  }
  function flush() {
    clearTimeout(saveTimer);
    if (exampleMode || !remember || conflict || !dirty) return;
    try {
      const current = localStorage.getItem(KEY);
      if (current !== lastStored) {
        conflict = true; status('Review changes',true); render();
        toast('Another tab changed the saved work. Your current edits are still here.'); return;
      }
      const checked = C.normalize(state);
      let storedRevision=0;try{storedRevision=Number(JSON.parse(current)?.revision)||0;}catch{}
      checked.revision = Math.min(Number.MAX_SAFE_INTEGER,Math.max(Number(state.revision)||0,storedRevision) + 1); checked.updatedAt = new Date().toISOString();
      const serialized = JSON.stringify(C.normalize(checked)); localStorage.setItem(KEY,serialized); lastStored = serialized;
      dirty = false;
      state.revision = checked.revision; state.updatedAt = checked.updatedAt;
      status('Saved');
      if(storageError){storageError='';render();}
    } catch (error) {
      status('Backup needed',true);
      toast('This draft could not be saved on the device. Download a project backup to keep it.');
    }
  }
  function normalizeSnapshots(raw) {
    if(!Array.isArray(raw))throw new Error('Restore points must be a list.');
    return raw.slice(-5).map(s=>{
      if(!s||typeof s.at!=='string'||!Number.isFinite(Date.parse(s.at)))throw new Error('A restore point has an invalid date.');
      return {...(typeof s.id==='string'?{id:s.id}:{}),name:String(s.name || 'Restore point').slice(0,100),at:s.at,data:C.normalize(s.data)};
    });
  }
  function refreshSnapshots() {
    if(!remember||conflict)return;
    const raw=localStorage.getItem(HISTORY_KEY);if(!raw)return;
    const points=normalizeSnapshots(JSON.parse(raw)),merged=new Map();
    for(const point of [...points,...snapshots]) {
      const key=point.id || JSON.stringify([point.at,point.name,point.data.id,point.data.revision]);
      merged.set(key,point);
    }
    snapshots=[...merged.values()].sort((a,b)=>Date.parse(a.at)-Date.parse(b.at)).slice(-5);
  }
  function preserve(name) {
    let canPersist=remember&&!conflict;
    try{refreshSnapshots();}catch{canPersist=false;toast('Existing restore points could not be read. The new point will stay in this session. Save a project backup too.');}
    const entry = {id:C.id(),name:name || 'Before a change',at:new Date().toISOString(),data:C.normalize(state)};
    snapshots.push(entry); snapshots = snapshots.slice(-5);
    if(canPersist)try{localStorage.setItem(HISTORY_KEY,JSON.stringify(snapshots));return true;}catch{toast('Restore point is kept for this session. Save a backup too.');}
    return false;
  }
  function head(k,title,description) {
    return '<div class="page-lead"><p class="eyebrow">'+esc(k)+'</p><h1 tabindex="-1">'+title+'</h1><p>'+description+'</p></div>';
  }
  function next(previous,following,label) {
    return '<div class="footer-next">'+(previous?'<button class="btn subtle" data-action="navigate" data-page="'+previous+'">← Back</button>':'<span class="subtle-note">Start with one memory. You can return anytime.</span>')+'<button class="btn primary" data-action="navigate" data-page="'+following+'">'+(label || 'Continue')+' →</button></div>';
  }
  function field(entity,id,key,label,value,options = {}) {
    const fid = 'f-'+entity+'-'+id+'-'+key;
    const attrs = ' id="'+esc(fid)+'" data-entity="'+entity+'" data-id="'+esc(id)+'" data-key="'+key+'" maxlength="'+(options.max || C.LIMITS.field)+'" '+(options.placeholder?'placeholder="'+esc(options.placeholder)+'" ':'')+(options.hint?'aria-describedby="'+esc(fid)+'-hint" ':'')+'autocomplete="'+(options.auto || 'off')+'"';
    let input;
    if (options.select) input = '<select'+attrs+'>'+options.select.map(([key,text])=>'<option value="'+esc(key)+'" '+(value===key?'selected':'')+'>'+esc(text)+'</option>').join('')+'</select>';
    else if (options.area) input = '<textarea'+attrs+' rows="'+(options.rows || 3)+'">'+esc(value)+'</textarea>';
    else input = '<input'+attrs+' type="'+(options.type || 'text')+'" value="'+esc(value)+'">';
    return '<div class="field '+(options.wide?'wide':'')+' '+(options.finished?'finished':'')+'"><label for="'+esc(fid)+'">'+esc(label)+(options.optional?' <span class="optional">Optional</span>':'')+'</label>'+input+(options.hint?'<p class="hint" id="'+esc(fid)+'-hint">'+options.hint+'</p>':'')+'</div>';
  }
  function check(entity,id,key,label,yes,extra='') {
    return '<label class="check-label"><input type="checkbox" data-entity="'+entity+'" data-id="'+esc(id)+'" data-key="'+key+'" '+(yes?'checked':'')+' '+extra+'><span>'+label+'</span></label>';
  }
  function copyText(text,message) {
    const value=String(text ?? '').trim();
    if(!value){toast('Nothing to copy yet.');return;}
    const fallback=()=>{const area=document.createElement('textarea');area.value=value;area.setAttribute('readonly','');area.style.position='fixed';area.style.opacity='0';document.body.append(area);area.select();try{document.execCommand('copy');toast(message);}catch{toast('Copy was not allowed in this browser. Use the download option instead.');}area.remove();};
    if(navigator.clipboard?.writeText)navigator.clipboard.writeText(value).then(()=>toast(message),fallback);
    else fallback();
  }
  function versionSwitcher() {
    if(state.variants.length<2)return '';
    return '<div class="version-bar"><label for="quick-version-switch">Active resume version</label><select id="quick-version-switch">'+state.variants.map(item=>'<option value="'+esc(item.id)+'" '+(item.id===v().id?'selected':'')+'>'+esc(item.name)+'</option>').join('')+'</select></div>';
  }
  function timerCue() {
    if(elapsed===0)return {cls:'',text:'Aim for 45 to 90 seconds'};
    if(elapsed<20)return {cls:'',text:'Set the situation & task briefly'};
    if(elapsed<55)return {cls:'',text:'Focus on your action & decisions'};
    if(elapsed<=90)return {cls:'good',text:'Great 1-minute window — land the result & lesson'};
    return {cls:'warn',text:'Over 90 seconds — wrap up your main takeaway'};
  }
  function nav() {
    const a = C.assessments(state), count = a.filter(x=>x.ready).length;
    const stepDone = {details:a[0].ready, education:a[1].ready, library:a[2].ready&&a[3].ready, skills:a[4].ready};
    $('#steps').innerHTML = pages.map(([key,label],i)=>{
      const done=!!stepDone[key]&&key!==page;
      return '<button class="nav-step '+(key===page?'active':'')+'" data-action="navigate" data-page="'+key+'" '+(key===page?'aria-current="page"':'')+'><span class="step-num'+(done?' done':'')+'">'+(done?'✓':String(i+1).padStart(2,'0'))+'</span>'+label+'</button>';
    }).join('');
    $('#progress-text').textContent = count+' of '+a.length+' foundations ready · '+v().name;
    $('#progress').setAttribute('aria-valuenow',count); $('#progress').setAttribute('aria-valuemax',a.length);
    $('#progress-fill').style.width = (count/a.length*100)+'%';
  }
  function hasUserWork() {
    // Even a project with only a job description, a setting, or an undo is work.
    return !!(lastStored !== null || dirty || state.revision || undo.length || redo.length || notice || storageError);
  }
  function exampleBannerHTML() {
    const exit = exampleMode.hasWork
      ? '<button class="btn compact primary" data-action="exit-example">Return to my resume</button>'
      : '<button class="btn compact primary" data-action="start-own-blank">Start my own resume</button>';
    return '<div class="example-banner" role="region" aria-label="Working example mode"><strong>Fictional example · Jordan Rivera</strong><p>Try changing a bullet or switching versions. Your edits here disappear when you leave the example or reload.</p>'+
      (conflict?'<p>Another tab changed your saved work. Leave the example to review the changes.</p>':dirty?'<p>Your own draft has unsaved changes. Return to it and save a backup before closing this tab.</p>':'')+
      '<div class="button-group">'+exit+'<button class="btn compact" data-action="sample-preview">Why this example works</button><button class="btn compact" data-action="guide">Open Field Guide</button></div></div>';
  }
  function stepGuideHTML(key) {
    const g=P.stepGuides?.[key];if(!g)return '';
    const chapterMap={discover:'student-work',details:'scan',education:'scan',library:'anatomy',skills:'tailoring',versions:'tailoring',interview:'interview',finish:'scan'};
    return '<details class="step-guide"><summary><span><strong>Coaching tip:</strong> '+esc(g.title)+'</span><span class="guide-badge">How this works</span></summary><div class="step-guide-body"><p>'+esc(g.summary)+'</p><ul>'+g.bullets.map(item=>'<li>'+esc(item)+'</li>').join('')+'</ul><div class="step-guide-actions"><button class="btn link" data-action="guide" data-tab="'+chapterMap[key]+'">Open Resume Field Guide →</button><button class="btn link" data-action="guide" data-tab="lab">Practice spotting strong bullets →</button></div></div></details>';
  }
  function anatomyHTML(c,text=c.text) {
    return C.anatomy(c,text).map(part=>'<span class="anatomy-pill '+(part.ready?'ready':'')+'">'+(part.ready?'✓ ':'○ ')+esc(part.label)+'</span>').join('');
  }
  function banner() {
    if (exampleMode) return exampleBannerHTML();
    let top='';
    if (conflict) top='<div class="notice" role="status"><strong>Another tab has saved changes.</strong> Your current edits are still here. Save a backup, then choose which work to continue.<br><button class="btn compact" data-action="backup">Back up this draft</button><button class="btn compact" data-action="load-other">Open saved changes</button><button class="btn compact" data-action="keep-current">Keep this draft instead</button></div>';
    else if (storageError) top='<div class="notice">'+esc(storageError)+'<br><button class="btn compact" data-action="recover-raw">Download saved copy</button><button class="btn compact" data-action="data">Manage saved work</button></div>';
    else if (historyError) top='<div class="notice">'+esc(historyError)+'<br><button class="btn compact" data-action="recover-history">Download restore-point copy</button><button class="btn compact" data-action="data">Backup &amp; restore</button></div>';
    else if (notice) top='<div class="notice good">'+esc(notice)+' <button class="btn link" data-action="dismiss">Dismiss</button></div>';
    return top;
  }
  function targetButton(target,label,classes='btn') {
    return '<button class="'+classes+'" data-action="review-target" data-target="'+esc(JSON.stringify(target))+'">'+esc(label)+'</button>';
  }
  function continueCard() {
    if(!state.experiences.length&&!Object.values(state.contact).some(x=>x.trim())&&!state.education.length&&!state.skills.length&&
      !state.extras.trim()&&state.variants.length===1&&!v().headline.trim()&&!v().summary.trim()&&!v().requirements.length&&!v().jobDescription.trim())return '';
    const draft=cards().find(({contribution:c})=>!c.text.trim()&&!Object.hasOwn(v().overrides,c.id)&&(c.action.trim()||c.reflection.trim()));
    const issue=C.exportReview(state)[0];
    const target=draft?{page:'library',entity:'contribution',id:draft.contribution.id,key:'action'}:issue?.target || {page:'finish'};
    const title=draft?'Turn a memory into your next bullet':issue?.text || 'Read your resume and make it yours';
    const detail=draft?'Your notes are saved. Add what you did, how you did it, and what you delivered.':issue?.detail || 'Your basic information is in place. Review the wording, then download an editable copy.';
    return '<section class="continue-card"><p class="eyebrow">CONTINUE '+esc(v().name)+'</p><h2>'+esc(title)+'</h2><p>'+esc(detail)+'</p><div class="button-group">'+targetButton(target,'Continue my resume','btn primary')+'<button class="btn" data-action="navigate" data-page="finish">Review this version</button></div></section>';
  }
  function reviewCenter() {
    const issues=C.exportReview(state);
    return '<section class="review-center"><h2>Before you share this version</h2><p class="subtle-note">'+(issues.length?issues.length+' items to consider. Open any item to work on that exact part. You can download a draft at any time.':'The checks below found no missing basics or unreviewed selected claims. Read the final wording and check the layout before sharing.')+'</p>'+
      issues.map(issue=>'<article class="review-item"><div><h3>'+esc(issue.text)+'</h3><p>'+esc(issue.detail)+'</p></div>'+targetButton(issue.target,issue.kind==='missing'?'Add detail':'Review','btn compact')+'</article>').join('')+'</section>';
  }
  function followTarget(target) {
    closeModal();
    if(target.page==='library') {
      search='';filter='all';libraryMode='all';
      if(target.entity==='experience')openExperience=target.id;
      else if(target.id){const item=findCard(target.id);if(item){openContribution=target.id;openExperience=item.experience.id;}}
    }
    navigate(target.page);
    if(target.action==='find-gap'){focusRequirement();return;}
    if(target.action==='version-wording'){wordingModal(target.id);return;}
    if(['add-education','add-skill'].includes(target.action)){$('#editor [data-action="'+target.action+'"]')?.click();return;}
    if(target.entity) {
      const field=[...$('#editor').querySelectorAll('[data-entity]')].find(el=>el.dataset.entity===target.entity&&(!target.id||el.dataset.id===target.id)&&el.dataset.key===target.key);
      if(field){field.closest('details')?.setAttribute('open','');field.focus();}
    }
  }
  const sourceIcons = {
    book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5Q17 3 12 6v14',
    briefcase:'M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M4 6h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2ZM2 11q10 4 20 0M12 12v3',
    users:'M13 7.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0ZM2 20v-1a6 5 0 0 1 6-5h3a6 5 0 0 1 6 5v1M16 4q6 3.5 0 7m2 3q4 1 4 6',
    heart:'M20 5a5.5 5.5 0 0 0-8 1 5.5 5.5 0 0 0-8-1C-2 11 7 17 12 21c5-4 14-10 8-16Z',
    spark:'m10 4 2.5 6.5L19 13l-6.5 2.5L10 22l-2.5-6.5L1 13l6.5-2.5ZM19 2v6m-3-3h6',
    home:'m2 11 10-9 10 9M5 9v12h5v-7h4v7h5V9'
  };
  function sourceCard([key,source]) {
    return `<button class="source-card" data-action="discover-source" data-source="${key}">
      <span class="source-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${sourceIcons[source.icon]}"/></svg></span>
      <span class="plus" aria-hidden="true">+</span><strong>${esc(source.label)}</strong><span class="source-description">${esc(source.description)}</span>
    </button>`;
  }
  function discoverView() {
    const continuation=continueCard();
    return (continuation
      ? head('01 / DISCOVER','Pick up where you left off.','Choose your next step or add another experience.')+versionSwitcher()+continuation+'<h2 class="source-heading">Add another experience</h2>'
      : head('01 / DISCOVER','Start with one thing you did.','Pick a place where you contributed. Describe one moment in your own words. Proof helps you turn it into a resume bullet.'))+
      '<div class="source-grid">'+Object.entries(C.SOURCES).map(sourceCard).join('')+'</div>'+
      (exampleMode?'':'<div class="start-options"><strong>Already started?</strong><button class="btn link" data-action="paste-bullets">Paste existing bullets</button><button class="btn link" data-action="import-backup">Open a Proof backup</button></div>')+
      stepGuideHTML('discover')+
      '<section class="learning-callout"><h2>See how it comes together</h2><p>Follow a fictional student from course project to internship application, then try revising a bullet in the practice lab.</p><div class="button-group">'+
      (exampleMode?'':'<button class="btn" data-action="load-working-example">Explore working example</button>')+
      '<button class="btn" data-action="sample-preview">Annotated sample resume</button><button class="btn" data-action="guide">Field guide &amp; practice lab</button><button class="btn" data-action="export-guide">Download the guide (.docx)</button></div></section>'+
      '<div class="page-actions"><button class="btn" data-action="examples">Before &amp; after examples</button><button class="btn" data-action="projects">Find a practice project</button><button class="btn" data-action="import-assignment">Open an assignment file</button></div>'+
      next(null,'details','Add my details');
  }
  function starterExample(index) {
    const item=P.examples[index];
    return `<div class="starter-header"><strong>From memory to resume</strong><span class="tag">Fictional example</span></div>
      <div class="starter-sheet">
        <div class="field"><label for="example-field">Explore a field</label>
          <select id="example-field">${P.examples.map((x,i)=>`<option value="${i}" ${i===index?'selected':''}>${esc(x.label.replace(' (fictional)',''))}</option>`).join('')}</select>
        </div>
        <div id="example-story" aria-live="polite">${starterStory(item)}</div>
        <button class="btn link" data-action="sample-preview">See a complete sample resume →</button>
      </div>
      <p class="starter-note">Your live preview will appear here as you add content. Examples stay separate from your resume.</p>`;
  }
  function starterStory(item) {
    return `<div class="story-rough"><p class="eyebrow">Rough memory</p><p>“${esc(item.before)}”</p></div>
      <div class="story-bullet"><p class="eyebrow">With specific details</p><p>${esc(item.after)}</p></div>
      <div class="story-why"><strong>Why it works</strong><p>${esc(item.why)}</p></div>`;
  }
  function detailsView() {
    const c=state.contact;
    return head('02 / YOUR INTRODUCTION','Make it easy to reach you.','These details are shared across your resume versions. Add only the contact information you want employers to see.')+
      stepGuideHTML('details')+
      '<div class="field-grid">'+field('contact','shared','name','Full name',c.name,{wide:true,auto:'name',max:C.LIMITS.contact,placeholder:'The name you use professionally'})+
      field('contact','shared','email','Email address',c.email,{type:'email',auto:'email',max:C.LIMITS.contact,placeholder:'you@example.com'})+
      field('contact','shared','phone','Phone',c.phone,{optional:true,type:'tel',auto:'tel',max:C.LIMITS.contact})+
      field('contact','shared','location','City and state',c.location,{optional:true,max:C.LIMITS.contact,placeholder:'Edinburg, TX'})+
      field('contact','shared','linkedin','LinkedIn profile',c.linkedin,{optional:true,max:C.LIMITS.contact,placeholder:'linkedin.com/in/your-name'})+
      field('contact','shared','portfolio','Portfolio or project URL',c.portfolio,{wide:true,optional:true,max:C.LIMITS.contact,placeholder:'yourname.com',hint:'Use a link to work you are ready to share. Contact links are clickable in the Word export.'})+'</div><p id="email-error" class="inline-error" hidden></p>'+
      '<div class="subheading"><h2>Your focus for this version</h2><p>A headline or introduction is optional. Use it when it adds useful context.</p></div>'+
      (state.variants.length>1?versionSwitcher():'<p class="tag">'+esc(v().name)+'</p>')+'<div class="field-grid mt16">'+
      field('variant',v().id,'headline','Professional focus',v().headline,{wide:true,optional:true,max:C.LIMITS.contact,placeholder:'Marketing student with experience in survey research'})+
      field('variant',v().id,'summary','Short introduction',v().summary,{area:true,wide:true,optional:true,max:C.LIMITS.summary,hint:'One or two specific sentences about what you have practiced and what you are ready to contribute.'})+'</div>'+next('discover','education');
  }
  function educationView() {
    return head('03 / EDUCATION','Build on what you are learning.','Add your current program and relevant studies. Use the arrows to put the most recent entry first.')+
      stepGuideHTML('education')+
      state.education.map((e,i)=>'<div class="card"><div class="card-title"><h2>'+esc(e.school || 'School or program')+'</h2><div class="education-actions"><button class="icon-btn" data-action="move-education" data-id="'+e.id+'" data-dir="-1" aria-label="Move education up" '+(i===0?'disabled':'')+'>↑</button><button class="icon-btn" data-action="move-education" data-id="'+e.id+'" data-dir="1" aria-label="Move education down" '+(i===state.education.length-1?'disabled':'')+'>↓</button><button class="btn subtle compact danger" data-action="remove-education" data-id="'+e.id+'">Remove</button></div></div><div class="field-grid">'+
      field('education',e.id,'school','School or institution',e.school,{wide:true,placeholder:'University or college name'})+
      field('education',e.id,'degree','Degree and major',e.degree,{wide:true,placeholder:'Bachelor of Business Administration in Marketing'})+
      field('education',e.id,'dates','Graduation date',e.dates,{placeholder:'Expected May 2027'})+
      field('education',e.id,'location','Location',e.location,{optional:true})+
      field('education',e.id,'gpa','GPA',e.gpa,{optional:true,placeholder:'3.7 / 4.0',hint:'Include the scale, or leave this out.'})+
      field('education',e.id,'honors','Honors or distinction',e.honors,{optional:true})+
      field('education',e.id,'courses','Relevant coursework',e.courses,{optional:true,wide:true,hint:'List human-readable course titles (such as Marketing Research), not bare catalog numbers.'})+'</div></div>').join('')+
      (!state.education.length?'<div class="empty-state"><h2>Your studies belong here.</h2><p>Add a degree, certificate program, or other relevant education.</p></div>':'')+
      '<button class="add-btn" data-action="add-education">+ Add education</button>'+next('details','library','Work on my evidence');
  }
  function factsPanel(e,c) {
    const source=C.SOURCES[e.source];
    const start=!c.text.trim()&&!Object.hasOwn(v().overrides,c.id);
    return `<details class="bullet-facts" ${start?'open':''}>
      <summary>${start?'Turn your memory into a bullet':'Find the facts behind the sentence'}</summary>
      <div>
        ${field('contribution',c.id,'action','What did you personally do?',c.action,{area:true,rows:2,max:C.LIMITS.text,placeholder:source.action})}
        ${field('contribution',c.id,'method','How did you do it?',c.method,{area:true,rows:2,max:C.LIMITS.text,optional:true,placeholder:'Example · '+source.method})}
        ${field('contribution',c.id,'result','What changed or what did you deliver?',c.result,{area:true,rows:2,max:C.LIMITS.text,optional:true,placeholder:'Example · '+source.result})}
        <div class="bullet-suggestion">
          <p class="eyebrow">Draft from your answers</p>
          <p id="draft-${c.id}">${esc(draftSuggestion(c))}</p>
          <div class="button-group">
            <button class="btn primary" data-action="build-bullet" data-id="${c.id}" data-mode="action">Review &amp; edit draft</button>
            <button class="btn link" data-action="write-bullet" data-id="${c.id}">Write my own</button>
          </div>
        </div>
        <div class="button-group"><button class="btn compact" data-action="verbs" data-id="${c.id}">Find an action verb</button><button class="btn compact" data-action="detail-prompts" data-id="${c.id}">Find a missing detail</button></div>
      </div>
    </details>`;
  }
  function draftSuggestion(c) {
    const text=C.draft(c);
    if(text.length>C.LIMITS.text)return 'Shorten your answers or split the work into separate contributions.';
    return text||'Start with your action. A project, checklist or presentation you delivered counts, even without a number.';
  }
  function contributionForm(e,c) {
    const override=Object.hasOwn(v().overrides,c.id);
    const start=!c.text.trim()&&!override;
    const facts=factsPanel(e,c);
    return '<div class="contribution-edit" id="edit-'+c.id+'">'+
      (override?'<div class="notice">This version has its own wording. Changes to the shared bullet below will only appear in versions that use it. <button class="btn link" data-action="version-wording" data-id="'+c.id+'">Review version wording</button></div>':'')+
      (start?facts:'')+
      field('contribution',c.id,'text',override?'Shared resume bullet':'Your resume bullet',c.text,{area:true,finished:true,max:C.LIMITS.text,hint:'Versions without adapted wording use this shared bullet.'})+
      '<p class="word-count" id="words-'+c.id+'">'+c.text.trim().split(/\s+/).filter(Boolean).length+' words</p>'+
      '<div class="anatomy-bar" id="anatomy-'+c.id+'" aria-label="Bullet building blocks">'+anatomyHTML(c,c.text)+'</div>'+
      '<div class="feedback" id="feedback-'+c.id+'">'+C.feedback(c,c.text,e).map(x=>'<p class="'+(x.good?'good':'')+'">'+(x.good?'✓ ':'○ ')+esc(x.text)+'</p>').join('')+'</div>'+
      (start?'':facts)+
      '<details '+(c.reflection.startsWith('Project plan:')?'open':'')+'><summary>Keep supporting details privately</summary><div>'+
      field('contribution',c.id,'evidence','How do you know?',c.evidence,{area:true,max:C.LIMITS.note,hint:'Record an artifact name, feedback, a witness, or the basis for a measurement. These notes stay out of resume exports.'})+
      field('contribution',c.id,'reflection','What did you decide or learn?',c.reflection,{area:true,max:C.LIMITS.note,placeholder:'What was your judgment call? What would you do differently?'})+
      field('contribution',c.id,'attribution','Your contribution',c.attribution,{select:itemOptions(P.attribution)})+
      field('contribution',c.id,'tags','Skills or themes to remember',c.tags.join(', '),{optional:true,hint:'Separate with commas, for example: research, communication, budgeting.'})+
      '<button class="btn compact mt16" data-action="metric" data-id="'+c.id+'">Check a measurement</button></div></details>'+
      '<div class="form-divider">'+check('contribution',c.id,'reviewed','I reviewed the shared wording and can explain and support this claim.',c.reviewed,c.text.trim()?'':'disabled')+'</div>'+
      '<div class="button-group"><button class="btn compact" data-action="version-wording" data-id="'+c.id+'">Wording for this version</button><button class="btn compact" data-action="practice" data-id="'+c.id+'">Practice explaining it</button><button class="btn compact" data-action="copy-bullet" data-id="'+c.id+'">Copy bullet</button><button class="btn compact danger" data-action="remove-contribution" data-id="'+c.id+'">Remove from collection</button></div></div>';
  }
  function feedbackHTML(c) {
    const exp=findCard(c.id)?.experience || null;
    return C.feedback({...c,reviewed:reviewedFor(c)},textFor(c),exp).map(x=>'<p class="'+(x.good?'good':'')+'">'+(x.good?'✓ ':'○ ')+esc(x.text)+'</p>').join('');
  }
  function syncClaim(id) {
    const c=findCard(id)?.contribution;if(!c)return;
    const text=$('#claim-text-'+id),label=$('#claim-state-'+id);
    if(text)text.textContent=textFor(c)||c.action||'A memory waiting for your words.';
    if(label)label.textContent=claimLabel(c);
    const shared=document.querySelector('[data-entity="contribution"][data-id="'+id+'"][data-key="reviewed"]');
    if(shared){shared.checked=c.reviewed;shared.disabled=!c.text.trim();}
  }
  function claimLabel(c) {
    const id=c.id;
    return (!textFor(c).trim()?'Draft · omitted until written':reviewedFor(c)?'Claim reviewed':'Claim to review')+(Object.hasOwn(v().overrides,id)?' · Version wording':'')+(c.evidence?' · Supporting note saved':'');
  }
  function matchesLibraryMode(c) {
    if(libraryMode==='selected')return chosen(c.id);
    if(libraryMode==='unselected')return !chosen(c.id);
    if(libraryMode==='review')return !!textFor(c).trim()&&!reviewedFor(c);
    if(libraryMode==='draft')return !textFor(c).trim();
    return true;
  }
  function libraryView() {
    const query=search.toLowerCase();
    const matching=c=>[textFor(c),c.text,c.action,c.method,c.result,c.evidence,c.reflection,c.tags.join(' ')].join(' ').toLowerCase().includes(query);
    const visible=e=>e.contributions.filter(c=>matchesLibraryMode(c)&&(!query||[e.role,e.organization].join(' ').toLowerCase().includes(query)||matching(c)));
    const entries=state.experiences.filter(e=>(filter==='all'||e.source===filter)&&(visible(e).length||(!e.contributions.length&&libraryMode==='all'&&(!query||[e.role,e.organization].join(' ').toLowerCase().includes(query)))));
    return head('04 / YOUR EVIDENCE COLLECTION','Keep the accomplishments.<br>Choose the best ones.','Collect work, projects, and everyday contributions here. Checked bullets appear in '+esc(v().name)+'. Everything else stays available for later.')+
      stepGuideHTML('library')+
      versionSwitcher()+
      '<div class="toolbar"><label for="library-search" class="sr-only">Search your evidence</label><input id="library-search" value="'+esc(search)+'" placeholder="Find a project, skill, or contribution"><label for="library-filter" class="sr-only">Experience source</label><select id="library-filter"><option value="all">All experiences</option>'+Object.entries(C.SOURCES).map(([key,s])=>'<option value="'+key+'" '+(filter===key?'selected':'')+'>'+esc(s.label)+'</option>').join('')+'</select></div>'+
      '<div class="toolbar"><label for="library-mode">Show</label><select id="library-mode">'+[['all','All contributions'],['selected','In this resume'],['unselected','Not selected'],['review','Claims to review'],['draft','Draft memories']].map(([key,label])=>'<option value="'+key+'" '+(key===libraryMode?'selected':'')+'>'+label+'</option>').join('')+'</select><p class="subtle-note">'+entries.reduce((n,e)=>n+visible(e).length,0)+' of '+cards().length+' contributions shown</p></div>'+
      '<div class="page-actions"><button class="btn primary" data-action="choose-source">+ Add experience</button><button class="btn" data-action="paste-bullets">Paste existing bullets</button><button class="btn" data-action="import-assignment">Open an assignment file</button><button class="btn" data-action="navigate" data-page="versions">Choose resume version</button></div>'+
      (!state.experiences.length?'<div class="empty-state"><h2>Start with one real moment.</h2><p>A project, a shift at work, a club event, or a family responsibility can give you somewhere to begin—or inspect the complete working example first.</p><div class="button-group"><button class="btn primary" data-action="choose-source">Find an experience</button><button class="btn" data-action="load-working-example">Explore working example</button></div></div>':
      !entries.length?'<div class="empty-state"><h2>No matching experiences.</h2><p>Try another word or reset the filters to see everything.</p><button class="btn" data-action="clear-library-filters">Clear filters</button></div>':'')+
      entries.map(e=>{
        const unnamed=!e.role.trim()&&!e.organization.trim();
        return '<article class="library-card" id="experience-'+e.id+'"><div class="library-heading"><div><h2>'+esc(e.role || e.organization || C.SOURCES[e.source].label)+'</h2><p>'+esc([e.role?e.organization:'',e.dates].filter(Boolean).join(' · ') || 'Add a title and dates when you are ready.')+'</p></div><span class="tag">'+esc(statusLabel(e.status))+'</span><button class="btn compact" data-action="toggle-experience" data-id="'+e.id+'" aria-expanded="'+(openExperience===e.id)+'" aria-controls="experience-details-'+e.id+'">'+(unnamed?'Add title &amp; dates':'Details')+'</button></div>'+
        '<div class="library-body"><div id="experience-details-'+e.id+'" '+(openExperience===e.id?'':'hidden')+'><div class="compact-grid">'+
        field('experience',e.id,'role','Your role',e.role,{placeholder:C.SOURCES[e.source].role})+
        field('experience',e.id,'organization','Organization or project',e.organization,{placeholder:C.SOURCES[e.source].org})+
        field('experience',e.id,'dates','Dates',e.dates,{placeholder:'January 2026 to Present'})+
        field('experience',e.id,'location','Location',e.location,{optional:true})+
        field('experience',e.id,'status','Type of work',e.status,{select:itemOptions(P.statuses)})+
        field('experience',e.id,'section','Resume section',e.section,{select:[['experience','Experience'],['projects','Projects'],['leadership','Leadership & Service']]})+'</div>'+
        '<p class="subtle-note">Describe coursework, prototypes, and simulated campaigns as the work you completed. Your decisions and deliverables can demonstrate real skills.</p>'+
        '<div class="button-group"><button class="btn compact" data-action="move-experience" data-id="'+e.id+'" data-dir="-1">↑ Move up</button><button class="btn compact" data-action="move-experience" data-id="'+e.id+'" data-dir="1">↓ Move down</button><button class="btn compact danger" data-action="remove-experience" data-id="'+e.id+'">Remove experience</button></div><div class="form-divider"></div></div>'+
        visible(e).map(c=>{const i=e.contributions.indexOf(c);return '<div class="contribution '+(chosen(c.id)?'selected':'')+'" id="card-'+c.id+'"><div class="contribution-row">'+check('selection',c.id,'included','<span class="sr-only">Include contribution '+(i+1)+' from '+esc(e.organization || C.SOURCES[e.source].label)+' in '+esc(v().name)+'</span>',chosen(c.id))+
        '<div><p id="claim-text-'+c.id+'">'+esc(textFor(c) || c.action || 'A memory waiting for your words.')+'</p><p class="subtle-note" id="claim-state-'+c.id+'">'+claimLabel(c)+'</p></div><button class="btn compact" data-action="edit-contribution" data-id="'+c.id+'" aria-expanded="'+(openContribution===c.id)+'">Edit</button></div>'+
        (openContribution===c.id?contributionForm(e,c):'')+
        '<div class="mini-actions" style="padding:0 12px 10px"><button class="icon-btn" data-action="move-contribution" data-id="'+c.id+'" data-dir="-1" aria-label="Move contribution up" '+(i===0?'disabled':'')+'>↑</button><button class="icon-btn" data-action="move-contribution" data-id="'+c.id+'" data-dir="1" aria-label="Move contribution down" '+(i===e.contributions.length-1?'disabled':'')+'>↓</button><button class="btn subtle compact" data-action="duplicate-contribution" data-id="'+c.id+'">Duplicate</button></div></div>';}).join('')+
        '<button class="add-btn" data-action="add-contribution" data-id="'+e.id+'">+ Add a contribution from this experience</button></div></article>';
      }).join('')+
      '<p class="subtle-note">Move entries within a section into the order you want employers to read. Your full collection stays here even when a bullet is hidden from a resume version.</p>'+next('education','skills','Connect my skills');
  }
  function skillLinks(skill) {
    const options=cards().filter(x=>textFor(x.contribution) || x.contribution.text || x.contribution.action);
    return '<div class="evidence-link-list">'+(!options.length?'<p>Capture an experience first, then connect it here.</p>':'')+
      options.map(({experience:e,contribution:c})=>check('skill-link',skill.id,c.id,esc((textFor(c) || c.text || c.action).slice(0,160))+'<br><span class="muted">'+esc(e.organization || C.SOURCES[e.source].label)+'</span>',skill.contributionIds.includes(c.id))).join('')+'</div>';
  }
  function evidenceTagSuggestions() {
    const existing=new Set();
    for(const s of state.skills) {
      const full=s.name.trim().toLowerCase(),base=s.name.replace(/\([^)]*\)/g,'').trim().toLowerCase();
      if(full)existing.add(full);
      if(base)existing.add(base);
    }
    const found=new Map();
    for(const {contribution:c} of cards()) for(const tag of c.tags) {
      const clean=tag.trim(),key=clean.toLowerCase();
      if(!clean||existing.has(key))continue;
      if(!found.has(key))found.set(key,{label:clean,ids:[]});
      found.get(key).ids.push(c.id);
    }
    return [...found.values()].slice(0,16);
  }
  function skillsView() {
    const suggestions=evidenceTagSuggestions();
    return head('05 / SKILLS WITH CONTEXT','Know where you have used it.','Name concrete tools, methods, or languages. Connect them to your work so you can show what you have practiced.')+
      stepGuideHTML('skills')+
      versionSwitcher()+
      (suggestions.length?'<div class="tag-strip"><strong>Themes from your evidence</strong><p class="subtle-note">Add a theme you tagged in My evidence as a skill and link its matching contributions automatically.</p><div class="lenses">'+suggestions.map(item=>'<button class="chip" data-action="add-skill-from-tag" data-tag="'+esc(item.label)+'">+ '+esc(item.label)+'</button>').join('')+'</div></div>':'')+
      state.skills.map((skill,i)=>'<article class="skills-card" id="skill-'+skill.id+'"><div class="card-title"><h2>'+esc(skill.name || 'A skill you can demonstrate')+'</h2><div class="education-actions"><button class="icon-btn" data-action="move-skill" data-id="'+skill.id+'" data-dir="-1" aria-label="Move skill up" '+(i===0?'disabled':'')+'>↑</button><button class="icon-btn" data-action="move-skill" data-id="'+skill.id+'" data-dir="1" aria-label="Move skill down" '+(i===state.skills.length-1?'disabled':'')+'>↓</button><button class="btn subtle compact danger" data-action="remove-skill" data-id="'+skill.id+'">Remove</button></div></div><div class="field-grid">'+
      field('skill',skill.id,'name','Skill name',skill.name,{wide:true,placeholder:'Excel (pivot tables), survey design, or Spanish'})+
      field('skill',skill.id,'category','Category',skill.category,{select:[['tools','Tools and technology'],['methods','Methods and practical skills'],['languages','Languages']]})+
      field('skill',skill.id,'practice','Your practice with this skill',skill.practice,{select:itemOptions(P.practiceLevels)})+'</div>'+
      '<div class="mt16">'+check('selection-skill',skill.id,'included','Include in '+esc(v().name),v().skillIds.includes(skill.id))+'</div>'+
      '<p class="subtle-note">'+(skill.contributionIds.length?skill.contributionIds.length+' contribution'+(skill.contributionIds.length===1?'':'s')+' connected.':'Where have you used this? Connect an example, or make a plan to practice it.')+'</p>'+
      '<details><summary>Connect evidence for this skill</summary>'+skillLinks(skill)+'</details>'+
      (!skill.contributionIds.length?'<button class="btn compact mt16" data-action="projects">Find a practice project</button>':'')+'</article>').join('')+
      (!state.skills.length?'<div class="empty-state"><h2>Start with one concrete skill.</h2><p>Think of a tool, technique, or language you have actually used. You can add the example behind it.</p></div>':'')+
      '<button class="add-btn" data-action="add-skill">+ Add a skill</button>'+
      '<div class="subheading"><h2>Other meaningful highlights</h2><p>Relevant certifications, awards, and specific interests can add useful context.</p></div>'+
      field('state','shared','extras','Additional highlights',state.extras,{area:true,optional:true,max:C.LIMITS.extras,placeholder:'Certification name, issuer, year\nAward name, organization, year',hint:'One item per line. These highlights are shared across resume versions.'})+
      next('library','versions','Choose my resume version');
  }
  function coverage() {
    const selected=new Set(v().contributionIds);
    const ready=new Set(cards().filter(x=>textFor(x.contribution).trim()).map(x=>x.contribution.id));
    return v().requirements.map(r=>{
      const available=r.contributionIds.filter(id=>ready.has(id));
      if(available.some(id=>selected.has(id)))return {r,status:'included',label:'Evidence included',color:'green'};
      if(available.length)return {r,status:'available',label:'Evidence available',color:''};
      if(r.contributionIds.length)return {r,status:'draft',label:'Finish a bullet',color:'amber'};
      return {r,status:'missing',label:'Choose evidence',color:'amber'};
    });
  }
  function coverageSummary(rows) {
    const count=status=>rows.filter(row=>row.status===status).length;
    const included=count('included');
    const remaining=[['available','ready to select'],['draft','with drafts only'],['missing','without a link']]
      .filter(([status])=>count(status)).map(([status,description])=>count(status)+' '+description).join(' · ');
    return `<div role="status"><strong>${included} of ${rows.length} requirements have included evidence</strong>
      ${remaining?'<p class="muted">'+remaining+'</p>':''}</div>
      ${remaining?'<button class="btn compact" data-action="find-gap">Review next gap</button>':''}`;
  }
  function focusRequirement(id) {
    const row=id?coverage().find(x=>x.r.id===id):coverage().find(x=>x.status!=='included');
    if(!row)return;
    const card=$('#requirement-'+row.r.id);
    if(!card)return;
    if(row.status==='missing')card.querySelector('details').open=true;
    card.querySelector('h3').focus({preventScroll:true});
    card.scrollIntoView({block:'start'});
  }
  function requirementsView() {
    const current=v(),rows=coverage();
    return '<div class="subheading"><h2>Match your work to an opportunity</h2><p>Paste the posting below. Pick a requirement, link the work that supports it, then choose which bullets to show. The posting stays private.</p></div>'+
      field('variant',current.id,'jobDescription','Job, internship, or opportunity description',current.jobDescription,{area:true,rows:4,max:C.LIMITS.jobDescription,optional:true,hint:'Pull several lines at once, or highlight one phrase and choose “Add a requirement.”'})+
      '<div class="button-group"><button class="btn" data-action="extract-requirements">Pull lines from description</button><button class="btn" data-action="add-requirement">+ Add a requirement</button></div>'+
      (rows.length?'<div class="coverage-bar" id="requirement-coverage">'+coverageSummary(rows)+'</div>':'')+
      rows.map(({r,label,color})=>`
        <article class="requirement-card" id="requirement-${r.id}">
          <div class="requirement-head"><h3 tabindex="-1">${esc(r.text)}</h3><span class="tag ${color}">${label}</span></div>
          <div class="requirement-evidence">${requirementEvidence(r)}</div>
          <details class="requirement-picker" data-id="${r.id}">
            <summary>Choose supporting contributions</summary>
            <div class="picker-content"></div>
          </details>
          <button class="btn subtle compact danger" data-action="remove-requirement" data-id="${r.id}">Remove requirement</button>
        </article>`).join('');
  }
  // Build only the chooser that was opened. Large collections otherwise create
  // up to 200,000 hidden checkboxes on every visit to Resume versions.
  function contributionChoices(r) {
    const entries=cards(),byId=new Map(entries.map(x=>[x.contribution.id,x]));
    const reasons=new Map(C.requirementSuggestions(state,r.text).map(({id,reason})=>[id,reason]));
    const linked=new Set(r.contributionIds);
    const ids=new Set([...linked,...reasons.keys(),...byId.keys()]);
    if(!ids.size)return '<p class="subtle-note">Add a contribution first.</p><button class="btn" data-action="choose-source">Find an experience</button>';
    const controls=[...ids].map(id=>{
      const {experience:e,contribution:c}=byId.get(id);
      const wording=textFor(c).trim();
      const line=wording||c.action.trim()||'Untitled contribution';
      const excerpt=line.length>220?Array.from(line).slice(0,216).join('')+'…':line;
      const reason=reasons.get(id);
      return check('requirement-link',r.id,id,
        (reason?'<span class="match-reason">'+esc(reason)+'</span>':'')+
        (wording?'':'<strong>Draft · </strong>')+esc(excerpt)+
        '<span class="match-source">'+esc(e.organization||e.role||C.SOURCES[e.source].label)+'</span>',linked.has(id));
    }).join('');
    return `<p class="subtle-note">${reasons.size?'Suggestions come from wording, linked skills, tags and related terms. Decide which examples fit.':'No wording matches found. You can still choose any example that fits.'} Linking a bullet keeps its current resume selection.</p>
      ${ids.size>6?`<div class="field"><label for="filter-${r.id}">Find a contribution</label><input id="filter-${r.id}" type="search" class="filter-choices" placeholder="Search these choices"></div>`:''}
      <div class="evidence-link-list">${controls}</div><p class="subtle-note no-choices" hidden>No matching choices. Clear your search to see all contributions.</p>`;
  }
  $('#editor').addEventListener('toggle',event=>{
    const picker=event.target;
    if(!picker.matches('.requirement-picker'))return;
    const r=v().requirements.find(req=>req.id===picker.dataset.id);
    picker.querySelector('.picker-content').innerHTML=picker.open&&r?contributionChoices(r):'';
  },true);
  function requirementEvidence(r) {
    if(!r.contributionIds.length)return '<p class="subtle-note">Choose an example below or <button class="btn link" data-action="projects">find a practice project</button>.</p>';
    const ids=new Set(r.contributionIds);
    const linked=cards().filter(x=>ids.has(x.contribution.id));
    return '<div class="evidence-link-list">'+linked.map(({contribution:c})=>{
      const text=textFor(c).trim();
      return `<div class="connected-evidence">
        <p>${esc(text||c.action||'Draft without wording')}</p>
        ${text?check('selection',c.id,'included','Include in <span class="current-name">'+esc(v().name)+'</span>',chosen(c.id)):'<span class="tag amber">Needs wording before it can appear on the resume</span>'}
        <div class="flex wrap gap8">
          <button class="btn compact" data-action="version-wording" data-id="${c.id}">${text?'Edit wording for this version':'Write a bullet for this version'}</button>
          ${text?'<button class="btn compact" data-action="practice" data-id="'+c.id+'">Practice this answer</button>':''}
        </div>
      </div>`;
    }).join('')+'</div>';
  }
  function refreshRequirementStatus() {
    const bar=$('#requirement-coverage');if(!bar)return;
    const rows=coverage();
    for(const {r,label,color} of rows) {
      const node=$('#requirement-'+r.id+' .requirement-head .tag');
      node.textContent=label;
      node.className='tag '+color;
    }
    bar.innerHTML=coverageSummary(rows);
  }
  function practiceRequirements(id) {
    const reqs=v().requirements.filter(r=>r.contributionIds.includes(id));
    if(!reqs.length)return '';
    return `<section class="practice-requirements"><p class="eyebrow">Practice for ${esc(v().name)}</p>
      <h2>How does this example show you can do the work?</h2>
      <ul>${reqs.map(r=>`<li>${esc(r.text)}</li>`).join('')}</ul>
      <p>Pick one requirement. Explain the choice you made, what you delivered and how you know it helped.</p></section>`;
  }
  function versionsView() {
    return head('06 / RESUME VERSIONS','Choose what this opportunity<br>needs to see.','Keep a general resume and make focused versions. Your full evidence collection stays available while each version keeps its own selection and wording.')+
      stepGuideHTML('versions')+
      '<div class="version-grid">'+state.variants.map(item=>'<button class="version-card '+(item.id===v().id?'active':'')+'" data-action="select-variant" data-id="'+item.id+'" aria-pressed="'+(item.id===v().id)+'"><strong>'+esc(item.name)+'</strong><p>'+item.contributionIds.length+' contributions · '+item.skillIds.length+' skills</p></button>').join('')+'</div>'+
      '<div class="page-actions"><button class="btn primary" data-action="new-variant">+ Create a version</button><button class="btn" data-action="duplicate-variant">Duplicate this version</button><button class="btn subtle danger" data-action="remove-variant" '+(state.variants.length===1?'disabled':'')+'>Remove this version</button></div>'+
      field('variant',v().id,'name','Name of this version',v().name,{max:C.LIMITS.contact,placeholder:'Marketing internship'})+
      '<p class="subtle-note">The collection and education are shared. Selected contributions, skills, headline, introduction, and presentation settings belong to this version.</p>'+
      '<button class="btn mt16" data-action="navigate" data-page="library">Select contributions for <span class="current-name">'+esc(v().name)+'</span></button>'+
      requirementsView()+next('skills','finish','Review and export');
  }
  function hasInterviewNotes(c) {
    return Object.values(c.interview || {}).some(val=>String(val || '').trim());
  }
  function interviewView() {
    const available=cards().filter(x=>textFor(x.contribution).trim());
    if (!available.some(x=>x.contribution.id===interviewId)) interviewId=available.find(x=>chosen(x.contribution.id))?.contribution.id || available[0]?.contribution.id || null;
    const card=findCard(interviewId);
    const selectedAvailable=available.filter(x=>chosen(x.contribution.id));
    const practicedCount=selectedAvailable.filter(x=>hasInterviewNotes(x.contribution)).length;
    const cue=timerCue();
    const canPrefill=card&&(card.contribution.action.trim()||card.contribution.method.trim()||card.contribution.result.trim()||card.contribution.reflection.trim())&&(!card.contribution.interview.action.trim()||!card.contribution.interview.result.trim()||!card.contribution.interview.lesson.trim());
    const checks=card?(interviewChecks.get(card.contribution.id)||{a:false,b:false,c:false}):{a:false,b:false,c:false};
    return head('07 / INTERVIEW PRACTICE','Be ready to explain your words.','Choose a contribution and practice the story behind it. Your answers stay private and never appear on your resume.')+
      stepGuideHTML('interview')+versionSwitcher()+
      (!card?'<div class="empty-state"><h2>Your first story starts with a contribution.</h2><p>Finish one bullet in My evidence, then return here to practice explaining it.</p><button class="btn primary" data-action="navigate" data-page="library">Work on my evidence</button></div>':
      (selectedAvailable.length?'<p class="subtle-note">'+practicedCount+' of '+selectedAvailable.length+' selected contribution'+(selectedAvailable.length===1?' has':'s have')+' practice notes for '+esc(v().name)+'.</p>':'')+
      '<div class="field"><label for="practice-contribution">Contribution to practice</label><select id="practice-contribution">'+available.map(({experience:e,contribution:c})=>{
        const flags=[];if(chosen(c.id))flags.push('In resume');if(hasInterviewNotes(c))flags.push('Notes ready');
        return '<option value="'+c.id+'" '+(c.id===interviewId?'selected':'')+'>'+esc((flags.length?'['+flags.join(' · ')+'] ':'')+(e.organization || C.SOURCES[e.source].label)+' · '+(textFor(c)||c.text).slice(0,85))+'</option>';
      }).join('')+'</select></div>'+
      '<div class="interview-context"><span>'+esc([card.experience.role,card.experience.organization,card.experience.dates].filter(Boolean).join(' · ') || C.SOURCES[card.experience.source].label)+'</span>'+(['proposal','simulation','prototype'].includes(card.experience.status)?'<span class="tag">'+esc(statusLabel(card.experience.status))+'</span>':'')+'</div>'+
      '<p class="selected-claim">'+esc(textFor(card.contribution)||card.contribution.text)+'</p>'+
      practiceRequirements(card.contribution.id)+
      '<h2>Questions worth being ready for</h2><ul class="question-list">'+C.rehearsal(card.contribution,textFor(card.contribution),card.experience.status).map(q=>'<li>'+esc(q)+'</li>').join('')+'</ul>'+
      '<details><summary>Review my supporting notes</summary><p>'+esc(card.contribution.evidence || 'No evidence note yet. You can add one in My evidence.')+'</p><p>'+esc(card.contribution.reflection)+'</p></details>'+
      '<div class="practice-panel"><h2>Make a few notes, then speak naturally.</h2>'+
      '<div class="button-group">'+(canPrefill?'<button class="btn compact" data-action="prefill-interview" data-id="'+card.contribution.id+'">Start notes from my evidence facts</button>':'')+'<button class="btn compact" data-action="toggle-hide-notes">'+(hideInterviewNotes?'Show my notes':'Hide notes while speaking')+'</button></div>'+
      (hideInterviewNotes?'<div class="practice-hidden">Your notes are hidden so you can practice speaking naturally from memory. Choose “Show my notes” when you want to check them.</div>':
      [['situation','What was happening?'],['task','What needed to be done?'],['action','What did you personally do and decide?'],['result','What happened or what did you deliver?'],['lesson','What did you learn or what would you change?']].map(([key,label])=>field('interview',card.contribution.id,key,label,card.contribution.interview[key],{area:true,rows:2,max:C.LIMITS.note})).join(''))+
      '<div class="timer-row"><div class="timer"><span id="timer-display" aria-label="Practice time">'+timerText()+'</span></div><span id="timer-cue" class="timer-cue '+cue.cls+'">'+esc(cue.text)+'</span></div><div class="timer-controls"><button class="btn" data-action="timer">'+(timerHandle?'Pause':'Start speaking timer')+'</button><button class="btn" data-action="timer-reset">Reset timer</button></div><p class="subtle-note">Try a clear one-minute explanation. The timer helps you practice at your own pace.</p></div>'+
      '<div class="review-list"><label class="check-label"><input type="checkbox" data-self-check="interview" data-id="'+esc(card.contribution.id)+'" data-slot="a" '+(checks.a?'checked':'')+'><span>I explained my own part clearly.</span></label><label class="check-label"><input type="checkbox" data-self-check="interview" data-id="'+esc(card.contribution.id)+'" data-slot="b" '+(checks.b?'checked':'')+'><span>I could explain the evidence behind the result.</span></label><label class="check-label"><input type="checkbox" data-self-check="interview" data-id="'+esc(card.contribution.id)+'" data-slot="c" '+(checks.c?'checked':'')+'><span>I described a decision or something I learned.</span></label></div>'+
      '<button class="btn mt16" data-action="interview-export">Export interview preparation</button>')+
      next('versions','finish','Return to my resume');
  }
  function finishView() {
    const a=C.assessments(state),estimate=C.pageEstimate(state),words=estimate.words,selected=cards().filter(x=>chosen(x.contribution.id)&&textFor(x.contribution).trim());
    const checks=exportChecks.get(v().id)||{a:false,b:false};
    return head('08 / REVIEW AND EXPORT','Make it unmistakably yours.','Read the selected version as someone meeting you for the first time. Take an editable copy and check its final layout.')+
      (state.variants.length>1?versionSwitcher():'<p class="tag">'+esc(v().name)+'</p>')+
      '<div class="export-card" id="downloads"><h2>Download this version</h2><p>'+selected.length+' selected contribution'+(selected.length===1?'':'s')+' · '+words+' words · '+esc(estimate.label)+'. Private evidence and interview notes are excluded.</p>'+
      '<button class="btn primary" data-action="export-word">Download Word resume</button><div class="button-group"><button class="btn" data-action="print">Print / Save PDF</button><button class="btn" data-action="export-text">Download plain text</button><button class="btn" data-action="copy-text">Copy plain text</button><button class="btn" data-action="preview">Full preview</button></div>'+
      '<p class="subtle-note">'+(estimate.status==='long'?'This version may spill past one page. Select your most relevant evidence or try Compact spacing, and check page breaks. ':estimate.status==='tight'?'This version is near one page. Check the final page breaks in Word or print preview. ':'A focused first resume is often one page. ')+'Word and browser print can paginate differently. Review the downloaded file before submitting.</p></div>'+
      '<details class="check-summary"><summary>'+a.filter(x=>x.ready).length+' of '+a.length+' foundations ready</summary>'+
      a.map(item=>'<div class="check-card '+(item.ready?'ready':'')+'"><span class="check-icon" aria-hidden="true">'+(item.ready?'✓':'○')+'</span><div><h3>'+esc(item.name)+'</h3><p>'+esc(item.ready?'In place for this version.':item.description)+'</p></div><button class="btn subtle compact" data-action="navigate" data-page="'+item.step+'">'+(item.ready?'Edit':'Review')+'</button></div>').join('')+
      '</details>'+stepGuideHTML('finish')+
      reviewCenter()+
      '<div class="subheading"><h2>Presentation for this version</h2><p>Use clear headings and readable type. Your content remains selectable and editable.</p></div><div class="compact-grid">'+
      field('variant',v().id,'style','Type style',v().style,{select:[['modern','Modern · Arial'],['classic','Classic · Georgia']]})+
      field('variant',v().id,'density','Spacing',v().density,{select:[['comfortable','Comfortable'],['compact','Compact']]})+
      field('variant',v().id,'paperSize','Paper size',v().paperSize,{select:[['letter','US Letter'],['a4','A4']]})+'</div>'+
      '<details class="mt16"><summary>Arrange resume sections</summary><p>Move the sections that best explain your preparation higher. Empty sections are omitted.</p><ol class="section-order">'+v().order.map((key,i)=>'<li><span>'+esc(C.LABELS[key])+'</span><button class="icon-btn" data-action="move-section" data-key="'+key+'" data-dir="-1" aria-label="Move '+esc(C.LABELS[key])+' up" '+(i===0?'disabled':'')+'>↑</button><button class="icon-btn" data-action="move-section" data-key="'+key+'" data-dir="1" aria-label="Move '+esc(C.LABELS[key])+' down" '+(i===v().order.length-1?'disabled':'')+'>↓</button></li>').join('')+'</ol></details>'+
      '<div class="review-list"><label class="check-label"><input type="checkbox" data-self-check="export" data-id="'+esc(v().id)+'" data-slot="a" '+(checks.a?'checked':'')+'><span>I read the wording aloud and checked names, dates, and measurements.</span></label><label class="check-label"><input type="checkbox" data-self-check="export" data-id="'+esc(v().id)+'" data-slot="b" '+(checks.b?'checked':'')+'><span>I checked that this version shows the evidence relevant to my opportunity.</span></label></div>'+
      '<div class="page-actions"><button class="btn" data-action="backup">Save project backup</button><button class="btn" data-action="template">Download blank Word template</button><button class="btn" data-action="export-guide">Download Field Guide (.docx)</button><button class="btn" data-action="peer-review">Prepare a peer review copy</button></div>'+next('versions','discover','Find another experience');
  }
  function resumeHTML(s=state,interactive=true) {
    const output=C.content(s);
    let html='<div class="resume-name '+(!output.name?'ghost':'')+'">'+esc(output.name || 'Your name')+'</div><div class="resume-contact">'+esc(output.contact.join(' · '))+'</div>';
    if (output.headline) html+='<div class="resume-headline">'+esc(output.headline)+'</div>';
    if (output.summary) html+='<p>'+esc(output.summary)+'</p>';
    if (!output.sections.length) return html+'<section class="resume-section ghost"><h3>Your story starts here</h3><p>Add your education and one contribution. Only the content you select will appear in your export.</p><div class="ghost-lines"><i></i><i></i><i></i></div></section>';
    for (const section of output.sections) {
      const sectionPage=section.key==='education'?'education':section.key==='skills'||section.key==='extras'?'skills':'library';
      const title=esc(section.title);
      html+='<section class="resume-section"><h3>'+(interactive
        ? `<button data-action="navigate" data-page="${sectionPage}" aria-label="Edit ${title}">${title}</button>`
        : title)+'</h3>';
      for (const e of section.entries) {
        html+='<div class="resume-entry">'+(e.title?'<div class="resume-title">'+esc(e.title)+'</div>':'')+(e.sub?'<div class="resume-sub">'+esc(e.sub)+'</div>':'');
        if(e.bullets.length)html+='<ul>'+e.bullets.map((text,i)=>{
          const id=e.bulletIds[i];
          if(!interactive||!id)return '<li>'+esc(text)+'</li>';
          return `<li><button data-action="preview-edit" data-id="${esc(id)}" aria-label="Edit contribution: ${esc(text.slice(0,80))}">${esc(text)}</button></li>`;
        }).join('')+'</ul>';
        html+='</div>';
      }
      html+='</section>';
    }
    return html;
  }
  function preview() {
    const current=v(),paper=$('#resume-preview'),estimate=C.pageEstimate(state);
    const starter=$('#starter-example');
    const showExample=page==='discover'&&!estimate.words&&!cards().length&&!exampleMode;
    starter.hidden=!showExample;
    starter.innerHTML=showExample?starterExample(exampleIndex):'';
    paper.className='paper '+current.style+' '+current.density+' '+current.paperSize;
    paper.innerHTML=resumeHTML()+(estimate.status==='long'?'<div class="page-guide" aria-hidden="true">Approx. 1-page guide — review final page breaks in Word or PDF</div>':'');
    $('#active-version').textContent=current.name;
    const meta=$('#preview-meta');
    if(meta){
      meta.textContent=estimate.words?(estimate.words+' words · '+estimate.label):'';
      meta.className='small'+(estimate.status==='long'?' meta-warn':estimate.status==='one-page'?' meta-good':'');
    }
    $('#preview-tip').textContent=P.tips[page] || '';
  }
  function render(focus=false,target=null) {
    const active=document.activeElement;
    const fieldToken=active?.dataset.entity?{entity:active.dataset.entity,id:active.dataset.id,key:active.dataset.key,start:active.selectionStart,end:active.selectionEnd}:null;
    const token=target || (active?.dataset.action?{action:active.dataset.action,id:active.dataset.id,key:active.dataset.key,dir:active.dataset.dir}:null);
    nav();$('#editor').innerHTML=banner()+({discover:discoverView,details:detailsView,education:educationView,library:libraryView,skills:skillsView,versions:versionsView,interview:interviewView,finish:finishView}[page])()+historyButtons();
    if (exampleMode) {
      $('#editor').querySelectorAll('[data-action="paste-bullets"],[data-action="import-assignment"],[data-action="snapshot"],[data-action="backup"],[data-action="data"]').forEach(el=>el.remove());
    }
    preview();
    if (focus) { $('#editor h1')?.focus({preventScroll:true});window.scrollTo({top:0,behavior:'instant'});$('.nav-step.active')?.scrollIntoView({block:'nearest',inline:'nearest'}); }
    else if (fieldToken&&!target) {
      const el=[...document.querySelectorAll('[data-entity]')].find(x=>x.dataset.entity===fieldToken.entity&&x.dataset.id===fieldToken.id&&x.dataset.key===fieldToken.key);
      (el || $('#editor h1'))?.focus({preventScroll:true});
      if(el&&typeof fieldToken.start==='number'&&el.setSelectionRange&&(['text','email','tel','search'].includes(el.type)||el.tagName==='TEXTAREA'))try{el.setSelectionRange(fieldToken.start,fieldToken.end);}catch{}
    } else if (token) {
      const candidates=[...$('#editor').querySelectorAll('[data-action]')];
      const el=candidates.find(x=>x.dataset.action===token.action&&(!token.id||x.dataset.id===token.id)&&(!token.key||x.dataset.key===token.key)&&(!token.dir||x.dataset.dir===token.dir));
      (el || $('#editor h1'))?.focus({preventScroll:true});
    }
  }
  function navigate(key) {
    if (!pages.some(([k])=>k===key)) return;
    clearTimeout(searchTimer);
    if (key!=='interview'&&timerHandle) {clearInterval(timerHandle);timerHandle=null;}
    editSession=null;page=key;render(true);
  }
  function modal(title,body,options={}) {
    if(!options.preserveImport){importRequest++;pendingImport=null;}
    const m=$('#modal');
    if (!m.open) modalReturn=document.activeElement;
    m.className=options.preview?'dialog-preview':options.wide?'dialog-wide':'';
    m.innerHTML='<div class="dialog-head"><div><h2 id="modal-title">'+esc(title)+'</h2>'+(options.subtitle?'<p>'+esc(options.subtitle)+'</p>':'')+'</div><button class="icon-btn" data-action="close-modal" aria-label="Close dialog">×</button></div>'+body;
    const message=document.createElement('p');
    message.className='dialog-message';
    message.setAttribute('role','status');
    message.hidden=true;
    m.insertBefore(message,m.querySelector(':scope > .dialog-actions'));
    if (!m.open) m.showModal();
    m.scrollTop=0;
    if (options.focus) $('#'+options.focus)?.focus();
    else if(!m.contains(document.activeElement))m.querySelector('button')?.focus({preventScroll:true});
  }
  function closeModal() {
    const m=$('#modal'),wording=m.open&&m.querySelector('[data-entity="override"]');
    const returnToken=modalReturn?.dataset.action?{action:modalReturn.dataset.action,id:modalReturn.dataset.id}:null;
    importRequest++;pendingImport=null;m.close();
    if(wording){
      render(false,returnToken);
      if(returnToken?.action==='preview-edit')$('#resume-preview [data-id="'+returnToken.id+'"]')?.focus();
      return;
    }
    if(modalReturn?.isConnected)modalReturn.focus({preventScroll:true});else $('#editor h1')?.focus({preventScroll:true});
  }
  function confirm(title,message,action,id='') {
    modal(title,'<p class="dialog-copy">'+esc(message)+'</p><div class="dialog-actions"><button class="btn" data-action="close-modal">Cancel</button><button class="btn primary" data-action="'+action+'" data-id="'+esc(id)+'">Continue</button></div>');
  }
  function pasteBulletsModal() {
    const options=state.experiences.map((e,index)=>`<option value="${e.id}">${index+1}. ${esc([e.role,e.organization,e.dates].filter(Boolean).join(' · ')||C.SOURCES[e.source].label)}</option>`).join('');
    modal('Bring in existing bullets',`
      <p class="dialog-copy">Paste only your bullets from one job or project. Put each on a separate line. Leave out contact details, headings and private notes.</p>
      <div class="field mt16"><label for="paste-text">Resume bullets</label><textarea id="paste-text" rows="4" placeholder="• First contribution&#10;• Another contribution"></textarea></div>
      <div class="field mt16" ${options?'':'hidden'}><label for="paste-target">Add to</label><select id="paste-target"><option value="">A new experience</option>${options}</select></div>
      <div class="compact-grid mt16" id="paste-new">
        <div class="field"><label for="paste-source">Experience</label><select id="paste-source">${Object.entries(C.SOURCES).map(([key,s])=>`<option value="${key}">${esc(s.label)}</option>`).join('')}</select></div>
        <div class="field"><label for="paste-status">Type of work</label><select id="paste-status">${P.statuses.map(s=>`<option value="${s.value}">${esc(s.label)}</option>`).join('')}</select></div>
        <div class="field"><label for="paste-role">Role (optional)</label><input id="paste-role" maxlength="${C.LIMITS.field}"></div>
        <div class="field"><label for="paste-org">Organization or project</label><input id="paste-org" maxlength="${C.LIMITS.field}" placeholder="Optional"></div>
      </div>
      <div class="paste-preview mt16"><strong role="status" id="paste-count"></strong><ol id="paste-list"></ol></div>
      <label class="check-label mt16"><input type="checkbox" id="paste-include"><span>Also include these bullets in <strong>${esc(v().name)}</strong></span></label>
      <p class="subtle-note">New bullets start unreviewed in My evidence. You can edit or select them individually there.</p>
      <div class="dialog-actions"><button class="btn" data-action="close-modal">Cancel</button><button class="btn primary" data-action="confirm-paste">Add to My evidence</button></div>`,{focus:'paste-text'});
    previewPaste();
  }
  function previewPaste() {
    const target=$('#paste-target').value;
    const existing=state.experiences.find(e=>e.id===target);
    $('#paste-new').hidden=!!existing;
    const bullets=C.pastedBullets($('#paste-text').value);
    const space=Math.min(C.LIMITS.contributionsPerExperience-(existing?.contributions.length||0),C.LIMITS.contributions-cards().length);
    let message='';
    if(!existing&&state.experiences.length>=C.LIMITS.experiences)message='Choose an existing experience. This project has reached its experience limit.';
    else if(!space)message='There is no more space here. Choose another experience or remove unused contributions.';
    else if(!bullets.length)message='Paste a bullet above to preview it here.';
    else if(bullets.length>space)message=`Room for ${space} more here. You entered ${bullets.length}. Shorten the list to continue.`;
    else if(bullets.some(text=>text.length>C.LIMITS.text))message=`Shorten each bullet to ${C.LIMITS.text} characters or fewer.`;
    const existingText=(existing?.contributions||[]).flatMap(c=>[c.text,textFor(c)]);
    const key=text=>text.trim().toLowerCase().replace(/\s+/g,' ');
    const seen=new Set(existingText.map(key));
    let repeated=false;
    $('#paste-list').replaceChildren(...(message?[]:bullets.map(text=>{
      const li=document.createElement('li');
      li.textContent=text;
      if(seen.has(key(text))){
        repeated=true;
        const note=document.createElement('strong');
        note.textContent='Possible duplicate · ';
        li.prepend(note);
      }
      seen.add(key(text));
      return li;
    })));
    $('#paste-count').textContent=message||`${bullets.length} new bullet${bullets.length===1?'':'s'}${repeated?' · Check repeated wording':''}`;
    $('#modal [data-action="confirm-paste"]').disabled=!!message;
    return message?null:{existing,bullets};
  }
  function confirmPaste() {
    const result=previewPaste();
    if(!result)return;
    const {existing,bullets}=result;
    const experience=existing||C.experience($('#paste-source').value);
    if(!existing){
      experience.role=$('#paste-role').value.trim();
      experience.organization=$('#paste-org').value.trim();
      experience.status=$('#paste-status').value;
    }
    const contributions=bullets.map(text=>({...C.contribution(),text}));
    const include=$('#paste-include').checked;
    change(()=>{
      if(!existing)state.experiences.push(experience);
      experience.contributions.push(...contributions);
      if(include)v().contributionIds.push(...contributions.map(c=>c.id));
      page='library';openExperience=null;openContribution=null;
      search='';filter='all';libraryMode='all';
    });
    closeModal();
    const first=$('#card-'+contributions[0].id);
    first.scrollIntoView({block:'start'});
    first.querySelector('[data-action="edit-contribution"]').focus({preventScroll:true});
    toast(`Added ${bullets.length} bullet${bullets.length===1?'':'s'} to My evidence. ${include?'Included in this resume.':'Select any to include in this resume.'}`);
  }
  function chooseSource() {
    modal('Where did this experience happen?','<div class="source-select">'+Object.entries(C.SOURCES).map(([key,s])=>'<button class="btn" data-action="discover-source" data-source="'+key+'">'+esc(s.label)+'</button>').join('')+'</div>',{subtitle:'Choose a starting point. First, we will capture one memory.'});
  }
  function discoverModal(source) {
    if (!Object.hasOwn(C.SOURCES,source)) return;
    discovery={source,memory:discovery?.source===source?discovery.memory:'',method:discovery?.source===source?discovery.method:'',result:discovery?.source===source?discovery.result:'',target:discovery?.source===source?(discovery.target||'new'):'new'};
    const selected=P.lenses.find(x=>x.id===lens);
    const existingOptions=state.experiences.length?'<div class="field mt16"><label for="discovery-target">Where should this contribution go?</label><select id="discovery-target"><option value="new"'+(discovery.target==='new'?' selected':'')+'>Start a new '+esc(C.SOURCES[source].label.toLowerCase())+' experience</option>'+state.experiences.map(e=>'<option value="'+esc(e.id)+'"'+(discovery.target===e.id?' selected':'')+'>Add to: '+esc([e.role,e.organization].filter(Boolean).join(' · ') || C.SOURCES[e.source].label)+'</option>').join('')+'</select></div>':'';
    modal('Start with one real moment.',
      '<p class="dialog-copy">'+esc(selected?.question || C.SOURCES[source].prompt)+'</p>'+
      '<div class="field mt16"><label for="discovery-memory">What is one thing you did here?</label><textarea id="discovery-memory" rows="3" maxlength="'+C.LIMITS.text+'" placeholder="Write it roughly. You can polish it later.">'+esc(discovery.memory)+'</textarea></div>'+
      '<details class="mt16"'+(lens?' open':'')+'><summary>Need a different way to remember?</summary><div class="lenses">'+P.lenses.map(x=>'<button class="chip '+(x.id===lens?'active':'')+'" data-action="discovery-lens" data-id="'+x.id+'">'+esc(x.label)+'</button>').join('')+'</div></details>'+
      (selected?'<p class="subtle-note">'+esc(selected.followup)+'</p>':'')+
      '<details class="mt16"'+(discovery.method||discovery.result?' open':'')+'><summary>Add a method or outcome now</summary><div class="field mt16"><label for="discovery-method">How did you do it?</label><textarea id="discovery-method" rows="2" maxlength="'+C.LIMITS.text+'">'+esc(discovery.method)+'</textarea></div><div class="field mt16"><label for="discovery-result">What changed or what did you deliver?</label><textarea id="discovery-result" rows="2" maxlength="'+C.LIMITS.text+'">'+esc(discovery.result)+'</textarea></div></details>'+
      existingOptions+
      '<div class="dialog-actions"><button class="btn" data-action="close-modal">Cancel</button><button class="btn primary" data-action="capture-memory">Save this memory →</button></div>',{subtitle:C.SOURCES[source].label,focus:'discovery-memory'});
  }
  function captureDiscoveryValues() {
    if (!discovery) return;
    discovery.memory=$('#discovery-memory')?.value ?? discovery.memory;
    discovery.method=$('#discovery-method')?.value || '';
    discovery.result=$('#discovery-result')?.value || '';
    discovery.target=$('#discovery-target')?.value || 'new';
  }
  function examplesModal(index=exampleIndex) {
    exampleIndex=index;
    const x=P.examples[index];
    modal('From a responsibility to a contribution.',
      '<div class="example-tabs" role="group" aria-label="Fictional examples">'+P.examples.map((item,i)=>'<button class="chip '+(i===index?'active':'')+'" data-action="example" data-index="'+i+'" aria-pressed="'+(i===index)+'">'+esc(item.label)+'</button>').join('')+'</div>'+
      '<div class="example-block"><h3>The starting thought</h3><p>'+esc(x.before)+'</p><h3 class="mt16">With specific facts</h3><p>'+esc(x.after)+'</p><p class="small">'+esc(x.why)+'</p></div>'+
      '<p class="subtle-note">Every example is fictional. Use the structure and your own facts.</p><div class="dialog-actions"><button class="btn" data-action="sample-preview">Annotated sample resume</button><button class="btn" data-action="load-working-example">Explore working example in studio</button><button class="btn primary" data-action="close-modal">Return to my work</button></div>');
  }
  function guidePracticeLabHTML() {
    const items=P.practiceLab||[];
    if(!items.length)return '';
    if(labIndex<0||labIndex>=items.length)labIndex=0;
    const item=items[labIndex],picked=labAnswers.get(item.id);
    const solved=[...labAnswers.entries()].filter(([qid,idx])=>items.find(q=>q.id===qid)?.options[idx]?.verdict==='stellar').length;
    return '<div class="between flex wrap gap8"><strong>Practice Lab: Spot &amp; upgrade the bullet</strong><span class="tag '+(solved===items.length?'green':'')+'">'+solved+' of '+items.length+' stellar choices found</span></div>'+
      '<p class="subtle-note">Choose the strongest, most credible revision for each real student scenario. Every choice explains why it helps or hurts.</p>'+
      '<div class="lenses" role="group" aria-label="Practice scenarios">'+items.map((q,i)=>{
        const ans=labAnswers.get(q.id),done=ans!==undefined&&q.options[ans]?.verdict==='stellar';
        return '<button class="chip '+(i===labIndex?'active':'')+'" data-action="lab-scenario" data-index="'+i+'" aria-pressed="'+(i===labIndex)+'">'+(done?'✓ ':'')+'Scenario '+(i+1)+'</button>';
      }).join('')+'</div>'+
      '<div class="lab-card"><p class="eyebrow">'+esc(item.topic)+'</p><p class="mt16" style="font-size:.875rem;color:var(--ink)">'+esc(item.scenario)+'</p>'+
      '<div class="lab-draft"><strong>Starting student draft:</strong> “'+esc(item.draft)+'”</div>'+
      '<p class="small muted">Which revision makes the strongest, most defensible impression?</p>'+
      '<div class="lab-options">'+item.options.map((opt,i)=>{
        const isPicked=picked===i,showFeedback=picked!==undefined&&(isPicked||opt.verdict==='stellar');
        const cls=isPicked?(opt.verdict==='stellar'?'chosen-stellar':'chosen-other'):'';
        const badge=opt.verdict==='stellar'?'<span class="tag green">Stellar &amp; credible</span>':opt.verdict==='overclaim'?'<span class="tag amber">Overclaim risk</span>':'<span class="tag">Too vague</span>';
        return '<button class="lab-option '+cls+'" data-action="lab-answer" data-index="'+i+'" aria-pressed="'+isPicked+'"><div>'+esc(opt.text)+'</div>'+(showFeedback?'<div class="lab-feedback">'+badge+' '+esc(opt.feedback)+'</div>':'')+'</button>';
      }).join('')+'</div>'+
      (picked!==undefined&&labIndex<items.length-1?'<div class="mt16"><button class="btn compact" data-action="lab-scenario" data-index="'+(labIndex+1)+'">Next scenario →</button></div>':'')+'</div>';
  }
  function guideModal(tab=guideTab) {
    const chapters=P.guide||[];
    guideTab=(tab==='lab'||chapters.some(c=>c.id===tab))?tab:(chapters[0]?.id||'scan');
    const ch=chapters.find(c=>c.id===guideTab);
    const tabsHTML='<div class="guide-tabs" role="group" aria-label="Field guide chapters">'+
      chapters.map(c=>'<button class="chip '+(c.id===guideTab?'active':'')+'" data-action="guide-tab" data-tab="'+esc(c.id)+'" aria-pressed="'+(c.id===guideTab)+'">'+esc(c.label)+'</button>').join('')+
      '<button class="chip '+(guideTab==='lab'?'active':'')+'" data-action="guide-tab" data-tab="lab" aria-pressed="'+(guideTab==='lab')+'">★ Practice Lab</button></div>';
    let contentHTML='';
    if(guideTab==='lab') contentHTML=guidePracticeLabHTML();
    else if(ch) {
      contentHTML='<h3>'+esc(ch.title)+'</h3><p class="guide-lead mt16">'+esc(ch.lead)+'</p>'+
        (ch.formula?'<div class="formula-box">'+esc(ch.formula)+'</div>':'')+
        (ch.points?.length?'<div class="guide-points">'+ch.points.map(pt=>'<div class="guide-point"><h3>'+esc(pt.heading)+'</h3><p>'+esc(pt.body)+'</p></div>').join('')+'</div>':'')+
        (ch.progressions?.length?ch.progressions.map(prog=>'<div class="progression-card"><h3>'+esc(prog.context)+'</h3><div class="tier-row weak"><strong>1. Vague draft</strong>'+esc(prog.weak)+'</div><div class="tier-row solid"><strong>2. Clearer task</strong>'+esc(prog.solid)+'</div><div class="tier-row stellar"><strong>3. Stellar evidence</strong>'+esc(prog.stellar)+'</div><p class="small muted">'+esc(prog.why)+'</p></div>').join(''):'')+
        ((ch.dos?.length||ch.donts?.length)?'<div class="do-dont-grid">'+(ch.dos?.length?'<div class="do-box"><h3>✓ What works</h3><ul>'+ch.dos.map(d=>'<li>'+esc(d)+'</li>').join('')+'</ul></div>':'')+(ch.donts?.length?'<div class="dont-box"><h3>✕ What to avoid</h3><ul>'+ch.donts.map(d=>'<li>'+esc(d)+'</li>').join('')+'</ul></div>':'')+'</div>':'');
    }
    modal('Student Resume & Interview Field Guide',
      tabsHTML+contentHTML+
      '<div class="dialog-actions"><button class="btn" data-action="export-guide">Download take-home guide (.docx)</button><button class="btn" data-action="load-working-example">Explore working example</button><button class="btn primary" data-action="close-modal">Back to my resume</button></div>',
      {wide:true,subtitle:'Practical lessons, Weak → Stellar bullet progressions, and interactive practice you can keep offline.'});
  }
  function switchWorkspace() {
    closeModal();
    clearInterval(timerHandle);timerHandle=null;
    clearTimeout(searchTimer);editSession=null;
    $('#print-root').replaceChildren();
    $('#modal').replaceChildren();
  }
  function openWorkingExample(confirmed=false) {
    if(exampleMode){closeModal();navigate('library');return;}
    const hasWork=hasUserWork();
    if(hasWork&&!confirmed) {
      modal('Explore the fictional working example?',
        '<p class="dialog-copy">Explore Jordan Rivera’s evidence, two resumes and interview notes. Your own project stays separate. Changes to the example disappear when you leave it.</p>'+
        (!remember?'<p class="subtle-note">Your own work is only in this tab. Download a backup before reloading or closing.</p>':'')+
        '<div class="dialog-actions"><button class="btn" data-action="close-modal">Cancel</button><button class="btn primary" data-action="confirm-working-example">Open working example</button></div>');
      return;
    }
    const example=C.workingExample();
    // Finish pending writes for the real project. Its state and history stay
    // detached in memory while the example is open, even in session-only mode.
    flush();
    switchWorkspace();
    exampleMode={state,undo,redo,page,openExperience,openContribution,search,filter,libraryMode,
      interviewId,elapsed,hideInterviewNotes,interviewChecks,exportChecks,hasWork,
      saveLabel:$('#status-label').textContent,warn:$('#save-state').classList.contains('conflict')};
    state=example;state.remember=false;
    undo=[];redo=[];
    interviewChecks=new Map();exportChecks=new Map();
    interviewId=null;elapsed=0;hideInterviewNotes=false;
    search='';filter='all';libraryMode='all';
    openExperience=null;
    openContribution=state.experiences[0]?.contributions[0]?.id || null;
    page='library';
    status('Example');
    render(true);
    toast('Fictional example opened. Changes here are temporary.');
  }
  function exitWorkingExample() {
    if(!exampleMode)return;
    switchWorkspace();
    const {saveLabel,warn}=exampleMode;
    ({state,undo,redo,page,openExperience,openContribution,search,filter,libraryMode,
      interviewId,elapsed,hideInterviewNotes,interviewChecks,exportChecks}=exampleMode);
    exampleMode=null;
    if(conflict)status('Review changes',true);
    else status(saveLabel,warn);
    render(true);
    toast('Back to your own resume.');
  }
  function projectsModal() {
    const categories=['All',...new Set(P.projects.map(x=>x.category))];
    if(!categories.includes(projectCategory))projectCategory='All';
    const items=P.projects.map((x,i)=>({...x,index:i})).filter(x=>projectCategory==='All'||x.category===projectCategory);
    modal('Build an example you can point to.',
      '<p class="dialog-copy">Choose a small practice project. Record what you actually complete, the decisions you make, and an artifact you can show.</p>'+
      '<div class="project-filters" role="group" aria-label="Filter practice projects by major">'+categories.map(cat=>'<button class="chip '+(cat===projectCategory?'active':'')+'" data-action="filter-projects" data-category="'+esc(cat)+'" aria-pressed="'+(cat===projectCategory)+'">'+esc(cat)+'</button>').join('')+'</div>'+
      '<div class="project-picker">'+items.map(x=>'<button data-action="project-prompt" data-index="'+x.index+'"><strong>'+esc(x.title)+'</strong><span>'+esc(x.category)+'</span></button>').join('')+'</div>');
  }
  function projectModal(index) {
    const x=P.projects[index];
    modal(x.title,'<p class="dialog-copy">'+esc(x.prompt)+'</p><p class="subtle-note">You can record this as a plan now. Add an accomplishment after you complete work you can describe.</p><div class="dialog-actions"><button class="btn" data-action="projects">Other projects</button><button class="btn primary" data-action="start-project" data-index="'+index+'">Save a project plan</button></div>');
  }
  function bulletCompareModal(id) {
    const card=findCard(id);if(!card)return;
    const {contribution:c,experience}=card;
    if(!c.action.trim()){toast('Describe what you personally did first.');document.getElementById('f-contribution-'+id+'-action')?.focus();return;}
    const modes=[['action','Action first'],['method','Method first'],['result','Result first']].filter(([key])=>c[key].trim());
    const drafts=new Map(modes.map(([key])=>[key,C.draft(c,key)]));
    if(drafts.get('action').length>C.LIMITS.text)throw new Error('This draft is too long for one contribution. Shorten the answers or split the work into separate contributions.');
    const buttons=modes.filter(([key])=>drafts.get(key).length<=C.LIMITS.text);
    modal('Review your bullet',`
      <p class="dialog-copy">Check the wording against what you actually did. ${buttons.length>1?'Each option keeps your edits until you close this window. ':''}Only the wording you choose goes into your shared bullet.</p>
      ${c.text?'<p class="subtle-note">Current bullet: '+esc(c.text)+'</p>':''}
      ${Object.hasOwn(v().overrides,id)?'<p class="notice">This version uses its own wording. Updating the shared bullet leaves this version unchanged.</p>':''}
      ${buttons.length>1?`<div class="lenses" role="group" aria-label="Sentence structure">${buttons.map(([key,label])=>`<button class="chip ${key==='action'?'active':''}" type="button" data-mode="${key}" aria-pressed="${key==='action'}">${label}</button>`).join('')}</div>`:''}
      <div class="field mt16"><label for="assembled-bullet">Edit your draft</label><textarea id="assembled-bullet" rows="4" maxlength="${C.LIMITS.text}"></textarea></div>
      <div class="feedback" id="draft-feedback"></div>
      <div class="dialog-actions"><button class="btn" data-action="close-modal">Cancel</button><button class="btn primary" data-action="apply-bullet" data-id="${id}">Use this wording</button></div>`);
    // These drafts live only in this dialog. Closing it or changing cards starts fresh.
    const input=$('#assembled-bullet'),modesUI=$('#modal .lenses');
    const coach=()=>{
      $('#modal [data-action="apply-bullet"]').disabled=!input.value.trim();
      $('#draft-feedback').innerHTML=C.feedback({...c,reviewed:false},input.value,experience)
        .filter(note=>!note.good).slice(0,2).map(note=>'<p>'+esc(note.text)+'</p>').join('');
    };
    let active='action';
    input.value=drafts.get(active);
    input.addEventListener('input',coach);
    modesUI?.addEventListener('click',event=>{
      const key=event.target.closest('button')?.dataset.mode;
      if(!drafts.has(key)||active===key)return;
      drafts.set(active,input.value);
      active=key;
      for(const button of modesUI.querySelectorAll('button')){
        const selected=button.dataset.mode===active;
        button.classList.toggle('active',selected);
        button.setAttribute('aria-pressed',String(selected));
      }
      input.value=drafts.get(key);
      coach();
    });
    coach();
  }
  function extractRequirementsModal() {
    const remaining=C.LIMITS.requirements-v().requirements.length;
    if(remaining<=0)throw new Error('This version has reached its requirement limit.');
    const candidates=C.extractRequirements(v().jobDescription,v().requirements.map(r=>r.text));
    if(!candidates.length){toast('Paste a job or internship description with bullet points or requirement lines first.');document.getElementById('f-variant-'+v().id+'-jobDescription')?.focus();return;}
    modal('Select requirements from this description.',
      '<p class="dialog-copy">Choose the responsibilities or qualifications you want to map to your evidence. You can add up to '+remaining+' more for this version.</p>'+
      '<div class="extract-list">'+candidates.map((line,i)=>'<label class="check-label"><input type="checkbox" name="extract-req" value="'+i+'" '+(i<Math.min(5,remaining)?'checked':'')+'><span>'+esc(line)+'</span></label>').join('')+'</div>'+
      '<div class="dialog-actions"><button class="btn" data-action="close-modal">Cancel</button><button class="btn primary" data-action="confirm-extract-requirements">Add selected requirements</button></div>');
  }
  function detailPrompts(id) {
    modal('Find the detail that makes this yours.',
      '<div class="examples-grid">'+[
        ['Scope','What people, items, deadlines, or responsibilities were involved?'],
        ['Audience','Who needed this work, and what did they need to understand or do?'],
        ['Constraint','What limitation changed how you approached the task?'],
        ['Decision','What alternatives did you consider, and why did you choose this one?'],
        ['Deliverable','What usable thing did you finish?'],
        ['Use','Who used the work, and how do you know?']
      ].map(([title,q])=>'<div class="example-block"><h3>'+title+'</h3><p>'+q+'</p></div>').join('')+'</div><div class="dialog-actions"><button class="btn primary" data-action="return-to-contribution" data-focus="facts" data-id="'+id+'">Add a detail to my answers</button></div>');
  }
  function verbsModal(id) {
    modal('Choose the action you actually took.',
      '<p class="dialog-copy">Use a verb that accurately describes your part. Selecting one inserts it into your action notes so you can finish the thought.</p>'+
      P.verbs.map(x=>'<h3 class="mt16">'+esc(x.label)+'</h3><div class="lenses">'+x.words.map(word=>'<button class="chip" data-action="insert-verb" data-id="'+id+'" data-verb="'+word+'">'+word+'</button>').join('')+'</div>').join(''));
  }
  function reviewScope(adapted) {
    return adapted?'I reviewed the wording for this version and can support it.':'I reviewed this shared wording for all versions that use it.';
  }
  function wordingModal(id) {
    const card=findCard(id);if(!card)return;
    const c=card.contribution,adapted=Object.hasOwn(v().overrides,id);
    modal('Wording for '+v().name,
      '<p class="dialog-copy">Keep the same underlying facts while choosing how to explain them for this opportunity. This wording belongs only to this resume version.</p>'+
      '<p class="subtle-note">Shared wording: '+esc(c.text || '(Not yet written)')+'</p>'+
      field('override',id,'text','Wording in this version',textFor(c),{area:true,max:C.LIMITS.text})+
      '<div class="anatomy-bar" id="override-anatomy" aria-label="Bullet building blocks">'+anatomyHTML(c,textFor(c))+'</div>'+
      '<div class="feedback" id="override-feedback">'+feedbackHTML(c)+'</div>'+
      '<div class="mt16">'+check('override-review',id,'reviewed',reviewScope(adapted),adapted?v().reviewedOverrides.includes(id):c.reviewed,textFor(c).trim()?'':'disabled')+'</div>'+
      '<div class="dialog-actions"><button class="btn" data-action="clear-override" data-id="'+id+'" '+(!adapted?'disabled':'')+'>Use shared wording</button><button class="btn primary" data-action="close-wording">Done</button></div>');
  }
  function metricModal(id) {
    modal('Check the arithmetic behind a measurement.',
      '<p class="dialog-copy">Enter values you measured or can explain. This calculator checks arithmetic; you decide whether a measurement belongs in your claim.</p>'+
      '<div class="compact-grid mt16"><div class="field"><label for="metric-before">Before value</label><input id="metric-before" type="number" step="any"></div><div class="field"><label for="metric-after">After value</label><input id="metric-after" type="number" step="any"></div></div>'+
      '<div class="field mt16"><label for="metric-basis">Where did the values come from?</label><textarea id="metric-basis" rows="2" maxlength="'+Math.floor(C.LIMITS.note/2)+'" placeholder="For example, time logs from two comparable weeks."></textarea></div>'+
      '<button class="btn mt16" data-action="calculate-metric" data-id="'+id+'">Calculate</button><div class="metric-output" id="metric-output" role="status"></div><div class="dialog-actions"><button class="btn" data-action="close-modal">Close</button><button class="btn primary" data-action="save-metric" data-id="'+id+'">Keep calculation in private notes</button></div>');
  }
  function previewModal(sample=false) {
    if(sample) {
      const s=C.workingExample();
      if(sampleVariantIndex<0||sampleVariantIndex>=s.variants.length)sampleVariantIndex=0;
      s.selectedVariantId=s.variants[sampleVariantIndex].id;
      const current=C.variant(s);
      modal('Annotated student sample · '+current.name,
        '<div class="between flex wrap gap8" style="margin-bottom:12px"><div class="lenses" style="margin:0" role="group" aria-label="Sample resume versions">'+s.variants.map((item,i)=>'<button class="chip '+(i===sampleVariantIndex?'active':'')+'" data-action="sample-variant" data-index="'+i+'" aria-pressed="'+(i===sampleVariantIndex)+'">'+esc(item.name)+'</button>').join('')+'</div><button class="btn compact" data-action="toggle-xray">'+(sampleXray?'Hide "Why this works" notes':'Show "Why this works" notes')+'</button></div>'+
        (sampleXray?'<div class="xray-panel"><strong>Why this student resume shines</strong><div class="xray-grid">'+(P.sampleAnnotations||[]).map(a=>'<div class="xray-item"><strong>'+esc(a.part)+'</strong><p>'+esc(a.why)+'</p></div>').join('')+'</div></div>':'')+
        '<div class="preview-scroll"><div class="paper-wrap"><article class="paper '+current.style+' '+current.density+' '+current.paperSize+'">'+resumeHTML(s,false)+'</article></div></div>'+
        '<p class="subtle-note">Jordan Rivera and every experience here are fictional. Want to inspect the evidence cards, requirement mapping, and STAR+L interview notes behind this resume? Open the full working example in the studio.</p>'+
        '<div class="dialog-actions"><button class="btn" data-action="close-modal">Close preview</button><button class="btn primary" data-action="load-working-example">Explore working example in studio →</button></div>',{preview:true});
      return;
    }
    const current=C.variant(state);
    modal(v().name,
      '<div class="preview-scroll"><div class="paper-wrap"><article class="paper '+current.style+' '+current.density+' '+current.paperSize+'">'+resumeHTML(state,false)+'</article></div></div>'+
      '<p class="subtle-note">Private notes are excluded. Review final page breaks in the exported file.</p>'+
      '<div class="dialog-actions"><button class="btn" data-action="close-modal">Close preview</button><button class="btn primary" data-action="export-word">Download Word</button></div>',{preview:true});
  }
  function dataModal() {
    if(exampleMode) {
      modal('You are exploring a fictional example.',
        '<p class="dialog-copy">Leave this example to save, import or manage your own project. Changes to the example will be discarded.</p>'+
        '<div class="dialog-actions"><button class="btn" data-action="close-modal">Keep exploring</button><button class="btn primary" data-action="exit-example">Return to my resume</button></div>');
      return;
    }
    try{refreshSnapshots();}catch{toast('Existing restore points could not be read. Save a project backup too.');}
    modal('Keep your work with you.',
      '<p class="dialog-copy">Your work stays on this device. A project backup lets you continue elsewhere and includes your private evidence and interview notes.</p>'+
      '<div class="data-row"><div><strong>Remember on this device</strong><p>Turn off on a shared computer. Browser data is device-local and not encrypted.</p></div><label class="switch-label"><input id="remember-toggle" type="checkbox" '+(remember?'checked':'')+'><span>Save locally</span></label></div>'+
      '<div class="data-row"><div><strong>Download a project backup</strong><p>Includes all resume versions, evidence, and private notes.</p></div><button class="btn" data-action="backup">Save backup</button></div>'+
      (historyError?'<div class="notice">'+esc(historyError)+'<br><button class="btn" data-action="recover-history">Download restore-point copy</button></div>':'')+
      '<div class="data-row"><div><strong>Open a project backup</strong><p>Preview before replacing your current work. Older Proof backups are supported.</p></div><button class="btn" data-action="import-backup">Open backup</button></div>'+
      '<div class="data-row"><div><strong>Open an assignment file</strong><p>Add contributions from a compatible local file after reviewing them.</p></div><button class="btn" data-action="import-assignment">Open assignment</button></div>'+
      '<div class="data-row"><div><strong>Download the offline app</strong><p>A clean copy without your personal data. Save your project backup separately.</p></div><button class="btn" data-action="offline">Save app</button></div>'+
      '<div class="data-row"><div><strong>Download the Student Field Guide (.docx)</strong><p>Take-home Word handbook with bullet formulas, examples, verb bank, and interview prep.</p></div><button class="btn" data-action="export-guide">Save guide</button></div>'+
      '<div class="data-row"><div><strong>Save a restore point</strong><p>Keep up to five named versions of your whole project on this device.</p></div><button class="btn" data-action="snapshot">Save restore point</button></div>'+
      snapshots.map((s,i)=>'<div class="snapshot-row"><div><strong>'+esc(s.name)+'</strong><small>'+esc(new Date(s.at).toLocaleString())+'</small></div><button class="btn compact" data-action="restore-snapshot" data-index="'+i+'">Restore</button></div>').join('')+
      '<div class="data-row"><div><strong>Start a new project</strong><p>Save a backup first. You can undo this during the current session.</p></div><button class="btn danger" data-action="reset">Start fresh</button></div>'+
      '<div class="data-row"><div><strong>Clear saved work from this device</strong><p>Remove stored drafts and restore points. Your current session remains open.</p></div><button class="btn danger" data-action="clear-storage">Clear saved copies</button></div>');
  }
  function snapshotModal() {
    modal('Save a restore point.',
      '<div class="field"><label for="snapshot-name">Name this point</label><input id="snapshot-name" maxlength="100" placeholder="Before my internship application"></div><p class="subtle-note">Restore points include your full project and private notes. Project backups are separate files you can keep elsewhere.</p>'+
      '<div class="dialog-actions"><button class="btn" data-action="close-modal">Cancel</button><button class="btn primary" data-action="confirm-snapshot">Save restore point</button></div>',{focus:'snapshot-name'});
  }
  function aboutModal() {
    modal('A resume built from your own evidence.',
      '<div class="dialog-copy"><p>Proof helps students recognize their contributions, describe them clearly, and select relevant evidence for an opportunity. Marketing and business examples lead, with prompts for all majors.</p><h3>How the guidance works</h3><p>Bundled questions, editable sentence assembly, the interactive Field Guide &amp; Practice Lab, and visible writing checks help you think through your own work. You supply the facts and decide what to include.</p><h3>Privacy and offline use</h3><p>The app makes no external calls and uses no tracking, accounts, remote fonts, or AI services. The host receives an ordinary page request when you open a hosted copy. Download the app and the Word Field Guide for offline use.</p><h3>Your exports</h3><p>Resume exports include selected public content. Project backups include private notes. Interview notes are available through a separate export with explicit choices.</p><h3>Open source</h3><p>MIT licensed. Developed by Alex Garrido to help students build resumes they can confidently explain.</p></div><div class="dialog-actions"><button class="btn" data-action="export-guide">Download Field Guide (.docx)</button><button class="btn" data-action="offline">Download offline app</button><button class="btn primary" data-action="close-modal">Back to my work</button></div>');
  }
  function timerText() {return String(Math.floor(elapsed/60)).padStart(2,'0')+':'+String(elapsed%60).padStart(2,'0');}
  function syncTimerDisplay() {
    const display=$('#timer-display'),cueNode=$('#timer-cue'),cue=timerCue();
    if(display)display.textContent=timerText();
    if(cueNode){cueNode.textContent=cue.text;cueNode.className='timer-cue '+cue.cls;}
  }
  function download(data,name,type) {
    const blob=data instanceof Blob?data:new Blob([data],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),15000);
  }
  function safeName(value) {return value.trim().replace(/[^\p{L}\p{N} _-]/gu,'').replace(/\s+/g,'-').slice(0,120)||'My';}
  function backup() {
    download(JSON.stringify(C.normalize(state),null,2),'Proof-'+safeName(state.contact.name || 'Project')+'-Backup.json','application/json');
    toast('Project backup prepared. It includes your private notes and all resume versions.');
  }
  function exportWord(template=false) {
    const s=template?C.template():C.normalize(state);
    download(X.docx(s),template?'Proof-Resume-Template.docx':safeName(state.contact.name)+'-'+safeName(v().name)+'.docx','application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    toast('Word file prepared. Review its final page breaks before submitting.');
  }
  function exportGuide() {
    download(X.guideDocx(P),'Proof-Student-Resume-Field-Guide.docx','application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    toast('Take-home Student Resume Field Guide (.docx) prepared!');
  }
  function offline() {
    const body=document.body.cloneNode(true),head=document.head.cloneNode(true);
    body.querySelectorAll('script').forEach(el=>el.remove());
    ['editor','steps','starter-example','resume-preview','preview-tip','modal','toast','print-root','active-version','preview-meta','progress-text'].forEach(id=>body.querySelector('#'+id)?.replaceChildren());
    body.querySelector('#starter-example').hidden=true;
    body.querySelector('#modal').removeAttribute('open');body.querySelector('#toast').hidden=true;
    body.querySelector('#progress-fill').style.width='0';body.querySelector('#progress').setAttribute('aria-valuenow','0');
    body.querySelector('#status-label').textContent='Starting';body.querySelector('#save-state').classList.remove('conflict');
    body.querySelectorAll('[inert]').forEach(el=>el.removeAttribute('inert'));
    const css=document.querySelector('style').textContent;
    head.querySelectorAll('script,style,link[rel="modulepreload"]').forEach(el=>el.remove());
    const endTag='<'+ '/script>';
    const scripts=['proof-core','proof-content','proof-export','proof-ui'].map(id=>'<script id="'+id+'">'+$('#'+id).textContent+endTag).join('');
    download('<!doctype html>\n<html lang="en"><head>'+head.innerHTML+'<style>'+css+'</style></head><body>'+body.innerHTML+scripts+'</body></html>','Proof-Resume.html','text/html');
    toast('Clean offline app prepared. Save a project backup separately to take your work with you.');
  }
  function invalidate(id,allVersions=false) {
    const c=findCard(id)?.contribution;if(c)c.reviewed=false;
    if (allVersions) for (const item of state.variants) item.reviewedOverrides=item.reviewedOverrides.filter(x=>x!==id);
  }
  function cleanCopiedText(el) {
    const original=el.value;
    const cleaned=original.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g,' ').replace(/[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g,'\ufffd');
    if(cleaned===original)return;
    const start=el.selectionStart,end=el.selectionEnd;el.value=cleaned;
    if(typeof start==='number')try{el.setSelectionRange(start,end);}catch{}
    toast('Cleaned an unsupported hidden character from the copied text so your work can save. Please check the wording.');
  }
  function update(el) {
    const {entity,id,key}=el.dataset;
    let value=el.type==='checkbox'?el.checked:el.value;
    let target;
    if(entity==='contact')target=state.contact;
    else if(entity==='education')target=state.education.find(x=>x.id===id);
    else if(entity==='experience')target=state.experiences.find(x=>x.id===id);
    else if(entity==='contribution')target=findCard(id)?.contribution;
    else if(entity==='skill')target=state.skills.find(x=>x.id===id);
    else if(entity==='variant')target=state.variants.find(x=>x.id===id);
    else if(entity==='interview')target=findCard(id)?.contribution.interview;
    else if(entity==='state')target=state;
    if (entity==='contribution'&&key==='tags') {
      value=[...new Set(value.split(',').map(x=>x.trim()).filter(Boolean))];
      if(value.length>C.LIMITS.tags||value.some(x=>x.length>C.LIMITS.tag)) {
        el.value=target.tags.join(', ');
        toast('Previous tags restored. Keep up to '+C.LIMITS.tags+' themes of '+C.LIMITS.tag+' characters each.');return;
      }
    }
    const session=entity+':'+id+':'+key;
    if(editSession!==session) {takeUndo();editSession=session;}
    if(entity==='selection') {
      v().contributionIds=value?[...new Set([...v().contributionIds,id])]:v().contributionIds.filter(x=>x!==id);
      el.closest('.contribution')?.classList.toggle('selected',value);
    } else if(entity==='selection-skill') {
      v().skillIds=value?[...new Set([...v().skillIds,id])]:v().skillIds.filter(x=>x!==id);
    } else if(entity==='skill-link'||entity==='requirement-link') {
      const record=entity==='skill-link'?state.skills.find(x=>x.id===id):v().requirements.find(x=>x.id===id);
      if(!record)return;
      record.contributionIds=value?[...new Set([...record.contributionIds,key])]:record.contributionIds.filter(x=>x!==key);
    } else if(entity==='override') {
      v().overrides[id]=value;v().reviewedOverrides=v().reviewedOverrides.filter(x=>x!==id);
      const box=$('#modal [data-entity="override-review"]');
      if(box){
        box.checked=false;
        box.disabled=!value.trim();
        box.nextElementSibling.textContent=reviewScope(true);
      }
      const clear=$('#modal [data-action="clear-override"]');if(clear)clear.disabled=false;
    } else if(entity==='override-review') {
      if(Object.hasOwn(v().overrides,id))v().reviewedOverrides=value?[...new Set([...v().reviewedOverrides,id])]:v().reviewedOverrides.filter(x=>x!==id);
      else {const c=findCard(id)?.contribution;if(c)c.reviewed=value;}
    } else {
      if(!target||!Object.hasOwn(target,key))return;
      target[key]=value;
      if(entity==='contribution'&&['text','action','method','result','evidence','attribution'].includes(key)) {
        invalidate(id,key!=='text');
        const box=document.querySelector('[data-entity="contribution"][data-id="'+id+'"][data-key="reviewed"]');if(box)box.checked=false;
      }
      if(entity==='experience'&&['role','organization','dates','location','status'].includes(key)) {
        target.contributions.forEach(c=>invalidate(c.id,true));
        target.contributions.forEach(c=>{const box=document.querySelector('[data-entity="contribution"][data-id="'+c.id+'"][data-key="reviewed"]');if(box)box.checked=false;});
      }
    }
    save();nav();preview();
    if(['contribution','override','override-review'].includes(entity))syncClaim(id);
    if(page==='finish'&&entity==='variant'&&key==='density')render();
    if(page==='versions'&&entity==='variant'&&key==='name'){
      $('#editor .version-card.active strong').textContent=value;
      $('#editor').querySelectorAll('.current-name').forEach(node=>node.textContent=value);
    }
    if(page==='versions'&&entity==='selection'){
      $('#editor .version-card.active p').textContent=v().contributionIds.length+' contributions · '+v().skillIds.length+' skills';
    }
    if(entity==='experience') {
      const heading=$('#experience-'+id+' .library-heading');
      heading.querySelector('h2').textContent=target.role||target.organization||C.SOURCES[target.source].label;
      heading.querySelector('p').textContent=[target.role?target.organization:'',target.dates].filter(Boolean).join(' · ')||'Add a title and dates when you are ready.';
      heading.querySelector('.tag').textContent=statusLabel(target.status);
      heading.querySelector('button').textContent=target.role.trim()||target.organization.trim()?'Details':'Add title & dates';
      target.contributions.forEach(c=>{
        syncClaim(c.id);
        const notes=$('#feedback-'+c.id);
        if(notes)notes.innerHTML=C.feedback(c,c.text,target).map(x=>'<p class="'+(x.good?'good':'')+'">'+(x.good?'✓ ':'○ ')+esc(x.text)+'</p>').join('');
      });
    }
    if(entity==='skill'&&key==='name')el.closest('.skills-card').querySelector('h2').textContent=value||'A skill you can demonstrate';
    if(entity==='education'&&key==='school')el.closest('.card').querySelector('h2').textContent=value||'School or program';
    if(entity==='selection')document.querySelectorAll('[data-entity="selection"][data-id="'+id+'"]').forEach(box=>box.checked=chosen(id));
    if(['selection','override','override-review'].includes(entity))refreshRequirementStatus();
    if(['override','override-review'].includes(entity)) {
      const card=findCard(id);
      const notes=$('#override-feedback'),anat=$('#override-anatomy');
      if(notes&&card)notes.innerHTML=feedbackHTML(card.contribution);
      if(anat&&card)anat.innerHTML=anatomyHTML(card.contribution,textFor(card.contribution));
    }
    if(entity==='contribution') {
      const card=findCard(id),notes=$('#feedback-'+id),words=$('#words-'+id),anat=$('#anatomy-'+id);
      const suggestion=$('#draft-'+id);
      if(suggestion&&['action','method','result'].includes(key))suggestion.textContent=draftSuggestion(card.contribution);
      if(notes)notes.innerHTML=C.feedback(card.contribution,card.contribution.text,card.experience).map(x=>'<p class="'+(x.good?'good':'')+'">'+(x.good?'✓ ':'○ ')+esc(x.text)+'</p>').join('');
      if(words)words.textContent=card.contribution.text.trim().split(/\s+/).filter(Boolean).length+' words';
      if(anat)anat.innerHTML=anatomyHTML(card.contribution,card.contribution.text);
    }
  }
  function canAddExperience() {return state.experiences.length<C.LIMITS.experiences&&cards().length<C.LIMITS.contributions;}
  function attachContribution(e,c) {
    if(e.contributions.length>=C.LIMITS.contributionsPerExperience||cards().length>=C.LIMITS.contributions)throw new Error('This collection has reached its contribution limit. Save a backup and start another project.');
    e.contributions.push(c);v().contributionIds.push(c.id);openExperience=e.id;openContribution=c.id;
    search='';filter='all';libraryMode='all';
  }
  function removeContribution(id) {
    for(const e of state.experiences)e.contributions=e.contributions.filter(c=>c.id!==id);
    for(const item of state.variants) {
      item.contributionIds=item.contributionIds.filter(x=>x!==id);delete item.overrides[id];
      item.reviewedOverrides=item.reviewedOverrides.filter(x=>x!==id);
      item.requirements.forEach(r=>r.contributionIds=r.contributionIds.filter(x=>x!==id));
    }
    state.skills.forEach(s=>s.contributionIds=s.contributionIds.filter(x=>x!==id));
    if(openContribution===id)openContribution=null;
  }
  function move(array,id,direction) {
    const i=array.findIndex(x=>x.id===id),j=i+Number(direction);
    if(i>=0&&j>=0&&j<array.length)[array[i],array[j]]=[array[j],array[i]];
  }
  function restoreUndo(direction) {
    const from=direction==='undo'?undo:redo,to=direction==='undo'?redo:undo;if(!from.length)return;
    to.push(JSON.stringify(state));state=C.normalize(JSON.parse(from.pop()));state.remember=!exampleMode&&remember;editSession=null;save();render();
    toast(direction==='undo'?'Change undone.':'Change restored.');
  }
  function openImport(mode) {importRequest++;pendingImport=null;importMode=mode;$('#import-file').value='';$('#import-file').click();}
  async function readImport(file,mode,request) {
    if(file.size>C.LIMITS.backupBytes)throw new Error('Choose a file smaller than '+Math.floor(C.LIMITS.backupBytes/1000000)+' MB.');
    const text=await file.text();if(request!==importRequest)return;
    const raw=JSON.parse(text);
    if(mode==='assignment') {
      const experiences=C.normalizeHandoff(raw);
      if(state.experiences.length+experiences.length>C.LIMITS.experiences||cards().length+experiences.reduce((n,e)=>n+e.contributions.length,0)>C.LIMITS.contributions)throw new Error('This assignment would exceed the collection limit.');
      pendingImport={kind:'assignment',experiences};
      modal('Review the assignment before adding it.',
        '<p class="dialog-copy">These contributions will be added to your collection. Review and edit the claims in your own words before using them.</p><div class="import-preview">'+experiences.map(e=>'<h3>'+esc(e.organization)+'</h3><p class="tag">'+esc(statusLabel(e.status))+'</p>'+e.contributions.map(c=>'<p>'+esc(c.text || c.action)+'</p>').join('')).join('')+'</div><p class="subtle-note">Imported claims start unreviewed. Private notes stay out of resume exports.</p><div class="dialog-actions"><button class="btn" data-action="cancel-import">Cancel</button><button class="btn primary" data-action="confirm-import">Add these contributions</button></div>',{preserveImport:true});
    } else {
      const candidate=C.normalize(raw);
      pendingImport={kind:'backup',state:candidate};
      modal('Review this project backup.',
        '<p class="dialog-copy">Open '+esc(candidate.contact.name || 'this student project')+' with '+candidate.experiences.length+' experiences and '+candidate.variants.length+' resume versions? Your current project will be replaced. A recovery copy of your current work will be prepared first.</p><div class="dialog-actions"><button class="btn" data-action="cancel-import">Cancel</button><button class="btn" data-action="backup">Back up current work</button><button class="btn primary" data-action="confirm-import">Open this project</button></div>',{preserveImport:true});
    }
  }
  function interviewExportModal() {
    modal('Choose what to include in interview preparation.',
      '<p class="dialog-copy">The file includes interview questions for this resume version. You can explicitly add your supporting evidence, reflection, and rehearsal notes.</p><label class="check-label mt16"><input type="checkbox" id="include-private-interview"><span>Include my private evidence and interview notes</span></label><div class="dialog-actions"><button class="btn" data-action="close-modal">Cancel</button><button class="btn primary" data-action="confirm-interview-export">Download preparation notes</button></div>');
  }
  function calculateMetric() {
    const before=$('#metric-before').value,after=$('#metric-after').value,result=C.metric(before,after);
    $('#metric-output').textContent='Change: '+Number(result.difference.toFixed(4))+(result.percent===null?'. A percentage change cannot be calculated from zero.':'. '+Math.abs(Number(result.percent.toFixed(2)))+'% '+(result.percent<0?'decrease':result.percent>0?'increase':'change')+'.');
    return {before,after,result};
  }
  // The browser menu and keyboard shortcut must use the same live version as Export.
  function preparePrint() {
    const current=v(),root=$('#print-root');
    root.innerHTML='<article class="paper '+current.style+' '+current.density+' '+current.paperSize+'">'+resumeHTML(state,false)+'</article>';
    root.querySelectorAll('.ghost').forEach(node=>node.remove());
    let style=$('#print-page-style');if(!style){style=document.createElement('style');style.id='print-page-style';document.head.append(style);}
    style.textContent='@media print { @page { size: '+(current.paperSize==='a4'?'A4':'letter')+'; margin: .65in; } }';
  }
  window.addEventListener('beforeprint',preparePrint);
  window.addEventListener('afterprint',()=>{
    $('#print-root').replaceChildren();
    $('#print-page-style')?.remove();
  });
  function printResume() {
    closeModal();
    window.print();
  }
  document.addEventListener('focusin',e=>{if(e.target.matches('[data-entity]'))editSession=null;});
  document.addEventListener('input',e=>{
    if(e.target.matches('input:not([type="file"]):not([type="checkbox"]),textarea'))cleanCopiedText(e.target);
    if(e.target.closest('dialog')){
      const message=$('#modal .dialog-message');
      if(message)message.hidden=true;
    }
    if(e.target.id==='paste-text')previewPaste();
    if(e.target.matches('[data-entity]')&&e.target.type!=='checkbox'&&e.target.tagName!=='SELECT')update(e.target);
  });
  document.addEventListener('focusout',e=>{
    if(e.target.dataset.entity==='contact'&&e.target.dataset.key==='email') {
      const invalid=!!e.target.value.trim()&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.target.value.trim());
      e.target.setAttribute('aria-invalid',invalid);e.target.classList.toggle('bad-input',invalid);
      const message=$('#email-error');if(message){message.hidden=!invalid;message.textContent='Check the email address. Include a name, @ sign, and domain, such as you@example.com.';}
    }
  });
  document.addEventListener('change',e=>{
    const el=e.target;
    if(el.matches('[data-entity]')&&(el.type==='checkbox'||el.tagName==='SELECT')) {
      update(el);
      if(el.dataset.entity==='skill-link') {
        const skill=state.skills.find(x=>x.id===el.dataset.id),node=el.closest('.skills-card')?.querySelector('p.subtle-note');
        if(node)node.textContent=skill.contributionIds.length?skill.contributionIds.length+' contribution'+(skill.contributionIds.length===1?'':'s')+' connected.':'Where have you used this? Connect an example, or make a plan to practice it.';
      }
      if(el.dataset.entity==='requirement-link') {
        const r=v().requirements.find(x=>x.id===el.dataset.id),node=el.closest('.requirement-card')?.querySelector('.requirement-evidence');
        if(node)node.innerHTML=requirementEvidence(r);refreshRequirementStatus();
      }
      if(page==='library'&&((el.dataset.entity==='selection'&&['selected','unselected'].includes(libraryMode))||(el.dataset.entity==='contribution'&&el.dataset.key==='reviewed'&&libraryMode==='review')))render();
    }
    if(el.dataset.selfCheck) {
      const store=el.dataset.selfCheck==='interview'?interviewChecks:exportChecks;
      const current=store.get(el.dataset.id)||{};
      current[el.dataset.slot]=el.checked;
      store.set(el.dataset.id,current);
    }
    if(el.id==='paste-source')$('#paste-status').value=el.value==='course'?'coursework':'completed';
    if(el.id==='paste-target')previewPaste();
    if(el.id==='example-field'){
      exampleIndex=Number(el.value);
      $('#example-story').innerHTML=starterStory(P.examples[exampleIndex]);
    }
    if(el.id==='quick-version-switch'){
      if(page==='interview'){clearInterval(timerHandle);timerHandle=null;elapsed=0;interviewId=null;}
      change(()=>state.selectedVariantId=el.value);toast('Now editing '+v().name+'.');$('#quick-version-switch')?.focus();}
    if(el.id==='library-filter'){filter=el.value;render();$('#library-filter').focus();}
    if(el.id==='library-mode'){libraryMode=el.value;render();$('#library-mode').focus();}
    if(el.id==='practice-contribution'){interviewId=el.value;elapsed=0;if(timerHandle){clearInterval(timerHandle);timerHandle=null;}render();$('#practice-contribution').focus();}
    if(el.id==='remember-toggle'&&!exampleMode) {
      if(el.checked&&storageError) {
        el.checked=false;
        modal('Replace the unreadable saved draft?',
          '<p class="dialog-copy">Proof could not open your saved work. Turning on local saving will replace it with the current project. Download the saved copy first if you want to try recovering it.</p>'+
          '<div class="dialog-actions"><button class="btn" data-action="close-modal">Cancel</button><button class="btn" data-action="recover-raw">Download saved copy</button><button class="btn danger" data-action="confirm-enable-saving">Replace saved draft</button></div>');
        return;
      }
      if(el.checked){enableLocalSaving();return;}
      remember=false;state.remember=false;
      try{sessionStorage.setItem(MODE_KEY,'session');}catch{}
      clearTimeout(saveTimer);conflict=false;snapshots=[];historyError='';
      try{localStorage.removeItem(KEY);localStorage.removeItem(OLD_KEY);localStorage.removeItem(HISTORY_KEY);lastStored=null;}catch{toast('Use browser settings to clear saved copies if storage cannot be removed.');}
      status('Session only');toast('Device saving is off. Save a project backup before closing.');
    }
  });
  document.addEventListener('keydown',e=>{
    const target=e.target;
    if(e.key==='Enter'&&target.id==='new-variant-name'){e.preventDefault();$('#modal [data-action="confirm-new-variant"]')?.click();}
    if(e.key==='Enter'&&target.id==='snapshot-name'){e.preventDefault();$('#modal [data-action="confirm-snapshot"]')?.click();}
    if(!$('#modal').open&&(e.ctrlKey||e.metaKey)&&!e.altKey&&e.key.toLowerCase()==='z'&&!target.matches('input,textarea,[contenteditable]')) {e.preventDefault();restoreUndo(e.shiftKey?'redo':'undo');}
  });
  let searchTimer;
  $('#editor').addEventListener('input',e=>{
    if(e.target.matches('.filter-choices')){
      const list=e.target.closest('.picker-content'),query=e.target.value.trim().toLowerCase();
      let matches=0;
      for(const label of list.querySelectorAll('.check-label')){
        label.hidden=!label.textContent.toLowerCase().includes(query);
        if(!label.hidden)matches++;
      }
      list.querySelector('.no-choices').hidden=matches>0;
    }
    if(e.target.id==='library-search') {
      search=e.target.value;clearTimeout(searchTimer);
      searchTimer=setTimeout(()=>{if(page!=='library')return;const start=e.target.selectionStart;render();const input=$('#library-search');if(input){input.focus();input.setSelectionRange(start,start);}},180);
    }
  });
  $('#import-file').addEventListener('change',async e=>{
    if(exampleMode)return;
    const file=e.target.files?.[0];if(!file)return;
    const request=++importRequest,mode=importMode;
    try{await readImport(file,mode,request);}catch(error){if(request!==importRequest)return;pendingImport=null;toast(error.message || 'This file could not be opened. Your current work is unchanged.');}
  });
  document.addEventListener('click',event=>{
    const b=event.target.closest('[data-action]');if(!b||b.disabled)return;
    const action=b.dataset.action,id=b.dataset.id;
    try {
      if(action==='navigate') {closeModal();navigate(b.dataset.page);}
      else if(action==='review-target')followTarget(JSON.parse(b.dataset.target));
      else if(action==='close-modal')closeModal();
      else if(action==='dismiss'){notice='';render();}
      else if(action==='data')dataModal();
      else if(action==='about')aboutModal();
      else if(action==='guide')guideModal(b.dataset.tab || guideTab);
      else if(action==='guide-tab'){guideModal(b.dataset.tab);$('#modal [data-action="guide-tab"][data-tab="'+CSS.escape(guideTab)+'"]')?.focus();}
      else if(action==='lab-scenario'){labIndex=Number(b.dataset.index)||0;guideModal('lab');$('#modal [data-action="lab-scenario"][data-index="'+labIndex+'"]')?.focus();}
      else if(action==='lab-answer'){const item=P.practiceLab?.[labIndex];if(item)labAnswers.set(item.id,Number(b.dataset.index));guideModal('lab');$('#modal [data-action="lab-answer"][data-index="'+b.dataset.index+'"]')?.focus();}
      else if(action==='examples')examplesModal();
      else if(action==='example'){examplesModal(Number(b.dataset.index));$('#modal [data-index="'+b.dataset.index+'"]')?.focus();}
      else if(action==='sample-preview')previewModal(true);
      else if(action==='sample-variant'){sampleVariantIndex=Number(b.dataset.index)||0;previewModal(true);$('#modal [data-action="sample-variant"][data-index="'+sampleVariantIndex+'"]')?.focus();}
      else if(action==='toggle-xray'){sampleXray=!sampleXray;previewModal(true);$('#modal [data-action="toggle-xray"]')?.focus();}
      else if(action==='load-working-example')openWorkingExample(false);
      else if(action==='confirm-working-example')openWorkingExample(true);
      else if(action==='exit-example'||action==='start-own-blank')exitWorkingExample();
      else if(action==='preview')previewModal();
      else if(action==='clear-library-filters'){search='';filter='all';libraryMode='all';render();$('#library-search').focus();}
      else if(action==='paste-bullets')pasteBulletsModal();
      else if(action==='confirm-paste')confirmPaste();
      else if(action==='choose-source')chooseSource();
      else if(action==='discover-source'){lens=null;discovery=null;discoverModal(b.dataset.source);}
      else if(action==='discovery-lens'){captureDiscoveryValues();lens=id;discoverModal(discovery.source);}
      else if(action==='capture-memory') {
        captureDiscoveryValues();
        if(!discovery?.memory.trim()){toast('Write one thing you did. Rough words are enough to begin.');$('#discovery-memory').focus();return;}
        const existing=discovery.target&&discovery.target!=='new'?state.experiences.find(x=>x.id===discovery.target):null;
        if(!existing&&!canAddExperience())throw new Error('Save a backup and start another project before adding more experiences.');
        const e=existing || C.experience(discovery.source),c=C.contribution();c.action=discovery.memory.trim();c.method=discovery.method.trim();c.result=discovery.result.trim();
        change(()=>{if(!existing)state.experiences.push(e);attachContribution(e,c);openExperience=null;page='library';search='';filter='all';libraryMode='all';},{focus:true});closeModal();
        document.getElementById('edit-'+c.id)?.scrollIntoView({block:'start',behavior:'instant'});
        document.getElementById('f-contribution-'+c.id+'-action')?.focus({preventScroll:true});
        toast('Memory saved. Check the draft below your answers.');
      }
      else if(action==='toggle-experience'){openExperience=openExperience===id?null:id;render();}
      else if(action==='edit-contribution'){openContribution=openContribution===id?null:id;render();}
      else if(action==='preview-edit'&&Object.hasOwn(v().overrides,id))wordingModal(id);
      else if(action==='preview-edit'||action==='return-to-contribution') {
        closeModal();const item=findCard(id);if(!item)return;page='library';search='';filter='all';libraryMode='all';openContribution=id;openExperience=item.experience.id;render();
        document.getElementById('edit-'+id)?.scrollIntoView({block:'start',behavior:'instant'});
        if(b.dataset.focus==='facts') {
          const field=document.getElementById('f-contribution-'+id+'-action');if(field){field.closest('details').open=true;field.focus();}
        } else document.getElementById('f-contribution-'+id+'-text')?.focus({preventScroll:true});
      }
      else if(action==='add-education') {
        if(state.education.length>=C.LIMITS.education)throw new Error('This project has reached its education-entry limit.');
        const e=C.education();change(()=>state.education.push(e));document.getElementById('f-education-'+e.id+'-school')?.focus();
      }
      else if(action==='add-contribution') {
        const e=state.experiences.find(x=>x.id===id),c=C.contribution();change(()=>attachContribution(e,c));
        document.getElementById('f-contribution-'+c.id+'-action')?.focus();
      }
      else if(action==='duplicate-contribution') {
        const item=findCard(id),c=structuredClone(item.contribution);c.id=C.id();c.reviewed=false;
        change(()=>attachContribution(item.experience,c));toast('Contribution duplicated. Review the wording before using both.');
      }
      else if(action==='copy-bullet') {
        const card=findCard(id);if(!card)return;
        copyText(textFor(card.contribution)||card.contribution.text,'Bullet copied to clipboard.');
      }
      else if(action==='move-education')change(()=>move(state.education,id,b.dataset.dir));
      else if(action==='move-experience')change(()=>move(state.experiences,id,b.dataset.dir));
      else if(action==='move-contribution')change(()=>move(findCard(id).experience.contributions,id,b.dataset.dir));
      else if(action==='move-skill')change(()=>move(state.skills,id,b.dataset.dir));
      else if(action==='remove-education')confirm('Remove this education entry?','You can undo the removal during this session.','confirm-remove-education',id);
      else if(action==='confirm-remove-education'){change(()=>{state.education=state.education.filter(x=>x.id!==id);});closeModal();toast('Education entry removed. Undo is available.');}
      else if(action==='remove-contribution')confirm('Remove this contribution?','This removes its wording and private notes from the collection and resume versions. You can undo it during this session.','confirm-remove-contribution',id);
      else if(action==='confirm-remove-contribution'){change(()=>removeContribution(id));closeModal();toast('Contribution removed. Undo is available.');}
      else if(action==='remove-experience')confirm('Remove this experience?','Its contributions and private notes will also be removed. You can undo it during this session.','confirm-remove-experience',id);
      else if(action==='confirm-remove-experience') {
        change(()=>{const e=state.experiences.find(x=>x.id===id);e.contributions.map(c=>c.id).forEach(removeContribution);state.experiences=state.experiences.filter(x=>x.id!==id);openExperience=null;});closeModal();toast('Experience removed. Undo is available.');
      }
      else if(action==='build-bullet')bulletCompareModal(id);
      else if(action==='write-bullet')document.getElementById('f-contribution-'+id+'-text')?.focus();
      else if(action==='apply-bullet') {
        const text=$('#assembled-bullet').value;if(!text.trim()){toast('Add wording before applying this draft.');return;}
        change(()=>{findCard(id).contribution.text=text;invalidate(id);});closeModal();
        const field=document.getElementById('f-contribution-'+id+'-text');
        if(field){field.scrollIntoView({block:'center'});field.focus({preventScroll:true});}
        toast(Object.hasOwn(v().overrides,id)?'Shared bullet updated. This version still uses its own wording.':'Bullet updated. Review the wording and check your experience details.');
      }
      else if(action==='detail-prompts')detailPrompts(id);
      else if(action==='verbs')verbsModal(id);
      else if(action==='insert-verb') {
        const c=findCard(id).contribution,verb=b.dataset.verb;
        const nextAction=c.action.trim()?verb+' '+c.action.trim():verb+' ';
        if(nextAction.length>C.LIMITS.text)throw new Error('Shorten the action notes before inserting a verb.');
        change(()=>{c.action=nextAction;invalidate(id,true);});closeModal();const field=document.getElementById('f-contribution-'+id+'-action');if(field){field.closest('details').open=true;field.focus();}
      }
      else if(action==='version-wording')wordingModal(id);
      else if(action==='close-wording')closeModal();
      else if(action==='clear-override'){change(()=>{delete v().overrides[id];v().reviewedOverrides=v().reviewedOverrides.filter(x=>x!==id);});closeModal();toast('This version uses the shared wording again.');}
      else if(action==='metric')metricModal(id);
      else if(action==='calculate-metric')calculateMetric();
      else if(action==='save-metric') {
        const {before,after,result}=calculateMetric(),basis=$('#metric-basis').value.trim();
        if(!basis){toast('Record where the values came from so you can explain them.');$('#metric-basis').focus();return;}
        const note='Measurement: '+before+' to '+after+'. Change: '+result.difference+(result.percent===null?'; percentage undefined from zero.':'; '+Number(result.percent.toFixed(2))+'% change.')+' Basis: '+basis;
        const c=findCard(id).contribution,full=(c.evidence?c.evidence+'\n':'')+note;
        if(full.length>C.LIMITS.note)throw new Error('The evidence note is full. Save the calculation separately or shorten the note.');
        change(()=>{c.evidence=full;invalidate(id,true);});closeModal();toast('Calculation added to private supporting notes.');
      }
      else if(action==='add-skill') {
        if(state.skills.length>=C.LIMITS.skills)throw new Error('This project has reached its skill limit.');
        const skill={id:C.id(),name:'',category:'tools',practice:'',contributionIds:[]};
        change(()=>{state.skills.push(skill);v().skillIds.push(skill.id);});document.getElementById('f-skill-'+skill.id+'-name')?.focus();
      }
      else if(action==='add-skill-from-tag') {
        if(state.skills.length>=C.LIMITS.skills)throw new Error('This project has reached its skill limit.');
        const tag=(b.dataset.tag || '').trim();if(!tag)return;
        const linkedIds=cards().filter(({contribution:c})=>c.tags.some(t=>t.trim().toLowerCase()===tag.toLowerCase())).map(x=>x.contribution.id);
        const skill={id:C.id(),name:tag,category:'methods',practice:'',contributionIds:linkedIds};
        change(()=>{state.skills.push(skill);v().skillIds.push(skill.id);});
        document.getElementById('f-skill-'+skill.id+'-category')?.focus();
        toast('Added “'+tag+'” and linked '+linkedIds.length+' contribution'+(linkedIds.length===1?'':'s')+'.');
      }
      else if(action==='remove-skill')confirm('Remove this skill?','It will be removed from all resume versions. You can undo the change.','confirm-remove-skill',id);
      else if(action==='confirm-remove-skill'){change(()=>{state.skills=state.skills.filter(x=>x.id!==id);state.variants.forEach(item=>item.skillIds=item.skillIds.filter(x=>x!==id));});closeModal();}
      else if(action==='select-variant') {interviewId=null;elapsed=0;change(()=>state.selectedVariantId=id);toast('Now editing '+v().name+'.');}
      else if(action==='new-variant') {
        if(state.variants.length>=C.LIMITS.variants)throw new Error('This project has reached its resume-version limit.');
        modal('Create a focused resume version.',
          '<div class="field"><label for="new-variant-name">Name this version</label><input id="new-variant-name" maxlength="'+C.LIMITS.contact+'" placeholder="Marketing internship"></div><label class="check-label mt16"><input type="checkbox" id="copy-selection" checked><span>Start with the current contributions and skills</span></label><div class="dialog-actions"><button class="btn" data-action="close-modal">Cancel</button><button class="btn primary" data-action="confirm-new-variant">Create version</button></div>',{focus:'new-variant-name'});
      }
      else if(action==='confirm-new-variant') {
        const name=$('#new-variant-name').value.trim();if(!name){toast('Give this version a name.');$('#new-variant-name').focus();return;}
        const item=C.variantFactory(name),copy=$('#copy-selection').checked;
        if(copy){item.contributionIds=[...v().contributionIds];item.skillIds=[...v().skillIds];item.order=[...v().order];item.style=v().style;item.density=v().density;item.paperSize=v().paperSize;}
        change(()=>{state.variants.push(item);state.selectedVariantId=item.id;});closeModal();toast('Version created. Choose what this opportunity needs to see.');
      }
      else if(action==='duplicate-variant') {
        if(state.variants.length>=C.LIMITS.variants)throw new Error('This project has reached its resume-version limit.');
        const item=structuredClone(v());item.id=C.id();item.name=item.name.slice(0,C.LIMITS.contact-5).replace(/[\ud800-\udbff]$/,'')+' copy';item.requirements.forEach(r=>r.id=C.id());
        change(()=>{state.variants.push(item);state.selectedVariantId=item.id;});toast('A separate copy of this resume version is ready.');
      }
      else if(action==='remove-variant')confirm('Remove this resume version?','Your evidence collection remains available. You can undo the removal.','confirm-remove-variant',v().id);
      else if(action==='confirm-remove-variant'){if(state.variants.length===1)return;change(()=>{state.variants=state.variants.filter(x=>x.id!==id);state.selectedVariantId=state.variants[0].id;});closeModal();}
      else if(action==='add-requirement') {
        if(v().requirements.length>=C.LIMITS.requirements)throw new Error('This version has reached its requirement limit.');
        const field=document.getElementById('f-variant-'+v().id+'-jobDescription'),selected=field?field.value.slice(field.selectionStart,field.selectionEnd):'';
        modal('What does this opportunity need?',
          '<div class="field"><label for="requirement-text">A skill, responsibility, or requirement</label><textarea id="requirement-text" maxlength="'+C.LIMITS.field+'" rows="3" placeholder="For example, analyze customer research">'+esc(selected)+'</textarea></div><div class="dialog-actions"><button class="btn" data-action="close-modal">Cancel</button><button class="btn primary" data-action="confirm-requirement">Add requirement</button></div>',{focus:'requirement-text'});
      }
      else if(action==='extract-requirements')extractRequirementsModal();
      else if(action==='confirm-extract-requirements') {
        const candidates=C.extractRequirements(v().jobDescription,v().requirements.map(r=>r.text));
        const chosenLines=[...document.querySelectorAll('#modal input[name="extract-req"]:checked')].map(el=>candidates[Number(el.value)]).filter(Boolean);
        if(!chosenLines.length){toast('Select at least one requirement line to add.');return;}
        const remaining=C.LIMITS.requirements-v().requirements.length;
        if(chosenLines.length>remaining){toast('Select at most '+remaining+' requirements to stay within the version limit.');return;}
        change(()=>{for(const text of chosenLines)v().requirements.push({id:C.id(),text,contributionIds:[]});});
        closeModal();
        focusRequirement(v().requirements.at(-chosenLines.length).id);
        toast('Added '+chosenLines.length+' requirement'+(chosenLines.length===1?'':'s')+'. Choose supporting evidence for each.');
      }
      else if(action==='confirm-requirement') {
        const text=$('#requirement-text').value.trim();if(!text){toast('Enter one requirement to connect to your evidence.');return;}
        if(text.length>C.LIMITS.field){toast('Select one focused requirement. Shorten it to '+C.LIMITS.field+' characters or fewer before adding it.');$('#requirement-text').focus();return;}
        change(()=>v().requirements.push({id:C.id(),text,contributionIds:[]}));closeModal();
        const added=$('#requirement-'+v().requirements.at(-1).id);
        added.querySelector('h3').focus();
      }
      else if(action==='remove-requirement')change(()=>{v().requirements=v().requirements.filter(x=>x.id!==id);});
      else if(action==='move-section') {
        change(()=>{const i=v().order.indexOf(b.dataset.key),j=i+Number(b.dataset.dir);if(j>=0&&j<v().order.length)[v().order[i],v().order[j]]=[v().order[j],v().order[i]];});
        $('#editor .section-order')?.closest('details')?.setAttribute('open','');
        const button=[...$('#editor').querySelectorAll('[data-action="move-section"]')].find(x=>x.dataset.key===b.dataset.key&&x.dataset.dir===b.dataset.dir);button?.focus({preventScroll:true});
      }
      else if(action==='practice'){
        const card=findCard(id);
        if(!card||!textFor(card.contribution).trim()){toast('Write a bullet for this version before practicing it.');return;}
        if(id!==interviewId)elapsed=0;
        interviewId=id;closeModal();navigate('interview');
      }
      else if(action==='find-gap')focusRequirement();
      else if(action==='prefill-interview') {
        const card=findCard(id);if(!card)return;
        const c=card.contribution;
        change(()=>{
          if(!c.interview.action.trim()&&(c.action.trim()||c.method.trim()))c.interview.action=[c.action.trim(),c.method.trim()?'Method / tools: '+c.method.trim():''].filter(Boolean).join('\n');
          if(!c.interview.result.trim()&&c.result.trim())c.interview.result=c.result.trim();
          if(!c.interview.lesson.trim()&&c.reflection.trim())c.interview.lesson=c.reflection.trim();
        });
        toast('Filled empty practice fields from your evidence notes. Existing notes were kept.');
      }
      else if(action==='toggle-hide-notes'){hideInterviewNotes=!hideInterviewNotes;render();}
      else if(action==='timer') {
        if(timerHandle){clearInterval(timerHandle);timerHandle=null;}else timerHandle=setInterval(()=>{elapsed++;syncTimerDisplay();},1000);
        syncTimerDisplay();
        b.textContent=timerHandle?'Pause':'Start speaking timer';
      }
      else if(action==='timer-reset'){elapsed=0;if(timerHandle){clearInterval(timerHandle);timerHandle=null;}syncTimerDisplay();$('#editor [data-action="timer"]').textContent='Start speaking timer';}
      else if(action==='interview-export')interviewExportModal();
      else if(action==='confirm-interview-export'){const include=$('#include-private-interview').checked;download(X.interviewText(C.normalize(state),include),'Proof-'+safeName(v().name)+'-Interview.txt','text/plain;charset=utf-8');closeModal();toast(include?'Interview preparation prepared with your selected private notes.':'Interview questions prepared. Private notes excluded.');}
      else if(action==='peer-review') {
        const copy='PEER REVIEW COPY · '+v().name+'\n\n'+X.text(C.normalize(state))+'\n\nPEER REVIEW QUESTIONS\n1. What did the writer personally do, how did they do it, and how do we know?\n2. Which contribution is the most concrete and memorable?\n3. Which bullet needs clearer context, scope, or an accurate stage label (Proposal, Simulation, Prototype)?\n4. What skills can you clearly see demonstrated in the bullets?\n5. What follow-up question would you ask this candidate in an interview?\n';
        download(copy,'Proof-'+safeName(v().name)+'-Peer-Review.txt','text/plain;charset=utf-8');toast('Peer review copy prepared. Private notes excluded.');
      }
      else if(action==='projects'){projectCategory='All';projectsModal();}
      else if(action==='filter-projects'){projectCategory=b.dataset.category||'All';projectsModal();$('#modal [data-action="filter-projects"][data-category="'+CSS.escape(projectCategory)+'"]')?.focus();}
      else if(action==='project-prompt')projectModal(Number(b.dataset.index));
      else if(action==='start-project') {
        if(!canAddExperience())throw new Error('This project has reached its experience limit.');
        const item=P.projects[Number(b.dataset.index)],e=C.experience('personal'),c=C.contribution();e.organization=item.title;e.status='proposal';c.reflection='Project plan: '+item.prompt;
        change(()=>{state.experiences.push(e);attachContribution(e,c);page='library';filter='all';search='';libraryMode='all';},{focus:true});closeModal();toast('Project plan saved privately. Add your contribution as you complete the work.');
      }
      else if(action==='export-word')exportWord();
      else if(action==='export-guide')exportGuide();
      else if(action==='template')exportWord(true);
      else if(action==='export-text'){download(X.text(C.normalize(state)),safeName(state.contact.name)+'-'+safeName(v().name)+'.txt','text/plain;charset=utf-8');toast('Plain-text resume prepared for application forms.');}
      else if(action==='copy-text'){copyText(X.text(C.normalize(state)),'Plain-text resume copied to clipboard.');}
      else if(action==='print')printResume();
      else if(action==='offline')offline();
      else if(action==='undo')restoreUndo('undo');
      else if(action==='redo')restoreUndo('redo');
      // The remaining commands manage real project files and device storage.
      else if(exampleMode)dataModal();
      else if(action==='confirm-enable-saving'){closeModal();enableLocalSaving();}
      else if(action==='backup')backup();
      else if(action==='import-backup')openImport('backup');
      else if(action==='import-assignment')openImport('assignment');
      else if(action==='cancel-import'){pendingImport=null;closeModal();}
      else if(action==='confirm-import') {
        if(!pendingImport)return;
        const incoming=pendingImport;let savedRestore=true;
        if(incoming.kind==='backup') {
          savedRestore=preserve('Before opening a backup');if(!savedRestore)backup();
          takeUndo();state=incoming.state;state.remember=remember;openContribution=null;openExperience=null;page='versions';
        }else {
          takeUndo();for(const e of incoming.experiences){state.experiences.push(e);}
          page='library';filter='all';search='';libraryMode='all';openExperience=incoming.experiences[0].id;openContribution=incoming.experiences[0].contributions[0].id;
        }
        pendingImport=null;save();render(true);closeModal();toast(incoming.kind==='backup'?(savedRestore?'Project opened. Your previous work has a restore point on this device.':'Project opened. A portable backup of your previous work was prepared. Keep that downloaded file for recovery.'):'Assignment added. Review the contributions before exporting.');
      }
      else if(action==='snapshot')snapshotModal();
      else if(action==='confirm-snapshot'){const name=$('#snapshot-name').value.trim()||'Restore point',saved=preserve(name);closeModal();toast(saved?'Restore point saved on this device.':'Restore point kept for this session. Save a project backup before closing.');}
      else if(action==='restore-snapshot')confirm('Restore this project?','This replaces the current project with the selected restore point. You can undo it during this session.','confirm-restore-snapshot',b.dataset.index);
      else if(action==='confirm-restore-snapshot'){const s=snapshots[Number(id)];if(!s)return;takeUndo();state=C.normalize(s.data);state.remember=remember;openContribution=null;openExperience=null;save();render(true);closeModal();toast('Restore point opened.');}
      else if(action==='reset')confirm('Start a new project?','Save a backup if you want a portable copy. A recovery copy of the current project will be prepared first.','confirm-reset');
      else if(action==='confirm-reset'){const savedRestore=preserve('Before starting fresh');if(!savedRestore)backup();takeUndo();state=C.blank();state.remember=remember;openExperience=null;openContribution=null;page='discover';save();render(true);closeModal();toast(savedRestore?'New project started. Undo and a restore point on this device are available.':'New project started. A portable backup of your previous work was prepared. Keep that downloaded file for recovery.');}
      else if(action==='clear-storage')confirm('Clear saved copies from this device?','This removes saved drafts and restore points, including older Proof drafts. Your current session and downloaded files remain.','confirm-clear-storage');
      else if(action==='confirm-clear-storage'){clearTimeout(saveTimer);localStorage.removeItem(KEY);localStorage.removeItem(OLD_KEY);localStorage.removeItem(HISTORY_KEY);snapshots=[];lastStored=null;remember=false;state.remember=false;conflict=false;storageError='';historyError='';try{sessionStorage.setItem(MODE_KEY,'session');}catch{}status('Session only');closeModal();render();toast('Saved copies cleared. Download a backup before closing this session.');}
      else if(action==='recover-raw'){const raw=localStorage.getItem(KEY)||localStorage.getItem(OLD_KEY);if(raw)download(raw,'Proof-Saved-Recovery.json','application/json');else toast('No saved copy was found.');}
      else if(action==='recover-history'){const raw=localStorage.getItem(HISTORY_KEY);if(raw)download(raw,'Proof-Restore-Points-Recovery.json','application/json');else toast('No saved restore points were found.');}
      else if(action==='load-other')confirm('Open the changes saved in another tab?','Save a backup of this draft first if you want to keep it.','confirm-load-other');
      else if(action==='confirm-load-other'){clearTimeout(saveTimer);const raw=localStorage.getItem(KEY);if(!raw)throw new Error('The saved draft was removed. Back up your current work or keep this draft instead.');const incoming=C.normalize(JSON.parse(raw));takeUndo();state=incoming;state.remember=remember;lastStored=raw;conflict=false;dirty=false;storageError='';openContribution=null;openExperience=null;closeModal();render(true);status('Saved');}
      else if(action==='keep-current')confirm('Keep this draft as the saved project?','The changes saved by the other tab will be replaced. Download a backup first if you want both.','confirm-keep-current');
      else if(action==='confirm-keep-current'){lastStored=localStorage.getItem(KEY);conflict=false;closeModal();save();render();toast('This draft will be saved.');}
    } catch(error) {toast(error.message || 'The change could not be completed. Your work is still here.');}
  });
  window.addEventListener('storage',event=>{
    if((event.key===KEY||event.key===null)&&remember) {
      let current;try{current=localStorage.getItem(KEY);}catch{return;}
      // A storage event can arrive after a newer save or page reload. Compare
      // against current disk data so a queued, stale event cannot block saving.
      if(current!==lastStored){
        clearTimeout(saveTimer);conflict=true;
        if(exampleMode){toast('Another tab changed your saved draft. Leave the example to review it.');return;}
        status('Review changes',true);render();toast('Another tab changed the saved work. Choose which version to continue.');
      }
    }
  });
  window.addEventListener('pagehide',flush);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flush();});
  $('#modal').addEventListener('cancel',event=>{event.preventDefault();closeModal();});
  // A reload returns to Discover, not the prior editor's scroll position.
  history.scrollRestoration='manual';
  render();
  status(remember?'Saved':'Session only',!!storageError);
  if(remember&&!lastStored&&notice)save();
})();
