import { studioText } from '../overlay.mjs';

export function studioBackup(storage) {
  const pet=['capy-v1','capy-messages-v1','pet-image'];
  const theme=['appearance','theme-library','watermark-alpha','keepsake-folded'];
  const keys=[...pet,...theme,'signal-mode','usage-collapsed','language'];
  const prefix='t3code-enhance:';
  function snapshot() {
    const values={};
    for(const key of keys){
      const value=storage.getItem(prefix+key);
      if(value!==null)values[key]=value;
    }
    return {format:'t3code-studio',version:1,values};
  }
  function restore(record, scope='all') {
    if(!['all','pet','theme'].includes(scope))throw Error('Invalid scope');
    const values=record?.values;
    if(record?.format!=='t3code-studio'||record.version!==1||!values||Object.getPrototypeOf(values)!==Object.prototype)
      throw Error('Invalid Studio backup');
    for(const [key,value] of Object.entries(values)){
      if(!keys.includes(key)||typeof value!=='string')throw Error('Invalid setting');
      if(['appearance','capy-v1','capy-messages-v1','theme-library'].includes(key)){
        const parsed=JSON.parse(value);
        if(key==='theme-library'?!Array.isArray(parsed):!parsed||Object.getPrototypeOf(parsed)!==Object.prototype)
          throw Error('Invalid preferences');
      }
      if(key==='language'&&!['auto','en','zh-CN'].includes(value))throw Error('Invalid language');
      if(key==='signal-mode'&&!['wave','bars','pulse'].includes(value))throw Error('Invalid signal mode');
      if(key==='pet-image'&&(value.length>1500000||!/^data:image\/(png|gif|webp);base64,[a-zA-Z0-9+/]+=*$/.test(value)))
        throw Error('Invalid pet image');
    }
    const before=snapshot().values;
    const selected=scope==='pet'?pet:scope==='theme'?theme:keys;
    function write(source){
      for(const key of selected)storage.removeItem(prefix+key);
      for(const key of selected)if(Object.hasOwn(source,key))storage.setItem(prefix+key,source[key]);
    }
    try{write(values);}catch(error){write(before);throw error;}
  }
  return {snapshot,restore};
}

export function backupControls(parent,make,restart) {
  const box=make('details','','setting-fold');
  box.append(make('summary',studioText('配置备份与重置','Backup and reset')));
  const file=make('input'),status=make('p','','footnote');
  file.type='file';file.accept='.json';file.hidden=true;
  const action=(label,run)=>{
    const button=make('button',label,'entry');
    button.type='button';
    button.onclick=()=>{try{run(studioBackup(localStorage));}catch{status.textContent=studioText('操作失败','Operation failed');}};
    box.append(button);
  };
  action(studioText('导出全部偏好','Export preferences'),store=>{
    const link=make('a');
    link.href=URL.createObjectURL(new Blob([JSON.stringify(store.snapshot())],{type:'application/json'}));
    link.download='studio-private.json';link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),2000);
  });
  const confirmChange=()=>confirm(studioText('替换所选的已保存偏好并重启增强？','Replace saved preferences and restart Studio?'));
  action(studioText('导入备份','Restore backup'),()=>file.click());
  file.onchange=async()=>{
    const source=file.files?.[0];file.value='';
    if(!source||!confirmChange())return;
    try{
      if(source.size>16000000)throw Error();
      studioBackup(localStorage).restore(JSON.parse(await source.text()));
      restart();
    }catch{status.textContent=studioText('备份无效或空间不足','Invalid backup or insufficient storage');}
  };
  for(const [scope,label] of [['pet',studioText('重置桌宠','Reset pet')],['theme',studioText('重置主题','Reset themes')],['all',studioText('重置全部','Reset all')]]){
    action(label,store=>{
      if(!confirmChange())return;
      store.restore({format:'t3code-studio',version:1,values:{}},scope);
      restart();
    });
  }
  box.append(file,status,make('p',studioText('备份含自定义图片与提示词，请勿公开分享。','Private backup includes images and prompts.'),'footnote'));
  parent.append(box);
}
