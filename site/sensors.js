// Independent interval classifier. The chart uses the complete cached evaluation.
// The selected example always runs a new forward pass with the current mask.
(() => {
  const net=window.XRF_MLP;
  if(!net)return;
  const cases=net.records.flatMap(record=>record.truth.map((truth,i)=>({record,i,truth,r:byId.get(record.id)})));
  const positionNames=net.devices;
  const combinations=Array.from({length:31},(_,i)=>i+1);
  const used=m=>positionNames.filter((n,i)=>m&(1<<i));
  const short=m=>used(m).join(', ');
  const accuracy=m=>percent(net.correct[m],net.total);
  const markers=[
    [484,96,708,92],[632,336,782,270],[288,336,138,270],[513,418,782,514],[407,418,138,514]
  ];
  const water=cases.findIndex(x=>x.record.id==='14_2_8'&&x.i===8);
  let mask=31,example=water,expanded=false;
  $('#water').onclick=()=>{example=water;showCase()};
  // Each point and its keyboard-accessible label control the same sensor bit.
  $('#markers').innerHTML=markers.map(([x,y,u,v])=>{
    const end=u-Math.sign(u-x)*113;
    return '<g><path d="M'+x+' '+y+' L'+end+' '+v+'"/><circle cx="'+x+'" cy="'+y+'" r="15"/><circle cx="'+x+'" cy="'+y+'" r="8"/><circle cx="'+x+'" cy="'+y+'" r="34" fill="transparent" stroke="none"/></g>';
  }).join('');
  const points=all('#markers g');
  points.forEach((point,i)=>point.onclick=()=>change(mask^(1<<i)));
  $('#zones').innerHTML=markers.map(([x,y,u,v],i)=>'<button style="left:'+u/9.2+'%;top:'+v/7.8+'%">'+positionNames[i]+'</button>').join('');
  const buttons=all('#zones button');
  buttons.forEach((b,i)=>b.onclick=()=>change(mask^(1<<i)));
  function draw(){
    buttons.forEach((button,i)=>{
      const on=!!(mask&(1<<i));
      points[i].classList.toggle('active',on);
      button.setAttribute('aria-pressed',on);
      button.setAttribute('aria-disabled',mask===(1<<i));
    });
    text('#enabled',used(mask).length+' / 5 active');
    all('[data-set]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.set)===mask));
  }
  const order=combinations.sort((a,b)=>used(a).length-used(b).length||a-b);
  $('#mask-chart').innerHTML=order.map(m=>{
    const tooltip=short(m)+' · '+accuracy(m).toFixed(2)+'%';
    return '<button data-mask="'+m+'" title="'+tooltip+'" aria-label="'+tooltip+'"><i style="height:'+accuracy(m)+'%"></i></button>';
  }).join('');
  const bars=all('#mask-chart button');
  const caption=$('.rank-caption');
  const hint='31 sets ordered by sensor count. Select a bar to try that combination.';
  bars.forEach((b,i)=>{
    b.onclick=()=>change(order[i]);
    b.onmouseenter=b.onfocus=()=>caption.textContent=b.title;
    b.onmouseleave=b.onblur=()=>caption.textContent=hint;
  });
  all('[data-set]').forEach(b=>b.onclick=()=>change(Number(b.dataset.set)));
  const prediction=x=>x.record.pred[mask][x.i];
  function change(m){
    if(!m)return;
    mask=m;draw();
    text('#acc',accuracy(m).toFixed(2)+'%');
    text('#numerator',number(net.correct[m])+' of 1,650 correct');
    const diff=accuracy(m)-accuracy(31);
    $('#diff').innerHTML=m===31?'All sensors<small>Reference</small>':(diff>0?'+':'')+diff.toFixed(2)+' pp<small>vs. all five</small>';
    let gain=0,loss=0;
    cases.forEach(x=>{
      const whole=x.record.pred[31][x.i]===x.truth,current=prediction(x)===x.truth;
      if(whole&&!current)loss++;
      if(!whole&&current)gain++;
    });
    text('#shift',m===31?'Switch off a sensor to see which decisions change. You can keep just one active. Left and right refer to the wearer.':
      'Compared with all five, '+gain+' previously wrong answers become correct and '+loss+' correct answers become wrong.');
    bars.forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.mask)===m));
    showCase();classes();refreshThreshold();
  }
  function showCase(){
    const s=cases[example],a=s.r.actions[s.i],scores=XRF_infer(s.record.id,s.i,mask);
    const right=scores[0].index===s.truth;
    text('#item-id',s.record.id+'  /  '+fmt(a.start)+' – '+fmt(a.end)+'  /  '+short(mask));
    text('#true','Reference · '+a.name);
    text('#verdict',(right?'Correct':'Miss')+' · Predicted '+scores[0].label);
    $('#verdict').className=right?'good':'bad';
    $('#top-classes').innerHTML=scores.map(({label,probability:p})=>'<div class="pred-row"><b>'+label+'</b><span><i style="width:'+p*100+'%"></i></span><small>'+(100*p).toFixed(1)+'%</small></div>').join('');
  }
  function next(test){
    for(let offset=1;offset<=cases.length;offset++){
      const j=(example+offset)%cases.length;
      if(test(cases[j])){example=j;showCase();return}
    }
  }
  $('#open-example').onclick=()=>{const s=cases[example];inspect(s.r,s.i)};
  $('#sample-new').onclick=()=>next(()=>true);
  $('#mistake').onclick=()=>next(x=>prediction(x)!==x.truth);
  function classes(){
    const counts=net.labels.map((name,i)=>({name,i,total:0,correct:0,errors:Array(30).fill(0)}));
    for(const x of cases){
      const item=counts[x.truth],p=prediction(x);
      item.total++;
      if(x.truth===p)item.correct++;else item.errors[p]++;
    }
    const sortType=read('#rank-classes');
    const score=x=>percent(x.correct,x.total);
    counts.sort((a,b)=>({
      errors:(b.total-b.correct)-(a.total-a.correct),low:score(a)-score(b),high:score(b)-score(a),name:0
    })[sortType]||a.name.localeCompare(b.name,'en'));
    $('#class-list').innerHTML=counts.slice(0,expanded?30:6).map(item=>{
      const x=Math.max(...item.errors),mistake=x?net.labels[item.errors.indexOf(x)]+' ('+x+')':'None';
      return '<button class="class-row" data-label="'+item.i+'"><b>'+item.name+'</b><span><i><b style="width:'+score(item)+'%"></b></i>'+score(item).toFixed(1)+'%</span><small>'+item.correct+' / '+item.total+'</small><span>'+mistake+'</span></button>';
    }).join('');
    all('#class-list button').forEach(b=>b.onclick=()=>{
      const i=Number(b.dataset.label);
      const hasErrors=cases.some(x=>x.truth===i&&prediction(x)!==i);
      next(x=>x.truth===i&&(!hasErrors||prediction(x)!==i));
      $('.examples').scrollIntoView({block:'center'});
    });
  }
  $('#rank-classes').onchange=classes;
  $('#all-classes').onclick=()=>{expanded=!expanded;classes();text('#all-classes',expanded?'Show fewer':'Show all 30 classes');if(!expanded)$('.breakdown').scrollIntoView()};
  $('#download-predictions').onclick=()=>saveCSV('XRF-V2-mask-'+mask,[['recording','interval','start_s','end_s','sensors','reference','prediction','top_score_rounded_pct'],...cases.map(x=>{
    const a=x.r.actions[x.i];return [x.record.id,x.i+1,a.start,a.end,short(mask),net.labels[x.truth],net.labels[prediction(x)],x.record.confidence[mask][x.i]];
  })]);
  // Reuse full-precision outputs while dragging. Rounded CSV scores are unsuitable for cutoffs.
  const scoreCache=new Map();
  const cutoff=$('#cutoff'),inspectError=$('#inspect-error');
  let job=0,active=false,retainedErrors=[];
  function updateThreshold(){
    const threshold=Number(cutoff.value),probs=scoreCache.get(mask);
    text('#cutoff-display',threshold+'%');
    if(!probs)return;
    let kept=0;retainedErrors=[];
    cases.forEach((x,j)=>{
      if(probs[j]<threshold/100)return;
      kept++;
      if(prediction(x)!==x.truth)retainedErrors.push(j);
    });
    const errors=retainedErrors.length;
    inspectError.disabled=!errors;
    $('#kept').innerHTML='<div><b>'+number(kept)+'</b>Retained</div><div><b>'+(kept?percent(kept-errors,kept).toFixed(2)+'%':'–')+'</b>Accuracy</div><div><b>'+number(errors)+'</b>Errors</div>';
    const removed=net.total-kept,avoided=net.total-net.correct[mask]-errors;
    text('#observed',short(mask)+' · At this cutoff, '+number(removed)+' intervals are set aside, including '+number(avoided)+' errors and '+number(removed-avoided)+' correct predictions.');
  }
  function refreshThreshold(){
    cancelAnimationFrame(job);
    retainedErrors=[];
    inspectError.disabled=true;
    if(!active)return;
    if(scoreCache.has(mask)){updateThreshold();return}
    const values=new Float64Array(cases.length),pending=mask;
    text('#kept','Evaluating 1,650 intervals…');text('#observed','Calculating full-precision scores for '+short(mask)+'.');
    let j=0;
    function batch(){
      if(mask!==pending)return;
      const budget=performance.now()+7;
      do {
        const x=cases[j];values[j++]=XRF_infer(x.record.id,x.i,pending)[0].probability;
      } while(j<cases.length&&performance.now()<budget);
      if(j<cases.length){job=requestAnimationFrame(batch);return}
      scoreCache.set(pending,values);updateThreshold();
    }
    job=requestAnimationFrame(batch);
  }
  const observer=new IntersectionObserver(entries=>{
    active=entries[0].isIntersecting;
    if(active)refreshThreshold();else cancelAnimationFrame(job);
  },{rootMargin:'500px'});
  observer.observe($('#confidence'));
  cutoff.oninput=updateThreshold;
  inspectError.onclick=()=>{
    if(!retainedErrors.length)return;
    example=retainedErrors.find(j=>j>example)??retainedErrors[0];
    showCase();$('.examples').scrollIntoView({block:'center'});
  };
  const curve=net.curve,first=curve[0],last=curve.at(-1);
  $('#training').innerHTML='<div class="tag">Training accuracy · All devices</div><svg class="overlay-plot" viewBox="0 0 1000 72" preserveAspectRatio="none">'+wave(curve.map(p=>p.accuracy*255),'var(--mint)')+'</svg><div class="ends"><span>Epoch 1 · '+(100*first.accuracy).toFixed(1)+'%</span><span>Epoch '+last.epoch+' · '+(100*last.accuracy).toFixed(1)+'%</span></div>';
  text('#training-note','Each of the '+number(net.trainTotal)+' annotated training intervals contributes 44 features per device. Five availability bits bring the input to 225 values. The two hidden layers have 256 and 128 units. Each training example gets a random nonempty sensor subset. Test examples never enter the fit, but participants appear in both splits. No Wi-Fi or earbud channels enter this classifier.');
  change(mask);
  window.classifyInterval=(r,index)=>{
    if(r.split!=='test')return;
    example=cases.findIndex(s=>s.record.id===r.id&&s.i===index);showCase();show('sensors');
    $('.examples').scrollIntoView({block:'center'});
  };
})();
