'use strict';
/* Shared player/view renderer. Coordinates in CSS pixels. Each tap region is also
   an accessible DOM button or slider, supplied by the Android host page. */
function drawPlayer(c,W,H,state,ui,bank,thumbs){
 const pi=Math.PI, {sin,cos,min,max,round,ceil}=Math;
 const {scenes,sounds}=bank, {index,title,vol,master,playing,saved,remaining,fade,black,motion}=state;
 const {screen,solo,selected,deleteId}=ui, top=ui.top||0, bottom=ui.bottom||0;
 const active=Object.keys(vol).map(Number), layerList=active.map(n=>sounds[n].name);
 const equal=m=>m.index===index&&JSON.stringify(m.vol)===JSON.stringify(vol);
 const loved=saved.findIndex(equal), amt=active.length;
 const hits=[],A='#cbb7ff',B='#f4f0ff',gray='#aaaac4',mid=black?'#121218':'#1b1c31',base=black?'#000000':'#090b19',sheet=black?'#000000':'#101122',stroke='#ffffff15';
 const M=W/2,compact=H-top-bottom<680,zoom=min(1,W/378,(H-top-bottom)/670),textScale=min(1,W/368);

 function hit(label,x,y,w,h,id,extra={}){hits.push({label,x,y,w,h,id,...extra})}
 function fadeG(y,end,...cols){let g=c.createLinearGradient(0,y,0,end);cols.forEach((v,i)=>g.addColorStop(i/(cols.length-1),v));return g}
 function rr(x,y,w,h,r,f,b,lw=1){
  r=min(w/2,h/2,r);c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();
  if(f){c.fillStyle=f;c.fill()}if(b){c.strokeStyle=b;c.lineWidth=lw;c.stroke()}
 }
 function circle(x,y,r,f,b,lw=1){rr(x-r,y-r,r*2,r*2,r,f,b,lw)}
 function label(t,x,y,size,color=B,align='center',face='normal',width=W-30){
  c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.font=(face==='bold'?'700 ':'')+size+'px '+(face==='serif'?'Lora':'DM');
  t=String(t);let cut=t.length;
  while(cut>1&&c.measureText(t).width>width){t=t.slice(0,--cut).trimEnd()+'…'}
  c.fillText(t,x,y+.5)
 }
 function line(x,y,xx,yy,col,w=1){c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.strokeStyle=col;c.lineWidth=w;c.stroke()}
 const paths={
  logo:'M19.8 15.7A9.1 9.1 0 0 1 8.25 3.6a9.7 9.7 0 1 0 11.55 12.1ZM16 1Q16 6 21 6Q16 6 16 11Q16 6 11 6Q16 6 16 1M22 9Q22 11.5 24.5 11.5Q22 11.5 22 14Q22 11.5 19.5 11.5Q22 11.5 22 9',
  play:'M6 4.6Q6 1.9 8.4 3.2L21 10.5Q23.3 12 21 13.5L8.4 20.8Q6 22.1 6 19.4Z',
  pause:'M5 4Q5 3 6 3H9Q10 3 10 4V20Q10 21 9 21H6Q5 21 5 20ZM14 4Q14 3 15 3H18Q19 3 19 4V20Q19 21 18 21H15Q14 21 14 20Z',
  next:'M4 5Q4 3.35 5.7 4.25L16 10.94Q17.2 12 16 13.06L5.7 19.75Q4 20.65 4 19ZM18 5Q18 4 19 4H19.6Q20.6 4 20.6 5V19Q20.6 20 19.6 20H19Q18 20 18 19Z',
  heart:'M12 20.7C10 19 2 13.7 2 8.7A5.4 5.4 0 0 1 12 6.1A5.4 5.4 0 0 1 22 8.7C22 13.7 14 19 12 20.7Z',
  timer:'M15.5 4.9A9 9 0 1 1 8.5 4.9M12 8v5l3 1.5M10 2h4',
  scenes:'M2 18.5 8.8 7 15.6 18.5H2ZM12 12l3-4.4 7 10.9h-6.4M13 4a2 2 0 1 1 4 0a2 2 0 1 1-4 0',
  wave:'M2 10v4M6 6v12M10 2v20M14 7v10M18 4v16M22 9v6',
  mixer:'M4 3v4m0 5v9M12 3v10m0 5v3M20 3v3m0 5v10M1.5 9.5a2.5 2.5 0 1 1 5 0 2.5 2.5 0 1 1-5 0M9.5 15.5a2.5 2.5 0 1 1 5 0 2.5 2.5 0 1 1-5 0M17.5 8.5a2.5 2.5 0 1 1 5 0 2.5 2.5 0 1 1-5 0',
  close:'M6 6l12 12M18 6 6 18',plus:'M4 12h16M12 4v16',
  check:'m4 13 5 5L20 6',right:'M9 5l7 7-7 7',
  settings:'M9.6 3 10 1.9h4L14.7 4 17 5.2l2.1-.45 2.1 3.6L19.8 10v3.7l1.4 1.9-2.1 3.6-2.45-.4-2.2 1.26L14 22h-4l-.68-2.1-2.19-1.19-2.2.46-2.12-3.64 1.52-1.8v-3.45L2.8 8.45l2.12-3.64 2.36.4L9.4 4ZM8.4 12a3.6 3.6 0 1 0 7.2 0 3.6 3.6 0 1 0-7.2 0',
  expand:'M3 9V4Q3 3 4 3h5m6 0h5q1 0 1 1v5M3 15v5q0 1 1 1h5m6 0h5q1 0 1-1v-5',
  water:'M2 7q2.5 3 5 0t5 0 5 0 5 0M2 12q2.5 3 5 0t5 0 5 0 5 0M2 17q2.5 3 5 0t5 0 5 0 5 0',
  weather:'M6 14a4 4 0 1 1 0-8A6.1 6.1 0 0 1 17.5 8a3 3 0 1 1 0 6M9 13l-3 6m8-6-4 9m8-5-2 4',
  wild:'M21 3q-4 2-10 2Q1 6 5 17q3 5 11 .3Q21 14 21 3ZM3 21l12-11',
  cozy:'M4 14C4 10 9 9 10 2q6 3 5 10 3-1 3-5 7 12-5 15Q4 23 4 14ZM10 20q-1-2 2-6 3 4 2 6',
  travel:'M5 3q7-2 14 0v13q0 2-2 2H7q-2 0-2-2ZM5 10h14M9 14h.1m5.8 0h.1M8 18l-3 4m11-4 3 4',
  noise:'M2 13h4l3-9 4 16 3-11 2 4h4',
  remove:'M4 7h16M7 8l1 13h8l1-13M9 4h6',
  reset:'M4 11a8 8 0 1 1 1 6M3 5l1 6 6-1',
  drops:'M12 2C9 7 5 10 5 14a7 7 0 0 0 14 0c0-4-4-7-7-12M9 14q0 3 3 3',
  wind:'M2 8h10a3 3 0 1 0-3-3M2 12h17a3 3 0 1 0-2-5M2 16h10a3 3 0 1 1-3 3',
  boom:'m14 2-10 12h7l-1 8 10-13h-7Z',
  clock:'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M12 6v6l4 2',
  sun:'M7 12a5 5 0 1 0 10 0 5 5 0 1 0-10 0M2 12h2m16 0h2M12 2v2m0 16v2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
  star:'M12 2Q12 12 2 12q10 0 10 10 0-10 10-10Q12 12 12 2Z',
  fan:'M11 10C3 3 17-3 15 6l-2 4m1 1c7-8 13 6 4 4l-4-2m-1 1c8 7-6 13-4 4l2-4m-1-1C3 21-3 7 6 9l4 2M10 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  city:'M3 21V9h7v12m0 0V3h8v11h3v7ZM6 13h.2M6 17h.2M14 7h.2M14 11h.2M14 15h.2',
  car:'M3 18v-6l3-7h12l3 7v6H3Zm1-7h16M7 15h1m8 0h1M5 19v2m14-2v2',
  edit:'M4 16 16 4q2-2 4 0t0 4L8 20l-5 1Zm10-10 4 4',
  volume:'M3 9h4l5-4v14l-5-4H3ZM16 8q4 4 0 8m3-11q6 7 0 14'
 };
 function ico(id,x,y,d=24,col=B,fill=false){
  c.save();c.translate(x,y);c.scale((id==='prev'?-1:1)*d/24,d/24);c.translate(-12,-12);
  let p=new Path2D(paths[id==='prev'?'next':id]);
  if(fill||['logo','play','next','prev','pause'].includes(id)){c.fillStyle=col;c.fill(p)}
  else {c.lineWidth=1.78;c.lineCap='round';c.lineJoin='round';c.strokeStyle=col;c.stroke(p)}
  c.restore()
 }
 function pic(n,x,y,w,h,rad){
  c.save();rr(x,y,w,h,rad,mid);c.clip();let im=thumbs[n];
  if(im&&im.width){let dw=max(h/1.2,w);c.drawImage(im,x+(w-dw)/2,y+(h-1.2*dw)*.46,dw,1.2*dw)}
  c.restore()
 }
 function tag(t,x,y,w,h,id,on=false){rr(x,y,w,h,h/2,on?A:mid,on?null:stroke);label(t,x+w/2,y+h/2,14,on?'#211437':B,'center','bold',w-6);hit(t,x,y,w,h,id)}
 function tapped(id,x,y,l){hit(l,x-23,y-23,46,46,id)}
 function timerText(){let s=ceil(remaining/1000);return (s>=3600?Math.floor(s/3600)+':':'')+String(Math.floor(s/60)%60).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
 const playerH=H-bottom-top, navH=compact?70:86, navY=H-bottom-navH;
 let topSheet=0,vStart=0,vEnd=0,vHeight=0;
 const isTab=['scenes','sounds','mix','saved'].includes(screen);
 function nav(){
  line(22,navY,W-22,navY,'#ffffff18');
  ['Scenes','Sounds','Mixer','Saved'].forEach((s,k)=>{
   let x=W*(1+2*k)/8,y=navY+navH*.37,id=['scenes','sounds','mix','saved'][k],on=id===screen||(!screen&&k===0);
   ico(['scenes','wave','mixer','heart'][k],x,y,23,on?A:gray);label(s,x,y+23,12.5,on?A:gray,'center',on?'bold':'normal');
   if(k===2){circle(x+14,y-9,8,A,base,1.5);label(amt,x+14,y-9,9,'#160a2f','center','bold')}
   hit(s,x-W/8,navY,W/4,navH,'tab/'+id);
  })
 }
 function play(x,y,r){
  circle(x,y,r,fadeG(y-r,y+r,'#dfd1ff','#b599fa'));ico(playing?'pause':'play',x,y,.88*r,'#201339');hit(playing?'Pause':'Play',x-r-2,y-r-2,2*r+4,2*r+4,'play')
 }
 function home(){
  if(screen==='hide'){hit('Show player',0,0,W,H,'close');return}
  let sep=navY-top,deck=top+sep*.845,ty=top+sep*.64,dy=ty-min(47,sep*.068);
  rr(0,top+playerH*.39,W,H,0,fadeG(top+playerH*.41,ty+30,base+'00',base+'33',base+'d9',base));
  ico('logo',36,top+40,29,A);label('Dreamscape',57,top+41,21,B,'left','bold',W-151);
  ico('expand',W-91,top+40,20);ico('settings',W-40,top+40,23);
  tapped('settings',W-40,top+40,'Settings');tapped('hide',W-91,top+40,'View artwork');
  hit('View full scene',0,top+68,W,max(1,dy-(top+68)-22),'hide');
  let len=18+8*12,x0=M-len/2;
  for(let j=0;j<9;j++){let w=index===j?18:5;rr(x0,dy,w,5,2.5,index===j?A:'#ddd9ff70');x0+=w+7}
  hit('Browse scenes',M-83,dy-19,166,38,'tab/scenes');
  label(title,M,ty,40*zoom,B,'center','serif',W-38);
  let caption=amt<=3?layerList.join('  ·  '):layerList.slice(0,2).join('  ·  ')+'  +'+(amt-2);
  label(caption,M,ty+min(39,sep*.056),14.6*textScale,'#bab9d4','center','normal',W-36);
  hit('Adjust sound levels',24,ty+15,W-48,43,'tab/mix');
  let r=40*zoom;
  let g=c.createRadialGradient(M,deck,r*.58,M,deck,r*2.25);g.addColorStop(0,'#9f74ff51');g.addColorStop(1,'#9f74ff00');
  circle(M,deck,r*2.25,g);circle(M,deck,r+7,'#b697ff10','#d9befd36',1.25);play(M,deck,r);
  ico('prev',M-W*.224,deck,25*zoom);ico('next',M+W*.224,deck,25*zoom);
  tapped('prev',M-W*.224,deck,'Previous scene');tapped('next',M+W*.224,deck,'Next scene');
  ico('heart',W*.108,deck,25*zoom,loved>=0?A:B,loved>=0);tapped('heart',W*.108,deck,'Save or manage mix');
  ico('timer',W*.892,deck,26*zoom,remaining?A:B);tapped('timer',W*.892,deck,'Sleep timer');
  if(remaining)label(timerText(),W*.892,deck+23,11,A);
  nav()
 }
 function para(lines,y,s,col,g=24){lines.forEach((t,i)=>label(t,M,y+i*g,s*textScale,col))}
 function titlebar(t,y){
  label(t,23,y,28,B,'left','serif');circle(W-41,y,17,mid,stroke);ico('close',W-41,y,19);tapped('back',W-41,y,'Close')
 }
 function header(size){
  topSheet=max(top,H-bottom-size);rr(0,0,W,H,0,'#03041191');rr(0,topSheet,W,H-topSheet+32,30,sheet,stroke);
  if(topSheet>20)hit('Close',0,0,W,topSheet-1,'back');
  rr(M-16,topSheet+10,32,4,2,'#ffffff33');return topSheet
 }
 function welcome(){
  let h=min(360,playerH-12),w=min(W-38,380),x=M-w/2,y=top+(playerH-h)*.51;
  rr(0,0,W,H,0,'#03041494');rr(x,y,w,h,29,fadeG(y,y+h,'#282342','#101125'),'#e9dbff40');
  ico('logo',M,y+48,43,A);label('Welcome to',M,y+89,14,A,'center','bold');label('Dreamscape',M,y+123,34*textScale,B,'center','serif');
  para(['BetterSleep wants a subscription','for its full sound library.','We checked outside. Rain’s still free.'],y+170,16,'#e0dcef',24);
  label('Free forever  ·  No ads  ·  Fully offline',M,y+254,13*textScale,A,'center','bold');
  tag('Damn, that’s crazy.',x+20,y+h-73,w-40,52,'welcome',true)
 }
 function headerTab(){
  topSheet=top+10;rr(0,0,W,H,0,sheet);
  let y=topSheet+34;
  titlebar({mix:'Your mixer',sounds:'Sounds',saved:'Saved mixes',scenes:'Scenes'}[screen],y);
  let foot=navY-77;
  rr(15,foot+4,W-30,61,19,mid,stroke);pic(index,24,foot+12,45,45,13);
  label(title,82,foot+25,16,B,'left','bold',W-195);label(amt+' sound'+(amt===1?'':'s')+(remaining?'   ·   '+timerText():''),82,foot+45,12,gray,'left');
  hit('Back to player',15,foot+4,W-139,61,'close');
  ico('timer',W-102,foot+34,22,remaining?A:B);tapped('timer',W-102,foot+34,'Sleep timer');
  play(W-49,foot+34,21);nav();vStart=y+38;vEnd=foot-5;
  if(screen==='sounds'){
   let w=(W-46)/2;
   tag('Layer sounds',20,vStart,w,39,'layer',!solo);tag('Solo sound',26+w,vStart,w,39,'solo',solo);
   vStart+=54
  }
  if(screen==='mix'){
   let w=(W-46)/2;
   tag('+  Add sounds',20,vStart,w,41,'tab/sounds');tag(loved>=0?'View saved':'Save mix',26+w,vStart,w,41,loved>=0?'tab/saved':'heart',true);
   vStart+=58
  }
 }
 function tab(){
  headerTab();
  c.save();c.beginPath();c.rect(0,vStart,W,vEnd-vStart);c.clip();let y=vStart-ui.scroll;
  const start=y;
  if(screen==='scenes'){
   let w=(W-51)/2,h=w*.99;
   for(let k=0;k<scenes.length;k++){
    let x=19+(k%2)*(w+13),sy=y+Math.floor(k/2)*(h+14);
    pic(k,x,sy,w,h,19);
    rr(x,sy,w,h,19,fadeG(sy+h*.47,sy+h,'#08091c00','#06091aee'),index===k?A:stroke,index===k?2:1);
    if(index===k){circle(x+w-24,sy+24,13,A);ico('check',x+w-24,sy+24,17,'#191032')}
    label(scenes[k].title,x+w/2,sy+h-26,17*textScale,B,'center','bold',w-10);
    hit(scenes[k].title,x,sy,w,h,'scene/'+k,{scroll:true})
   }y+=ceil(scenes.length/2)*(h+14)
  }else if(screen==='sounds'){
   const icons=['water','water','drops','water','water','drops','water','drops','wave','weather','weather','weather','weather','boom','boom','wind','wind','wind','wild','wild','logo','sun','wild','star','wild','wind','wild','cozy','cozy','fan','fan','wind','clock','scenes','cozy','wave','travel','travel','city','car','wind','car','water','water','star','wave','noise','wave','noise','wave','noise','wave','noise','wave'];
   let w=(W-58)/3,h=87;
   sounds.forEach((snd,k)=>{
    if(k%9===0){label(snd.group,20,y+16,19,B,'left','bold');y+=40}
    let x=19+(k%3)*(w+10),on=k in vol;
    if(y>vStart-93&&y<vEnd){
     rr(x,y,w,h,16,on?'#342c51':mid,on?'#bda2ff':stroke);
     ico(icons[k],x+w/2,y+32,26,on?A:'#c5c4de');
     if(on){circle(x+w-14,y+14,7,A);ico('check',x+w-14,y+14,10,'#241538')}
     label(snd.name,x+w/2,y+64,13*textScale,on?B:'#d5d4e8','center','bold',w-4)
    }
    hit(snd.name,x,y,w,h,'sound/'+k,{scroll:true,pressed:on});
    if(k%3===2)y+=h+10;
    if(k%9===8)y+=19
   })
  }else if(screen==='mix'){
   function slider(k){
    let main=k==='master',name=main?'Master volume':sounds[k].name,v=main?master:vol[k];
    rr(18,y,W-36,89,17,main?'#282443':mid,stroke);
    ico(main?'volume':sounds[k].group.toLowerCase(),45,y+25,21,A);
    label(name,65,y+26,16*textScale,B,'left','bold',W-198);
    label(v+'%',W-78,y+26,14,gray,'right');
    let x=40,w=W-80;rr(x,y+61,w,5,3,'#49445f');if(v)rr(x,y+61,w*v/100,5,3,A);
    circle(x+w*v/100,y+63.5,8,'#f3eaff');
    hit(name,x-9,y+43,w+18,42,'vol/'+k,{range:true,value:v,scroll:true});
    ico(main?'reset':'close',W-46,y+25,20,gray);
    hit(main?'Reset scene':'Remove '+name,W-68,y+3,44,42,main?'reset':'remove/'+k,{scroll:true});
    y+=101
   }
   slider('master');label('Sound layers  ·  '+amt,22,y+20,17,B,'left','bold');y+=46;active.forEach(slider)
  }else{
   if(!saved.length){
    let oy=y+min(100,(vEnd-vStart)*.23);
    circle(M,oy,38,'#302749');ico('heart',M,oy,34,A);
    label('A place for your favorites',M,oy+76,22*textScale,B,'center','serif');
    para(['Tap the heart on the player to save','a scene with your own sound levels.'],oy+111,15,gray,22);
    tag('Explore scenes',M-90,oy+169,180,47,'tab/scenes',true);y=oy+240
   }else saved.forEach((m,k)=>{
    rr(17,y,W-34,82,18,mid,equal(m)?A:stroke);pic(m.index,26,y+10,62,62,15);
    label(m.title,100,y+31,16*textScale,B,'left','bold',W-215);
    label(Object.keys(m.vol).length+(Object.keys(m.vol).length===1?' layer':' layers'),100,y+54,13,gray,'left');
    hit('Load '+m.title,17,y,W-130,82,'load/'+k,{scroll:true});
    ico('edit',W-90,y+41,19,gray);ico('remove',W-46,y+41,20,gray);
    hit('Rename '+m.title,W-112,y+18,44,46,'rename/'+k,{scroll:true});hit('Delete '+m.title,W-68,y+18,44,46,'delete/'+k,{scroll:true});y+=95
   })
  }
  vHeight=y-start+14;c.restore()
 }
 if(screen==='welcome')welcome();
 else if(isTab)tab();
 else if(['timer','settings','delete','about'].includes(screen)){
  let y=header({timer:448,settings:390,delete:239,about:405}[screen]);
  if(screen==='timer'){
   titlebar('Sleep timer',y+49);
   label(remaining?(playing?'Time left  ·  ':'Paused  ·  ')+timerText():'Counts down while audio plays.',24,y+89,15,gray,'left');
   const w=(W-64)/3;
   [15,30,45,60,90,120].forEach((v,k)=>tag(v<60?v+' min':v===90?'1½ hours':v===60?'1 hour':'2 hours',22+(w+10)*(k%3),y+118+Math.floor(k/3)*58,w,48,'time/'+v,selected===v));
   tag(selected&&![15,30,45,60,90,120].includes(selected)?selected+' minutes':'Custom duration',22,y+235,W-44,43,'custom');
   label('Fade out',24,y+307,15,B,'left','bold');
   let sw=(W-68)/4;
   [0,15,60,300].forEach((v,k)=>tag(['Off','15 sec','1 min','5 min'][k],22+k*(sw+8),y+329,sw,37,'fade/'+v,fade===v));
   if(remaining){tag('Cancel timer',22,y+383,(W-54)/2,46,'time/0');tag('Restart',M+5,y+383,(W-54)/2,46,'startTimer',true)}
   else tag('Set timer',22,y+383,W-44,46,'startTimer',true)
  }else if(screen==='delete'){
   titlebar('Remove mix?',y+48);
   label(saved[deleteId].title,M,y+108,20,A,'center','serif');
   tag('Keep',22,y+163,M-27,48,'back');tag('Remove',M+5,y+163,M-27,48,'confirmDelete',true)
  }else if(screen==='settings'){
   titlebar('Settings',y+45);
   [['Animated scenes','motion',motion],['AMOLED black','black',black],['Sleep timer','timer'],['About Dreamscape','about']].forEach(([t,id,on],i)=>{
    let cy=y+105+i*58;label(t,23,cy,17,B,'left');line(23,cy+29,W-23,cy+29,stroke);
    if(on===undefined)ico('right',W-40,cy,18,gray);
    else{rr(W-72,cy-13,48,26,13,on?A:'#44425b');circle(W-(on?38:58),cy,10,on?'#241439':B)}
    hit(t,15,cy-28,W-30,56,id,{pressed:on})
   });label('REBELWARE   /   1.0',M,y+348,12,A,'center','bold')
  }else{
   titlebar('Dreamscape',y+46);ico('logo',M,y+103,43,A);label('Rebelware',M,y+144,24,B,'center','serif');
   para(['Built out of spite. Released for free.','9 scenes   ·   54 sounds   ·   No ads'],y+181,15,'#d9cdee');
   para(['Swipe the scene to change the mix.','Tap the artwork to hide the controls.','Long-press your Android home screen','to add the Dreamscape widget.'],y+248,14,gray,22);
   label('DM Sans & Lora  ·  SIL Open Font License',M,y+363,13*textScale,gray)
  }
 }else home();
 if(ui.toast){
  let w=min(324,W-26),y=(isTab?vEnd:navY)-54;
  rr(M-w/2,y,w,42,21,'#eee6ff');label(ui.toast,M,y+21,14*textScale,'#1d182f','center','bold',w-8)
 }
 return {hits,vStart,vEnd,vHeight,topSheet}
}

