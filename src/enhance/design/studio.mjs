// Kept self-contained for injection into the desktop renderer.
export function createStudio() {
  function luminance(color) {
    const [r,g,b] = color.slice(1).match(/../g).map(pair => parseInt(pair,16)/255)
      .map(v => v <= .04045 ? v/12.92 : ((v+.055)/1.055)**2.4);
    return .2126*r+.7152*g+.0722*b;
  }
  function readable(base, wanted) {
    const a = luminance(base), b = luminance(wanted);
    return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5 ? wanted : a>.179?'#000000':'#ffffff';
  }
  // Read still image dimensions before allocating a decoder surface.
  function dimensions(bytes) {
    const v=new DataView(bytes);
    const tag=i=>String.fromCharCode(...new Uint8Array(bytes,i,4));
    if (v.getUint32(0)===0x89504e47 && tag(12)==='IHDR') return [v.getUint32(16),v.getUint32(20)];
    if (tag(0)==='RIFF' && tag(8)==='WEBP') {
      const u=i=>v.getUint16(i,true);
      if (tag(12)==='VP8X') return [1+u(24)+65536*v.getUint8(26),1+u(27)+65536*v.getUint8(29)];
      if (tag(12)==='VP8 ') return [u(26)&16383,u(28)&16383];
      if (tag(12)==='VP8L') return [1+(u(21)&16383),1+((v.getUint32(21,true)>>14)&16383)];
    }
    if (v.getUint16(0)===0xffd8) {
      for (let i=2;i+9<bytes.byteLength;) {
        if (v.getUint8(i++)!==255) break;
        while (v.getUint8(i)===255) i++;
        const marker=v.getUint8(i++), n=v.getUint16(i);
        if ([192,193,194].includes(marker)) return [v.getUint16(i+5),v.getUint16(i+3)];
        if (n<2 || marker===218) break;
        i+=n;
      }
    }
    throw Error('请使用 PNG、JPEG 或 WebP 静态图片');
  }
  async function upload(file) {
    if (file.size>12*1024*1024) throw Error('图片大小不能超过 12 MB');
    const [w,h]=dimensions(await file.slice(0,524288).arrayBuffer());
    if (!w || !h || Math.max(w,h)>8192 || w*h>24000000) throw Error('图片超过 8192 像素边长或 2400 万像素');
    const bitmap=await createImageBitmap(file);
    try {
      const canvas=document.createElement('canvas');
      for (const limit of [1440,1120,880,640,480]) {
        const scale=Math.min(1,limit/Math.max(bitmap.width,bitmap.height));
        canvas.width=Math.max(1,Math.round(bitmap.width*scale));
        canvas.height=Math.max(1,Math.round(bitmap.height*scale));
        canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
        const url=canvas.toDataURL('image/webp',.84);
        if (url.length<=180000 && url.startsWith('data:image/webp;')) return url;
      }
      throw Error('压缩后仍过大，请换一张图片');
    } finally { bitmap.close(); }
  }

  return {upload,readable,dimensions};
}
