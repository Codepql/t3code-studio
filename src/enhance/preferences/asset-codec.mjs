import { createStudio } from '../design/studio.mjs';
// v1 accepts data only. Use a closed schema and validate decoded image dimensions.
export function createAssetCodec(normalize) {
  const keys=['version','template','color','bgView','heroView','layout','effect','speed','strength',
    'primary','accent','ink','bg','hero','motion','layers'];
  const fields=['format','version','name','type','author','license','revision','value'];
  function visual(value,includeImages){
    const safe=normalize({workspace:value}).workspace;
    if(!safe)throw Error();
    return Object.fromEntries(keys.map(k=>[k,!includeImages&&['bg','hero'].includes(k)?'':safe[k]]));
  }
  function same(a,b){
    if(a===b)return true;
    if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)||Array.isArray(b))return false;
    return Object.keys(a).length===Object.keys(b).length &&
      Object.keys(b).every(k=>Object.hasOwn(a,k)&&same(a[k],b[k]));
  }
  async function pixel(src,pet){
    if(typeof src!=='string'||src.length>(pet?1499999:180000) ||
      !/^data:image\/(png|gif|webp);base64,[a-zA-Z0-9+/]+={0,2}$/.test(src)||
      (!pet&&!src.startsWith('data:image/webp;'))) throw Error();
    const bytes=Uint8Array.from(atob(src.split(',')[1]),c=>c.charCodeAt(0));
    let width,height;
    if(src.startsWith('data:image/gif;')){
      const v=new DataView(bytes.buffer);
      if(v.getUint32(0)!==0x47494638 || ![0x3761,0x3961].includes(v.getUint16(4)))throw Error();
      width=v.getUint16(6,true);height=v.getUint16(8,true);
    }else {
      const header=new DataView(bytes.buffer);
      if(src.startsWith('data:image/png;')){
        if(header.getUint32(0)!==0x89504e47||header.getUint32(4)!==0x0d0a1a0a)throw Error();
      }else if(header.getUint32(0)!==0x52494646||header.getUint32(8)!==0x57454250)throw Error();
      [width,height]=createStudio().dimensions(bytes.buffer);
    }
    if(!width||!height||width>2048||height>7680||width*height>6000000)throw Error();
    const img=new Image();
    try{
      img.src=src;await img.decode();
      if(img.naturalWidth!==width||img.naturalHeight!==height)throw Error();
    }finally{img.removeAttribute('src');}
  }
  async function validate(pkg){
    if(pkg?.format!=='t3code-studio-resource'||pkg.version!==1||
      !['pet','bg','hero','theme'].includes(pkg.type)||
      Object.keys(pkg).some(k=>!fields.includes(k))||
      !Number.isSafeInteger(pkg.revision)||pkg.revision<1)throw Error();
    for(const k of ['name','author','license']){
      const text=pkg[k];
      if(typeof text!=='string'||!text.trim()||text.length>80||/[\\/:<>\x00-\x1f]|\.\./.test(text))throw Error();
    }
    if(pkg.type==='theme'){
      const safe=visual(pkg.value,true);
      if(!same(pkg.value,safe))throw Error();
      for(const src of [safe.bg,safe.hero])if(src)await pixel(src,false);
    }else await pixel(pkg.value,pkg.type==='pet');
    return pkg;
  }
  return {validate,visual};
}
