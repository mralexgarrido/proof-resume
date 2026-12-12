/* Proof core. MIT licensed. Pure local data and coaching. No network or runtime dependencies. */
const ProofCore = (() => {
  'use strict';
  const ORDER = Object.freeze(['education', 'experience', 'projects', 'leadership', 'skills', 'extras']);
  const LABELS = Object.freeze({education:'Education', experience:'Experience', projects:'Projects', leadership:'Leadership & Service', skills:'Skills', extras:'Additional Highlights'});
  const SOURCES = Object.freeze({
    course:{label:'Course projects',icon:'book',description:'Research, presentations, campaigns, group projects.',section:'projects',prompt:'Think of a project where your work changed the final result.',role:'Student researcher',org:'Course or project name',action:'Designed a survey to understand student shopping habits',method:'Google Forms and Excel',result:'identified three themes used in the final campaign proposal'},
    work:{label:'Paid work',icon:'briefcase',description:'Part-time jobs, internships, freelance work.',section:'experience',prompt:'What did people trust you to handle, even on a busy day?',role:'Sales associate',org:'Employer or client',action:'Resolved customer order questions during weekend shifts',method:'the store order system',result:'helped customers choose suitable replacements for unavailable items'},
    campus:{label:'Student organizations',icon:'users',description:'Clubs, events, leadership, team responsibilities.',section:'leadership',prompt:'What would have been harder for the group without your contribution?',role:'Events coordinator',org:'Organization name',action:'Coordinated a student organization welcome event',method:'a shared timeline and volunteer assignments',result:'prepared the space and materials before attendees arrived'},
    volunteer:{label:'Volunteering',icon:'heart',description:'Community work, service, causes you care about.',section:'leadership',prompt:'Who benefited from something you organized, explained, or improved?',role:'Volunteer',org:'Organization or community',action:'Organized donated supplies for a community distribution day',method:'an inventory checklist',result:'gave volunteers a clear record of available supplies'},
    personal:{label:'Personal projects',icon:'spark',description:'Side projects, creative work, independent learning.',section:'projects',prompt:'What did you build or figure out without someone assigning it?',role:'Independent project',org:'Project name',action:'Built a personal budget tracker',method:'Excel formulas and pivot tables',result:'created a monthly view of spending by category'},
    community:{label:'Family & community',icon:'home',description:'Real responsibilities beyond a formal job title.',section:'experience',prompt:'Where have you managed schedules, solved problems, or made information clearer?',role:'Operations support',org:'Family business or community role',action:'Maintained a weekly appointment schedule for a family business',method:'a shared calendar and confirmation messages',result:'gave the team one current schedule to work from'}
  });
  const LIMITS = Object.freeze({contact:400, summary:4000, field:4000, text:12000, note:12000, jobDescription:30000, extras:12000, tag:120, tags:40, education:50, experiences:300, contributionsPerExperience:100, contributions:2000, skills:300, variants:40, requirements:100, backupBytes:20000000});
  const STATUSES = Object.freeze(['coursework','proposal','simulation','prototype','tested','live','ongoing','completed']);
  const PRACTICE = Object.freeze(['','guided','independent','repeated','taught']);
  const ATTRIBUTION = Object.freeze(['personal','team','support']);
  const CATEGORIES = Object.freeze(['tools','methods','languages']);
  const CONTACT_KEYS = ['name','email','phone','location','linkedin','portfolio'];
  const INTERVIEW_KEYS = ['situation','task','action','result','lesson'];
  const trim = value => String(value ?? '').trim();
  const own = (object,key) => Object.prototype.hasOwnProperty.call(object,key);
  const esc = value => String(value ?? '').replace(/[&<>"']/g,character=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));
  function id() { return 'p' + (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2,12)); }
  function variantFactory(name='General resume') { return {id:id(),name,headline:'',summary:'',order:[...ORDER],style:'modern',density:'comfortable',paperSize:'letter',contributionIds:[],skillIds:[],overrides:{},reviewedOverrides:[],requirements:[],jobDescription:''}; }
  function blank() { const v=variantFactory(); return {app:'proof-resume',version:2,id:id(),revision:0,updatedAt:'',remember:true,contact:Object.fromEntries(CONTACT_KEYS.map(key=>[key,''])),education:[],experiences:[],skills:[],extras:'',variants:[v],selectedVariantId:v.id}; }
  function education() { return {id:id(),school:'',degree:'',dates:'',location:'',gpa:'',courses:'',honors:''}; }
  function contribution() { return {id:id(),text:'',action:'',method:'',result:'',evidence:'',reflection:'',attribution:'personal',reviewed:false,tags:[],interview:Object.fromEntries(INTERVIEW_KEYS.map(key=>[key,'']))}; }
  function experience(source='course') { if(!own(SOURCES,source)) throw new Error('Choose a known experience source.'); return {id:id(),source,section:SOURCES[source].section,role:'',organization:'',location:'',dates:'',status:source==='course'?'coursework':'completed',contributions:[]}; }
  function variant(state,variantId=state.selectedVariantId) { const result=state.variants.find(item=>item.id===variantId); if(!result) throw new Error('This résumé version does not exist.'); return result; }
  function cards(state) { return state.experiences.flatMap(experience=>experience.contributions.map(contribution=>({experience,contribution}))); }
  function lines(value) { return trim(value).split(/\r?\n+/).map(line=>line.replace(/^\s*[•*\-]\s+/,'').trim()).filter(Boolean); }

  // Only remove explicit list markers. Preserve numbers, dates and negative values.
  function pastedBullets(value) {
    return String(value??'').split(/[\r\n\u2028\u2029]+/)
      .map(line=>line.trim().replace(/^(?:[•◦▪●‣⁃]\s*|(?:[-*–—]|\d{1,3}[.)])(?:\s+|$))/u,'').trim())
      .filter(Boolean);
  }

  // Reject values that cannot roundtrip instead of silently truncating or changing students' work.
  function fail(message) { throw new Error(message + ' Your current work has not changed.'); }
  function record(value,label) { if(!value || typeof value!=='object' || Array.isArray(value)) fail(label+' must be an object.');const prototype=Object.getPrototypeOf(value);if(prototype!==null&&Object.getPrototypeOf(prototype)!==null)fail(label+' must be a plain object.');return value; }
  function knownKeys(value,allowed,label) { for(const key of Object.keys(value)) if(!allowed.includes(key)) fail(label+' contains an unsupported field: '+key+'.'); }
  function string(value,max,label,fallback='') { if(value===undefined) return fallback; if(typeof value!=='string') fail(label+' must be text.'); if(value.length>max) fail(label+' exceeds '+max.toLocaleString('en-US')+' characters.'); if(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/.test(value) || /[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/u.test(value)) fail(label+' contains unsupported characters.'); return value; }
  function boolean(value,label,fallback=false) { if(value===undefined) return fallback; if(typeof value!=='boolean') fail(label+' must be true or false.'); return value; }
  function list(value,max,label,fallback=[]) { if(value===undefined) return fallback; if(!Array.isArray(value)) fail(label+' must be a list.'); if(value.length>max) fail(label+' exceeds '+max+' entries.'); return value; }
  function choice(value,values,label,fallback) { if(value===undefined) return fallback; if(!values.includes(value)) fail(label+' has an unsupported choice.'); return value; }
  function safeId(value,label,seen,optional=false) { const result=value===undefined&&optional?id():value; if(typeof result!=='string'||!/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,95}$/.test(result)) fail(label+' has an invalid ID.'); if(seen.has(result)) fail(label+' has a duplicate ID.'); seen.add(result); return result; }
  function references(value,known,label) { const result=list(value,Math.max(LIMITS.contributions,LIMITS.skills),label); const seen=new Set(); for(const key of result){if(typeof key!=='string'||!known.has(key)) fail(label+' points to a missing item.'); if(seen.has(key)) fail(label+' contains a duplicate selection.');seen.add(key);} return [...result]; }
  function normalizeEducation(raw,seen,legacy=false) { record(raw,'Education entry'); if(!legacy) knownKeys(raw,['id','school','degree','dates','location','gpa','courses','honors'],'Education entry'); const result=education();result.id=safeId(raw.id,'Education entry',seen,legacy);for(const key of Object.keys(result).filter(key=>key!=='id'))result[key]=string(raw[key],LIMITS.field,'Education '+key);return result; }
  function normalizeContribution(raw,seen,legacy=false) {
    record(raw,'Contribution');knownKeys(raw,['id','text','action','method','result','evidence','reflection','attribution','reviewed','tags','interview'],'Contribution');const result=contribution();result.id=safeId(raw.id,'Contribution',seen,legacy);
    for(const key of ['text','action','method','result','evidence','reflection'])result[key]=string(raw[key],['evidence','reflection'].includes(key)?LIMITS.note:LIMITS.text,'Contribution '+key);
    result.attribution=choice(raw.attribution,ATTRIBUTION,'Attribution','personal');result.reviewed=boolean(raw.reviewed,'Claim review');result.tags=list(raw.tags,LIMITS.tags,'Contribution tags').map(value=>string(value,LIMITS.tag,'Tag'));
    if(new Set(result.tags).size!==result.tags.length) fail('Contribution tags contain duplicates.');
    const interview=raw.interview===undefined?{}:record(raw.interview,'Interview notes');knownKeys(interview,INTERVIEW_KEYS,'Interview notes');for(const key of INTERVIEW_KEYS)result.interview[key]=string(interview[key],LIMITS.note,'Interview '+key);return result;
  }
  function normalizeExperience(raw,seen) { record(raw,'Experience');knownKeys(raw,['id','source','section','role','organization','location','dates','status','contributions'],'Experience');const source=choice(raw.source,Object.keys(SOURCES),'Experience source','course');const result=experience(source);result.id=safeId(raw.id,'Experience',seen);result.section=choice(raw.section,['experience','projects','leadership'],'Experience section',SOURCES[source].section);result.status=choice(raw.status,STATUSES,'Project status',source==='course'?'coursework':'completed');for(const key of ['role','organization','location','dates'])result[key]=string(raw[key],LIMITS.field,'Experience '+key);result.contributions=list(raw.contributions,LIMITS.contributionsPerExperience,'Contributions in one experience').map(item=>normalizeContribution(item,seen));return result; }
  function normalizeV2(raw) {
    record(raw,'Proof backup');knownKeys(raw,['app','version','id','revision','updatedAt','remember','contact','education','experiences','skills','extras','variants','selectedVariantId'],'Proof backup');
    const seen=new Set(),state=blank();state.id=safeId(raw.id,'Project',seen);state.revision=raw.revision===undefined?0:raw.revision;if(!Number.isSafeInteger(state.revision)||state.revision<0)fail('Project revision is invalid.');state.updatedAt=string(raw.updatedAt,100,'Updated time');if(state.updatedAt&&!Number.isFinite(Date.parse(state.updatedAt)))fail('Updated time is invalid.');state.remember=boolean(raw.remember,'Local saving',true);
    const contact=record(raw.contact,'Contact details');knownKeys(contact,CONTACT_KEYS,'Contact details');for(const key of CONTACT_KEYS)state.contact[key]=string(contact[key],LIMITS.contact,'Contact '+key);
    state.education=list(raw.education,LIMITS.education,'Education entries').map(item=>normalizeEducation(item,seen));state.experiences=list(raw.experiences,LIMITS.experiences,'Experiences').map(item=>normalizeExperience(item,seen));
    const contributionIds=new Set(cards(state).map(item=>item.contribution.id));if(contributionIds.size>LIMITS.contributions)fail('The evidence library exceeds '+LIMITS.contributions+' contributions.');
    state.skills=list(raw.skills,LIMITS.skills,'Skills').map(rawSkill=>{record(rawSkill,'Skill');knownKeys(rawSkill,['id','name','category','practice','contributionIds'],'Skill');return {id:safeId(rawSkill.id,'Skill',seen),name:string(rawSkill.name,LIMITS.field,'Skill name'),category:choice(rawSkill.category,CATEGORIES,'Skill category','tools'),practice:choice(rawSkill.practice,PRACTICE,'Skill practice',''),contributionIds:references(rawSkill.contributionIds,contributionIds,'Skill evidence links')};});
    const skillIds=new Set(state.skills.map(item=>item.id));state.extras=string(raw.extras,LIMITS.extras,'Additional highlights');
    state.variants=list(raw.variants,LIMITS.variants,'Résumé versions').map(rawVariant=>{
      record(rawVariant,'Résumé version');knownKeys(rawVariant,['id','name','headline','summary','order','style','density','paperSize','contributionIds','skillIds','overrides','reviewedOverrides','requirements','jobDescription'],'Résumé version');const result=variantFactory();result.id=safeId(rawVariant.id,'Résumé version',seen);result.name=string(rawVariant.name,LIMITS.contact,'Version name','General resume');result.headline=string(rawVariant.headline,LIMITS.contact,'Professional focus');result.summary=string(rawVariant.summary,LIMITS.summary,'Short introduction');const order=list(rawVariant.order,ORDER.length,'Section order',[...ORDER]);if(order.length!==ORDER.length||new Set(order).size!==ORDER.length||order.some(key=>!ORDER.includes(key)))fail('Section order must include each section exactly once.');result.order=[...order];result.style=choice(rawVariant.style,['modern','classic'],'Type style','modern');result.density=choice(rawVariant.density,['comfortable','compact'],'Spacing','comfortable');result.paperSize=choice(rawVariant.paperSize,['letter','a4'],'Paper size','letter');result.contributionIds=references(rawVariant.contributionIds,contributionIds,'Version contribution selections');result.skillIds=references(rawVariant.skillIds,skillIds,'Version skill selections');
      const overrides=rawVariant.overrides===undefined?{}:record(rawVariant.overrides,'Version wording');result.overrides={};for(const key of Object.keys(overrides)){if(!contributionIds.has(key))fail('Version wording points to a missing contribution.');result.overrides[key]=string(overrides[key],LIMITS.text,'Version bullet wording');}result.reviewedOverrides=references(rawVariant.reviewedOverrides,contributionIds,'Version wording reviews');if(result.reviewedOverrides.some(key=>!own(result.overrides,key)))fail('A version wording review has no adapted wording.');
      result.requirements=list(rawVariant.requirements,LIMITS.requirements,'Opportunity requirements').map(item=>{record(item,'Requirement');knownKeys(item,['id','text','contributionIds'],'Requirement');return {id:safeId(item.id,'Requirement',seen),text:string(item.text,LIMITS.field,'Requirement text'),contributionIds:references(item.contributionIds,contributionIds,'Requirement evidence links')};});result.jobDescription=string(rawVariant.jobDescription,LIMITS.jobDescription,'Opportunity description');return result;
    });
    if(!state.variants.length)fail('A Proof backup must contain at least one résumé version.');if(typeof raw.selectedVariantId!=='string'||!state.variants.some(item=>item.id===raw.selectedVariantId))fail('The selected résumé version is missing.');state.selectedVariantId=raw.selectedVariantId;return state;
  }
  function legacyId(value,fallback,seen,label) { return safeId(value===undefined?fallback:value,label,seen); }
  function stableChild(parent,suffix) { if(parent.length+suffix.length+1<=96)return parent+'-'+suffix;let hash=2166136261;for(const char of parent){hash^=char.charCodeAt(0);hash=Math.imul(hash,16777619);}return 'legacy-'+(hash>>>0).toString(36)+'-'+suffix; }
  function legacySkillNames(value) { const names=[];let current='',depth=0;for(const character of value){if(character==='(')depth++;else if(character===')')depth=Math.max(0,depth-1);if(depth===0&&/[\n,;]/.test(character)){if(trim(current))names.push(trim(current));current='';}else current+=character;}if(trim(current))names.push(trim(current));return names; }
  function migrateV1(raw) {
    if(!raw.contact||!Array.isArray(raw.education)||!Array.isArray(raw.experiences))fail('Choose a valid Proof backup (version 1 or 2).');const state=blank(),seen=new Set([state.id]),v=state.variants[0];seen.add(v.id);const contact=record(raw.contact,'Contact details');for(const key of CONTACT_KEYS)state.contact[key]=string(contact[key],LIMITS.contact,'Contact '+key);v.headline=string(contact.headline,LIMITS.contact,'Professional focus');v.summary=string(contact.summary,LIMITS.summary,'Short introduction');state.remember=boolean(raw.remember,'Local saving',true);
    state.education=list(raw.education,LIMITS.education,'Education entries').map((item,index)=>{record(item,'Education entry');return normalizeEducation({...item,id:legacyId(item.id,'legacy-education-'+index,new Set(),'Education entry')},seen,true);});
    state.experiences=list(raw.experiences,LIMITS.experiences,'Experiences').map((old,index)=>{record(old,'Experience');const source=own(SOURCES,old.source)?old.source:'work';const result=experience(source);result.id=legacyId(old.id,'legacy-experience-'+index,seen,'Experience');result.section=choice(old.section,['experience','projects','leadership'],'Experience section',SOURCES[source].section);for(const key of ['role','organization','location','dates'])result[key]=string(old[key],LIMITS.field,'Experience '+key);const bulletText=string(old.bullets,LIMITS.text,'Résumé bullets'),bulletLines=lines(bulletText);if(bulletLines.length>LIMITS.contributionsPerExperience)fail('One legacy experience exceeds '+LIMITS.contributionsPerExperience+' bullets.');const supplied={};for(const key of ['action','method','result','evidence','reflection'])supplied[key]=string(old[key],['evidence','reflection'].includes(key)?LIMITS.note:LIMITS.text,'Experience '+key);const include=boolean(old.include,'Include experience',true),reviewed=boolean(old.verified,'Legacy claim review');
      const texts=bulletLines.length?bulletLines:Object.values(supplied).some(trim)?['']:[];result.contributions=texts.map((text,bulletIndex)=>{const item=contribution();item.id=safeId(stableChild(result.id,'c'+bulletIndex),'Contribution',seen);item.text=text;if(bulletIndex===0)Object.assign(item,supplied);item.reviewed=!!text&&reviewed;if(include&&text)v.contributionIds.push(item.id);return item;});return result;});
    const skills=raw.skills===undefined?{}:record(raw.skills,'Skills');for(const category of CATEGORIES){const names=legacySkillNames(string(skills[category],LIMITS.text,'Skills '+category));for(const [index,name]of names.entries()){const item={id:safeId('legacy-skill-'+category+'-'+index,'Skill',seen),name,category,practice:'',contributionIds:[]};state.skills.push(item);v.skillIds.push(item.id);}}
    state.extras=string(raw.extras,LIMITS.extras,'Additional highlights');if(raw.order!==undefined){const order=list(raw.order,ORDER.length,'Section order');if(order.length!==ORDER.length||new Set(order).size!==ORDER.length||order.some(key=>!ORDER.includes(key)))fail('Section order must include each section exactly once.');v.order=[...order];}v.style=choice(raw.style,['modern','classic'],'Type style','modern');v.density=choice(raw.density,['comfortable','compact'],'Spacing','comfortable');return normalizeV2(state);
  }
  function normalize(raw) { record(raw,'Proof backup');if(raw.app!=='proof-resume'||![1,2].includes(raw.version))fail('Choose a valid Proof backup (version 1 or 2).');return raw.version===1?migrateV1(raw):normalizeV2(raw); }

  function sentencePart(value) { return trim(value).replace(/[.;\s]+$/,''); }
  function capitalize(value) { return value?value.charAt(0).toUpperCase()+value.slice(1):''; }
  // Only reshape known verbs. Do not guess at a student's role, tense or results.
  const draftVerbs = new Map(), pastVerbs = new Set(), methodGerunds = new Set();
  for (const forms of [
    'analyse analysed analysing', 'analyze analyzed analyzing', 'assess assessed assessing',
    'assist assisted assisting', 'build built building', 'calculate calculated calculating',
    'check checked checking', 'collect collected collecting', 'compare compared comparing',
    'coordinate coordinated coordinating', 'create created creating', 'deliver delivered delivering',
    'design designed designing', 'develop developed developing', 'document documented documenting',
    'draft drafted drafting', 'edit edited editing', 'evaluate evaluated evaluating',
    'explain explained explaining', 'find found finding', 'gather gathered gathering',
    'give gave giving', 'help helped helping', 'identify identified identifying',
    'implement implemented implementing', 'improve improved improving', 'interview interviewed interviewing',
    'lead led leading', 'maintain maintained maintaining', 'make made making',
    'manage managed managing', 'measure measured measuring', 'model modeled modeling',
    'model modelled modelling', 'organize organized organizing', 'organise organised organising',
    'plan planned planning', 'prepare prepared preparing', 'present presented presenting',
    'produce produced producing', 'research researched researching', 'resolve resolved resolving',
    'review reviewed reviewing', 'run ran running', 'schedule scheduled scheduling',
    'share shared sharing', 'summarize summarized summarizing', 'support supported supporting',
    'survey surveyed surveying', 'test tested testing', 'track tracked tracking',
    'train trained training', 'use used using', 'work worked working', 'write wrote writing'
  ]) {
    const [present,past,gerund]=forms.split(' ');
    draftVerbs.set(present,gerund);
    draftVerbs.set(past,gerund);
    pastVerbs.add(past);
    methodGerunds.add(gerund);
  }
  function firstWord(text) {
    const word=text.split(/\s/,1)[0];
    // Preserve case-sensitive labels, e.g. LED and iOS.
    return /[A-Z]/.test(word.slice(1))?'':word.toLowerCase();
  }
  function actionPart(text) {
    const phrase=text.replace(/^I\s+/i,'');
    if(!draftVerbs.has(firstWord(phrase)))return text;
    return phrase.charAt(0).toLowerCase()+phrase.slice(1);
  }
  function methodPart(text,personal) {
    if(!text)return '';
    if(/^(using|with|through|via|by|in|on|from|based on)\s/i.test(text))return text.charAt(0).toLowerCase()+text.slice(1);

    const phrase=text.replace(/^I\s+/i,''),word=firstWord(phrase);
    if(methodGerunds.has(word))return 'by '+word+phrase.slice(word.length);
    // A null phrase is a separate clause. In particular, do not attach a
    // teammate's action to the student or imply use of something they denied.
    if(phrase===text && /^(?:shared|planned|proposed|updated|estimated)\s/i.test(text))return 'using '+text;
    if(phrase!==text || pastVerbs.has(word)) {
      const gerund=draftVerbs.get(word);
      if(!personal || !gerund || /^used (?:to|by)\b|\b(?:but|not|never)\b|[;.!?]\s/i.test(phrase))return null;
      const compound=phrase.split(/\s+(?:and|or)\s+/i).slice(1);
      if(compound.some(part=>draftVerbs.has(firstWord(part)) || /^(?:I|we|\w+ed)\b/i.test(part)))return null;
      return (gerund==='using'?'':'by ')+gerund+phrase.slice(word.length);
    }
    if(/^(?:we|they|he|she|did|didn't|didn’t|never|(?:our|my) team)\b|\s(?:I|we)\s/i.test(text))return null;
    if(!/^(?:a|an|the|my|our)\b/i.test(text) &&
        text.split(/\s+/,3).slice(1).some(token=>pastVerbs.has(firstWord(token))))return null;
    return 'using '+text;
  }
  function draft(item,mode='action') {
    const action=actionPart(sentencePart(item.action));
    if(!action)return '';
    const method=sentencePart(item.method),personal=draftVerbs.has(firstWord(action));
    const phrase=methodPart(method,personal);
    const result=sentencePart(item.result);
    const parts=[];
    if(mode==='method'&&method) {
      if(phrase===null)parts.push(method,action);
      else parts.push(phrase+', '+action);
    } else {
      parts.push(phrase?action+' '+phrase:action);
      if(phrase===null)parts.push(method);
    }
    if(result) {
      const outcome=personal?actionPart(result):result;
      if(mode==='result')parts.unshift(outcome);
      else parts.push(outcome);
    }
    const sentence=parts.join('; ');
    return (/^[a-z][A-Z]/.test(sentence)?sentence:capitalize(sentence))+'.';
  }
  function hasNumericQuantity(text) {
    // Product names and dimensions are not accomplishment measurements. The
    // remaining checks find numeric quantities, not whether a claim is true.
    const value=trim(text).replace(/\b(?:Microsoft\s*365|Office\s*365|Google\s*Analytics\s*4|HTML\s*5|CSS\s*3|COVID[ -]?19|[23][ -]?D)\b/gi,'');
    const standalone=/(^|[^\p{L}\p{N}_.])(?:[$€£¥]\s*)?[+-]?(?:(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?|\.\d+)(?:%|\s*percent\b)?(?=$|[^\p{L}\p{N}_.]|\.(?!\d))/u;
    const joinedUnit=/(^|[^\p{L}\p{N}_])\d+(?:responses?|students?|attendees?|customers?|participants?|surveys?|items?|files?|records?|hours?|minutes?|days?|weeks?|months?|dollars?|units?|mockups?)(?=$|[^\p{L}\p{N}_])/iu;
    return standalone.test(value)||joinedUnit.test(value);
  }
  function isClickableURL(value) {
    const input=trim(value);
    if(!input||/[\s\u0000-\u001f\u007f]/u.test(input)||input.startsWith('//'))return false;
    if(/^[a-z][a-z\d+.-]*:/i.test(input)&&!/^https?:\/\//i.test(input))return false;
    const candidate=/^https?:\/\//i.test(input)?input:'https://'+input;
    if(typeof URL==='function') {
      try{const url=new URL(candidate);return ['https:','http:'].includes(url.protocol)&&!url.username&&!url.password&&url.hostname.includes('.');}catch{return false;}
    }
    const host=candidate.replace(/^https?:\/\//i,'').split(/[/?#]/)[0];
    return !!host&&!host.includes('@')&&host.includes('.');
  }
  // A prompt to check how a claim reads. A project label alone cannot
  // distinguish a measured outcome from a projection in a particular bullet.
  function checkStage(experience,text) {
    if(!['proposal','simulation'].includes(experience?.status))return false;
    return text.split(/[;!?\n]|\.\s/).some(clause=>
      /\b(?:revenue|sales|profits?|conversions?|roi|roas|customers?\s+acquired)\b|\bgenerated\s+\$/i.test(clause)&&
      /\b(?:generated|delivered|drove|increased|boosted|grew|earned|achieved|improved|acquired|converted|raised|produced|gained|sold)\b/i.test(clause)&&
      !/\b(?:simulat\w*|propos\w*|projected|projections?|estimat\w*|hypothet\w*|forecast\w*|planned|target\w*|practice|potential|predicted|modeled|modelled|would|could|never|not)\b/i.test(clause)
    );
  }
  function feedback(item,text=item.text,experience=null) {
    const value=trim(text),items=[];if(!value)return [{text:'Start with one thing you personally did. A useful deliverable counts even without a number.',good:false}];
    if(/^(responsible for|was responsible for|duties included|helped with|worked on|in charge of|tasked with|assigned to|participated in|involved in)\b/i.test(value))items.push({text:'Start with your own action. What did you create, organize, analyze, explain, or change?',good:false});
    if(/^(i|my|we|our)\b/i.test(value))items.push({text:'For résumé wording, try starting with the action instead of a personal pronoun.',good:false});
    else if(/(?:^|[^\p{L}])(i|my|mine|myself|we|our|ours)(?=$|[^\p{L}])/iu.test(value))items.push({text:'Remove personal pronouns like "I", "my", or "our" so the bullet focuses directly on the work.',good:false});
    if(/^(helping|working|making|doing|managing|creating|organizing|developing|designing|analyzing|analysing|researching|assisting|supporting|coordinating|building|writing|leading|running|handling|planning|preparing|tracking|maintaining|teaching|tutoring)\b/i.test(value))items.push({text:'Try a direct action verb (such as "Created" or "Organize") instead of an "-ing" form.',good:false});
    if(/\r?\n/.test(value))items.push({text:'This card has multiple lines. Split distinct accomplishments into separate contribution cards so you can select them independently.',good:false});
    if(/\b(hard.?working|team player|go.getter|results.driven|passionate|synergy|rockstar|dynamic professional|detail.oriented)\b/i.test(value))items.push({text:'Replace a broad label with an example that lets the reader see that quality.',good:false});
    if(/\b(various|numerous|a lot of)\b/i.test(value))items.push({text:'Words like "various" or "numerous" can hide your real scope. Name the specific type or count if you know it.',good:false});
    const wordCount=value.split(/\s+/).length;if(wordCount>42)items.push({text:'This bullet has '+wordCount+' words. Try one contribution and keep the clearest details.',good:false});if(wordCount<8)items.push({text:'Add the object of your work, a method, or a useful detail so the reader can picture this contribution.',good:false});
    if(hasNumericQuantity(value))items.push({text:'Check numbers in this wording. Separate measured results, estimates, and the size of your work.',good:false});
    if(item.attribution==='team'&&!/\b(team|collaborat\w*|co-led|joint\w*|supported)\b/i.test(value))items.push({text:'This is marked as a team contribution. Credit the shared outcome and make your own part clear.',good:false});
    if(/\b(increased|decreased|improved|reduced|boosted|grew)\b/i.test(value)&&!hasNumericQuantity(value)&&!/\b(from|by|compared)\b/i.test(value))items.push({text:'You describe a change. What comparison, observation, or feedback supports it?',good:false});
    if(checkStage(experience,value))items.unshift({text:'This experience is marked as a proposal or simulation. If the outcome was a target or forecast, label it clearly or describe what you delivered.',good:false});
    if(experience&&experience.status!=='ongoing'&&trim(experience.dates)&&!/\b(present|current|ongoing|now)\b/i.test(experience.dates)&&/^(analyze|analyse|build|coordinate|create|design|develop|document|edit|evaluate|explain|maintain|manage|model|organize|organise|plan|prepare|present|process|research|resolve|review|schedule|support|test|track|train|translate|write)\b/i.test(value))items.push({text:'This experience appears finished. Check whether past tense fits your dates.',good:false});
    if(trim(item.evidence))items.push({text:'You have a private evidence note to help recall the story behind this claim.',good:true});if(item.reviewed)items.push({text:'You marked this claim as reviewed. Recheck it whenever the wording changes.',good:true});if(!items.length)items.push({text:'This wording avoids the common patterns checked here. Read it aloud and confirm it names your contribution.',good:true});return items;
  }
  function anatomy(item,text=item.text) {
    const value=trim(text),words=value?value.split(/\s+/).length:0;
    const weakStart=/^(responsible for|was responsible for|duties included|helped with|worked on|in charge of|tasked with|assigned to|participated in|involved in|i|my|we|our|helping|working|making|doing|managing|creating|organizing|developing|designing|analyzing|analysing|researching|assisting|supporting|coordinating|building|writing|leading|running|handling|planning|preparing|tracking|maintaining|teaching|tutoring)\b/i.test(value);
    const hasAction=!weakStart&&(draftVerbs.has(firstWord(value))||/^[a-z]+ed\b|^(?:conduct|mentor|facilitate|translate|sell|sold|teach|taught|tutor|speak|spoke|drive|drove|set|cut|grow|grew|send|sent|take|took|keep|kept|show|showed|win|won|oversee|oversaw)\b/i.test(value));
    const hasScope=words>=5&&(hasNumericQuantity(value)||/\b(?:two|three|four|five|six|seven|eight|nine|ten|each|every|weekly|monthly|daily|annual|quarterly|per|across|throughout|during)\b/i.test(value))&&!/\b(various|numerous|a lot of)\b/i.test(value);
    const hasMethod=!!value&&(/\b(using|with|through|via|in|across|by|based on|excel|google sheets|canva|sql|python|javascript|qualtrics|tableau|powerpoint|cad|survey|pivot|checklist|guide|calendar|simulator|rubric|schedule|spreadsheet|template|mockups?|interviews?|notebook|bilingual|spanish)\b/i.test(value));
    const hasResult=words>=9&&(/;|\b(to\s+(?:identify|uncover|support|onboard|help|compare|prepare|guide|present|streamline|clarify|track|reduce|improve|inform|promote|keep)|presented|delivered|documented|produced|identified|uncovered|flagged|resolved|onboard\w*|used\s+(?:by|during|for|to)|so\s+(?:that|new|incoming|team|members|volunteers|customers)|for\s+(?:the|a|two|three|four|new|campus|shift|student|team|client|local))\b/i.test(value));
    return [
      {key:'action',label:'Direct action verb',ready:hasAction},
      {key:'scope',label:'Specific scope',ready:hasScope},
      {key:'method',label:'Method or tool',ready:hasMethod},
      {key:'result',label:'Deliverable or use',ready:hasResult}
    ];
  }
  function content(state,variantId=state.selectedVariantId) {
    const current=variant(state,variantId),selected=new Set(current.contributionIds),selectedSkills=new Set(current.skillIds);
    const sections=current.order.map(key=>{let entries=[];if(key==='education')entries=state.education.filter(item=>trim(item.school)||trim(item.degree)).map(item=>({id:item.id,title:trim(item.school),sub:[item.degree,item.location,item.dates].map(trim).filter(Boolean).join(' | '),bullets:[trim(item.gpa)?'GPA: '+trim(item.gpa):'',trim(item.courses)?'Relevant coursework: '+trim(item.courses):'',trim(item.honors)].filter(Boolean),bulletIds:[]}));
      else if(['experience','projects','leadership'].includes(key))entries=state.experiences.filter(item=>item.section===key).map(item=>{const included=item.contributions.filter(claim=>selected.has(claim.id)).map(claim=>({id:claim.id,text:trim(own(current.overrides,claim.id)?current.overrides[claim.id]:claim.text)})).filter(claim=>claim.text);return {id:item.id,title:[item.role,item.organization].map(trim).filter(Boolean).join(' | '),sub:[item.location,item.dates,{proposal:'Proposal',simulation:'Simulation',prototype:'Prototype'}[item.status]||''].map(trim).filter(Boolean).join(' | '),bullets:included.map(claim=>claim.text),bulletIds:included.map(claim=>claim.id)};}).filter(item=>item.bullets.length);
      else if(key==='skills')entries=CATEGORIES.map(category=>({id:'skill-category-'+category,title:'',sub:{tools:'Tools',methods:'Methods',languages:'Languages'}[category]+': '+state.skills.filter(item=>selectedSkills.has(item.id)&&item.category===category&&trim(item.name)).map(item=>trim(item.name)).join(', '),bullets:[],bulletIds:[]})).filter((item,index)=>state.skills.some(skill=>selectedSkills.has(skill.id)&&skill.category===CATEGORIES[index]&&trim(skill.name)));
      else if(key==='extras')entries=lines(state.extras).map((text,index)=>({id:'extra-'+index,title:'',sub:text,bullets:[],bulletIds:[]}));return {key,title:LABELS[key],entries};}).filter(section=>section.entries.length);
    return {name:trim(state.contact.name),contact:['location','email','phone','linkedin','portfolio'].map(key=>trim(state.contact[key])).filter(Boolean),headline:trim(current.headline),summary:trim(current.summary),sections};
  }
  function countWords(state,variantId=state.selectedVariantId) { const result=content(state,variantId);return [result.name,...result.contact,result.headline,result.summary,...result.sections.flatMap(section=>[section.title,...section.entries.flatMap(entry=>[entry.title,entry.sub,...entry.bullets])])].join(' ').trim().split(/\s+/).filter(Boolean).length; }
  function pageEstimate(state,variantId=state.selectedVariantId) {
    const current=variant(state,variantId),result=content(state,variantId),words=countWords(state,variantId);
    const entries=result.sections.reduce((n,s)=>n+s.entries.length,0),bullets=result.sections.reduce((n,s)=>n+s.entries.reduce((m,e)=>m+e.bullets.length,0),0);
    // Approximate one-page capacity accounting for headings, entry headers, and spacing density.
    const units=words+(result.sections.length*18)+(entries*14)+(bullets*6)+(result.headline?12:0);
    const capacity=current.density==='compact'?720:610;
    const ratio=units/capacity;
    if(words===0)return {words,ratio:0,status:'empty',label:'No content yet'};
    if(ratio<0.35)return {words,ratio,status:'short',label:'Early draft (~1 page)'};
    if(ratio<=0.92)return {words,ratio,status:'one-page',label:'Fits ~1 page'};
    if(ratio<=1.08)return {words,ratio,status:'tight',label:'Near 1-page limit'};
    return {words,ratio,status:'long',label:'May spill past 1 page'};
  }
  function assessments(state) { const current=variant(state),projected=content(state),visible=new Set(projected.sections.flatMap(section=>section.entries.flatMap(entry=>entry.bulletIds))),included=cards(state).filter(item=>visible.has(item.contribution.id));return [
    {name:'Make it easy to reach you',ready:!!trim(state.contact.name)&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trim(state.contact.email)),description:'Add your name and a valid email address.',step:'details'},
    {name:'Give your education context',ready:state.education.some(item=>trim(item.school)&&trim(item.degree)),description:'Include your school and degree or program.',step:'education'},
    {name:'Show your contribution',ready:included.length>0,description:'Select at least one finished contribution for this résumé version.',step:'library'},
    {name:'Review the claims you selected',ready:included.length>0&&included.every(item=>own(current.overrides,item.contribution.id)?current.reviewedOverrides.includes(item.contribution.id):item.contribution.reviewed),description:'Review every selected claim, including any wording adjusted for this version.',step:'library'},
    {name:'Name skills you can demonstrate',ready:state.skills.some(item=>current.skillIds.includes(item.id)&&trim(item.name)),description:'Select concrete skills to discuss or demonstrate.',step:'skills'}
  ]; }
  function exportReview(state) {
    const current=variant(state),selected=new Set(current.contributionIds),issues=[];
    const add=(id,kind,text,detail,target)=>issues.push({id,kind,text,detail,target});
    const contactTarget=key=>({page:'details',entity:'contact',id:'shared',key});
    if(!trim(state.contact.name))add('contact-name','missing','Add your name.','Use the name you want employers to see at the top of this resume.',contactTarget('name'));
    const email=trim(state.contact.email);
    if(!email)add('contact-email','missing','Add an email address.','Choose an address you check regularly so someone can reach you.',contactTarget('email'));
    else if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))add('contact-email','review','Check your email address.','Include a name, an @ sign, and a domain, such as you@example.com.',contactTarget('email'));
    if(trim(state.contact.linkedin)&&!isClickableURL(state.contact.linkedin))add('contact-linkedin','review','Check your LinkedIn link.','Use a web link such as linkedin.com/in/your-name without spaces so it stays clickable in Word.',contactTarget('linkedin'));
    if(trim(state.contact.portfolio)&&!isClickableURL(state.contact.portfolio))add('contact-portfolio','review','Check your portfolio link.','Use a web address such as yourname.com without spaces so it stays clickable in Word.',contactTarget('portfolio'));

    const educationEntries=state.education.filter(item=>trim(item.school)||trim(item.degree));
    if(!educationEntries.length)add('education-empty','missing','Add your education context.','A school and degree or program help readers understand your preparation.',{page:'education',action:'add-education'});
    for(const entry of educationEntries) {
      const target=key=>({page:'education',entity:'education',id:entry.id,key});
      if(!trim(entry.school))add('education-school-'+entry.id,'missing','Name the school or institution.','Add the institution for '+trim(entry.degree)+'.',target('school'));
      if(!trim(entry.degree))add('education-degree-'+entry.id,'missing','Name your degree or program.','Add the program you studied at '+trim(entry.school)+'.',target('degree'));
      if(!trim(entry.dates))add('education-dates-'+entry.id,'review','Consider adding a graduation date.','For '+(trim(entry.school)||trim(entry.degree))+', include an expected or completed graduation date when useful.',target('dates'));
      if(trim(entry.courses)&&/^\s*[A-Za-z]{2,5}\s*-?\s*\d{3,4}[A-Za-z]?(?:\s*[,;/]\s*[A-Za-z]{2,5}\s*-?\s*\d{3,4}[A-Za-z]?)*\s*$/.test(entry.courses))add('education-courses-'+entry.id,'review','Use course titles instead of catalog codes.','Replace course numbers like "'+trim(entry.courses).slice(0,40)+'" with recognizable titles such as Marketing Research.',target('courses'));
    }

    const included=cards(state).filter(({contribution:claim})=>selected.has(claim.id)&&trim(own(current.overrides,claim.id)?current.overrides[claim.id]:claim.text));
    const includedIds=new Set(included.map(item=>item.contribution.id));
    if(!included.length)add('contributions-empty','missing','Select a finished contribution.','Build or write one bullet in My evidence, then choose it for this version.',{page:'library'});
    const checkedExperiences=new Set(),wordings=new Map(),openingVerbs=new Map();
    for(const {experience,contribution:claim} of included) {
      const adapted=own(current.overrides,claim.id),text=trim(adapted?current.overrides[claim.id]:claim.text);
      if(!checkedExperiences.has(experience.id)) {
        checkedExperiences.add(experience.id);
        const target=key=>({page:'library',entity:'experience',id:experience.id,key});
        if(!trim(experience.role)&&!trim(experience.organization))add('experience-context-'+experience.id,'missing','Name this experience.','Add a project, employer, organization, or role so the selected work has context.',target('organization'));
        else if(!trim(experience.role)&&trim(experience.organization))add('experience-role-'+experience.id,'review','Add your role for '+trim(experience.organization)+'.','Naming your role (for example, Student Researcher or Team Member) clarifies your part.',target('role'));
        if(!trim(experience.dates))add('experience-dates-'+experience.id,'review','Add dates when you can.','Dates help readers place '+(trim(experience.organization)||trim(experience.role)||'this experience')+' in your timeline.',target('dates'));
      }
      const claimTarget=key=>adapted?{page:'library',action:'version-wording',id:claim.id}:{page:'library',entity:'contribution',id:claim.id,key};
      const excerpt=Array.from(text).slice(0,140).join('')+(Array.from(text).length>140?'…':'');
      const reviewed=adapted?current.reviewedOverrides.includes(claim.id):claim.reviewed;
      if(checkStage(experience,text))add('stage-'+claim.id,'review','Could this sound like a live result?',
        'This '+experience.status+' may describe a forecast or a practice result. Check the wording before you share it. '+excerpt,claimTarget('text'));
      if(!reviewed)add('claim-review-'+claim.id,'review','Review this selected claim.','Can you explain and support this wording? '+excerpt,claimTarget('reviewed'));
      const key=text.replace(/\s+/g,' ').toLowerCase();
      if(wordings.has(key))add('duplicate-'+claim.id,'review','Check repeated wording.','This wording appears more than once in this version. Keep both if they describe distinct work, or edit the repetition: '+excerpt,claimTarget('text'));
      else wordings.set(key,claim.id);
      const firstWord=text.match(/^[\p{L}-]+/u)?.[0]?.toLowerCase();
      if(firstWord&&firstWord.length>2) {
        const list=openingVerbs.get(firstWord)||[];list.push({id:claim.id,target:claimTarget('text')});openingVerbs.set(firstWord,list);
      }
    }
    for(const [verb,entries] of openingVerbs.entries()) {
      if(entries.length>=3)add('verb-variety-'+verb,'review','Vary your opening action verbs.','"'+capitalize(verb)+'" starts '+entries.length+' bullets in this version. Distinct opening verbs help each bullet highlight a different skill.',entries[2].target);
    }
    if(!state.skills.some(skill=>current.skillIds.includes(skill.id)&&trim(skill.name)))add('skills-empty','missing','Select a named skill.','Choose an existing tool, method, or language you can discuss, or add one you have practiced.',{page:'skills',action:'add-skill'});
    if(current.requirements.length) {
      const unmet=current.requirements.filter(r=>!r.contributionIds.some(id=>includedIds.has(id))).length;
      if(unmet)add('requirements-unmet','review',unmet+' opportunity requirement'+(unmet===1?' has':'s have')+' no included evidence yet.','Review your mapped requirements in Resume versions and include supporting evidence where you have it.',{page:'versions',action:'find-gap'});
    }
    return issues;
  }
  const ALIASES = [
    {terms:['excel','microsoft excel'],signals:['excel','microsoft excel','pivot tables','vlookup','xlookup']},
    {terms:['google sheets','sheets'],signals:['google sheets','spreadsheet','spreadsheets','excel']},
    {terms:['spreadsheets','spreadsheet'],signals:['excel','google sheets','spreadsheet','pivot tables']},
    {terms:['canva'],signals:['canva','flyer','mockups','social graphics']},
    {terms:['google analytics','ga4','web analytics'],signals:['google analytics','ga4','web analytics','traffic']},
    {terms:['tableau','power bi','data visualization','dashboards','dashboard'],signals:['tableau','power bi','dashboard','visualized','charts','graphs']},
    {terms:['python'],signals:['python','pandas','jupyter']},
    {terms:['sql','database','databases'],signals:['sql','mysql','postgresql','sqlite','queries','database']},
    {terms:['javascript','js','web development'],signals:['javascript','html','css','react','node','web']},
    {terms:['r','spss','stata','statistical','statistics'],signals:['spss','stata','statistical','regression','hypothesis','qualtrics']},
    {terms:['qualtrics','surveys','survey'],signals:['qualtrics','google forms','survey','questionnaire','respondents']},
    {terms:['data analysis','data analytics','analyze data','analyse data'],signals:['data analysis','data analytics','analyzed','analysed','pivot tables','statistical analysis','dataset','cleaned']},
    {terms:['social media','social marketing'],signals:['social media','instagram','facebook','tiktok','linkedin campaign','content calendar','posts']},
    {terms:['digital marketing','paid media','paid search','google ads','meta ads','sem','ppc'],signals:['digital marketing','google ads','meta ads','ad campaign','paid search','keyword','campaign','kpi','budget allocation']},
    {terms:['seo','search engine optimization'],signals:['seo','keywords','search','metadata','organic traffic']},
    {terms:['email marketing','crm','hubspot','salesforce','mailchimp'],signals:['email campaign','newsletter','hubspot','salesforce','mailchimp','crm']},
    {terms:['content creation','content development','copywriting'],signals:['content calendar','copywriting','canva','campaign mockups','wrote','drafted','video editing','blog','copy']},
    {terms:['design','graphic design','adobe','photoshop','illustrator','figma'],signals:['figma','photoshop','illustrator','indesign','adobe','canva','typography','layout','wireframe','mockup']},
    {terms:['presentations','powerpoint','google slides','public speaking','pitch'],signals:['presented','presentation','powerpoint','google slides','pitch','deck','slides']},
    {terms:['writing','editing','proofreading','technical writing'],signals:['wrote','drafted','edited','annotated','report','brief','guide','documentation']},
    {terms:['customer service','customer support','client service','hospitality'],signals:['customer service','customer questions','customer order','returns guide','customer support','guests','clients','front desk']},
    {terms:['sales','merchandising','retail','point of sale'],signals:['sales','retail','pos','inventory','stock checks','merchandising','upsell']},
    {terms:['budgeting','budget','finance','accounting','financial','bookkeeping','cost'],signals:['budget','budgeting','cost','expenses','financial','reconciled','invoices','forecast','ledger']},
    {terms:['project management','project coordination','operations','logistics'],signals:['project plan','timeline','coordinated','volunteer assignments','project management','checklist','workflow','schedule','operations']},
    {terms:['event planning','events','event coordination'],signals:['event','check in','attendees','networking event','registration','venue','logistics']},
    {terms:['research','market research','user research','qualitative','quantitative'],signals:['research','survey','interviewed','interviews','primary sources','audience','focus group','findings']},
    {terms:['communication','communications'],signals:['presented','presentation','explained','guide','instructions','clarified','summarized','translated']},
    {terms:['leadership','supervising','management'],signals:['led','co-led','coordinated','trained','mentored','organized an event','onboarding','shift lead']},
    {terms:['teamwork','collaboration','collaborate','cross functional'],signals:['collaborated','team','co-led','joint','shared','peer review','partnered']},
    {terms:['training','onboarding','tutoring','teaching','mentoring'],signals:['trained','onboarding','tutoring','tutored','mentored','guided','workshop','walked']},
    {terms:['spanish','bilingual','translation','multilingual'],signals:['spanish','bilingual','translated','translation','interpreted']},
    {terms:['cad','solidworks','autocad','engineering','prototyping','prototype'],signals:['cad','solidworks','autocad','prototype','modeled','fit tests','schematic','circuit','matlab']},
    {terms:['laboratory','lab','experiment','clinical','scientific'],signals:['laboratory','lab','experiment','measurements','protocol','specimen','results table']},
    {terms:['git','github','software','programming','coding'],signals:['git','github','programmed','built','coded','tested','debugged','script','java','python','javascript']}
  ];
  function searchText(value) {
    // Keep C, C++ and C# distinct when matching and deduplicating requirements.
    return trim(value).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
      .replace(/[a-z](?:\+\+|#)|[^\p{L}\p{N}]+/gu,part=>/^[a-z]/.test(part)?part:' ').trim();
  }
  const vocabulary=ALIASES.map(group=>({terms:group.terms.map(searchText),signals:group.signals.map(searchText)}));
  const bounded=value=>' '+searchText(value)+' ';
  const shortTerm=value=>value.length>84?Array.from(value).slice(0,80).join('')+'…':value;
  function requirementMatcher(state) {
    // Build once per view. Include unselected work but respect even an intentionally
    // blank adaptation. Never search private reflections, fact fields or rehearsal notes.
    const current=variant(state),entries=[];
    for(const {contribution:c} of cards(state)) {
      const wording=own(current.overrides,c.id)?current.overrides[c.id]:c.text;
      if(trim(wording))entries.push({id:c.id,wording:bounded(wording),tags:c.tags.map(bounded).join('\n')});
    }
    const skills=state.skills.map(skill=>({
      name:trim(skill.name),ids:skill.contributionIds,
      terms:[skill.name,skill.name.replace(/\([^)]*\)/g,'')].map(searchText).filter(term=>term.length>=2)
    }));
    return text=>{
      const requirement=searchText(text);
      if(!requirement)return [];
      const query=' '+requirement+' ',mentioned=term=>query.includes(' '+term+' ');
      const direct=new Set([requirement]),related=new Map(),linked=new Map();
      for(const {terms,signals} of vocabulary) {
        const matches=terms.filter(mentioned).sort((a,b)=>b.length-a.length);
        if(!matches.length)continue;
        for(const term of matches)direct.add(term);
        for(const signal of signals) {
          if(mentioned(signal))direct.add(signal);
          else if(!related.has(signal))related.set(signal,matches[0]);
        }
      }
      for(const skill of skills) {
        const terms=skill.terms.filter(mentioned);
        if(!terms.length)continue;
        for(const term of terms)direct.add(term);
        for(const id of skill.ids)if(!linked.has(id))linked.set(id,skill.name);
      }

      // One reason per card, in stable library order within each group. Never
      // count a suggestion as linked evidence or change a resume selection.
      const terms=[...direct].sort((a,b)=>b.length-a.length),signals=[...related.keys()];
      const exact=[],skillsFound=[],tagged=[],nearby=[];
      for(const {id,wording,tags} of entries) {
        const literal=terms.find(term=>wording.includes(' '+term+' '));
        if(literal){exact.push({id,reason:'Wording includes “'+shortTerm(literal)+'”'});continue;}
        if(linked.has(id)){skillsFound.push({id,reason:'Linked skill · '+shortTerm(linked.get(id))});continue;}
        const tag=tags&&terms.find(term=>tags.includes(' '+term+' '));
        if(tag){tagged.push({id,reason:'Private tag includes “'+shortTerm(tag)+'”'});continue;}
        const word=signals.find(term=>wording.includes(' '+term+' '));
        const signal=word||(tags&&signals.find(term=>tags.includes(' '+term+' ')));
        if(signal)nearby.push({id,reason:(word?'Related wording':'Related private tag')+' · “'+signal+'” for “'+related.get(signal)+'”'});
      }
      return [...exact,...skillsFound,...tagged,...nearby];
    };
  }
  function requirementSuggestions(state,text) { return requirementMatcher(state)(text); }
  function requirementMatches(state,text) { return requirementSuggestions(state,text).map(item=>item.id); }
  function extractRequirements(text,existing=[]) {
    const known=new Set(existing.map(item=>searchText(item)).filter(Boolean));
    const results=[];
    const marker=/^(?:[•▪◦·]\s*|(?:[*+\-–—]|\d+[.)]|[a-zA-Z][.)])\s+)/;
    const heading=/^(?:(?:minimum|required|preferred|key|desired|basic|additional|essential|job|core|technical) )?(?:qualifications|requirements|responsibilities|duties|skills|benefits|about us|what you ll do|what we offer|nice to have)$/;
    for(const raw of String(text??'').split(/[\r\n]+/)) {
      const line=raw.trim(),cleaned=line.replace(marker,'').trim();
      if((cleaned.length<12&&line===cleaned)||cleaned.length>LIMITS.field)continue;
      if(/:$/.test(cleaned)&&cleaned.split(/\s+/).length<=6)continue;
      const key=searchText(cleaned);
      if(!key||heading.test(key)||known.has(key))continue;
      known.add(key);
      results.push(cleaned);
      if(results.length>=40)break;
    }
    return results;
  }
  function rehearsal(item,text=item.text,status='') {
    const questions=['What was the situation, and who needed this work?','What were you personally responsible for?','Walk through one decision or tradeoff you made.','What did you deliver, and who used it?','What would you change if you did it again?'];
    if(hasNumericQuantity(text))questions.splice(4,0,'How was each number measured or estimated? Does it describe the scope of your work or an observed change?');
    if(item.attribution==='team'||item.attribution==='support')questions.splice(2,0,'What did the team accomplish, and which part did you own or support?');
    if(status==='simulation')questions.push('Since this was a simulation, what assumptions did you make, and what would you monitor first in a live setting?');
    else if(status==='proposal')questions.push('Since this was a proposal, how did you justify your recommendation, and what would you test first?');
    else if(status==='prototype')questions.push('What feedback or constraints shaped this prototype, and what would you improve next?');
    questions.push('What evidence or person could help you explain this claim?');
    return questions;
  }
  function metric(before,after) { const numeric=(value,label)=>{if(typeof value!=='number'&&typeof value!=='string'||typeof value==='string'&&!value.trim())throw new Error('Enter a finite '+label+' value.');const result=Number(value);if(!Number.isFinite(result))throw new Error('Enter a finite '+label+' value.');return result;};const first=numeric(before,'before'),last=numeric(after,'after'),difference=last-first,percent=first===0?null:difference/Math.abs(first)*100;if(!Number.isFinite(difference)||percent!==null&&!Number.isFinite(percent))throw new Error('Those values exceed the calculator range.');return {difference:Number(difference.toPrecision(15)),percent:percent===null?null:Number(percent.toPrecision(15))}; }
  function normalizeHandoff(raw) {
    record(raw,'Evidence handoff');knownKeys(raw,['app','version','title','source','status','contributions'],'Evidence handoff');if(raw.app!=='proof-evidence'||raw.version!==1)fail('Choose a proof-evidence version 1 handoff.');const title=string(raw.title,LIMITS.field,'Project title');if(!trim(title))fail('The evidence handoff needs a project title.');if(!own(raw,'source')||!own(raw,'status'))fail('The evidence handoff needs a source and project status.');const source=choice(raw.source,Object.keys(SOURCES),'Evidence source'),status=choice(raw.status,STATUSES,'Evidence status');const input=list(raw.contributions,LIMITS.contributionsPerExperience,'Handoff contributions');if(!input.length)fail('The evidence handoff needs at least one contribution.');const result=experience(source);result.organization=title;result.status=status;result.contributions=input.map(rawClaim=>{record(rawClaim,'Handoff contribution');knownKeys(rawClaim,['text','action','method','result','evidence','reflection'],'Handoff contribution');const claim=contribution();for(const key of ['text','action','method','result','evidence','reflection'])claim[key]=string(rawClaim[key],['evidence','reflection'].includes(key)?LIMITS.note:LIMITS.text,'Handoff '+key);if(!trim(claim.text)&&!trim(claim.action))fail('Each handoff contribution needs an action or finished text.');if(!trim(claim.text))claim.text=draft(claim);if(claim.text.length>LIMITS.text)fail('One assembled handoff bullet exceeds '+LIMITS.text+' characters.');return claim;});return [result];
  }
  function sample() {
    const state=blank();state.contact={name:'Jordan Rivera',location:'Edinburg, TX',email:'jordan.rivera@example.com',phone:'(956) 555-0142',linkedin:'linkedin.com/in/jordan-rivera-example',portfolio:''};state.education=[{...education(),school:'Rio Valley University',degree:'BBA in Marketing',dates:'Expected May 2027',courses:'Consumer Behavior, Business Analytics, Marketing Research'}];
    const project=experience('course');Object.assign(project,{role:'Research & Strategy Lead',organization:'Campus Café Course Project',dates:'January to May 2026',status:'proposal'});const first=contribution();Object.assign(first,{text:'Analyzed 86 student survey responses in Excel to identify three purchase barriers; presented recommendations to the café owner.',action:'Analyzed 86 student survey responses',method:'Excel pivot tables',result:'identified three purchase barriers and presented recommendations to the café owner',evidence:'Fictional example: survey workbook, course presentation, and campaign mockups.',reviewed:true,tags:['research','Excel','data analysis']});const second=contribution();Object.assign(second,{text:'Created a four-week content calendar and six campaign mockups in Canva for a student marketing proposal.',reviewed:true,tags:['content planning','Canva']});project.contributions=[first,second];
    const work=experience('work');Object.assign(work,{role:'Sales Associate',organization:'Valley Outfitters',dates:'June 2025 to Present',status:'ongoing'});const third=contribution();Object.assign(third,{text:'Organized weekly stock checks across four product categories and flagged discrepancies for the shift lead.',reviewed:true});const fourth=contribution();Object.assign(fourth,{text:'Created a one-page returns guide that two new team members used during onboarding.',reviewed:true});work.contributions=[third,fourth];
    const campus=experience('campus');Object.assign(campus,{role:'Event Volunteer',organization:'Student Business Society',dates:'September 2025 to May 2026'});const fifth=contribution();Object.assign(fifth,{text:'Coordinated check-in for a campus networking event with 70 attendees and prepared name tags and registration materials.',reviewed:true});campus.contributions=[fifth];state.experiences=[project,work,campus];state.skills=[{id:id(),name:'Excel (pivot tables)',category:'tools',practice:'independent',contributionIds:[first.id]},{id:id(),name:'Canva',category:'tools',practice:'repeated',contributionIds:[second.id]},{id:id(),name:'Survey analysis',category:'methods',practice:'independent',contributionIds:[first.id]},{id:id(),name:'English (fluent), Spanish (conversational)',category:'languages',practice:'',contributionIds:[]}];const current=variant(state);current.contributionIds=cards(state).map(item=>item.contribution.id);current.skillIds=state.skills.map(item=>item.id);return state;
  }
  function workingExample() {
    const state=blank();
    state.contact={name:'Jordan Rivera',location:'Edinburg, TX',email:'jordan.rivera@example.com',phone:'(956) 555-0142',linkedin:'linkedin.com/in/jordan-rivera-example',portfolio:'jordanrivera-portfolio.example.com'};
    state.education=[{...education(),school:'Rio Valley University',degree:'BBA in Marketing',dates:'Expected May 2027',location:'Edinburg, TX',gpa:'3.6 / 4.0',honors:"Dean's List (3 semesters)",courses:'Consumer Behavior, Business Analytics, Marketing Research, Digital Marketing Strategy'}];

    const cafe=experience('course');
    Object.assign(cafe,{role:'Research & Strategy Lead',organization:'Campus Café Course Project',dates:'January to May 2026',location:'Edinburg, TX',status:'proposal'});
    const c1=contribution();
    Object.assign(c1,{
      text:'Analyzed 86 student survey responses in Excel pivot tables to identify three purchase barriers; presented pricing and menu recommendations to the café owner.',
      action:'Designed an 8-question survey and analyzed 86 student responses',
      method:'Google Forms data cleaning and Excel pivot tables comparing commuter vs. on-campus students',
      result:'identified three afternoon purchase barriers and presented recommendations to the café owner and 28 classmates',
      evidence:'Fictional example: cleaned Excel survey workbook, pivot table tabs, and 10-slide client recommendation deck.',
      reflection:'Removed 4 duplicate rows before summarizing percentages so we did not overcount heavy café visitors.',
      attribution:'personal',reviewed:true,tags:['research','Excel','data analysis'],
      interview:{
        situation:'An independent café near campus saw afternoon traffic drop after 1:00 PM and asked our Marketing Research class for ideas.',
        task:'As research lead on a 4-student team, I owned survey design, data cleaning, and finding out why students skipped afternoon visits.',
        action:'Kept the survey under two minutes to reach 86 students, cleaned duplicate submissions in Excel, and built pivot tables comparing commuter and resident schedules.',
        result:'Uncovered that slow grab-and-go checkout and unclear combo pricing—not coffee quality—drove students away; presented a bundle proposal directly to the café owner.',
        lesson:'A shorter, well-tested survey yields cleaner evidence than a long questionnaire people abandon halfway.'
      }
    });
    const c2=contribution();
    Object.assign(c2,{
      text:'Collaborated with a four-student team to build a four-week content calendar and six Canva campaign mockups translating survey insights into afternoon bundle promotions.',
      action:'Built the four-week content calendar and drafted six social campaign mockups with the project team',
      method:'Canva templates aligned to the top three survey themes and student rush hours',
      result:'delivered a ready-to-review promotional calendar and visual mockups for the final client proposal',
      evidence:'Fictional example: Canva mockup links and four-week posting schedule appendix.',
      reflection:'Labeled the deliverables clearly as a proposal since the café owner planned to test them the following semester.',
      attribution:'team',reviewed:true,tags:['content planning','Canva','social media'],
      interview:{
        situation:'Once our survey revealed price-clarity and speed concerns, our four-person team needed to show the café owner how to message a solution.',
        task:'I partnered with our copywriter to turn raw survey findings into a practical four-week promotional calendar and visual mockups.',
        action:'Mapped post timing to 12:30 PM class breaks and designed six Canva mockups spotlighting 3-minute grab-and-go combos with upfront pricing.',
        result:'Delivered a cohesive proposal package that the owner praised for matching real student schedules.',
        lesson:'Creative mockups are much easier to defend when every headline points back to a specific customer insight.'
      }
    });
    cafe.contributions=[c1,c2];

    const sim=experience('course');
    Object.assign(sim,{role:'Student Media Planner',organization:'Paid-Search Campaign Simulation',dates:'September to December 2025',location:'Edinburg, TX',status:'simulation'});
    const c3=contribution();
    Object.assign(c3,{
      text:'Structured a simulated paid-search campaign across three student audience segments and a $2,000 practice budget, documenting keyword ad groups and target KPIs in a measurement brief.',
      action:'Structured keyword ad groups, negative keywords, and a $2,000 practice budget allocation',
      method:'the course search-advertising simulator and a cost-per-click comparison spreadsheet',
      result:'documented three audience segments, ad copy variants, and target CTR and conversion KPIs in a measurement brief',
      evidence:'Fictional example: simulator setup export, keyword sheet, and 2-page KPI measurement brief.',
      reflection:'Simulation only—no real ad spend ran. Focused my notes on why I shifted practice budget away from broad textbook terms toward high-intent rental keywords.',
      attribution:'personal',reviewed:true,tags:['digital marketing','paid search','budgeting'],
      interview:{
        situation:'In Digital Marketing Strategy, each student planned a search campaign for a campus textbook and supply store using a class simulator.',
        task:'Allocate a $2,000 practice budget across student search intents and define how real performance would be evaluated.',
        action:'Grouped 35 keywords into three intent buckets, added negative keywords to filter free-PDF searches, and weighted 60% of the practice budget toward high-intent rental queries.',
        result:'Completed a measurement brief pairing each ad group with target click-through and cost-per-acquisition benchmarks.',
        lesson:'In a live launch, I would monitor search-term reports in week one before scaling spend on broader keywords.'
      }
    });
    sim.contributions=[c3];

    const work=experience('work');
    Object.assign(work,{role:'Sales Associate',organization:'Valley Outfitters',dates:'June 2025 to Present',location:'Edinburg, TX',status:'ongoing'});
    const c4=contribution();
    Object.assign(c4,{
      text:'Organize weekly stock checks across four apparel and gear categories and flag inventory discrepancies for the shift lead before weekend rush.',
      action:'Organize weekly stock checks across four product categories',
      method:'the store POS inventory lookup and a Friday pre-rush count checklist',
      result:'flag misplaced or miscounted items for the shift lead before weekend customer traffic peaks',
      evidence:'Fictional example: Friday stock-check sheets and shift lead sign-offs.',
      reflection:'Checking high-turnover sizes before Saturday morning prevents promising items on the floor that are actually out of stock.',
      attribution:'personal',reviewed:true,tags:['operations','inventory','customer service'],
      interview:{
        situation:'Weekend shifts at Valley Outfitters often slowed down when POS stock counts disagreed with what was actually on the shelves.',
        task:'Keep my four assigned apparel and gear sections accurate ahead of Saturday rush.',
        action:'Started running a structured Friday afternoon count on fast-moving sizes, reconciling shelf counts against POS records and flagging gaps for the shift lead.',
        result:'Gave weekend staff an accurate count to rely on when helping customers find replacements.',
        lesson:'Small, consistent preventive checks save far more stress than troubleshooting during a line at the register.'
      }
    });
    const c5=contribution();
    Object.assign(c5,{
      text:'Created a one-page returns and exchange quick-reference guide that two new hires used during register onboarding.',
      action:'Created a one-page returns and exchange quick-reference guide',
      method:'summarizing the 5 most common tag, receipt, and store-credit edge cases with the assistant manager',
      result:'used by two new seasonal associates during register onboarding to handle returns independently',
      evidence:'Fictional example: laminated 1-page counter guide approved by assistant manager.',
      reflection:'Turned my own early-shift sticky notes into a clean checklist after noticing new hires got stuck on exchange-without-receipt steps.',
      attribution:'personal',reviewed:true,tags:['onboarding','documentation','communication'],
      interview:{
        situation:'When seasonal associates joined our store, non-receipt exchanges required calling a manager over repeatedly during busy lines.',
        task:'Make the store’s existing return rules easier to follow at the register.',
        action:'Listed the five recurring return scenarios on one page, checked every step with the assistant manager for policy accuracy, and placed it beside the POS terminal.',
        result:'Two new team members used the guide throughout onboarding and told me it helped them handle exchanges without second-guessing.',
        lesson:'Good documentation starts by watching where learners actually hesitate.'
      }
    });
    work.contributions=[c4,c5];

    const campus=experience('campus');
    Object.assign(campus,{role:'Events & Outreach Coordinator',organization:'Student Business Society',dates:'September 2025 to May 2026',location:'Edinburg, TX',status:'completed'});
    const c6=contribution();
    Object.assign(c6,{
      text:'Coordinated check-in logistics and bilingual English/Spanish welcome materials for a 70-attendee student-employer networking night.',
      action:'Coordinated attendee check-in flow, volunteer stations, and bilingual welcome materials',
      method:'a shared run-of-show schedule, pre-sorted name badges, and English/Spanish event signage',
      result:'checked in 70 students and visiting alumni employers smoothly within a 20-minute arrival window',
      evidence:'Fictional example: event run-of-show sheet, RSVP tracker, and bilingual welcome flyer.',
      reflection:'Splitting alphabetical badge pickup into two tables kept the doorway clear so students could greet employers right away.',
      attribution:'personal',reviewed:true,tags:['event planning','Spanish','leadership'],
      interview:{
        situation:'Our Student Business Society hosted 70 students and local alumni recruiters, and past events had long doorway bottlenecks at sign-in.',
        task:'Design the check-in setup and welcome materials so attendees and Spanish-speaking family guests felt welcomed immediately.',
        action:'Pre-sorted badges into two alphabetical stations, briefed three volunteers on roles, and prepared clear English/Spanish directional signs and agenda cards.',
        result:'Checked in all 70 attendees within the first 20 minutes with zero line backup outside the room.',
        lesson:'Walking through the attendee’s first two minutes in a room reveals friction spreadsheets miss.'
      }
    });
    campus.contributions=[c6];

    state.experiences=[cafe,sim,work,campus];
    const s1={id:id(),name:'Excel (pivot tables, XLOOKUP)',category:'tools',practice:'independent',contributionIds:[c1.id]};
    const s2={id:id(),name:'Canva (campaign mockups, layouts)',category:'tools',practice:'repeated',contributionIds:[c2.id,c6.id]};
    const s3={id:id(),name:'Google Ads Simulator (keyword planning)',category:'tools',practice:'guided',contributionIds:[c3.id]};
    const s4={id:id(),name:'Survey design & analysis',category:'methods',practice:'independent',contributionIds:[c1.id]};
    const s5={id:id(),name:'Onboarding & process documentation',category:'methods',practice:'independent',contributionIds:[c5.id]};
    const s6={id:id(),name:'English (fluent), Spanish (conversational)',category:'languages',practice:'repeated',contributionIds:[c6.id]};
    state.skills=[s1,s2,s3,s4,s5,s6];
    state.extras='Google Analytics Certification, Skillshop, 2026\nFirst-Generation Business Student Scholarship, Rio Valley University, 2025';

    const general=variant(state);
    general.name='General resume';
    general.contributionIds=[c1.id,c2.id,c4.id,c5.id,c6.id];
    general.skillIds=[s1.id,s2.id,s4.id,s5.id,s6.id];

    const intern=variantFactory('Digital Marketing Internship');
    intern.headline='Marketing junior focused on customer research, paid-search planning, and content strategy';
    intern.summary='BBA in Marketing student combining Excel survey analysis, simulated paid-search budgeting, and bilingual campus outreach to build audience-grounded campaigns.';
    intern.order=['education','projects','experience','leadership','skills','extras'];
    intern.density='compact';
    intern.contributionIds=[c1.id,c2.id,c3.id,c5.id,c6.id];
    intern.skillIds=[s1.id,s2.id,s3.id,s4.id,s6.id];
    intern.overrides={[c1.id]:'Analyzed 86 student survey responses in Excel pivot tables to uncover three purchase barriers and guide promotional messaging for a local café proposal.'};
    intern.reviewedOverrides=[c1.id];
    intern.jobDescription='Digital Marketing Intern — Summer Opportunity\nResponsibilities & Qualifications:\n• Analyze customer or survey data in Excel to surface audience insights\n• Support social media content calendars and creative mockups in Canva\n• Assist with paid-search keyword organization and campaign KPI tracking\n• Communicate clearly across teams and coordinate event or onboarding materials';
    intern.requirements=[
      {id:id(),text:'Analyze customer or survey data in Excel to surface audience insights',contributionIds:[c1.id]},
      {id:id(),text:'Support social media content calendars and creative mockups in Canva',contributionIds:[c2.id]},
      {id:id(),text:'Assist with paid-search keyword organization and campaign KPI tracking',contributionIds:[c3.id]},
      {id:id(),text:'Communicate clearly across teams and coordinate event or onboarding materials',contributionIds:[c5.id,c6.id]}
    ];
    state.variants.push(intern);
    return normalizeV2(state);
  }
  function template() { const state=blank();state.contact={name:'YOUR NAME',email:'you@example.com',phone:'Your phone',location:'City, State',linkedin:'',portfolio:'Your portfolio URL'};state.education=[{...education(),school:'University or college',degree:'Degree and major',dates:'Expected graduation month and year',courses:'Selected courses relevant to your interests'}];const project=experience('course');project.role='Your project role';project.organization='Project or course name';project.dates='Month Year';project.contributions=[{...contribution(),text:'Describe what you created, analyzed, organized, or improved.'},{...contribution(),text:'Explain your method and what you delivered, using accurate details.'}];const work=experience('work');work.role='Your role';work.organization='Employer or organization';work.dates='Month Year to Month Year';work.contributions=[{...contribution(),text:'Name a specific contribution and who benefited from it.'}];state.experiences=[project,work];state.skills=[{id:id(),name:'Tools you can demonstrate',category:'tools',practice:'',contributionIds:[]},{id:id(),name:'Methods you have practiced',category:'methods',practice:'',contributionIds:[]}];const current=variant(state);current.contributionIds=cards(state).map(item=>item.contribution.id);current.skillIds=state.skills.map(item=>item.id);return state; }
  return {ORDER,LABELS,SOURCES,LIMITS,STATUSES,PRACTICE,ATTRIBUTION,CATEGORIES,id,blank,education,experience,contribution,variantFactory,variant,cards,normalize,normalizeHandoff,draft,feedback,anatomy,content,countWords,pageEstimate,assessments,exportReview,requirementMatcher,requirementSuggestions,requirementMatches,extractRequirements,rehearsal,metric,sample,workingExample,template,lines,pastedBullets,esc,isClickableURL};
})();
