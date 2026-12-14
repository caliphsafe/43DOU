"use strict";
/* The DOM provides accessible controls and project information. All exhibits,
   selection hit-testing and camera travel belong to the WebGL scene. */
(() => {
const {groups,exhibits}=window.SHOWROOM_DATA;
const $=id=>document.getElementById(id);
const byId=new Map(exhibits.map(p=>[p.id,p]));
const groupName=id=>groups.find(g=>g.id===id)?.title||id;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let filter='all',list=[...exhibits],index=0,paused=reduced.matches,viewerProject=null,restoreFocus=null;
const indexDialog=$('projectIndex'),viewer=$('siteViewer');
const state=()=>({list,index,filter,paused,blocked:indexDialog.open||viewer.open});
const dispatch=type=>window.dispatchEvent(new CustomEvent(type,{detail:state()}));
function updateHash(){const params=new URLSearchParams({category:filter,project:list[index].id});history.replaceState(null,'','#'+params)}
function select(next,{url=true,world=true}={}){
 index=Math.max(0,Math.min(list.length-1,Math.round(next)));const p=list[index];
 $('activeTitle').textContent=p.title;$('activeCategory').textContent=groupName(p.group);
 $('activeBrief').textContent=p.deliverables.slice(0,3).join(' / ');
 $('projectCount').textContent=`${String(index+1).padStart(2,'0')} / ${String(list.length).padStart(2,'0')}`;
 $('sceneCount').textContent=$('projectCount').textContent;
 $('previousProject').disabled=index===0;$('nextProject').disabled=index===list.length-1;
 $('fallbackLogo').src=p.logo;$('fallbackLogo').alt=p.title+' logo';$('fallbackProject').style.background=p.surface;
 $('fallbackProject').setAttribute('aria-label','Explore '+p.title);
 $('worldCanvas').dataset.focused=p.id;
 $('projectStops').querySelectorAll('button').forEach((b,i)=>{b.classList.toggle('is-current',i===index);b.setAttribute('aria-pressed',String(i===index))});
 if(url)updateHash();if(world)dispatch('exhibition:select');
}
function filterProjects(id,project){
 filter=groups.some(g=>g.id===id)?id:'all';list=exhibits.filter(p=>filter==='all'||p.group===filter);
 $('filters').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.category===filter)));
 $('collectionLabel').textContent=filter==='all'?'THE COLLECTION':groupName(filter).toUpperCase();
 $('projectStops').replaceChildren(...list.map((p,i)=>{const b=document.createElement('button');b.type='button';b.setAttribute('aria-label','Focus '+p.title);b.title=p.title;b.addEventListener('click',()=>select(i));return b}));
 index=Math.max(0,list.findIndex(p=>p.id===project));dispatch('exhibition:filter');select(index);
}
for(const g of [{id:'all',title:'All work'},...groups]){
 const b=document.createElement('button');b.type='button';b.dataset.category=g.id;b.setAttribute('aria-pressed',String(g.id==='all'));
 const name=document.createElement('span');name.textContent=g.title;const count=document.createElement('small');count.textContent=g.id==='all'?exhibits.length:exhibits.filter(p=>p.group===g.id).length;
 b.append(name,count);b.addEventListener('click',()=>{filterProjects(g.id);b.scrollIntoView({behavior:'smooth',block:'nearest',inline:'nearest'})});$('filters').append(b);
}
$('previousProject').addEventListener('click',()=>select(index-1));$('nextProject').addEventListener('click',()=>select(index+1));
$('resetGallery').addEventListener('click',e=>{e.preventDefault();filterProjects('all')});
$('exploreProject').addEventListener('click',e=>openViewer(list[index].id,e.currentTarget));
$('fallbackProject').addEventListener('click',e=>openViewer(list[index].id,e.currentTarget));
function setMotion(value){paused=value;$('motionToggle').setAttribute('aria-pressed',String(paused));$('motionToggle').textContent=paused?'Resume motion':'Pause motion';dispatch('exhibition:motion')}
$('motionToggle').addEventListener('click',()=>setMotion(!paused));reduced.addEventListener('change',e=>setMotion(e.matches));
window.addEventListener('exhibition:focus',e=>select(e.detail.index,{world:false}));
window.addEventListener('exhibition:open',e=>openViewer(e.detail.id,$('worldCanvas')));
window.addEventListener('exhibition:ready',()=>{$('sceneLoading').hidden=true;$('fallbackProject').hidden=true;$('fallbackMessage').hidden=true;$('world').classList.add('is-ready')});
window.addEventListener('exhibition:unavailable',()=>{$('sceneLoading').hidden=true;$('world').classList.remove('is-ready');$('fallbackProject').hidden=false;$('fallbackMessage').hidden=false;$('worldCanvas').tabIndex=-1});
window.addEventListener('keydown',e=>{
 if(indexDialog.open||viewer.open||e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.target.closest('input,select,textarea,#filters'))return;
 if(['ArrowRight','ArrowDown','ArrowLeft','ArrowUp','Home','End'].includes(e.key)){
  e.preventDefault();select(e.key==='Home'?0:e.key==='End'?list.length-1:index+(['ArrowRight','ArrowDown'].includes(e.key)?1:-1));
 }
 if(e.key==='Enter'&&e.target===$('worldCanvas'))openViewer(list[index].id,$('worldCanvas'));
});
function renderIndex(query=''){
 const q=query.trim().toLowerCase(),results=$('indexResults');results.replaceChildren();let count=0;
 for(const g of groups){const matches=exhibits.filter(p=>p.group===g.id&&(p.title+' '+g.title+' '+p.deliverables.join(' ')).toLowerCase().includes(q));if(!matches.length)continue;
 count+=matches.length;const section=document.createElement('section');section.className='index-group';const h=document.createElement('h3');h.textContent=g.title;const grid=document.createElement('div');grid.className='index-group-grid';
 for(const p of matches){const b=document.createElement('button');b.className='index-entry';b.type='button';const img=new Image();img.src=p.logo;img.alt='';img.loading='lazy';img.style.background=p.surface;const label=document.createElement('span');label.textContent=p.title;b.append(img,label);b.addEventListener('click',()=>{indexDialog.close();filterProjects('all',p.id);$('exploreProject').focus()});grid.append(b)}
 section.append(h,grid);results.append(section)}
 $('indexCount').textContent=count+' projects';if(!count){const p=document.createElement('p');p.textContent='No projects match this search.';results.append(p)}
}
$('openIndex').addEventListener('click',()=>{renderIndex($('indexSearch').value);indexDialog.showModal();dispatch('exhibition:pause');$('indexSearch').focus()});
$('closeIndex').addEventListener('click',()=>indexDialog.close());$('indexSearch').addEventListener('input',e=>renderIndex(e.target.value));
indexDialog.addEventListener('close',()=>dispatch('exhibition:resume'));
function scaleBrowser(){const holder=document.querySelector('.desktop-screen');holder.style.setProperty('--frame-scale',String(holder.clientWidth/1440));holder.style.setProperty('--frame-height',String(holder.clientHeight/(holder.clientWidth/1440||1))+'px')}
function setDevice(mode){const mobile=mode==='mobile';$('viewerStage').classList.toggle('is-mobile',mobile);
 for(const [id,on] of [['desktopToggle',!mobile],['mobileToggle',mobile]]){$(id).classList.toggle('is-on',on);$(id).setAttribute('aria-pressed',String(on))}
 $('frameDesktop').removeAttribute('src');$('frameMobile').removeAttribute('src');if(viewerProject)(mobile?$('frameMobile'):$('frameDesktop')).src=viewerProject.url;requestAnimationFrame(scaleBrowser)
}
function openViewer(id,focus){const p=byId.get(id);if(!p)return;viewerProject=p;restoreFocus=focus||document.activeElement;
 $('viewerTitle').textContent=p.title;$('viewerCategory').textContent=groupName(p.group);$('viewerSummary').textContent=p.summary;
 $('viewerExternal').href=p.url;$('browserOpen').href=p.url;$('browserUrl').textContent=p.url.replace(/^https?:\/\//,'');
 $('viewerExternal').textContent=p.kind==='presentation'?'OPEN PRESENTATION ':'VISIT WEBSITE ';
 $('viewerCaseDetails').replaceChildren(...[['The brief',p.objective],['The approach',p.design],['The experience',p.experience],['Scope of work',p.deliverables.join(' · ')]].map(([title,body])=>{const a=document.createElement('article'),h=document.createElement('h4'),text=document.createElement('p');h.textContent=title;text.textContent=body;a.append(h,text);return a}));
 $('viewerStage').hidden=true;$('deviceControls').hidden=true;$('loadPreview').hidden=false;
 viewer.showModal();viewer.scrollTop=0;dispatch('exhibition:pause');$('closeViewer').focus();
}
$('loadPreview').addEventListener('click',()=>{$('viewerStage').hidden=false;$('deviceControls').hidden=false;$('loadPreview').hidden=true;setDevice(innerWidth<=720?'mobile':'desktop')});
$('closeViewer').addEventListener('click',()=>viewer.close());
$('desktopToggle').addEventListener('click',()=>setDevice('desktop'));$('mobileToggle').addEventListener('click',()=>setDevice('mobile'));
viewer.addEventListener('close',()=>{$('frameDesktop').removeAttribute('src');$('frameMobile').removeAttribute('src');viewerProject=null;dispatch('exhibition:resume');if(restoreFocus?.isConnected)restoreFocus.focus()});
for(const dialog of [indexDialog,viewer])dialog.addEventListener('click',e=>{const r=dialog.getBoundingClientRect();if(e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dialog.close()});
if('ResizeObserver' in window)new ResizeObserver(scaleBrowser).observe(document.querySelector('.desktop-screen'));
function readHash(){const params=new URLSearchParams(location.hash.slice(1));filterProjects(params.get('category'),params.get('project')||'overtherailco')}
window.addEventListener('hashchange',readHash);
window.SHOWROOM={state};readHash();setMotion(paused);
})();
