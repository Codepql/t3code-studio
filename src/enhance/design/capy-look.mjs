// Both renderers use the same generated indexed PNG. Change the classic hoodie
// in the palette only: leave compressed frame data and transparent index 0 intact.
export function tintCapy(bytes, color) {
  if (!/^#[0-9a-f]{6}$/i.test(color) || bytes[25]!==3) return bytes;
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  if(view.getUint32(37)!==0x504c5445)return bytes;
  const end=41+view.getUint32(33);
  if(end<47||end+4>bytes.length)return bytes;
  for(let i=0;i<3;i++)bytes[44+i]=parseInt(color.slice(1+i*2,3+i*2),16);
  let crc=-1;
  for(let i=37;i<end;i++){
    crc^=bytes[i];
    for(let j=0;j<8;j++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);
  }
  view.setUint32(end,~crc>>>0);
  return bytes;
}

export function capyLook(prefs,space,template) {
  if(prefs.link==='off')return {outfit:0,tint:''};
  if(prefs.link==='fixed')return {outfit:prefs.outfit,tint:''};
  if(!space?.enabled)return {outfit:0,tint:''};
  const accent=space.accent||space.primary||template?.accent||space.color||'';
  if(prefs.link==='color')return {outfit:0,tint:accent};
  if(space.template==='custom'&&accent){
    const [r,g,b]=accent.slice(1).match(/../g).map(c=>parseInt(c,16));
    if(r>g+30&&b>g+10)return {outfit:1,tint:''};
    if(b>r+30&&b>g-20)return {outfit:2,tint:''};
  }
  if(space.template==='sakura')return {outfit:1,tint:''};
  if(space.template==='cyberpunk')return {outfit:2,tint:''};
  return {outfit:0,tint:space.template==='capybara'?'':accent};
}
