const $=s=>document.querySelector(s)
const body=document.body, pet=$('#buddy'), panel=$('aside'), input=$('textarea'), play=animateCapy()
let state='idle',started=0, elapsed=0
function tick(){
 if(state==='typing')elapsed=Math.floor((Date.now()-started)/1000)
 const label={idle:'空闲',typing:'工作中',cheer:'已完成'}[state]
 $('#status').textContent=label+' · '+elapsed+' 秒 · 活跃 '+Number(state==='typing')
}
function change(next){
 state=next
 if(next==='idle')elapsed=0
 if(next==='typing')started=Date.now()
 play(next);tick()
 $('#done').disabled=next!=='typing'
 $('#reply').textContent=next==='typing'?'卡皮正在敲键盘…':'任务完成，回来看看吧！'
}
setInterval(tick,1000)
$('#theme').onchange=e=>{
 const neon=e.target.selectedIndex===1
 body.classList.toggle('neon',neon);scene(neon)
 $('#edition').textContent=neon?'05　/　NEON CITY':'08　/　CAPY STUDIO'
 $('h1').textContent=neon?'SYSTEM ONLINE':'别急，先喝口咖啡。'
 $('#sub').textContent=neon?'初始化完成，等待你的下一条指令。':'Bug 总会解决的，实在不行明天再说。'
}
for(const [id,cls] of [['width','narrow'],['guide','guides'],['motion','still']]){
 $('#'+id).onclick=e=>{
   const on=body.classList.toggle(cls)
   e.currentTarget.setAttribute('aria-pressed',on)
   if(cls==='still')play(state)
 }
}
input.oninput=()=>$('#hint').textContent=input.value?'输入中 · 本地模拟':'仅在本地演示'
$('nav').onclick=e=>{if(e.target.dataset.text){input.value+=e.target.dataset.text;input.oninput();input.focus()}}
$('form').onsubmit=e=>{
 e.preventDefault()
 if(!input.value.trim())return
 $('#message').textContent=input.value
 $('#home').hidden=true;$('#chat').hidden=false
 input.value='';input.oninput();change('typing')
}
$('#done').onclick=()=>{tick();change('cheer')}
$('#reset').onclick=()=>{
 $('#home').hidden=false;$('#chat').hidden=true
 input.value='';input.oninput();change('idle')
}
const clamp=(x,max)=>Math.max(0,Math.min(x,max))
function position(){
 if(panel.hidden)return
 const b=pet.getBoundingClientRect(),w=panel.offsetWidth,h=panel.offsetHeight
 const x=b.left>w?b.left-w:b.right+w<=innerWidth?b.right:b.left
 const y=x===b.left?(b.top>=h?b.top-h:b.bottom):b.bottom-h
 panel.style.left=clamp(x,innerWidth-w)+'px'
 panel.style.top=clamp(y,innerHeight-h)+'px'
}
function show(on){
 panel.hidden=!on;pet.setAttribute('aria-expanded',on);position()
}
let drag,moved=false
function move(x,y){
 pet.style.left=clamp(x,innerWidth-pet.offsetWidth)+'px'
 pet.style.top=clamp(y,innerHeight-pet.offsetHeight)+'px'
 pet.style.right=pet.style.bottom='auto';position()
}
pet.onpointerdown=e=>{
 moved=false;drag=[e.clientX,e.clientY,pet.offsetLeft,pet.offsetTop];pet.setPointerCapture(e.pointerId)
}
pet.onpointermove=e=>{
 if(!drag)return
 const dx=e.clientX-drag[0],dy=e.clientY-drag[1]
 if(Math.hypot(dx,dy)>4)moved=true
 if(moved)move(drag[2]+dx,drag[3]+dy)
}
pet.onlostpointercapture=()=>drag=null
pet.onclick=e=>{if(!moved||!e.detail)show(panel.hidden)}
window.onresize=()=>move(pet.offsetLeft,pet.offsetTop)
$('#more').onclick=e=>{
 const detail=$('#detail');detail.hidden=!detail.hidden
 e.target.textContent=detail.hidden?'完整模式':'极简模式';position()
}
$('#back').onclick=()=>{show(false);input.focus()}
$('#close').onclick=()=>{show(false);pet.focus()}
document.onkeydown=e=>{if(e.key==='Escape'&&!panel.hidden)$('#close').click()}
document.onpointerdown=e=>{if(!panel.contains(e.target)&&!pet.contains(e.target))show(false)}
scene(false);change('idle')
