const $ = selector => document.querySelector(selector);
const icons = {
  grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  branch:'M6 3v12m12-6q0 7-9 9 M6 15a3 3 0 1 0 .1 0 M18 3a3 3 0 1 0 .1 0',
  edit:'M19 12v8H4V5h9 M10 14l1-4 8-8 3 3-8 8z',
  search:'M10 3a7 7 0 1 0 .1 0M15 15l6 6',
  file:'M5 2h9l5 5v15H5z M13 2v6h6 M9 12h6M9 16h5',
  gear:'M12 3a9 9 0 1 0 .1 0 M12 8a4 4 0 1 0 .1 0',
  folder:'M2 5h8l2 2h10v13H2z',
  panel:'M2 4h20v16H2z M9 4v16'
};
for(const el of document.querySelectorAll('[data-icon]')){
  el.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="'+icons[el.dataset.icon]+'"/></svg>');
}
const labels=['待机','思考中','生成中','执行命令','等待输入','已完成','失败','无数据'];
const messages=['随时可以继续调整这次修改。','正在分析每轮用量的字段…','正在生成缓存统计逻辑…','正在运行用量统计测试…','请选择是否在窄窗口中保留缓存命中率。','已完成。缓存命中率现在显示在输出量旁边，缺少统计时自动隐藏。','本轮测试未通过，请检查缺失字段的处理逻辑。','此会话暂无用量数据。'];
const views=['当前','历史','洞察','Agent','任务'];
const phase=$('#phase'), panel=$('#panel'), pop=$('#popup'), badge=$('#badge');
let tab=0, state=2, folded=false, pinned=false, timer, leaveTimer, opener;
const style=()=>document.body.dataset.style;
const list=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const color='var(--accent)', mint='var(--other)';
function choices(parent, names, choose){
  names.forEach((name,i)=>{
    const button=document.createElement('button');
    button.textContent=name;
    button.onclick=()=>choose(i);
    $(parent).append(button);
  });
}
choices('#styles',['Aurora','Cyber','Minimal'],i=>{
  document.body.dataset.style=$('#styles').children[i].textContent;
  render();
});
choices('nav',views,i=>{tab=i;render()});
labels.forEach((name,i)=>phase.add(new Option(name,i)));
phase.onchange=()=>{stop();state=+phase.value;render()};
$('#light').onclick=()=>{document.body.classList.toggle('light');render()};

function ring(id){
  const cyber=style()==='Cyber', minimal=style()==='Minimal';
  const tone=state===6?'#ee5065':state===4||state===3?'#df9130':state===5?mint:color;
  const running=state>=1&&state<=3;
  const tracks=minimal?'':cyber?list(90,i=>
    '<path transform="rotate('+4*i+')" d="M0 -106v-'+(i%5?9:18)+'" stroke="'+(i<30?tone:'var(--sub)')+'" opacity="'+(i<30?1:.4)+'" stroke-width="3"/>'
  ):list(26,k=>{
    const d=list(121,i=>{
      const a=i*Math.PI/60;
      const r=113+10*Math.cos(a*3+k*.13)+7*Math.sin(a*5-k*.09)+k*.49;
      return (i?'L':'M')+(Math.cos(a)*r).toFixed(1)+' '+(Math.sin(a)*r).toFixed(1);
    });
    return '<path d="'+d+'" stroke-width=".72" opacity=".54" stroke="url(#'+id+')"/>';
  });
  return `<div class="hero"><svg viewBox="-150 -150 300 300" fill="none" aria-hidden="true">
    <defs><linearGradient id="${id}" x1="0" x2="1" y1=".8" y2=".2">
      <stop stop-color="${mint}"/><stop offset=".45" stop-color="${minimal?tone:'#758cff'}"/><stop offset="1" stop-color="${tone}"/>
    </linearGradient></defs>
    <g class="${running?'spin':''}">${tracks}</g>
    <circle r="93" stroke="var(--line)" stroke-width="${minimal?2:5}"/>
    <circle r="93" transform="rotate(-90)" pathLength="100" stroke-dasharray="${state===7?0:32.8} 100" stroke="url(#${id})" stroke-linecap="round" stroke-width="${minimal?3:6}"/>
    ${minimal?'':'<circle r="84" stroke="var(--sub)" opacity=".5" stroke-width="3" stroke-dasharray="1 5.6"/>'}
    </svg><div class="reading"><small>上下文占用</small><b>${state===7?'—':'32.8<em>%</em>'}</b><small>${state===7?'暂无数据':'84K / 256K'}</small></div></div>`;
}
function spark(seed,ink){
  const heights=[22,18,20,15,17,8,12,9,13,9,12,4,7,2];
  const points=heights.map((h,i)=>i*10+','+(h+Math.sin(i+seed)*3)).join(' ');
  return `<svg viewBox="0 -2 130 30"><polyline fill="none" stroke="${ink}" stroke-width="1.8" stroke-linejoin="round" points="${points}"/></svg>`;
}
function bars(){
  return '<svg class="wave" viewBox="0 0 300 56">'+list(75,i=>{
    const h=4+Math.abs(Math.sin(i*.22)*Math.cos(i*.07))*34+Math.sin(i*i)*9+9;
    return '<rect x="'+i*4+'" y="'+(55-h)+'" height="'+h+'" width="2.6" rx="1" fill="'+(i<48?color:mint)+'"/>';
  })+'</svg>';
}
const row=(a,b)=>'<div class="row"><span>'+a+'</span><span>'+b+'</span></div>';
function quota(label,value,ink){
  return row(label+'剩余',value+'%')+'<div class="meter"><div style="background:'+ink+';width:'+value+'%"></div></div>';
}
function stats(){
  return `<div class="stats"><div class="tile"><small>今日消耗</small><b>128.6K</b>${spark(0,color)}</div><div class="tile"><small>缓存命中率</small><b>92.4%</b>${spark(3,mint)}</div></div>`;
}
function current(){
  if(state===7)return ring('full')+row('暂无用量数据','—');
  return ring('full')+stats()+'<div class="tile">'+row('Token 活动','<small>最近 30 分钟</small>')+bars()+'<div class="legend"><span>30 分钟前</span><span>15 分钟前</span><span>现在</span></div></div><div class="quota">'+quota('会话额度',89,color)+quota('每周额度',98,mint)+'</div>';
}
function detail(){
  const content=[
    [],
    [['第 8 轮 · 优化缓存统计','3,440'],['第 7 轮 · 补充用例','2,782'],['第 6 轮 · 检查字段','1,450']],
    [['近 7 天','824.6K'],['累计费用估算','$18.20'],['缓存节省估算','$8.06'],['GPT-5.4','76%'],['其他模型','24%']],
    [['主会话',labels[state]],['代码审查','已完成'],['测试','排队中']],
    [['用量统计用例',labels[state]],['构建中文词典','已完成'],['每日检查','明天 09:00']]
  ];
  return '<h3>'+views[tab]+'</h3>'+(tab===2?bars():'')+content[tab].map(([a,b])=>'<div class="item">'+row(a,b)+'</div>').join('');
}
function render(){
  document.body.dataset.phase=state;
  phase.value=state;
  $('#light').textContent=document.body.classList.contains('light')?'☾ 深':'☼ 浅';
  for(const b of $('#styles').children)b.setAttribute('aria-pressed',b.textContent===style());
  for(const b of $('nav').children)b.setAttribute('aria-pressed',b.textContent===views[tab]);
  $('#message').textContent=messages[state];
  $('#reply').hidden=state===7;
  $('#view').innerHTML=tab?detail():current();
  $('#preview').innerHTML=ring('preview-gradient')+row('本轮缓存命中率',state===7?'—':'92.4%');
  const caption=['32.8% · 12.8K','正在思考 · 12s','生成中 · 86 t/s','执行测试 · 3/8','等待输入','完成 · 2 个文件','测试失败','暂无用量'][state];
  badge.innerHTML='<svg width="20" height="20" style="flex:none" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="var(--line)" stroke-width="3"/><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-dasharray="'+(state===7?0:18.55)+' 60" transform="rotate(-90 12 12)"/></svg>'+(folded?'':'<span>'+caption+'</span>');
  badge.style.width=(folded?40:Math.ceil(badge.lastElementChild.getBoundingClientRect().width)+51)+'px';
  badge.setAttribute('aria-label','上下文与缓存，'+caption);
  $('#fold').textContent=folded?'›':'‹';
  $('#fold').setAttribute('aria-label',folded?'展开用量条':'折叠用量条');
}
function popup(show,fixed=false){
  clearTimeout(leaveTimer);
  pinned=show&&fixed;
  pop.hidden=!show;
  $('#pin').textContent=pinned?'取消固定':'固定';
  badge.setAttribute('aria-expanded',show);
}
badge.onpointerenter=e=>{if(e.pointerType==='mouse')popup(true,pinned)};
$('#island').onpointerenter=()=>clearTimeout(leaveTimer);
$('#island').onpointerleave=()=>{if(!pinned)leaveTimer=setTimeout(()=>popup(false),220)};
badge.onclick=()=>popup(!pinned,!pinned);
$('#pin').onclick=()=>popup(true,!pinned);
$('#fold').onclick=()=>{folded=!folded;popup(false);render()};
for(const b of document.querySelectorAll('.open'))b.onclick=()=>{
  opener=pop.contains(b)?badge:b;
  popup(false);panel.hidden=false;tab=0;render();$('#close').focus();
};
$('#close').onclick=()=>{panel.hidden=true;(opener||$('.bar .open')).focus()};
document.addEventListener('keydown',e=>{
  if(e.key!=='Escape')return;
  stop();
  if(!pop.hidden){popup(false);badge.focus()}
  else if(!panel.hidden)$('#close').click();
});
function stop(){clearInterval(timer);timer=null;$('#play').textContent='▷ 演示'}
function play(){
  if(timer){stop();return}
  const steps=[0,1,2,3,4,5];let n=0;
  $('#play').textContent='Ⅱ 停止';
  const step=()=>{state=steps[n++];render();if(n===steps.length)stop()};
  timer=setInterval(step,1500);step();
}
$('#play').onclick=play;
$('#send').onclick=()=>{
  if($('textarea').value.trim()){
    $('.prompt').textContent=$('textarea').value;
    $('textarea').value='';
  }
  stop();play();
};
panel.hidden=innerWidth<=820;
popup(false);render();
