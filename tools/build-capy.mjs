import fs from 'node:fs';
import {deflateSync,crc32} from 'node:zlib';

// 8 columns per action, full and compact sheets stacked vertically.
const modes=['idle','typing','cheer','thinking','busy','ask','fail','sleep','hover','love','drag','coffee','low','hot','offline','peek'];
const width=96*8,height=80*modes.length*6,stride=width+1;
const pixels=Buffer.alloc(stride*height);
const glyphs={T:'111010010010010',3:'111001111001111',Z:'111001010100111','!':'010010010000010','?':'111001011000010'};
// Palette 0 is transparent, 1 is the recolorable classic hoodie.
const palette=['#000000','#75649b'];
function pose(mode,i,small,outfit){
 const ink='#281e32',fur='#ffb867',purple=['#75649b','#e77b9c','#343574'][outfit],dark='#423853';
 const ox=i*96,oy=(modes.indexOf(mode)+(outfit*2+Number(small))*modes.length)*80;
 const drop=mode==='peek'?[59,46,28,15,7,3,1,0][i]:0;
 function r(x,y,w,h,color=ink){
   y+=drop;
   let index=palette.indexOf(color);
   if(index<0)index=palette.push(color)-1;
   for(let j=Math.max(0,y);j<Math.min(80,y+h);j++)
     for(let k=Math.max(0,x);k<Math.min(96,x+w);k++)pixels[(j+oy)*stride+1+k+ox]=index;
 }
 function text(str,x,y,color){
   for(const ch of str){
     [...glyphs[ch]].forEach((v,j)=>{if(v==='1')r(x+j%3,y+Math.floor(j/3),1,1,color)});
     x+=4;
   }
 }
 function oval(x,y,a,b,color){
   for(let j=-b;j<=b;j++){const n=Math.round(a*Math.sqrt(1-j*j/(b*b)));r(x-n,y+j,2*n+1,1,color)}
 }
 function o(x,y,a,b,color){oval(x,y,a+2,b+2,ink);oval(x,y,a,b,color)}
 const cheer=mode==='cheer',typing=mode==='typing'||mode==='busy'
 const lift=cheer?[0,2,5,6,6,4,2,0][i]:typing?i%2:Number(i<4)
 const y=29-lift+(['sleep','fail'].includes(mode)?11:mode==='hover'?-4:0)
 if(!small){
   r(2,66,20,8);r(4,67,16,5,'#a99fff');r(4,60,19,6);r(6,61,16,4,fur)
   r(6,52,13,8);r(7,53,11,6,'#fff3dd');r(8,53,9,2,'#894835')
   for(let j=0;j<6;j++)r(11+Math.round(Math.sin(i+j)),50-j,2,1,'#fffbdf')
   r(79,59,14,12);r(81,60,10,9,'#fa9065');r(85,48,2,11)
   oval(82,51,5,3,'#53845c');oval(89,47,4,5,'#a8c453')
 }
 o(48,60,22,14,fur);o(50,54-lift,22,12,purple)
 o(32,mode==='drag'?67+i%4:71,7,3,'#9c5546');o(62,mode==='drag'?71-i%4:71,7,3,'#9c5546')
 for(const side of [-1,1]){
   const arm=cheer?[57,48,36,28,26,32,44,56][i]:60+(typing?((i+(side===1?1:0))%2)*3:0)
   const x=48+side*(cheer?30:16)
   for(let n=0;n<=6;n++)oval(Math.round(48+side*17+(x-48-side*17)*n/6),Math.round(54+(arm-54)*n/6),5,6,purple)
   o(x,arm,5,4,fur)
 }
 o(49,y-3,23,19,dark);oval(49,y-2,22,18,'#afa2df')
 o(48,y+2,23,16,fur);o(36,y+6,16,12,fur)
 for(const x of [34,59])o(x,y-13+(mode==='love'?i%3:0),4,4,'#a85942')
 oval(39,y-6,10,6,fur)
 oval(36,y+7,10,9,'#d88755')
 r(31,y+1,3,2);r(38,y+1,3,2);r(35,y+6,1,6);r(33,y+11,5,1)
 r(50,y+5,6,2,'#ff8060')
 for(const x of [30,51]){
   r(x,y-3,5,2)
   if(cheer||(!typing&&i===6))r(x+1,y-4,3,1)
   else r(x+2,y-2,2,1)
 }
 o(69,y,7,10,dark);oval(69,y,6,8,'#554d77')
 text('T3',66,y-2,i<4?'#89fffb':'#defeff')
 r(22,58,33,13);r(24,59,29,10,dark);r(54,67,9,4);text('T3',35,62,'#d5cbff')
 if(cheer)for(let j=0;j<8;j++){
   const x=(j*37+7)%94,t=(i*3+j*13)%36
   r(x,t,1,5,'#ffae29');r(x-2,t+2,5,1,'#ffae29')
 }
 const bob=i%3,white='#fff1d9';
 if(mode==='busy')for(let j=0;j<4;j++){const x=13+(j*21+i*7)%70;r(x,51-bob*2,2,3,'#ffb327');r(x-1,53-bob*2,4,1,white)}
 if(mode==='thinking'){
   o(43,48+bob,5,4,fur);
   for(let j=0;j<=i%4;j++)r(4+j*4,20,3,3,'#9688ed');
 }
 if(mode==='sleep'){r(29,y-3,6,3,fur);r(50,y-3,6,3,fur);r(29,y,6,1);r(50,y,6,1);text('ZZZ',70,16-bob,'#ac9afd')}
 if(mode==='ask'){r(75,36,2,23);r(67,19+bob,21,18);r(69,21+bob,17,14,'#ffc34e');text('!',76,25+bob,ink)}
 if(mode==='fail'||mode==='hot'){
   for(let j=0;j<6;j++)oval(25+Math.round(Math.sin(i+j)*2),54-j*3,2,2,mode==='fail'?'#756c89':'#ff845d');
   if(mode==='fail'){r(31,62,14,2,'#ff646c');r(35,60,6,6,'#ff646c')}
 }
 if(mode==='love'){for(const x of [8,80]){r(x,11-bob,4,5,'#ff6498');r(x+6,11-bob,4,5,'#ff6498');for(let j=0;j<5;j++)r(x+j,15+j-bob,10-j*2,1,'#ff6498')}}
 if(mode==='coffee'){r(41,41+bob,15,12);r(42,42+bob,13,10,white);r(43,42+bob,11,2,'#8c4432');o(55,50+bob,4,3,fur)}
 if(outfit===1){
   // Five-petal hair clip and loose petals, anchored to the ear.
   for(const [dx,dy] of [[0,-5],[5,-1],[3,5],[-3,5],[-5,-1]]){
     oval(62+dx,y-10+dy,3,3,'#b23f68');
     oval(62+dx,y-11+dy,2,2,'#ffcadb');
   }
   oval(62,y-10,2,2,'#ffe18b');
   for(let n=0;n<4;n++){
     const px=(n%2?81:5)+[0,2,4,5,4,2,0,-1][(n+i)%8];
     const py=(i*8+n*17)%64;
     oval(px,py,2,1,'#ff99bd');r(px+1,py-2,2,2,'#ffdeeb');
   }
   r(62,52-lift,3,4,'#fff2db');r(58,52-lift,3,4,'#fff2db');
 }
 if(outfit===2){
   // Mechanical headset, two mirrored lenses and a moving reflection.
   r(22,y-7,40,9,'#231c46');r(23,y-6,38,6,'#4073aa');
   for(const x of [24,45]){
     r(x,y-6,14,7,'#1d285a');r(x,y,14,1,'#51fcff');
     r(x+i+1,y-5,3,3,'#8adeff');r(x+i,y-2,2,2,'#5c8eff');
   }
   r(63,y-9,13,2,'#53ffef');r(74,y-15,2,7,'#7865ec');r(73,y-16,4,3,'#ff75db');
   r(64,y+8,10,2,'#53ffef');r(56,51,11,2,'#47f2fc');
   for(const x of [10,84])for(let j=0;j<6;j++){
     const dx=[1,-1,0,2,3,2,0,-1][(i+j)%8];
     r(x+dx,22+j*3,2,4,j%2?'#a884ff':'#4ffff9');
   }
 }
 if(mode==='sleep'){
   // Patchwork blanket. The top hem moves with the breathing cycle.
   const edge=55-lift;
   oval(47,65,29,11,ink);oval(47,65,27,10,purple);
   r(23,edge,49,15,purple);
   for(let x=26;x<71;x+=9)r(x,edge+3,2,15,'#fff1d9');
   for(const dy of [7,13])r(22,edge+dy,51,1,'#fff1d9');
   r(21,edge,53,4,'#ffebc1');r(21,edge+4,53,1,'#b78585');
 }
 if(mode==='low'){r(61,46+bob,21,15);r(63,48+bob,17,11,'#ae5544');r(74,51+bob,7,5,fur);text('!',69,50+bob,white)}
 if(mode==='offline'){r(59,57,18,2);r(74,53,6,8,dark);r(80,54,4,2);r(80,58,4,2);text('?',81,37-bob,white)}
}
for(let outfit=0;outfit<3;outfit++)for(const small of [false,true])for(const mode of modes)for(let i=0;i<8;i++)pose(mode,i,small,outfit);
function chunk(name,data){
 const body=Buffer.concat([Buffer.from(name),data]),out=Buffer.alloc(body.length+8);
 out.writeUInt32BE(data.length);body.copy(out,4);out.writeUInt32BE(crc32(body),body.length+4);return out;
}
const header=Buffer.alloc(13);
header.writeUInt32BE(width);header.writeUInt32BE(height,4);header[8]=8;header[9]=3;
const colors=Buffer.from(palette.map(c=>c.slice(1)).join(''),'hex');
fs.writeFileSync(new URL('../src/enhance/design/capy.png',import.meta.url),Buffer.concat([
 Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',header),chunk('PLTE',colors),chunk('tRNS',Buffer.from([0])),chunk('IDAT',deflateSync(pixels)),chunk('IEND',Buffer.alloc(0))
]));
