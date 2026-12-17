// Pixel poses on a shared grid. Each frame is painted once, with fixed feet.
function pose(mode,i,small){
 const c=document.createElement('canvas');c.width=96;c.height=80
 const g=c.getContext('2d'),ink='#281e32',fur='#ffb867',purple='#75649b',dark='#423853'
 function r(x,y,w,h,color=ink){g.fillStyle=color;g.fillRect(x,y,w,h)}
 function oval(x,y,a,b,color){
   for(let j=-b;j<=b;j++){const n=Math.round(a*Math.sqrt(1-j*j/(b*b)));r(x-n,y+j,2*n+1,1,color)}
 }
 function o(x,y,a,b,color){oval(x,y,a+2,b+2,ink);oval(x,y,a,b,color)}
 const cheer=mode==='cheer',typing=mode==='typing'
 const lift=cheer?[0,2,5,6,6,4,2,0][i]:typing?i%2:Number(i<4)
 const y=29-lift
 if(!small){
   r(2,66,20,8);r(4,67,16,5,'#a99fff');r(4,60,19,6);r(6,61,16,4,fur)
   r(6,52,13,8);r(7,53,11,6,'#fff3dd');r(8,53,9,2,'#894835')
   for(let j=0;j<6;j++)r(11+Math.round(Math.sin(i+j)),50-j,2,1,'#fffbdf')
   r(79,59,14,12);r(81,60,10,9,'#fa9065');r(85,48,2,11)
   oval(82,51,5,3,'#53845c');oval(89,47,4,5,'#a8c453')
 }
 o(48,60,22,14,fur);o(50,54-lift,22,12,purple)
 o(32,71,7,3,'#9c5546');o(62,71,7,3,'#9c5546')
 for(const side of [-1,1]){
   const arm=cheer?[57,48,36,28,26,32,44,56][i]:60+(typing?((i+(side===1?1:0))%2)*3:0)
   const x=48+side*(cheer?30:16)
   for(let n=0;n<=6;n++)oval(Math.round(48+side*17+(x-48-side*17)*n/6),Math.round(54+(arm-54)*n/6),5,6,purple)
   o(x,arm,5,4,fur)
 }
 o(49,y-3,23,19,dark);oval(49,y-2,22,18,'#afa2df')
 o(48,y+2,23,16,fur);o(36,y+6,16,12,fur)
 for(const x of [34,59])o(x,y-13,4,4,'#a85942')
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
 g.font='bold 7px monospace';g.fillStyle='#89fffb';g.fillText('T3',65,y+2)
 r(22,58,33,13);r(24,59,29,10,dark);r(54,67,9,4);g.fillStyle='#d5cbff';g.fillText('T3',34,67)
 if(cheer)for(let j=0;j<8;j++){
   const x=(j*37+7)%94,t=(i*3+j*13)%36
   r(x,t,1,5,'#ffae29');r(x-2,t+2,5,1,'#ffae29')
 }
 return c
}
function animateCapy(){
 const canvases=[...document.querySelectorAll('canvas.pet')],cache=new Map()
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 let timer,mode='idle',frame=0
 function draw(){
   clearTimeout(timer)
   const still=reduced.matches||document.body.classList.contains('still')
   for(const c of canvases){
     const small=c.clientWidth<=80,i=still?({idle:0,typing:1,cheer:3})[mode]:frame
     const key=mode+i+small
     if(!cache.has(key))cache.set(key,pose(mode,i,small))
     const g=c.getContext('2d');g.clearRect(0,0,96,80);g.drawImage(cache.get(key),0,0)
   }
   if(!still&&!document.hidden){
     frame=(frame+1)%8
     timer=setTimeout(()=>{if(mode==='cheer'&&!frame)mode='idle';draw()},({idle:240,typing:100,cheer:150})[mode])
   }
 }
 reduced.onchange=draw;document.addEventListener('visibilitychange',draw)
 draw()
 return state=>{mode=state;frame=0;draw()}
}
