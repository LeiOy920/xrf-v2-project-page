(() => {
'use strict';
const $ = selector => document.querySelector(selector);
const all = selector => Array.from(document.querySelectorAll(selector));
const select = (buttons, i) => buttons.forEach((button, j) => button.setAttribute('aria-pressed', i === j));

function choices(selector, labels, render, initial = 0) {
  const group = $(selector);
  const buttons = labels.map((label, i) => {
    const button = document.createElement('button');
    button.textContent = label;
    button.onclick = () => choose(i);
    button.onkeydown = event => {
      const target = {ArrowLeft:i-1, ArrowRight:i+1, Home:0, End:labels.length-1}[event.key];
      if (target === undefined) return;
      event.preventDefault();
      if (buttons[target]) {
        buttons[target].focus();
        choose(target);
      }
    };
    return button;
  });
  function choose(i) {
    select(buttons, i);
    render(i);
  }
  group.replaceChildren(...buttons);
  choose(initial);
  return choose;
}

function player() {
  const video = $('#hero-video'), play = $('#hero-play'), mute = $('#hero-mute'), seek = $('#hero-seek');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  // Playback intent survives visibility changes, but a manual pause always wins.
  let visible = false, intended = !motion.matches, manual = false;
  const paths = {
    Play:'M6 3l14 9-14 9z', Pause:'M7 4v16M17 4v16',
    Replay:'M3 4v6h6M4 9a9 9 0 1 1 0 7',
    Mute:'M3 9h4l6-5v16l-6-5H3zM17 8q4 4 0 8M20 5q6 7 0 14',
    Unmute:'M3 9h4l6-5v16l-6-5H3zM17 9l5 6m-5 0 5-6'
  };
  function control(button, label) {
    button.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[label]+'"/></svg><span>'+label+'</span>';
    button.title = label;
    button.setAttribute('aria-label', label);
  }
  function sync() {
    control(play, video.ended ? 'Replay' : video.paused ? 'Play' : 'Pause');
    control(mute, video.muted ? 'Unmute' : 'Mute');
  }
  function reconcile() {
    if (visible && intended && !document.hidden) video.play().catch(sync);
    else video.pause();
  }
  function time(seconds) {
    return [Math.floor(seconds / 60), Math.floor(seconds % 60)].map(n => String(n).padStart(2,'0')).join(':');
  }
  function progress() {
    const duration = video.duration || 78;
    seek.max = duration;
    seek.value = video.currentTime;
    seek.setAttribute('aria-valuetext', time(video.currentTime));
    $('#hero-time').textContent = time(video.currentTime)+' / '+time(Math.round(duration));
  }
  video.controls = false;
  $('.film-controls').hidden = false;
  play.onclick = video.onclick = () => {
    manual = true;
    intended = video.paused;
    if (video.ended) video.currentTime = 0;
    reconcile();
  };
  mute.onclick = () => { video.muted = !video.muted; };
  seek.oninput = () => {
    video.currentTime = Number(seek.value);
    progress();
  };
  video.onplay = video.onpause = video.onvolumechange = video.onseeked = sync;
  video.ontimeupdate = video.onloadedmetadata = progress;
  video.onended = () => { intended = false; manual = true; sync(); };
  motion.addEventListener('change', () => {
    if (!manual) { intended = !motion.matches; reconcile(); }
  });
  document.addEventListener('visibilitychange', reconcile);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    reconcile();
  }, {rootMargin:'0px'}).observe(video);
  progress();
  sync();
}

function figures() {
  // Make even the narrow, print-sized diagrams legible on small displays.
  all('.paper-plate img').forEach(img => {
    const link = document.createElement('a');
    link.target = '_blank';
    link.rel = 'noopener';
    link.title = 'Open full-size figure';
    img.replaceWith(link);
    link.append(img);
    link.href = img.src;
  });
  const rooms = ['Bedroom','Study room','Dining room'];
  const titles = ['Bedroom','Study Room','Dining Room'];
  function scene(id, figure, i, label) {
    const img = $(id);
    const slug = rooms[i].split(' ')[0].toLowerCase();
    img.src = 'assets/images/fig-'+figure+'-'+slug+'.png';
    img.alt = rooms[i]+' '+label;
    img.parentElement.href = img.src;
  }
  const counts = paper['table-03'];
  const rows = rooms.concat('Total').map(name => counts.find(row => row.scene === name));
  $('#counts tbody').innerHTML = rows.map(row => '<tr><td>'+row.scene+'</td><td>'+row.train_sequences+
    '</td><td>'+row.test_sequences+'</td><td>'+row.total_sequences+'</td></tr>').join('');
  choices('#rooms', titles, i => {
    scene('#layout','02',i,'sensor layout');
    $('#room-caption').textContent = rooms[i]+' layout and sensor positions.';
    const actions = paper['table-02'].filter(row => row.scene === rooms[i]);
    $('#room-title').textContent = 'Table 2 · '+rooms[i]+' · '+actions.length+' actions';
    $('#actions').innerHTML = actions.map(row => '<li>'+row.action+'</li>').join('');
    all('#counts tbody tr').forEach((row,j) => {
      if (i === j) row.setAttribute('aria-current','true');
      else row.removeAttribute('aria-current');
    });
  });
  choices('#sequences',rooms,i => {
    scene('#sequence','04',i,'action sequence');
    $('#sequence-caption').textContent = rooms[i]+' action sequence.';
  });
  choices('#tracks',['All','IMU','Wi-Fi CSI'],i => {
    $('#detail').style.setProperty('--top',['0%','0%','66.5%'][i]);
    $('#detail').style.setProperty('--bottom',['0%','33.5%','0%'][i]);
  });
  choices('#scenes',rooms,i => {
    scene('#pred','11',i,'ground truth and predicted actions');
    $('#prediction-caption').textContent = rooms[i]+' example.';
  });
}

function benchmark() {
  const models = paper['table-04'];
  const keys = Object.keys(models[0]).filter(key => key.startsWith('mAP@0.'));
  const colors = ['#9c7330','#518984','#b05682','#7c64ae','#c54823','#4789b4','#1E4E8C'];
  const x = i => 40 + 48.5*i, y = v => 218 - 2*v;
  const threshold = $('#threshold'), plot = $('#plot');
  function draw() {
    const index = +threshold.value, key = keys[index], value = key.slice(4);
    threshold.setAttribute('aria-valuetext',value);
    $('#value').value = value;
    let chart = '';
    for (const n of [0,25,50,75,100]) {
      chart += '<path stroke="#d4dae2" stroke-width="1" d="M40 '+y(n)+'H477"/><text x="32" y="'+(y(n)+5)+'" text-anchor="end">'+n+'</text>';
    }
    keys.forEach((k,i) => {
      chart += '<text x="'+x(i)+'" y="243" text-anchor="middle">'+k.slice(4)+'</text>';
    });
    chart += '<path stroke="#5a6577" stroke-dasharray="4 5" d="M'+x(index)+' 9V222"/>';
    models.forEach((m,i) => {
      const points = keys.map((k,j) => x(j)+','+y(m[k])).join(' ');
      chart += '<polyline points="'+points+'" stroke="'+colors[i]+'" stroke-width="'+(i===6?3.7:2)+'"><title>'+m.model+'</title></polyline>'+
        '<circle r="4.8" fill="'+colors[i]+'" stroke="white" cx="'+x(index)+'" cy="'+y(m[key])+'"/>';
    });
    plot.innerHTML = chart;
    $('#score-title').textContent = 'Ranked by mAP at tIoU '+value;
    $('#metric').textContent = 'mAP@'+value;
    const order = [...models].sort((a,b) => b[key]-a[key]);
    $('#scores tbody').innerHTML = order.map((m,i) =>
      '<tr class="'+(i===0?'winner':'')+'"><td><i style="background:'+colors[models.indexOf(m)]+'"></i>'+m.model+
      '</td><td style="--percent:'+m[key]+'%">'+m[key]+'</td><td>'+m['mAP@avg']+'</td><td>'+m.params_M+'M</td></tr>'
    ).join('');
  }
  threshold.oninput = draw;
  plot.onclick = event => {
    const point = new DOMPoint(event.clientX,event.clientY).matrixTransform(plot.getScreenCTM().inverse());
    threshold.value = Math.round((point.x-x(0))/(x(1)-x(0)));
    draw();
  };
  draw();
}

function answers() {
  const sample = paper['appendix-e1'];
  const names = ['Walk','Sit down','Read a book','Pour water','Take medicine','Lie down','Use phone','Get up'];
  const strip = document.createElement('div'), key = document.createElement('ol');
  strip.className = 'strip';
  strip.setAttribute('aria-hidden','true');
  key.className = 'sequence-key';
  sample.actions.forEach(({start_s,end_s}, i) => {
    const block = document.createElement('span'), item = document.createElement('li');
    block.textContent = i+1;
    block.style.flex = end_s-start_s;
    item.innerHTML = '<b>'+start_s+'–'+end_s+' s</b> '+names[i];
    block.title = item.textContent;
    if (i === 2 || i === 5) block.className = item.className = 'lit';
    strip.append(block);
    key.append(item);
  });
  $('#timeline').append(strip,key);
  choices('#answers',Object.keys(sample.answers),i => {
    $('#answer').textContent = Object.values(sample.answers)[i];
  });
}

function mountDeviceFigure(sensors, toggle) {
  const { anchors, project } = window.XRF_WEARABLES;
  const canvas = $('#device-canvas');
  const overlay = $('#device-overlay');
  const bones = window.XRF_MOTION.frames[43];
  const angle = 10 * Math.PI / 180;
  const wearables = sensors.filter(s => anchors[s.id]);
  overlay.innerHTML = wearables.map(s => `
    <g data-toggle="${s.id}" tabindex="0" role="button" aria-label="Toggle ${s.label}">
      <path class="leader"/>
      <circle r="9" fill="transparent"/>
      <circle class="pin" r="5.5"/>
      <rect width="68" height="34" fill="transparent"/>
      <text>${s.short}</text>
    </g>`).join('');
  const pins = [...overlay.children];
  pins.forEach(pin => {
    pin.onclick = () => toggle(pin.dataset.toggle);
    pin.onkeydown = event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        if (!event.repeat) toggle(pin.dataset.toggle);
      }
    };
  });
  const wifi = $('.wifi-badge');
  wifi.onclick = () => toggle(wifi.dataset.toggle);

  // Project once in canvas pixels, then let the SVG viewBox scale the overlay with it.
  function draw() {
    const { width, height } = canvas.getBoundingClientRect();
    if (!width || !height) return;
    const dpr = 2;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    const scale = canvas.height * .51;
    const camera = {
      width: canvas.width, height: canvas.height, scale,
      cx: canvas.width / 2, cy: canvas.height / 2 + .87 * scale,
      c: Math.cos(angle), s: Math.sin(angle), h: 1, v: .068
    };
    window.XRF_FIGURE.paint(canvas.getContext('2d'), bones, camera, { grain: .65 });
    overlay.setAttribute('viewBox', `0 0 ${canvas.width / dpr} ${canvas.height / dpr}`);
    pins.forEach((pin, i) => {
      const anchor = anchors[pin.dataset.toggle];
      const [px, py] = project(bones, anchor, camera);
      const x = px / dpr, y = py / dpr;
      const left = px < camera.cx;
      const side = left ? -1 : 1;
      const labelX = width / 2 + side * Math.min(width / 2 - 65, width * .31);
      const labelY = height * wearables[i].labelY;
      const dx = labelX - x, dy = labelY - y;
      pin.setAttribute('transform', `translate(${x} ${y})`);
      const line = pin.querySelector('.leader');
      const hit = pin.querySelector('rect');
      const label = pin.querySelector('text');
      line.setAttribute('d', `M0 0L${dx * .62} ${dy}H${dx - side * 7}`);
      hit.setAttribute('x', left ? dx - 64 : dx - 4);
      hit.setAttribute('y', dy - 17);
      label.setAttribute('x', dx);
      label.setAttribute('y', dy);
      label.setAttribute('text-anchor', left ? 'end' : 'start');
    });
  }
  new ResizeObserver(draw).observe(canvas);
  return [...pins, wifi];
}

function devices() {
  const cases = paper['fig-15'];
  const sensorMeta = [
    {id:'right_wrist_watch', short:'R Watch', label:'Right-wrist smartwatch', labelY:.37},
    {id:'left_wrist_watch', short:'L Watch', label:'Left-wrist smartwatch', labelY:.37},
    {id:'right_pocket_phone', short:'R Phone', label:'Right-pocket phone', labelY:.64},
    {id:'left_pocket_phone', short:'L Phone', label:'Left-pocket phone', labelY:.64},
    {id:'earbuds', short:'Earbuds', label:'Earbuds', labelY:.215},
    {id:'glasses', short:'Glasses', label:'Smart glasses', labelY:.215},
    {id:'wifi', short:'Wi-Fi', label:'Ambient Wi-Fi'}
  ];
  const labelMap = Object.fromEntries(sensorMeta.map(s => [s.id, s.label]));
  const presets = [
    {id:'1', label:'Right Watch · 65.81'},
    {id:'9', label:'Watch + Phone · 67.38'},
    {id:'14', label:'Watch + Phone + Earbuds · 70.23'},
    {id:'17', label:'3 Wearables + Wi-Fi · 74.35'},
    {id:'21', label:'All Devices · 78.74'}
  ];
  const keyOf = set => [...set].sort().join('|');
  const byKey = new Map(cases.map(c => [keyOf(c.devices.split('|')), c]));
  const full = Number(cases.find(c => c.case === '21')['mAP@avg']);
  $('#full-score').textContent = full.toFixed(2);
  $('#full-width').style.width = full + '%';

  let active = new Set(['right_wrist_watch']);

  // Build preset buttons
  const presetBox = $('#device-presets');
  const presetBtns = presets.map(p => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = p.label;
    b.dataset.case = p.id;
    b.onclick = () => {
      const c = cases.find(x => x.case === p.id);
      active = new Set(c.devices.split('|'));
      render();
    };
    return b;
  });
  presetBox.replaceChildren(...presetBtns);

  // Build sensor pills
  const pillBox = $('#sensor-pills');
  const pills = sensorMeta.map(s => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.toggle = s.id;
    b.textContent = s.short;
    b.onclick = () => toggleSensor(s.id);
    return b;
  });
  pillBox.replaceChildren(...pills);

  const toggles = [...pills, ...mountDeviceFigure(sensorMeta, toggleSensor)];

  // Build 21 interactive bars
  const barsBox = $('#case-bars');
  const bars = cases.map(c => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'cbar';
    b.dataset.case = c.case;
    const score = Number(c['mAP@avg']);
    b.title = `Case ${c.case}: ${c.devices.split('|').map(d => labelMap[d]).join(', ')} — ${c['mAP@avg']} mAP@avg`;
    b.setAttribute('aria-label', b.title);
    b.innerHTML = `<span class="cbar-fill" style="height:${score}%"></span><span class="cbar-num">${c.case}</span>`;
    b.onclick = () => {
      active = new Set(c.devices.split('|'));
      render();
    };
    return b;
  });
  barsBox.replaceChildren(...bars);

  function toggleSensor(id) {
    if (active.has(id) && active.size > 1) active.delete(id);
    else active.add(id);
    render();
  }

  $('#device-reset').onclick = () => {
    active = new Set(cases.find(c => c.case === '21').devices.split('|'));
    render();
  };

  function render() {
    const exact = byKey.get(keyOf(active));
    toggles.forEach(b => b.setAttribute('aria-pressed', active.has(b.dataset.toggle)));
    presetBtns.forEach(b => b.setAttribute('aria-pressed', Boolean(exact && b.dataset.case === exact.case)));

    const activeArr = [...active];
    let matchedCount = 0;
    bars.forEach((b, idx) => {
      const c = cases[idx];
      const devs = c.devices.split('|');
      const isExact = Boolean(exact && c.case === exact.case);
      const containsAll = activeArr.every(d => devs.includes(d));
      if (containsAll) matchedCount++;
      b.classList.toggle('exact', isExact);
      b.classList.toggle('contains', !exact && containsAll);
      b.classList.toggle('dim', !exact && !containsAll);
      b.setAttribute('aria-pressed', isExact);
    });

    if (exact) {
      const val = Number(exact['mAP@avg']);
      const diff = val - full;
      const devCount = exact.devices.split('|').length;
      $('#case-badge').textContent = `Case ${exact.case} · ${devCount} ${devCount === 1 ? 'device' : 'devices'}`;
      $('#case-delta').textContent = exact.case === '21' ? 'Full baseline' : `${diff.toFixed(2)} vs. Case 21`;
      $('#score').textContent = exact['mAP@avg'];
      $('#score-unit').hidden = false;
      $('#selected').textContent = exact.devices.split('|').map(id => labelMap[id]).join(' · ');
      $('#case-metrics').innerHTML =
        `<div><dt>mAP@0.50</dt><dd>${exact['mAP@0.50']}</dd></div>` +
        `<div><dt>mAP@0.75</dt><dd>${exact['mAP@0.75']}</dd></div>` +
        `<div><dt>mAP@0.95</dt><dd>${exact['mAP@0.95']}</dd></div>`;
      $('#case-label').textContent = `Case ${exact.case} · Selected`;
      $('#case-score').textContent = exact['mAP@avg'];
      $('#case-width').style.width = val + '%';
      $('#match-hint').textContent = 'Click any bar or body sensor';
    } else {
      $('#case-badge').textContent = `${active.size} sensors selected`;
      $('#case-delta').textContent = 'Not reported in Fig. 15';
      $('#score').textContent = '—';
      $('#score-unit').hidden = true;
      $('#selected').textContent = activeArr.map(id => labelMap[id]).join(' · ') + ' (exact subset not evaluated in Fig. 15; no interpolation).';
      $('#case-metrics').innerHTML = '';
      $('#case-label').textContent = 'Selected subset';
      $('#case-score').textContent = 'Not reported';
      $('#case-width').style.width = '0%';
      $('#match-hint').textContent = matchedCount ? `${matchedCount} highlighted bars include these sensors` : 'No reported case contains all selected sensors';
    }
  }

  render();
}

player();
figures();
benchmark();
answers();
devices();

// Duration-only sensitivity experiment. Use milliseconds and integer threshold percentages.
const durations=window.XRF_DURATIONS,total=durations.reduce((n,p)=>n+p[1],0);
function timing(){
  const lag=+$('#lag').value,cut=+$('#cut').value;
  const pass=ms=>100*Math.max(0,ms-lag)>=cut*(ms+lag);
  const hits=durations.reduce((n,[frames,count])=>n+(pass(frames*20)?count:0),0);
  const frac=100*hits/total;
  $('#lagval').value=(lag/1000).toFixed(2)+' s';$('#cutval').value=(cut/100).toFixed(2);
  const grid='<svg viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true"><path vector-effect="non-scaling-stroke" d="M20 0V30M40 0V30M60 0V30M80 0V30"/></svg>';
  $('#examples').innerHTML=[5000,10000].map(ms=>{
    const score=(ms-lag)/(ms+lag),ok=pass(ms);
    return '<div class="test-label"><span>'+ms/1000+' s action</span><b class="'+(ok?'pass':'fail')+'">'+score.toFixed(3)+' · '+(ok?'Pass':'Miss')+'</b></div><div class="pairbar">'+grid+'<span style="width:'+ms/125+'%"></span><span style="width:'+ms/125+'%;left:'+lag/125+'%"></span></div>';
  }).join('');
  $('#examples').insertAdjacentHTML('beforeend','<div class="delay-axis" aria-hidden="true">'+[0,2.5,5,7.5,10,12.5].map(v=>'<span>'+v+' s</span>').join('')+'</div>');
  $('#retention').textContent=frac.toFixed(1)+'%';
  $('#retainText').textContent=hits.toLocaleString('en-US')+ ' of ' + total.toLocaleString('en-US') + ' intervals pass';
  $('.delay-chart .meter div').style.width=frac+'%';
  $('#limit').textContent=lag?'An action needs to last at least '+(lag/1000*(100+cut)/(100-cut)).toFixed(2)+' s at this setting.':'With no timing error, every interval overlaps its reference exactly.';
}
$('#lag').oninput=$('#cut').oninput=timing;
$('#reset-time').onclick=()=>{$('#lag').value=750;$('#cut').value=80;timing()};
timing();

// Appendix D, Table 11. All 100 differences are calculated from the published rows.
const runs=window.XRF_RUNS;
const grid=$('#cells');
let chosen,cells;
function focusCell(i){
  if(!cells[i])return;
  const x=Math.floor(i/10),w=i%10,a=chosen.xrf[x],b=chosen.wifi[w];
  const old=grid.querySelector('.current');
  if(old===cells[i])return;
  cells.forEach((b,n)=>b.classList.toggle('cross',Math.floor(n/10)===x||n%10===w));
  grid.querySelectorAll('span').forEach((s,n)=>s.classList.toggle('active',n===1+w||n===11+x));
  if(old){old.classList.remove('current');old.tabIndex=-1}
  cells[i].tabIndex=0;cells[i].classList.add('current');
  $('#pair').innerHTML='<span>XRFMamba </span>#'+(x+1)+' '+a.toFixed(2)+' − <span>WiFiTAD </span>#'+(w+1)+' '+b.toFixed(2)+' = <strong class="'+(a>=b?'':'negative')+'">'+(a>=b?'+':'−')+Math.abs(a-b).toFixed(2)+'</strong>';
}
function compare(i){
  chosen=runs[i];
  const {xrf,wifi,threshold,margin}=chosen;
  const diffs=xrf.flatMap(x=>wifi.map(w=>x-w));
  const amount=diffs.filter(n=>n>0).length;
  const scale=Math.max(...diffs.map(Math.abs));
  $('#wins').textContent=amount;
  $('#pair-story').textContent='At '+threshold+', the lowest XRFMamba score ('+Math.min(...xrf).toFixed(2)+') is '+Math.abs(margin).toFixed(2)+' points '+(margin>0?'above':'below')+' the highest WiFiTAD score ('+Math.max(...wifi).toFixed(2)+'). '+(margin>0?'Try 0.60 to see where their scores overlap.':'Try 0.75 to see all ten runs pull ahead.');
  let html='<span></span>';
  for(let j=1;j<=10;j++)html+='<span>'+j+'</span>';
  diffs.forEach((n,j)=>{
    if(j%10===0)html+='<span>'+(j/10+1)+'</span>';
    const label='XRFMamba run '+(Math.floor(j/10)+1)+' minus WiFiTAD run '+(j%10+1)+', '+n.toFixed(2)+' points';
    html+='<button tabindex="-1" title="'+label+'" aria-label="'+label+'" style="background:rgba('+(n>0?'30,78,140':'213,74,38')+','+(.20+.80*Math.abs(n)/scale)+')"></button>';
  });
  grid.innerHTML=html;cells=all('#cells button');
  cells.forEach((el,k)=>{
    el.onpointerenter=el.onclick=el.onfocus=()=>focusCell(k);
    el.onkeydown=e=>{
      let shift={ArrowLeft:-1,ArrowRight:1,ArrowDown:10,ArrowUp:-10}[e.key];
      if(shift){
        e.preventDefault();
        if((k%10===0&&shift===-1)||(k%10===9&&shift===1))return;
        cells[k+shift]?.focus();
      }
    };
  });
  const nearest=diffs.map(Math.abs);
  focusCell(nearest.indexOf(Math.min(...nearest)));
}
choices('#choices', runs.filter(row=>row.threshold!=='avg').map(row=>row.threshold),compare,5);


const copy = $('#copy-bib'), bib = $('#bib');
let reset;
copy.onclick = async () => {
  clearTimeout(reset);
  bib.value = window.XRF_BIB;
  let done = false;
  try {
    await navigator.clipboard.writeText(bib.value);
    done = true;
  } catch {
    bib.hidden = false;
    bib.select();
    try { done = document.execCommand('copy'); } catch { /* Keep the selected text available. */ }
  }
  bib.hidden = done;
  copy.textContent = done ? 'Copied' : 'Select and copy';
  reset = setTimeout(() => { copy.textContent = 'Copy BibTeX'; }, 2400);
};
})();
