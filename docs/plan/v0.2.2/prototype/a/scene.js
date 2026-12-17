function scene(neon){
 const g=document.querySelector('#sky').getContext('2d')
 let seed=311
 const rand=()=> (seed=seed*16807%2147483647)/2147483647
 const r=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)}
 const sky=g.createLinearGradient(0,0,0,155)
 sky.addColorStop(0,neon?'#100e38':'#ffb575');sky.addColorStop(.7,neon?'#784be3':'#ffe9a5');sky.addColorStop(1,neon?'#ff65ac':'#ec8464')
 r(0,0,480,160,sky)
 for(let i=0;i<95;i++)r(rand()*480,rand()*90,neon?1:rand()*36,1,'#fff6db80')
 for(let y=-42;y<=42;y++){
   const w=Math.round(Math.sqrt(1764-y*y))
   if(!neon||y<5||y%5)r(358-w,64+y,w*2,1,neon?'#fc9bbf':'#fff9cb')
 }
 for(let j=0;j<3;j++){
   const tone=(neon?['#674abd','#32286e','#111336']:['#f9b071','#dc7756','#914453'])[j]
   for(let x=0;x<480;){
     let w=8+Math.floor(rand()*24),y=Math.floor(58+j*24+rand()*42)
     r(x,y,w,160-y,tone);r(x+2,y-4,5,5,tone)
     if(rand()>.6)r(x+5,y-16,1,17,tone)
     for(let a=x+2;a<x+w-2;a+=4)for(let b=y+4;b<150;b+=6)
       if(rand()>.59)r(a,b,2,2,neon?(rand()>.5?'#70efff':'#ff81b5'):'#ffe69c')
     x+=w+1
   }
 }
 if(neon){
   for(let i=0;i<55;i++)r(357-Math.floor(i/6),38+i*2,3+2*Math.floor(i/6),2,'#151636')
   r(358,19,1,109,'#89ffff')
   for(let radius of [27,36]){
     g.beginPath();g.ellipse(358,52,radius,radius/3,-.21,0,Math.PI*2);g.strokeStyle='#88fff7';g.stroke()
   }
 }else{
   for(let x of [264,441])r(x,0,5,150,'#995253')
   r(0,26,480,3,'#995253');r(0,132,480,28,'#ae6142');r(0,132,480,3,'#ffcf80')
 }
}
