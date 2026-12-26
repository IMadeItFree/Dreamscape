'use strict';
const el=x=>document.getElementById(x);
const bank=JSON.parse(Dream.catalog()),thumbs=[],stage=el('stage'),front=el('front'),photo=el('photo'),motion=el('motion'),list=el('list'),extent=el('extent'),tap=el('tap');
const c=front.getContext('2d'),fx=motion.getContext('2d');
let W,H,scale=1,ratio=2,dirty=true,queued=false,ready=false,scene=-1,sceneMode,lastFrame=0,anim=0,geometry,hidden=false,view,refreshButtons=true;
const {state,ui,act,answer,back}=Controller(Dream,bank,refresh,setTimeout);
function refresh(soft=false,animate=false){
 if(!soft)refreshButtons=true;
 if(!ready)return;
 if(!queued){queued=true;requestAnimationFrame(render)}
 if(animate&&state.motion&&front.animate)front.animate([{opacity:.42,transform:'translateY(6px)'},{opacity:1,transform:'translateY(0px)'}],{duration:215,easing:'ease-out'})
}
function rect(a,x,y,w,h){Object.assign(a.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'})}
function resize(){
 const w=window.innerWidth,h=window.innerHeight;
 if(!w||!h)return;
 const inset=JSON.parse(Dream.insets());
 scale=Math.min(1,w/320,h/560);
 W=Math.round(Math.min(w,h*.76,620)/scale);H=h/scale;
 ui.top=inset[0]/scale;ui.bottom=inset[1]/scale;
 stage.style.transform='scale('+scale+')';rect(stage,(w-W*scale)/2,0,W,H);
 ratio=Math.min(3,window.devicePixelRatio||1);
 front.width=Math.ceil(W*ratio);front.height=Math.ceil(H*ratio);c.setTransform(ratio,0,0,ratio,0,0);
 dirty=true;refresh()
}
function tick(time){
 anim=0;if(document.hidden||hidden)return;
 if(time-lastFrame>41||lastFrame===0){
  fx.clearRect(0,0,900,1080);World.motion(fx,state.index,state.motion?time*.001:1);
  lastFrame=time;
 }
 if(state.motion&&!view.vStart)anim=requestAnimationFrame(tick)
}
function sceneLayer(){
 let mode=ui.screen==='hide';
 const changed=scene!==state.index;
 if(!dirty&&!changed&&mode===sceneMode)return;
 dirty=false;sceneMode=mode;scene=state.index;
 geometry=layout(W,H,ui.screen,ui.top,ui.bottom);
 const {x,y,w,h}=geometry;
 rect(photo,x,y,w,h);rect(motion,x,y,w,h);
 const k=Math.min(1.35,w*ratio/900);
 motion.width=Math.ceil(900*k);motion.height=Math.ceil(1080*k);fx.setTransform(k,0,0,k,0,0);
 lastFrame=0;
 if(changed){
  photo.src=scene+'.webp';
  if(state.motion&&photo.animate)photo.animate([{opacity:.22},{opacity:1}],{duration:475,easing:'ease-out'})
 }
}
function buttons(){
 refreshButtons=false;
 tap.textContent='';extent.textContent='';
 list.style.display=view.vStart?'block':'none';
 if(view.vStart){
  rect(list,0,view.vStart,W,view.vEnd-view.vStart);
  rect(extent,0,0,W,view.vHeight);list.scrollTop=ui.scroll
 }
 for(const region of view.hits){
  const r=region;
  let e=document.createElement(r.range?'input':'button');
  rect(e,r.x,r.scroll?r.y+ui.scroll-view.vStart:r.y,r.w,r.h);
  e.setAttribute('aria-label',r.label);
  if(r.range){
   e.type='range';e.addEventListener('change',()=>refresh(false));e.min=0;e.max=100;e.value=r.value;e.addEventListener('input',()=>act(r.id,e.value))
  }else{
   if(r.pressed!==undefined)e.setAttribute('aria-pressed',String(r.pressed));
   e.addEventListener('click',()=>act(r.id))
  }
  (r.scroll?extent:tap).appendChild(e)
 }
 if(view.vStart&&Math.abs(list.scrollTop-ui.scroll)>1){ui.scroll=list.scrollTop;refresh(true)}
}
function render(){
 queued=false;if(!W)return;
 sceneLayer();
 document.body.style.background=state.black?'black':'#090b19';
 c.clearRect(0,0,W,H);view=drawPlayer(c,W,H,state,ui,bank,thumbs);
 if(refreshButtons)buttons();
 if(anim){cancelAnimationFrame(anim);anim=0}
 lastFrame=0;
 if(!view.vStart)tick(performance.now())
}
function sync(){
 const fresh=JSON.parse(Dream.state());
 Object.assign(state,fresh);refresh()
}
function message(msg){ui.toast=msg;refresh(true);setTimeout(()=>{ui.toast='';refresh(true)},3100)}
function suspend(v){hidden=v;if(!v){sync();resize()}}
function goBack(){if(ui.screen)back();else Dream.minimize()}
let down;
tap.addEventListener('touchstart',e=>{down=e.touches[0]},{passive:true});
tap.addEventListener('touchend',e=>{
 if(!down||!['','hide'].includes(ui.screen))return;
 let t=e.changedTouches[0],dx=t.clientX-down.clientX,dy=t.clientY-down.clientY;
 if(Math.abs(dx)>54&&Math.abs(dx)>Math.abs(dy)*1.6){e.preventDefault();act(dx<0?'next':'prev')}
 down=null
},{passive:false});
list.addEventListener('scroll',()=>{ui.scroll=list.scrollTop;refresh(true)},{passive:true});
window.addEventListener('resize',resize);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});
setInterval(()=>{
 if(!hidden&&!document.hidden&&state.remaining>0){state.remaining=Dream.remaining();refresh(true)}
},500);
for(let n=0;n<bank.scenes.length;n++){
 const im=new Image();im.onload=()=>refresh(true);im.src='t'+n+'.webp';thumbs.push(im)
}
function boot(){
 if(ready)return;ready=true;resize();
 if(state.motion&&front.animate)stage.animate([{opacity:0},{opacity:1}],{duration:480,easing:'ease-out'})
}
if(document.fonts)Promise.all([document.fonts.load('16px DM'),document.fonts.load('700 16px DM'),document.fonts.load('30px Lora')]).then(boot,boot);
setTimeout(boot,680);
