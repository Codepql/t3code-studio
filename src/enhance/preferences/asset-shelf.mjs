import { createAssetCodec } from './asset-codec.mjs';
import { studioText } from '../overlay.mjs';

// Metadata is loaded separately. Only the selected item's pixels enter the UI.
export function createAssetShelf(parent,make,appearance,workspace,pet) {
  const t=studioText, box=make('details','','setting-fold');
  const labels={theme:t('主题','Theme'),bg:t('背景图','Background'),hero:t('主体图','Hero'),pet:t('桌宠','Pet')};
  const name=make('input'), types=make('select'), items=make('select'), preview=make('img'), status=make('p','','footnote');
  name.placeholder=t('素材名称','Asset name');name.maxLength=48;
  name.setAttribute('aria-label',name.placeholder);
  types.setAttribute('aria-label',t('类型','Type'));
  items.setAttribute('aria-label',t('已保存素材','Saved assets'));
  status.setAttribute('role','status');
  for(const [key,label] of Object.entries(labels))types.add(new Option(label,key));
  for(const input of [types,name,items])input.style.cssText='width:100%;box-sizing:border-box;margin:4px 0;color:inherit;background:var(--enhance-bg);padding:5px';
  preview.style.cssText='width:100%;max-height:128px;object-fit:contain';preview.alt='';
  const tools=make('div','','choices'), actions=make('div','','choices');
  box.append(make('summary',t('本机素材库','Local assets')),types,name,tools,items,preview,actions,status);
  parent.append(box);
  let connection,closed=false,selected,serial=0;
  function open(){
    if(closed)throw Error();
    return connection??=new Promise((resolve,reject)=>{
      const req=indexedDB.open('t3code-studio-assets',1);
      req.onupgradeneeded=()=>{for(const id of ['catalog','content'])req.result.createObjectStore(id);};
      req.onerror=()=>{connection=null;reject(req.error);};
      req.onsuccess=()=>resolve(req.result);
    });
  }
  async function read(table,id){
    const db=await open();
    return new Promise((resolve,reject)=>{
      const store=db.transaction(table).objectStore(table);
      const req=id?store.get(id):store.getAll();
      req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
    });
  }
  async function write(entry,body){
    const db=await open();
    await new Promise((resolve,reject)=>{
      const tx=db.transaction(['catalog','content'],'readwrite');
      for(const [key,value] of [['catalog',entry],['content',body]]){
        const store=tx.objectStore(key);
        if(body===null)store.delete(entry.id);else if(value!==undefined)store.put(value,entry.id);
      }
      tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);
    });
    await list(entry.id);
  }
  function release(){serial++;selected=null;preview.removeAttribute('src');preview.hidden=true;}
  function failure(){status.textContent=t('操作失败，请检查素材格式和存储空间。','Check the asset format and local storage.');}
  async function show(){
    release();
    const row=items.selectedOptions[0]?.entry;
    if(!row)return;
    const token=serial;
    const body=await read('content',row.id);
    if(token!==serial||closed||!box.open)return;
    selected={row,body};
    include.checked=false;
    meta.author.value=row.author??'';
    meta.license.value=row.license??'';
    meta.revision.value=row.revision??1;
    const src=row.type==='theme'?workspace.thumbnail(body.value):body.value;
    if(src){preview.src=src;preview.hidden=false;}
    status.textContent=row.name+' · '+labels[row.type];
  }
  async function list(id){
    const rows=await read('catalog');
    if(closed||!box.open)return;
    items.replaceChildren();
    for(const row of rows.sort((a,b)=>Number(b.star)-Number(a.star)||a.name.localeCompare(b.name))){
      const opt=new Option((row.star?'★ ':'')+labels[row.type]+' · '+row.name,row.id);
      opt.entry=row;items.add(opt);
    }
    if(rows.some(row=>row.id===id))items.value=id;
    await show();
  }
  function add(group,label,handler){
    const b=make('button',label,'entry');b.type='button';
    b.onclick=async()=>{
      b.disabled=true;status.textContent='';
      try {
        if(group===actions&&!selected){status.textContent=t('请选择素材','Select an asset');return;}
        await handler(selected);
      } catch {failure();} finally {b.disabled=false;}
    };
    group.append(b);return b;
  }
  add(tools,t('保存当前素材','Capture current'),async()=>{
    const type=types.value, space=workspace.currentSpace();
    const value=type==='pet'?pet.image:type==='theme'?space:space[type];
    if(!value){status.textContent=t('请先在对应设置中上传图片。','Upload an image in settings first.');return;}
    const row={id:crypto.randomUUID(),name:name.value.trim()||labels[type],type,star:false};
    await write(row,{value});name.value='';
  });
  function apply(row,body){
    if(row.type==='pet')pet.setImage(body.value);
    else workspace.useAsset(row.type,body.value);
    status.textContent=row.type==='pet'?t('桌宠已切换。','Pet changed.'):t('已预览，保存更改后保留。','Previewing. Save to keep.');
  }
  add(actions,t('使用','Use'),({row,body})=>apply(row,body));
  add(actions,t('收藏 / 取消','Toggle favorite'),({row})=>write({...row,star:!row.star}));
  add(actions,t('重命名','Rename'),({row})=>{
    if(name.value.trim())return write({...row,name:name.value.trim()});
    name.focus();
  });
  add(actions,t('移除','Remove'),async({row})=>{
    if(window.confirm(t('移除库中副本？已应用的素材仍会保留。','Remove the library copy? Applied assets are kept.'))){
      await write(row,null);status.textContent=t('已移除','Removed');
    }
  });
  const codec=createAssetCodec(value=>appearance.normalize(value));
  const packs=make('details','','setting-fold'), file=make('input');
  packs.append(make('summary',t('资源包 · v1','Resource packs · v1')));
  const meta={};
  for(const [key,label] of [['author',t('作者','Author')],['license',t('授权说明','License')],['revision',t('修订号','Revision')]]){
    const input=meta[key]=make('input');
    input.setAttribute('aria-label',label);input.placeholder=label;input.maxLength=80;
    if(key==='revision'){input.type='number';input.min=1;input.value=1;}
    input.style.cssText='box-sizing:border-box;width:100%;margin:3px 0';
    packs.append(input);
  }
  const include=make('input'),permission=make('label',t('包含图片（请确认分享权限）','Include images with permission'));
  include.type='checkbox';permission.prepend(include);
  const buttons=make('div','','choices');
  packs.append(permission,buttons);
  box.insertBefore(packs,status);
  file.type='file';file.accept='.json';file.hidden=true;packs.append(file);
  add(buttons,t('导出','Export'),async choice=>{
    if(!choice)throw Error();
    const {row,body}=choice;
    if(row.type!=='theme'&&!include.checked){
      status.textContent=t('请确认图片分享权限。','Confirm permission to share images.');return;
    }
    const pkg=await codec.validate({format:'t3code-studio-resource',version:1,type:row.type,name:row.name,
      author:meta.author.value.trim(),license:meta.license.value.trim(),revision:Number(meta.revision.value),
      value:row.type==='theme'?codec.visual(body.value,include.checked):body.value});
    const blob=new Blob([JSON.stringify(pkg)],{type:'application/json'});
    const url=URL.createObjectURL(blob),link=make('a');
    link.href=url;link.download='studio-'+row.type+'-v'+pkg.revision+'.json';
    try{link.click();}finally{setTimeout(()=>URL.revokeObjectURL(url),1000);include.checked=false;}
  });
  add(buttons,t('导入或升级','Import / update'),()=>file.click());
  file.onchange=async()=>{
    const input=file.files?.[0];file.value='';
    if(!input)return;
    try {
      if(input.size>1550000)throw Error();
      const pkg=await codec.validate(JSON.parse(await input.text()));
      const catalog=await read('catalog');
      const old=catalog.find(item=>item.type===pkg.type&&item.author===pkg.author&&item.name===pkg.name);
      if(old&&old.revision>=pkg.revision){
        status.textContent=t('同名资源版本相同或更高。','This version or newer is already installed.');return;
      }
      if(closed||!window.confirm([old?t('升级素材','Update asset'):t('导入素材','Import asset'),
        pkg.name,pkg.author,pkg.license,'v'+pkg.revision].join(' · ')))return;
      const row={id:old?.id??crypto.randomUUID(),star:old?.star??false,type:pkg.type,name:pkg.name,
        revision:pkg.revision,author:pkg.author,license:pkg.license};
      const previous=old?{row:old,value:(await read('content',old.id)).value}:null;
      await write(row,{value:pkg.value,previous});
    }catch{failure();}
  };
  add(buttons,t('回退素材','Roll back asset'),async choice=>{
    const old=choice?.body.previous;
    if(!old){status.textContent=t('没有上一版素材。','No earlier revision.');return;}
    await write({...old.row,star:choice.row.star},{value:old.value});
  });
  items.onchange=()=>show().catch(failure);
  box.ontoggle=()=>{if(box.open)list().catch(failure);else release();};
  return ()=>{closed=true;release();connection?.then(db=>db.close()).catch(()=>{});};
}
