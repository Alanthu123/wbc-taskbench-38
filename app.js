'use strict';

const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt = value => Number.isFinite(value) ? value.toFixed(2) : 'N/A';
const state = {data:null, category:'all', search:'', status:'all', task:null, scenario:0, videos:[], playing:false, raf:null, closing:false, opener:null, playGeneration:0};
const categoryNames = {E:'Emotional Expression',S:'Social Interaction',M:'Motor Skills',R:'Prescribed Actions'};
const categoryDescriptions = {E:'Express emotion through whole-body motion.',S:'Gestures for interaction with people.',M:'Locomotion, jumping, turning and scene interaction.',R:'Traffic signals, aircraft deck signals and fixed game motions.'};
const rubrics = {E:['LLM · semantics 60','Rule · MPJPE 25','Rule · physical 15'],S:['LLM · semantics 40','Rule · MPJPE 45','Rule · physical 15'],M:['Rule · objectives 85','Rule · physical 15'],R:['Rule · pose 60','Rule · timing 20','STGCN++ · similarity 10','LLM · visual 10']};
const scenarioShortLabels = ['Nominal','Alternating joints ±0.015 rad','Reversed joint offsets','Root roll +2°','Root pitch +2°'];
const familySize = {E:6,S:8,M:10,R:14};
const dialog = $('#task-dialog');

function isScored(entry){return entry && entry.reference_available && Object.values(entry.models).every(m=>m.n_scored===5 && Number.isFinite(m.mean));}
function thumbnail(task, planner){
  const entry=task[planner], label=planner==='gpt'?'GPT':'CLAUDE';
  if(!entry.reference_available)return `<div class="thumb thumb-empty"><span class="thumb-label claude-label">${label}</span><strong>N/A</strong><span>No valid reference</span></div>`;
  return `<div class="thumb"><img src="${esc(entry.poster)}" alt="${esc(label+' execution of '+task.name_en)}" loading="lazy" decoding="async"><span class="thumb-label ${planner==='claude'?'claude-label':''}">${label}</span></div>`;
}
function renderCards(){
  const query=state.search.toLocaleLowerCase().trim();
  const tasks=state.data.tasks.filter(t=>(state.category==='all'||t.category===state.category)&&(!query||[t.id,t.name_en,t.name_zh,t.prompt_en,t.prompt_zh,t.subgroup].join(' ').toLocaleLowerCase().includes(query))&&(state.status==='all'||(state.status==='paired'?isScored(t.claude):!t.claude.reference_available)));
  $('#visible-count').textContent=`${tasks.length} / 38 tasks`;
  $('#no-results').hidden=tasks.length>0;
  $('#task-sections').innerHTML=Object.keys(categoryNames).map((cat,index)=>{
    const entries=tasks.filter(t=>t.category===cat);if(!entries.length)return '';
    const complete=state.data.tasks.filter(t=>t.category===cat&&isScored(t.claude)).length;
    return `<section class="category-section" id="family-${cat}" style="--cat:var(--${cat})" aria-labelledby="category-${cat}"><div class="category-heading"><div class="category-title"><span class="category-number">0${index+1}</span><div><h3 id="category-${cat}">${categoryNames[cat]}</h3><p>${categoryDescriptions[cat]}</p></div></div><span class="category-badge">${complete}/${familySize[cat]} Claude references</span></div><div class="rubric">${rubrics[cat].map(x=>`<span>${x}</span>`).join('')}</div><div class="task-grid">${entries.map(t=>`<article class="task-card"><button class="task-open" data-task="${t.id}" aria-label="Compare ${esc(t.id+' '+t.name_en)}"><div class="task-images">${thumbnail(t,'gpt')}${thumbnail(t,'claude')}<span class="play-circle" aria-hidden="true">▶</span></div><div class="card-body"><div class="card-meta"><span class="task-id">${t.id}</span>${t.subgroup?`<span>${esc(t.subgroup)}</span>`:''}<span class="duration">${t.duration_s} s</span></div><h4>${esc(t.name_en)}</h4><p class="card-zh" lang="zh">${esc(t.name_zh)}</p><div class="card-footer"><span class="${t.claude.reference_available?'available':'failed'}">${t.claude.reference_available?'● Both planners scored':'○ Claude generation failed'}</span><span class="card-arrow" aria-hidden="true">↗</span></div></div></button></article>`).join('')}</div></section>`;
  }).join('');
  $$('.task-open').forEach(button=>button.addEventListener('click',()=>openTask(button.dataset.task,0,button)));
}

function renderResults(){
  const rows=state.data.summary.matched_overall;
  $('#results-chart').innerHTML=rows.map(row=>`<div class="bar-group"><div class="bar-name">${esc(row.model)}<span>23 shared tasks</span></div><div class="bar-track"><span class="bar-planner">GPT</span><div class="bar-background"><div class="bar gpt" style="width:${row.gpt_mean}%"></div></div><span class="bar-value">${fmt(row.gpt_mean)}</span></div><div class="bar-track"><span class="bar-planner">Claude</span><div class="bar-background"><div class="bar claude" style="width:${row.claude_mean}%"></div></div><span class="bar-value">${fmt(row.claude_mean)}</span></div></div>`).join('');
  $('#coverage').innerHTML=Object.keys(categoryNames).map(cat=>{const n=state.data.tasks.filter(t=>t.category===cat&&isScored(t.claude)).length;return `<div><strong>${n}/${familySize[cat]}</strong>${categoryNames[cat]}<small>Claude tasks with an executable reference</small></div>`;}).join('');
}

function pauseAll(){state.playGeneration++;state.playing=false;$('#play-both').disabled=!state.videos.length;state.videos.forEach(v=>v.pause());cancelAnimationFrame(state.raf);$('#play-both').textContent=state.videos.length===2?'▶ Play together':'▶ Play GPT';}
function updateClock(){const t=Math.min(state.videos[0]?.currentTime||0,Number(state.task.duration_s));$('#timeline').value=t;$('#time-label').textContent=`${t.toFixed(2)} / ${Number(state.task.duration_s).toFixed(2)} s`;}
function tick(){
  if(!state.playing)return;
  const master=state.videos[0];
  if(master){for(const v of state.videos.slice(1)){if(v.readyState>=2&&!v.ended&&Math.abs(v.currentTime-master.currentTime)>.12)v.currentTime=master.currentTime;}updateClock();if(master.ended){pauseAll();return;}}
  state.raf=requestAnimationFrame(tick);
}
async function playAll(){
  if(state.playing){pauseAll();return;}
  if(!state.videos.length)return;
  const videos=state.videos.slice(), generation=++state.playGeneration;
  const time=videos[0].ended?0:videos[0].currentTime;
  videos.forEach(v=>{if(v.readyState>=1)v.currentTime=time;v.playbackRate=Number($('#playback-rate').value);});
  $('#play-both').disabled=true;
  const outcomes=await Promise.allSettled(videos.map(v=>v.play()));
  if(generation!==state.playGeneration)return;
  $('#play-both').disabled=false;
  if(outcomes.some(x=>x.status==='rejected')){pauseAll();$('.video-note').textContent='Playback could not start. Use the individual video controls or try again after loading.';return;}
  state.playing=true;$('#play-both').textContent='Ⅱ Pause';tick();
}
function selectedEpisode(entry,model){return entry.models[model]?.episodes.find(e=>e.scenario===state.scenario);}
function updateScores(){
  const t=state.task;
  $('#score-body').innerHTML=state.data.models.map(model=>{
    const g=t.gpt.models[model],c=t.claude.models[model],eg=selectedEpisode(t.gpt,model),ec=selectedEpisode(t.claude,model);
    const mean=m=>Number.isFinite(m?.mean)?`${fmt(m.mean)} <span style="color:var(--muted)">± ${fmt(m.sd)}</span>`:'N/A';
    const ep=e=>e?`<span class="${e.hard_failure?'episode-failed':''}">${fmt(e.score)}${e.hard_failure?' · early stop':''}</span>`:'N/A';
    return `<tr><td>${esc(model)}</td><td>${mean(g)}</td><td>${mean(c)}</td><td>${ep(eg)}</td><td>${ep(ec)}</td></tr>`;
  }).join('');
}
function disposeVideos(){pauseAll();state.videos.forEach(v=>{v.removeAttribute('src');v.load();});state.videos=[];}
function renderPlayers(){
  disposeVideos();const task=state.task;$('#scenario').title=state.data.scenarios[state.scenario].label;
  $('#players').innerHTML=['gpt','claude'].map(planner=>{
    const entry=task[planner],clip=entry.videos.find(v=>v.scenario===state.scenario);
    const label=planner==='gpt'?'GPT-6-astra':'Claude Opus 5.5';
    const role=planner==='gpt'?'Historical baseline':'New evaluation';
    const failures=state.data.models.filter(m=>selectedEpisode(entry,m)?.hard_failure);
    return `<div class="player"><div class="player-header"><b><i class="dot ${planner}"></i>${label}</b><span>${role}</span></div>${clip?`<video id="video-${planner}" src="${esc(clip.url)}" poster="${esc(entry.poster)}" controls playsinline muted preload="metadata" aria-label="${label}, ${esc(task.name_en)}, initial condition ${state.scenario}"></video>`:`<div class="failed-player"><h3>${entry.reference_available?'Replay unavailable':'Generation failed'}</h3><p>${entry.reference_available?'The execution record is retained, but this replay is unavailable.':'No reference passed validation within the generation budget. Controller execution was not attempted; scores are N/A.'}</p></div>`}<div class="player-status ${failures.length?'failure':''}">${failures.length?`Early termination: ${failures.map(esc).join(', ')}`:clip?'Condition '+state.scenario+' · all four controllers':'No physical rollout for this planner'}</div></div>`;
  }).join('');
  state.videos=$$('video', $('#players'));
  state.videos.forEach(v=>{v.muted=true;v.playbackRate=Number($('#playback-rate').value);v.addEventListener('timeupdate',()=>{if(v===state.videos[0])updateClock();});v.addEventListener('ended',()=>{if(v===state.videos[0])pauseAll();});v.addEventListener('error',()=>{if(!state.videos.includes(v))return;const status=v.parentElement.querySelector('.player-status');status.textContent='Video unavailable or failed to load. Please try again.';status.classList.add('failure');pauseAll();});v.addEventListener('pause',()=>{if(state.videos.includes(v)&&state.playing&&!v.ended)pauseAll();});});
  $('#play-both').textContent=state.videos.length===2?'▶ Play together':'▶ Play GPT';$('#play-both').disabled=!state.videos.length;
  $('#timeline').max=task.duration_s;$('#timeline').value=0;$('#time-label').textContent=`0.00 / ${Number(task.duration_s).toFixed(2)} s`;
  $('.video-note').textContent='All four WBCs · rear and side views · real-time replay from saved simulation states';updateScores();
}
function setTaskHash(){history.replaceState(null,'',`#task=${state.task.id}&condition=${state.scenario}`);}
function openTask(id,scenario=0,opener=null,fromHash=false){
  const task=state.data.tasks.find(t=>t.id===id);if(!task)return;
  state.opener=opener||state.opener;state.task=task;const requestedScenario=Number(scenario);state.scenario=Number.isInteger(requestedScenario)&&requestedScenario>=0&&requestedScenario<=4?requestedScenario:0;
  $('#dialog-title').textContent=task.name_en;$('#dialog-zh').textContent=task.name_zh;$('#dialog-eyebrow').textContent=`${task.id} / ${categoryNames[task.category]} / ${task.duration_s} SECONDS`;
  $('#dialog-prompt').textContent=task.prompt_en||task.prompt_zh;$('#scenario').value=state.scenario;$('#copy-link').textContent='Copy task link ↗';renderPlayers();
  if(!dialog.open)dialog.showModal();document.body.classList.add('modal-open');if(!fromHash)setTaskHash();
}
function closeTask(){if(!dialog.open)return;dialog.close();}
dialog.addEventListener('close',()=>{disposeVideos();document.body.classList.remove('modal-open');if(location.hash.startsWith('#task='))history.replaceState(null,'','#explore');state.opener?.focus({preventScroll:true});});
$('.close-button').addEventListener('click',closeTask);
dialog.addEventListener('click',event=>{if(event.target===dialog){const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)closeTask();}});
$('#scenario').addEventListener('change',()=>{state.scenario=Number($('#scenario').value);renderPlayers();setTaskHash();});
$('#play-both').addEventListener('click',playAll);
$('#restart').addEventListener('click',()=>{pauseAll();state.videos.forEach(v=>{if(v.readyState>=1)v.currentTime=0;});updateClock();});
$('#playback-rate').addEventListener('change',()=>state.videos.forEach(v=>v.playbackRate=Number($('#playback-rate').value)));
$('#timeline').addEventListener('input',()=>{const t=Number($('#timeline').value);state.videos.forEach(v=>{if(v.readyState>=1)v.currentTime=Math.min(t,v.duration||t);});updateClock();});
$('#copy-link').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(location.href);$('#copy-link').textContent='Link copied ✓';}catch{$('#copy-link').textContent='Copy the URL from the address bar';}});
$$('[data-category]').forEach(button=>button.addEventListener('click',()=>{state.category=button.dataset.category;$$('[data-category]').forEach(b=>{b.classList.toggle('active',b===button);b.setAttribute('aria-pressed',String(b===button));});renderCards();}));
$('#search').addEventListener('input',()=>{state.search=$('#search').value;renderCards();});
$('#status-filter').addEventListener('change',()=>{state.status=$('#status-filter').value;renderCards();});
function readHash(){if(!state.data||!location.hash.startsWith('#task='))return;const params=new URLSearchParams(location.hash.slice(1));openTask(params.get('task'),params.get('condition'),null,true);}
window.addEventListener('hashchange',readHash);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseAll();});
fetch('data/benchmark.json').then(response=>{if(!response.ok)throw new Error('Data request failed');return response.json();}).then(data=>{state.data=data;$('#scenario').innerHTML=data.scenarios.map(s=>`<option value="${s.id}">${s.id} · ${esc(scenarioShortLabels[s.id])}</option>`).join('');renderCards();renderResults();readHash();}).catch(error=>{$('#task-sections').textContent='The task data could not be loaded. Please refresh the page or use the downloadable score table.';$('#visible-count').textContent='Data unavailable';console.error(error);});
