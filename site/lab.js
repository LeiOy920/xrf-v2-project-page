'use strict';
const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s));
const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
const n2=n=>String(n).padStart(2,'0');
const fmt=t=>Number(t.toFixed(2))+' s';
const clock=t=>n2(Math.floor(t/60))+':'+n2(Math.floor(t%60));
const number=n=>n.toLocaleString('en-US');
const percent=(n,d)=>100*n/d;
const text=(s,v)=>$(s).textContent=v;
const options=items=>items.map(v=>'<option>'+v+'</option>').join('');
const title=(el,s)=>{el.title=s;el.setAttribute('aria-label',s)};
function saveCSV(name,rows){
  const contents=rows.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n');
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([contents],{type:'text/csv;charset=utf-8'}));
  a.download=name+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
}
const names=XRF_INDEX.labels,rooms=['','Bedroom','Study room','Dining room'];
const roomImages=rooms.map(room=>'assets/images/fig-02-'+room.split(' ')[0].toLowerCase()+'.png');
const signals={...XRF_TRACES,...XRF_TRAIN};
const colors={'Wi-Fi CSI':'var(--mint)','Right wrist':'#b73e1e','Right pocket':'#006f69','Glasses':'#7444a2','Left wrist':'#8c5b00','Left pocket':'#2b66a8','Earbuds':'#aa3260'};
const allDevices=Object.keys(colors);
const records=XRF_INDEX.rows.map(([id,split,rows])=>{
  const [p,r]=id.split('_').map(Number);
  const actions=rows.map(([i,end],k)=>({name:names[i],start:k?rows[k-1][1]/50:0,end:end/50}));
  return {id,split,room:rooms[r],art:roomImages[r],person:p,actions,duration:actions.at(-1).end,channels:signals[id]};
});
const byId=new Map(records.map(r=>[r.id,r]));
const decode=(r,name)=>Uint8Array.from(atob(r.channels[name]),c=>c.charCodeAt(0));
const padID=r=>'P'+n2(r.person)+' · '+r.room;
function slice(r,k,name){
  const a=r.actions[k];
  return decode(r,name).slice(Math.ceil(a.start*10),Math.ceil(a.end*10));
}
function pathData(arr,w,h){
  let d='';
  for(let j=0;j<arr.length;j++)d+=(j?'L':'M')+((j+.5)/arr.length*w).toFixed(1)+' '+(h-2-(h-5)*arr[j]/255).toFixed(1);
  return d;
}
function wave(arr,color,fill=true){
  const d=pathData(arr,1000,72);
  return (fill?'<path d="'+d+'L1000 72H0Z" stroke="none" fill="'+color+'" opacity=".10"/>':'')+
    '<path d="'+d+'" stroke="'+color+'" fill="none" stroke-width="1.35" vector-effect="non-scaling-stroke"/>';
}
function traceRow(arr,name){
  return '<div class="row" style="--c:'+colors[name]+'"><span>'+name+'</span><svg aria-hidden="true" viewBox="0 0 1000 72" preserveAspectRatio="none">'+wave(arr,colors[name])+'</svg></div>';
}
const preferred=new Set(allDevices.slice(0,4));
let rec=byId.get('15_3_13')||records[0],k=0,t=0,selected=[],matches=records.slice(),page=0;
let isLoop=false,isZoom=false,from=0,to=1,frame=0,stamp=0,pin=null,sub=0;
const pageSize=6,filters=['#search-id','#room','#category','#person','#split'];
const read=s=>$(s).value;
$('#category').innerHTML+=options([...names].sort());
for(let i=0;i<16;i++)$('#person').add(new Option('Participant '+n2(i),String(i)));
function resetFilters(){
  filters.forEach(s=>$(s).value='');$('#sort').value='id';matches=records.slice();
}
function hit(a){
  const q=read('#search-id').trim().toLowerCase();
  return (!read('#category')||a.name===read('#category'))&&(!q||a.name.toLowerCase().includes(q));
}
function matchAction(r){
  const q=read('#search-id').trim().toLowerCase();
  const i=r.actions.findIndex(a=>hit(a)||(r.id.includes(q)&&(!read('#category')||a.name===read('#category'))));
  return i;
}
function filter(){
  matches=records.filter(r=>(!read('#person')||String(r.person)===read('#person'))&&(!read('#room')||r.room===read('#room'))&&(!read('#split')||read('#split')===r.split)&&matchAction(r)>=0);
  const compare={short:(a,b)=>a.duration-b.duration,long:(a,b)=>b.duration-a.duration,many:(a,b)=>b.actions.length-a.actions.length}[read('#sort')];
  if(compare)matches.sort(compare);
  page=0;
  if(matches.length)load(matches[0],matchAction(matches[0]));
  else {pausePlayback();renderList()}
}
filters.forEach(s=>$(s).addEventListener(s==='#search-id'?'input':'change',filter));
$('#sort').onchange=filter;
$('#clear').onclick=$('#clear-empty').onclick=()=>{resetFilters();load(byId.get('15_3_13')||records[0],4,31)};
$('#earlier').onclick=()=>{page--;renderList()};
$('#later').onclick=()=>{page++;renderList()};
$('#shuffle').onclick=()=>{
  const pool=matches.filter(r=>r!==rec);
  const item=pool[Math.floor(Math.random()*pool.length)]||rec;
  load(item,matchAction(item));
};
function renderList(){
  const q=read('#search-id').trim().toLowerCase(),cat=read('#category');
  const specific=cat||q&&names.some(name=>name.toLowerCase().includes(q));
  let nIntervals=0,frames=0;
  for(const r of matches){
    const byID=r.id.includes(q);
    for(const a of r.actions){
      if((!cat||cat===a.name)&&(byID||a.name.toLowerCase().includes(q))){
        nIntervals++;frames+=Math.round((a.end-a.start)*50);
      }
    }
  }
  const seconds=frames/50;
  text('#n-records',number(matches.length));text('#n-actions',number(nIntervals));
  text('#unit-time',specific?'action time':'total time');
  text('#unit-actions',specific?'matches':'intervals');
  text('#n-time',seconds>=3600?Math.floor(seconds/3600)+'h '+n2(Math.floor(seconds/60)%60)+'m':(seconds%1?fmt(seconds):clock(seconds)));
  title($('#n-time'),fmt(seconds));
  const none=!matches.length;
  $('#monitor').hidden=$('#details').hidden=$('#scope-note').hidden=none;
  $('#empty').hidden=!none;$('#shuffle').disabled=matches.length<=1;
  text('#matches',matches.length+(matches.length===1?' match':' matches'));
  const count=Math.ceil(matches.length/pageSize);
  page=Math.max(0,Math.min(count-1,page));
  $('#earlier').disabled=!page;$('#later').disabled=page+1>=count;
  text('#page-count',count?(page+1)+' / '+count:'0 / 0');
  const list=matches.slice(page*pageSize,page*pageSize+pageSize);
  $('#library-list').innerHTML=list.map(r=>'<button data-id="'+r.id+'" aria-pressed="'+(r===rec)+'"><div><strong>'+r.room+'</strong><small>'+clock(r.duration)+'</small></div><div><span>'+r.id+' · '+r.split+'</span><span>'+r.actions.length+' actions</span></div></button>').join('')||'<p class="footnote">No results</p>';
  revealActive();
  all('#library-list button').forEach((b,i)=>b.onclick=()=>load(list[i],matchAction(list[i])));
}
function revealActive(){
  const rail=$('#library-list'),b=rail.querySelector('[aria-pressed=true]');
  if(rail.scrollWidth>rail.clientWidth)rail.scrollLeft=b?b.getBoundingClientRect().left-rail.getBoundingClientRect().left+rail.scrollLeft-7:0;
}
window.addEventListener('resize',revealActive);
function load(r,index=0,when){
  if(!r)return;
  pausePlayback();rec=r;k=Math.max(0,Math.min(index,r.actions.length-1));
  t=when??r.actions[k].start;
  if(!matches.includes(r))resetFilters();
  page=Math.floor(matches.indexOf(r)/pageSize);renderList();
  $('#scene').src=rec.art;
  text('#location',padID(rec)+' · '+rec.split+' / '+rec.id);
  selected=allDevices.filter(name=>rec.channels[name]&&preferred.has(name));
  if(!selected.length)selected=[Object.keys(rec.channels)[0]];
  const missing=['Wi-Fi CSI','Earbuds'].filter(n=>!rec.channels[n]);
  const note=rec.split==='train'?'Training view · Five body IMUs only.':missing.length?missing.join(' and ')+' omitted after the timing check.':'Select any outlined channel to add it.';
  text('#scope-note','Drag to seek. Each curve shows 100 ms fluctuations on its own scale. '+note);
  isZoom=false;isLoop=false;setTools();channelList();plot();log();setAction(k);seek(t);
  if(sub===2)ask();
}
function channelList(){
  $('#channels').innerHTML=allDevices.map(name=>{
    const exists=!!rec.channels[name];
    return '<button style="--c:'+colors[name]+'" aria-pressed="'+selected.includes(name)+'" '+(exists?'':'disabled title="Unavailable in this recording"')+'>'+name+'</button>';
  }).join('');
  all('#channels button').forEach((el,i)=>{
    if(selected.length===1&&selected[0]===allDevices[i])el.setAttribute('aria-disabled','true');
    el.onclick=()=>{
      if(el.getAttribute('aria-disabled'))return;
      const name=allDevices[i];
      if(selected.includes(name))preferred.delete(name);else preferred.add(name);
      // A previous recording may have had none of the currently preferred channels.
      if(selected.length===1&&name!==selected[0])preferred.add(selected[0]);
      selected=allDevices.filter(n=>rec.channels[n]&&preferred.has(n));
      channelList();plot();seek(t);
      all('#channels button')[i].focus({preventScroll:true});
    };
  });
}
function plot(){
  const a=rec.actions[k];
  from=isZoom?a.start:0;to=isZoom?a.end:rec.duration;
  const scrub=$('#scrub');scrub.min=from;scrub.max=to;
  $('#signals').innerHTML=selected.map(name=>traceRow(isZoom?slice(rec,k,name):decode(rec,name),name)).join('');
  $('#signals').style.setProperty('--n',selected.length);
  $('#scale').innerHTML=Array.from({length:5},(_,i)=>'<span>'+fmt(from+(to-from)*i/4)+'</span>').join('');
  $('#blocks').innerHTML=rec.actions.map((x,j)=>'<button aria-label="'+x.name+' at '+fmt(x.start)+'" title="'+x.name+' · '+fmt(x.start)+'" aria-pressed="'+(k===j)+'" style="flex:'+((x.end-x.start).toFixed(2))+'">'+n2(j+1)+'</button>').join('');
  all('#blocks button').forEach((el,i)=>el.onclick=()=>jump(i));
  highlight();
}
function highlight(){
  const a=rec.actions[k];
  $('#window').style.left=percent(a.start-from,to-from)+'%';
  $('#window').style.width=percent(a.end-a.start,to-from)+'%';
}
function setAction(i){
  k=i;const a=rec.actions[i];
  text('#label',a.name);
  const fields=['Interval '+n2(k+1)+' / '+n2(rec.actions.length),fmt(a.start)+' – '+fmt(a.end),fmt(a.end-a.start)+' long'];
  $('#interval-info').innerHTML=fields.map(value=>'<span>'+value+'</span>').join(' ');
  all('#blocks button').forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
  all('#event-list .event').forEach((b,j)=>b.classList.toggle('current',i===j));
  if(isZoom)plot();else highlight();
  if(sub===1)comparison();
  if(sub===2&&$('#ask-name'))answer();
}
function seek(v){
  t=Math.min(to,Math.max(from,v));
  const i=isZoom?k:rec.actions.findIndex(a=>t<a.end);
  const action=i<0?rec.actions.length-1:i;
  if(k!==action)setAction(action);
  $('#scrub').value=t;$('#scrub').setAttribute('aria-valuetext',fmt(t)+' · '+rec.actions[k].name);
  $('#cursor-line').style.left=percent(t-from,to-from)+'%';
  $('#counter').innerHTML=clock(t)+'<small> / '+clock(rec.duration)+'</small>';
}
function jump(i){
  const target=(i+rec.actions.length)%rec.actions.length;
  setAction(target);seek(rec.actions[target].start);
}
function pausePlayback(){
  cancelAnimationFrame(frame);frame=0;$('#start').innerHTML=icon('play');title($('#start'),'Play');
}
function advance(now){
  if(!frame)return;
  const a=rec.actions[k],end=isLoop||isZoom?a.end:rec.duration;
  const next=t+Math.min(now-stamp,180)*Number(read('#rate'))/1000;stamp=now;
  if(next>=end){
    if(isLoop)seek(a.start+(next-end)%(a.end-a.start));
    else {seek(end);pausePlayback();return}
  }else seek(next);
  frame=requestAnimationFrame(advance);
}
$('#start').onclick=()=>{
  if(frame)return pausePlayback();
  if(t>=to)seek(isLoop?rec.actions[k].start:from);
  $('#start').innerHTML=icon('pause');title($('#start'),'Pause');
  stamp=performance.now();frame=requestAnimationFrame(advance);
};
$('#previous').onclick=()=>jump(k-1);$('#following').onclick=()=>jump(k+1);
$('#scrub').oninput=e=>seek(Number(e.target.value));
function setTools(){
  $('#repeat').setAttribute('aria-pressed',isLoop);
  $('#zoom').setAttribute('aria-pressed',isZoom);
  title($('#zoom'),isZoom?'Show full recording':'Focus on this action');
}
$('#repeat').onclick=()=>{isLoop=!isLoop;setTools()};
$('#zoom').onclick=()=>{isZoom=!isZoom;setTools();plot();seek(t)};
document.addEventListener('visibilitychange',()=>{if(document.hidden)pausePlayback()});
$('#save').onclick=()=>{
  const cols=selected.map(n=>decode(rec,n));
  const rows=[['time_s','reference',...selected.map(n=>n+' (relative)')]];
  for(let i=Math.ceil(from*10);i<Math.ceil(to*10);i++){
    rows.push([(i/10).toFixed(1),rec.actions.find(a=>i/10<a.end).name,...cols.map(c=>(c[i]/255).toFixed(5))]);
  }
  saveCSV(rec.id+'-traces'+(isZoom?'-'+n2(k+1):''),rows);
};
$('#export-log').onclick=()=>saveCSV(rec.id+'-intervals',[['recording','split','reference','start_s','end_s'],...rec.actions.map(a=>[rec.id,rec.split,a.name,a.start,a.end])]);
function log(){
  $('#predict-now').hidden=rec.split!=='test';$('#predict-now').onclick=()=>window.classifyInterval(rec,k);
  $('#event-list').innerHTML=rec.actions.map((a,i)=>'<div class="event"><button class="event-info" title="Play from this action"><span>'+n2(i+1)+'</span><b>'+a.name+'</b><span>'+fmt(a.start)+' – '+fmt(a.end)+'</span></button><button class="mini-pin" title="Pin '+a.name+'" aria-label="Pin '+a.name+'">'+icon('pin')+'</button></div>').join('');
  all('.event-info').forEach((b,i)=>b.onclick=()=>{jump(i);if(!frame)$('#start').click();$('#monitor').scrollIntoView({block:'center'})});
  all('.mini-pin').forEach((b,i)=>b.onclick=()=>pinInterval(i));
}
let compChannel='Right wrist';
function pinInterval(i){
  pausePlayback();pin={r:rec,i};text('#pinned-dot',' •');
  if(k===i)jump(k+1);
  switchSub(1);$('#details').scrollIntoView({block:'nearest'});
}
$('#pin-button').onclick=()=>pinInterval(k);
function switchSub(which){
  sub=which;
  all('.subnav button').forEach((b,i)=>b.setAttribute('aria-pressed',sub===i));
  all('.subview').forEach((s,i)=>s.hidden=sub!==i);
  if(sub===1)comparison();
  if(sub===2)ask();
}
all('.subnav button').forEach((b,i)=>b.onclick=()=>switchSub(i));
function comparison(){
  if(!pin){
    $('#compare').innerHTML='<h2>Compare two actions</h2><p>Pin the current interval, then pick any other interval or recording. Start with the next action in this sequence.</p><button id="pin-first" class="button colored">Pin '+rec.actions[k].name+'</button>';
    $('#pin-first').onclick=()=>pinInterval(k);return;
  }
  const shared=allDevices.filter(n=>rec.channels[n]&&pin.r.channels[n]);
  if(!shared.includes(compChannel))compChannel=shared[0];
  const source=[pin,{r:rec,i:k}];
  const names=source.map(({r,i},j)=>'<div><span class="tag">'+(j?'B · Current':'A · Pinned')+'</span><h3>'+r.actions[i].name+'</h3><p>'+r.id+' · '+fmt(r.actions[i].start)+' – '+fmt(r.actions[i].end)+'</p></div>').join('');
  $('#compare').innerHTML='<div class="split-head"><select id="comp-channel" aria-label="Comparison channel">'+options(shared)+'</select><button class="subtle" id="unpin">Clear pin ×</button></div><div class="comp-items">'+names+'</div><svg class="overlay-plot" viewBox="0 0 1000 72" preserveAspectRatio="none" role="img" aria-label="Relative variation over aligned intervals">'+source.map(({r,i},j)=>wave(slice(r,i,compChannel),j?'#d54a26':'var(--mint)')).join('')+'</svg><div class="ends"><span>Start · 0%</span><span>End · 100%</span></div><p>Both traces span the full width. Compare shapes over relative time. Each recording has its own scale, so heights do not measure absolute movement.</p>';
  $('#comp-channel').value=compChannel;
  $('#comp-channel').onchange=e=>{compChannel=e.target.value;comparison()};
  $('#unpin').onclick=()=>{pin=null;text('#pinned-dot','');comparison()};
}
function ask(){
  const opts=[...new Set(rec.actions.map(a=>a.name))].sort();
  $('#ask').innerHTML='<h2>Ask the timeline</h2><div class="qa"><select id="ask-type" aria-label="Question type"><option value="count">How many times?</option><option value="duration">How much time?</option><option value="next">What followed?</option><option value="before">What came before?</option></select><select id="ask-name" aria-label="Target action">'+options(opts)+'</select></div><div id="reply"></div><p>These answers come from the prompt intervals. Choose a time to inspect the evidence. No language model is called.</p>';
  $('#ask-name').value=rec.actions[k].name;
  $('#ask-type').onchange=$('#ask-name').onchange=answer;answer();
}
function answer(){
  if(!$('#ask-name'))return;
  const name=read('#ask-name'),type=read('#ask-type');
  const ids=rec.actions.flatMap((a,i)=>a.name===name?[i]:[]);
  const total=ids.reduce((s,i)=>s+rec.actions[i].end-rec.actions[i].start,0);
  const adjacent=type==='next'||type==='before';
  const heading=adjacent?(type==='next'?'After ':'Before ')+name:name+' · '+(type==='count'?ids.length+(ids.length===1?' occurrence':' occurrences'):fmt(total));
  $('#reply').innerHTML='<h3>'+heading+'</h3>'+ids.map(i=>{
    const step=type==='next'?1:type==='before'?-1:0;
    const neighbor=rec.actions[i+step];
    if(!neighbor)return '<span class="footnote">'+(step===1?'End':'Start')+' of recording</span>';
    return '<button data-index="'+(i+step)+'" class="button">'+(adjacent?neighbor.name+' · ':'')+fmt(neighbor.start)+' – '+fmt(neighbor.end)+' ↗</button>';
  }).join('');
  all('#reply button').forEach(b=>b.onclick=()=>{pausePlayback();jump(Number(b.dataset.index));$('#monitor').scrollIntoView({block:'center'})});
}
function show(id,scroll=true){
  if(!['explorer','coverage','sensors'].includes(id))id='explorer';
  pausePlayback();
  all('.view').forEach(s=>s.hidden=s.id!==id);
  all('nav a').forEach(a=>{if(a.hash==='#'+id)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
  if(location.hash!=='#'+id)history.replaceState(null,'','#'+id);
  if(id==='explorer')revealActive();
  if(scroll)window.scrollTo({top:0,behavior:'instant'});
}
all('nav a').forEach(a=>a.onclick=e=>{e.preventDefault();show(a.hash.slice(1))});
function inspect(r,i){
  resetFilters();switchSub(0);load(r,i);show('explorer');
  if(innerWidth<800)$('#monitor').scrollIntoView({block:'start'});
}
window.addEventListener('hashchange',()=>show(location.hash.slice(1)));
document.addEventListener('keydown',e=>{
  if($('#explorer').hidden||$('#monitor').hidden||e.altKey||e.metaKey||e.ctrlKey||/^(INPUT|SELECT|BUTTON|A)$/.test(e.target.tagName))return;
  if(e.code==='Space'){e.preventDefault();$('#start').click()}
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();jump(k+(e.key==='ArrowRight'?1:-1))}
});
const params=new URLSearchParams(location.search),target=byId.get(params.get('id'));
if(target){
  const sensor=params.get('sensor');
  const isolate=allDevices.includes(sensor)&&Object.hasOwn(target.channels,sensor);
  if(isolate){preferred.clear();preferred.add(sensor)}
  load(target,Number.parseInt(params.get('action'),10)||0);
  if(isolate)$('#zoom').click();
  const at=Number(params.get('at')),a=rec.actions[k];
  if(params.has('at')&&Number.isFinite(at)&&at>=a.start&&at<=a.end)seek(at);
}
else load(rec,4,31);
show(location.hash.slice(1),false);
