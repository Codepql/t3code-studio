import { studioText } from '../overlay.mjs';

export function createModuleSettings(locale) {
  const key='t3code-enhance:modules-v1';
  const prefs={dashboard:true,workspace:true,pet:true,stats:true,low:false,safe:false};
  try {
    const saved=JSON.parse(localStorage.getItem(key));
    for(const k of Object.keys(prefs))if(typeof saved?.[k]==='boolean')prefs[k]=saved[k];
  }catch{}
  let frame,timer,slow=false,last,frames=[],listener;
  const box=document.createElement('details');
  box.className='setting-fold';
  const heading=document.createElement('summary');
  heading.textContent=studioText('模块管理与性能','Modules and performance');
  const note=document.createElement('p');
  note.textContent=studioText('应用后重新加载增强界面，未保存的外观预览会取消。','Applying reloads Studio and cancels unsaved appearance previews.');
  box.append(heading,note);
  const fields={};
  for(const [id,label] of Object.entries({
    dashboard:studioText('驾驶舱视图','Dashboard views'),workspace:studioText('工作空间','Workspace'),
    pet:studioText('桌宠','Pet'),stats:studioText('用量统计与预算','Usage and budgets'),
    low:studioText('低性能模式','Low power'),safe:studioText('安全模式 · 暂停全部增强','Safe mode · suspend enhancements'),
  })){
    const row=document.createElement('label'),input=document.createElement('input');
    fields[id]=input;input.type='checkbox';input.checked=prefs[id];
    row.style.display='block';row.append(input,label);box.append(row);
  }
  const apply=document.createElement('button'),meter=document.createElement('p');
  apply.className='entry';apply.type='button';apply.textContent=studioText('应用模块设置','Apply modules');
  apply.onclick=()=>{
    const settings=Object.fromEntries(Object.entries(fields).map(([k,input])=>[k,input.checked]));
    try {localStorage.setItem(key,JSON.stringify(settings));}
    catch {note.textContent=studioText('无法保存','Could not save');return;}
    locale.restart();
  };
  box.append(meter,apply);
  function measure(at){
    if(document.hidden||!document.hasFocus())return;
    if(last)frames.push(at-last);
    last=at;
    if(frames.length<12){frame=requestAnimationFrame(measure);return;}
    const mean=frames.reduce((s,v)=>s+v,0)/frames.length;
    const next=mean>32 || (slow&&mean>22);
    meter.textContent=studioText('平均帧耗时 ','Average frame ')+mean.toFixed(1)+' ms'+(next?studioText(' · 减少动画',' · reduced motion'):'');
    if(next!==slow){slow=next;listener?.();}
  }
  function sample(){
    cancelAnimationFrame(frame);
    if(document.hidden||!document.hasFocus())return;
    frames=[];last=0;frame=requestAnimationFrame(measure);
  }
  function watch(fn){
    listener=fn;
    if(prefs.low||prefs.safe)return;
    sample();timer=setInterval(sample,15000);
  }
  function fallback(){
    document.body.append(box);
    box.style.cssText='position:fixed;left:12px;bottom:12px;z-index:2147483647;padding:12px;border-radius:12px;background:#202033;color:white;max-width:280px;font:14px/1.6 system-ui';
    heading.textContent='Studio · '+heading.textContent;
  }
  return {prefs,box,watch,fallback,get reduced(){return slow||prefs.low;},
    dispose(){clearInterval(timer);cancelAnimationFrame(frame);listener=null;box.remove();}};
}
