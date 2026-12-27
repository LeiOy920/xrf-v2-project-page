// Count whole recordings for the heat map and prompt intervals for the bars.
(() => {
  const palette=['var(--mint)','#006e6a','#b53f21'], locations=rooms.slice(1);
  const getSplit=()=>read('#coverage-split');
  const group=()=>records.filter(r=>!getSplit()||r.split===getSplit());
  const domain=()=>group().filter(r=>!read('#coverage-room')||r.room===read('#coverage-room'));
  const total=(arr,f)=>arr.reduce((n,x)=>n+f(x),0);
  function go(room,person='',action=''){
    resetFilters();switchSub(0);
    $('#room').value=room;$('#person').value=person;$('#category').value=action;$('#split').value=getSplit();
    show('explorer');filter();
  }
  function render(){
    const batch=group();
    $('#room-overview').innerHTML=locations.map((room,i)=>{
      const set=batch.filter(r=>r.room===room);
      return '<button class="box" style="--shade:'+palette[i]+'"><img alt="" src="'+roomImages[i+1]+'"><div><span class="tag">'+room+'</span><strong>'+set.length+' recordings</strong><small>'+number(total(set,r=>r.actions.length))+' intervals<span> · </span><em>'+(total(set,r=>r.duration)/3600).toFixed(2)+' h</em></small></div>'+icon('forward')+'</button>';
    }).join('');
    all('#room-overview button').forEach((b,i)=>b.onclick=()=>go(locations[i]));
    const counts=Array.from({length:16},(_,p)=>locations.map(room=>batch.filter(r=>r.person===p&&r.room===room).length));
    const peak=Math.max(...counts.flat());
    $('#heatmap').innerHTML='<span>ID</span><span>Bedroom</span><span>Study</span><span>Dining</span>'+counts.map((row,p)=>
      '<span>P'+n2(p)+'</span>'+row.map((v,i)=>{
        const ratio=v/peak;
        // A linear tint with dark text keeps every count legible on the same scale.
        const tint=Math.round(3+ratio*45);
        const label='Participant '+n2(p)+' · '+locations[i]+' · '+v+' recordings';
        return '<button data-room="'+i+'" data-person="'+p+'" aria-label="'+label+'" title="'+label+'" style="--cell:'+tint+'%;--shade:'+palette[i]+'" '+(v?'':'disabled')+'>'+(v||'–')+'</button>';
      }).join('')).join('');
    all('#heatmap button').forEach(b=>b.onclick=()=>go(locations[+b.dataset.room],b.dataset.person));
    bars();
  }
  function bars(){
    const data=domain(),unit=read('#coverage-unit'),room=read('#coverage-room');
    const rows=names.map(name=>({name,parts:[0,0,0]}));
    for(const r of data){
      for(const a of r.actions)rows[names.indexOf(a.name)].parts[locations.indexOf(r.room)]+=unit==='count'?1:Math.round(50*(a.end-a.start));
    }
    const sum=x=>total(x.parts,y=>y);
    const pretty=v=>number(unit==='count'?v:v/50);
    rows.sort((a,b)=>sum(b)-sum(a)||a.name.localeCompare(b.name,'en'));
    const max=sum(rows[0]);
    $('#room-key').innerHTML=locations.map((r,i)=>room&&r!==room?'':'<span style="--shade:'+palette[i]+'">'+r+'</span>').join('');
    $('#frequency').innerHTML=rows.map((a,i)=>{
      const label=a.name+' · '+locations.map((r,j)=>r+' '+pretty(a.parts[j])).join(', ')+(unit==='time'?' s':' intervals');
      return '<button aria-label="'+label+'" title="'+label+'" '+(sum(a)?'':'disabled')+'><span>'+a.name+'</span><i>'+a.parts.map((v,j)=>'<b style="width:'+percent(v,max)+'%;background:'+palette[j]+'"></b>').join('')+'</i><small>'+pretty(sum(a))+'</small></button>';
    }).join('');
    all('#frequency button').forEach((b,i)=>b.onclick=()=>go(room,'',rows[i].name));
  }
  $('#coverage-split').onchange=render;
  $('#coverage-unit').onchange=$('#coverage-room').onchange=bars;
  $('#export-data').onclick=()=>saveCSV('XRF-V2-'+(getSplit()||'both')+'-'+(read('#coverage-room')||'all')+'-intervals',
    [['recording','participant','room','split','interval','action','start_s','end_s'],...domain().flatMap(r=>r.actions.map((a,i)=>[r.id,'P'+n2(r.person),r.room,r.split,i+1,a.name,a.start,a.end]))]);
  render();
})();
