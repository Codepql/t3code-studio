import { studioText } from './overlay.mjs';

export function createBudget(parent,make,announce) {
  const key='t3code-enhance:budget-v1', t=studioText;
  const config={tokens:0,cost:0,context:80};
  const box=make('details','','setting-fold'), report=make('p','','footnote');
  box.append(make('summary',t('预算与预警 · 自动保存','Budgets · Autosave')),
    make('p',t('按本地日期汇总可用环境。预算填 0 关闭。费用为估算值。','Local day, available environments. Zero disables a budget. Costs estimated.'),'footnote'));
  let saved;
  try{saved=JSON.parse(localStorage.getItem(key));}catch{}
  for(const [field,title,min,max] of [['tokens',t('每日 Token','Daily tokens'),0,1e12],
    ['cost',t('每日预估费用 USD','Daily estimate USD'),0,1e8],['context',t('上下文 %','Context %'),1,100]]){
    const row=make('label',title+' '),input=make('input');
    row.style.display='block';input.style.width='100px';
    Object.assign(input,{type:'number',min,max,step:field==='cost'?0.01:1});
    if(Number.isFinite(saved?.[field])&&saved[field]>=min&&saved[field]<=max)config[field]=saved[field];
    input.value=config[field];
    input.onchange=()=>{
      if(!input.value||!input.checkValidity()){input.value=config[field];return;}
      config[field]=Number(input.value);
      try{localStorage.setItem(key,JSON.stringify(config));}catch{report.textContent=t('仅本窗口有效','Window only');}
    };
    row.append(input);box.append(row);
  }
  box.append(report);parent.append(box);
  let day='',description='',warning='';
  const sent=new Set(), sentKey=key+'-sent';
  function update(envs,usage,quiet,now=new Date()){
    const date=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
    if(day!==date){
      sent.clear();day=date;
      try {
        const history=JSON.parse(localStorage.getItem(sentKey));
        if(history?.day===day && Array.isArray(history.ids))
          for(const id of history.ids)if(typeof id==='string')sent.add(id);
      } catch { /* In-memory deduplication still works. */ }
    }
    const ready=envs.filter(e=>e.summary?.state==='ready'&&e.summary.days.includes(date));
    const rows=ready.flatMap(e=>e.summary.rows.filter(r=>r.day===date));
    const lines=[date+' · '+ready.length+'/'+envs.length+t(' 个环境',' environments')], warnings=[], fresh=[];
    function check(tag,value,limit,label){
      if(!limit||value==null||value<limit)return;
      const id=JSON.stringify([tag,limit]);
      warnings.push(label);
      if(!sent.has(id)){sent.add(id);fresh.push(label);}
    }
    for(const [field,title,metric] of [['tokens','Token','totalTokens'],['cost',t('预估 USD','Est. USD'),'costUsd']]){
      if(!config[field])continue;
      const valid=rows.filter(row=>field==='cost'?!row.missing.includes(metric):row.validTokens!==false);
      const total=valid.length?valid.reduce((sum,row)=>sum+row[metric],0):null;
      const amount=total==null?'—':field==='cost'?total.toFixed(2):total.toLocaleString();
      lines.push(title+' '+amount+' / '+config[field]+t(' · 已上报 ',' · Reported ')+valid.length+'/'+rows.length);
      check(field,total,config[field],title+t(' 已达预算',' budget reached'));
    }
    check('context',usage?.contextRate,config.context/100,t('上下文已达 ','Context reached ')+config.context+'%');
    warning=warnings.join(' · ');
    description=lines.concat(warnings).join(' · ');
    if(report.textContent!==description)report.textContent=description;
    if(fresh.length){
      try {localStorage.setItem(sentKey,JSON.stringify({day,ids:[...sent]}));} catch {}
      if(!quiet)announce(fresh.join(' · '));
    }
  }
  return {update,get enabled(){return !!(config.tokens||config.cost);},get limit(){return config.context;},
    get description(){return config.tokens||config.cost?description:'';},get warning(){return warning;}};
}
