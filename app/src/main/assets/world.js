/* Dreamscape | original scenery. Static scenery painted once, motion composited separately. */
'use strict';
const World=(()=>{
const W=900,H=1080,pi=Math.PI,{cos,sin,pow,abs}=Math;
let c,seed;
function R(a=1,b){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return b===undefined?seed/4294967296*a:a+seed/4294967296*(b-a)}
function gradient(g,cols){cols.forEach((v,i)=>g.addColorStop(i/(cols.length-1),v));return g}
const lin=(y,y2,...cols)=>gradient(c.createLinearGradient(0,y,0,y2),cols);
function box(x,y,w,h,f){c.fillStyle=f;c.fillRect(x,y,w,h)}
function dot(x,y,r,f,b=r,angle=0){c.fillStyle=f;c.beginPath();c.ellipse(x,y,r,b,angle,0,2*pi);c.fill()}
function poly(ps,f){c.beginPath();ps.forEach(p=>c.lineTo(...p));c.closePath();c.fillStyle=f;c.fill()}
function stroke(ps,f,w=1){c.beginPath();ps.forEach(p=>c.lineTo(...p));c.strokeStyle=f;c.lineWidth=w;c.stroke()}
function glow(x,y,r,f,s=1){c.save();c.translate(x,y);c.scale(1,s);box(-r,-r,2*r,2*r,gradient(c.createRadialGradient(0,0,0,0,0,r),[f,f.slice(0,7)+'00']));c.restore()}
function star(x,y,r,f){dot(x,y,r*.26,f);for(let a of [0,pi/2]){c.save();c.translate(x,y);c.rotate(a);poly([[0,-r],[r*.13,0],[0,r],[-r*.13,0]],f);c.restore()}}
function sky(cols,stars=1){
 box(0,0,W,H,lin(0,710,...cols));
 for(let i=0;i<1350*stars;i++){
  let x=R(W),y=R(50,632),r=R(.28,1.94); c.globalAlpha=R(.15,1)*Math.min(1,(650-y)/240);
  if(i%37===0){glow(x,y,12,'#bdafff99');star(x,y,R(3,8),'#fffaff')}else dot(x,y,r*.78,'#fdfbff')
 }c.globalAlpha=1
}
function nebula(x,y,col){
 c.save();c.translate(x,y);c.rotate(-.65);
 for(let i=0;i<1250;i++){
  let dx=R(-770,800),dy=R(-1,1)*R(160)+sin(dx*.018)*34;
  glow(dx,dy,R(4,66),col+'0a',R(.3,1.7));
  dot(dx,dy,R(.18,1.05),'#fff6ff96')
 }c.restore()
}
function moon(x,y,r,col='#fff1d8'){
 glow(x,y,r*4.3,'#e9d7ff48');glow(x,y,r*2.4,col+'79');glow(x,y,r*1.45,col+'9f');
 dot(x,y,r,lin(y-r,y+r,'#fffffa',col));
 c.save();c.clip();for(let i=0;i<95;i++)dot(x+R(-r,r),y+R(-r,r),R(.1,.23)*r,'#d4baf518');c.restore();
}
function cloud(x,y,w,f){
 let path=[[x,y]];
 for(let i=0;i<32;i++){let z=i/32;path.push([x+w*z,y-(.02+.031*sin(z*18)+R(.01))*w*sin(pi*z)])}
 path.push([x+w,y]);poly(path,f);dot(x+w/2,y,w*.51,f,w*.006)
}
function jag(x,y,X,Y,amp,pts){
 if(X-x<4){pts.push([x,y]);return}
 let mid=(x+X)*.5,top=(y+Y)*.5+R(-amp,amp);
 jag(x,y,mid,top,amp*.57,pts);jag(mid,top,X,Y,amp*.57,pts)
}
function ridge(pts,h,f,snow,shade){
 let p=[];
 for(let k=0;k<pts.length-1;k++)jag(...pts[k],...pts[k+1],(pts[k+1][0]-pts[k][0])*.105,p);
 p.push(pts[pts.length-1]);poly([...p,[912,h],[-10,h]],f);
 if(!snow)return;
 c.save();c.clip();
 for(let i=1;i<pts.length-1;i++){
  let [x,y]=pts[i];if(y>pts[i-1][1])continue;
  let left=x<450,dir=left?1:-1,base=y;
  poly([[x,y],[x-dir*45,y+108],[x-dir*187,h],[x+dir*290,h],[x+dir*22,y+20]],shade);
  c.globalAlpha=.65;
  for(let j=0;j<74;j++){
   let d=R(-.5,1)*R(98),px=x+d*dir,py=y+Math.abs(d)*.71+R(-13,22);
   let l=R(12,92)*(1-Math.min(.96,abs(d)/125));
   poly([[px,py-21],[px+dir*(l*.35+R(13)),py+l*.4],[px+dir*R(-.62,.62)*l,py+l],[px-dir*R(4,20),py+l*.25]],snow)
  }c.globalAlpha=1
 }c.restore()
}
function fir(x,y,h,f,snow=false){
 let w=h*R(.125,.23);box(x-h*.01,y-h,h*.02,h,f);
 for(let i=0;i<14;i++){
  let b=(i+1)/15, base=y-h+b*h*.93;
  for(let side of [-1,1]){
   let a=w*side*b*R(.6,1.19),q=base+h*R(.034,.095);
   poly([[x,base-h*.14],[x+a*.56,base],[x+a,q],[x+a*.64,q-h*.016],[x+a*.74,q+h*.017],[x+a*.31,q-h*.006],[x,q+h*.015]],f);
   if(snow&&i%2)poly([[x,base-h*.09],[x+a,q],[x+a*.38,q-h*.028],[x,base-h*.02]],'#bed8ff82')
  }
 }
}
function forest(bottom,maxH,color,open=395,n=125,snow=false){
 for(let i=0;i<n;i++){
  let x=R(-20,920),d=Math.min(1.2,abs(x-open)/440);
  fir(x,bottom+2,R(.38,1)*maxH*(.07+.98*d*d),color,snow)
 }
}
function mountains(win=false){
 ridge([[-8,498],[103,409],[216,505],[292,468],[442,583],[552,481],[586,515],[685,401],[813,516],[910,464]],704,lin(400,655,win?'#6588ab':'#6f6bb4','#ccbce4'),'#ffe2ed80','#8275ac80');
 ridge([[-10,512],[56,547],[163,457],[224,548],[260,535],[435,638],[562,588],[722,498],[792,542],[910,420]],702,lin(457,657,win?'#234572':'#34366f',win?'#9aafd9':'#867dca'),win?'#dfedff':'#e4cdec9c','#a195cb64');
 ridge([[-10,501],[134,574],[233,591],[336,644],[451,677],[613,595],[677,599],[782,568],[910,521]],707,lin(505,702,'#262857','#514b90'))
}
function lake(y,x,sky,horizon,reflection){
 box(0,y,W,H-y,lin(y,1035,horizon,sky,'#080c24','#080c18'));
 glow(x,y+7,388,reflection+'95',.42);
 for(let j=0;j<1850;j++){
  let dx=R(W),dy=R(y,1040),k=(dy-y)/320;
  c.globalAlpha=R(.08,.43);box(dx,dy,R(3,40+k*70),R(.55,2.45),j%3===0?'#acb8ff':sky)
 }
 for(let j=0;j<390;j++){
  let z=R(1),dx=x+R(-1,1)*R(21,133+z*110);
  c.globalAlpha=R(.11,.92)*(1-z);dot(dx,y+Math.pow(z,1.45)*270,R(2,22+z*18),reflection,R(.42,2.25))
 }c.globalAlpha=1
}
function cottage(x,y,s,snow=false){
 c.save();c.translate(x,y);c.scale(s,s);let wood='#291e30',f='#100f26';
 box(-87,-67,170,67,wood);box(60,-110,13,54,f);
 for(let i=-62;i<0;i+=8)box(-87,i,168,1.75,'#6c3c3e')
 poly([[-105,-54],[-50,-116],[51,-116],[102,-54]],f);
 poly([[-95,-60],[-50,-111],[-4,-60]],wood);
 stroke([[-105,-54],[-50,-116],[-2,-57],[101,-57]],snow?'#d4dafa':'#8d6580',6);
 stroke([[-50,-116],[51,-116],[102,-54]],snow?'#acbde5':'#7e547b',6);
 for(let x of [-58,-28,13,39,65]){
  let y=x===-58?-83:-43;
  glow(x,y+8,58,'#ff7f2399');box(x-7,y,15,23,'#ffad43');box(x-6,y+1,13,16,'#fff0a8');
  box(x,y,2,23,'#9d522a');box(x-7,y+9,15,2,'#89512a')
 }
 box(-53,-42,19,42,f);box(-49,-39,11,18,'#ffbe68');glow(-43,1,55,'#ff993842',.28);c.restore()
}
function shore(winter){
 const y=692;
 forest(y,128,winter?'#445d87':'#39396b',418,214,winter);
 glow(422,685,441,winter?'#8dcbec91':'#e4cbff80',.09);
 forest(696,102,'#151d44',371,145,winter);
 if(!winter)lake(696,387,'#363771','#776caa','#ffebee');
 else box(0,696,W,400,lin(696,980,'#9fb6e2','#3d5880','#162143'));
 for(let i=0;i<24;i++){
  let y=R(705,880);dot(R(900),y,R(30,186),winter?'#b3d0f773':'#262b5d70',R(1,winter?14:3))
 }
 for(let i=0;i<18;i++)fir(R(560,910),707,R(50,174),'#131936',winter);
 dot(836,705,302,'#11162d',14);
 if(!winter){
  c.save();c.translate(0,1424);c.scale(1,-1);c.globalAlpha=.42;
  forest(717,187,'#0e1336',361,56);c.restore();c.globalAlpha=1;
  for(let j=0;j<92;j++)dot(R(603,725),R(711,803),R(1,13),'#ffb85578',R(.6,1.6))
 }
 cottage(671,701,winter?1.38:.76,winter);
 glow(670,686,120,'#ffa35a36',.55);
 for(let side of [0,1]){
  for(let j=0;j<12;j++){
   let x=R(0,side?164:219),y=side?R(745,861):R(694,738);
   if(side&&x>124)y+=100;
   dot(side?900-x:x,y,R(28,110),'#0e1230',R(5,25))
  }
 }
 for(let j=0;j<22;j++){let x=R(-10,210);fir(x,730-x*.09+(j%2)*8, R(.36,1)*(393-x*1.53),'#0c1230',winter)}
 for(let i=0;i<10;i++){let x=R(798,946);fir(x,805,(x-714)*R(.57,1.86),'#0a1025',winter)}
 for(let i=0;i<80;i++){
  let x=i%2?R(-20,181):R(736,940);dot(x,R(881,1021)-abs(450-x)*.2,R(23,88),'#070e21',R(15,46))
 }
 for(let i=0;i<34;i++)fir(R(900),1085,R(65,234),'#060b1c',winter)
}
function city(){
 sky(['#100f2e','#32335f','#655899','#efa0a0'],.21);
 for(let i=0;i<75;i++)glow(R(W),R(358,764),R(27,152),i%3?'#e980cc37':'#72b6ff51');
 for(let layer=0;layer<4;layer++){
  for(let x=-12;x<W;){
   let w=R(42,112),y=R(345,609)+layer*88;
   let f=['#535482','#40406d','#23284f','#121739'][layer];
   box(x,y,w,856-y,f);box(x+w*.12,y-14,w*.53,17,f);
   if(R()<.23){box(x+w*.3,y-72,3,62,f);glow(x+w*.3,y-72,14,'#ff8d8eaf')}
   for(let a=x+6;a<x+w-6;a+=14)for(let b=y+9;b<865;b+=19){
    if(R()<.43){let tone=R()<.56?'#ffd297':'#8cd8ff';box(a,b,7,10,tone+'aa');glow(a+3,b,13,tone+'61')}
   }x+=w+R(2,10)
  }
 }
 box(0,0,900,1050,'#17144340');
 for(let j=0;j<37;j++){let x=R(W),y=R(574,860),m=R(9,32),k=j%3===1?'#ffb463':'#f492cb';glow(x,y,m*2,k+'82');dot(x,y,m*.71,k+'8a')}
 for(let x of [90,747]){box(x,0,36,H,'#121029');box(x+31,0,6,H,'#594669');box(x+42,0,5,H,'#171534')}
 box(0,846,900,280,'#15152b');box(0,847,900,11,'#514066');
 for(let j=0;j<640;j++){let x=R(W),y=R(40,855),r=R(.4,4.6);dot(x,y,r,'#15153876',1.38*r);dot(x,y+r,r*.69,'#b2dfff84',.34*r)}
}
function lodge(){
 box(0,0,900,H,lin(0,940,'#17132c','#774332','#20152a'));
 for(let i=0;i<15;i++){box(0,i*66,W,5,'#27172b');box(0,i*66+6,W,2,'#a1674d69')}
 box(5,185,285,484,'#19142c');box(19,200,257,448,lin(196,645,'#10173d','#414686','#9da2e2'));
 c.save();c.beginPath();c.rect(19,200,257,448);c.clip();moon(129,350,44);
 for(let i=0;i<26;i++)fir(R(300),657,R(97,252),'#162040',true);
 for(let i=0;i<198;i++)dot(R(300),R(200,650),R(1,3),'#ffffffa3');c.restore();box(19,416,260,12,'#21172a');box(188,200,13,450,'#21172a');
 box(352,0,553,844,'#22182e');
 for(let i=0;i<19;i++)for(let j=0;j<5;j++)box(357+j*147-i%2*62,i*45,143,41,i%3?'#422836':'#522e37');
 box(272,367,628,52,'#191423');box(272,367,628,10,'#bc6f44');
 for(let j=0;j<3;j++){let x=401+j*46,y=[298,266,312][j];box(x,y,28,367-y,'#ffe1ad');glow(x+14,y,85,'#ffb543b8');dot(x+14,y-14,7,'#fff5bc',19)}
 box(393,484,452,329,'#1a0b1c');dot(619,489,226,'#1a0b1c',90);glow(617,720,435,'#ff5b1cc4');
 box(0,809,900,276,lin(809,1050,'#693734','#160f23'));
 glow(601,818,360,'#ff8d347e',.31);for(let j=0;j<15;j++){let a=j%5,b=Math.floor(j/5);dot(52+a*55+b*15,796-b*48,31,'#211526');dot(52+a*55+b*15,796-b*48,22,'#89523a');dot(52+a*55+b*15,796-b*48,15,'#61302b')}
}
function space(){
 sky(['#070a20','#211643','#5c3f95','#db8ab4'],1.64);nebula(440,477,'#df67ff');
 glow(606,360,283,'#9d80ff8a');c.save();c.translate(585,408);c.rotate(-.38);
 function rings(a){for(let i=0;i<41;i++){c.beginPath();c.ellipse(0,0,193+i*2.4,40+i*.65,0,a,a+pi);c.strokeStyle=i%8?'#ecb1fd71':'#745ac985';c.lineWidth=1.6;c.stroke()}}
 rings(pi);dot(0,0,144,lin(-146,156,'#fde1ed','#e9a6dd','#895bac','#473465','#24133d'));c.save();c.clip();
 for(let j=0;j<70;j++){let y=R(-132,138);box(-145,y,290,R(1,7),'#e7b2ed12')}
 glow(34,96,196,'#231441f6');c.restore();rings(0);c.restore();moon(211,494,26);
 ridge([[-1,598],[178,708],[245,647],[294,693],[384,632],[465,708],[765,536],[901,601]],H,'#523273','#cd82cd','#845a96');
 ridge([[-1,549],[230,761],[415,786],[563,720],[671,757],[900,619]],H,'#1f173f','#965b9b','#3b2658');
 ridge([[-1,736],[234,829],[646,842],[910,636]],H,'#100d2b')
}
function palm(x,y,h,flip){
 c.save();c.translate(x,y);c.scale(flip*h/460,h/460);
 c.beginPath();c.moveTo(-22,0);c.quadraticCurveTo(-12,-312,147,-452);c.lineTo(158,-448);c.quadraticCurveTo(18,-310,20,0);c.fillStyle='#110f29';c.fill();
 c.translate(149,-450);
 for(let j=0;j<10;j++){
  c.save();c.rotate((j%5)*.39-.91);c.scale(j<5?1:-1,1);
  let n=R(104,243);
  for(let i=0;i<n;i+=4){
   let q=i/n,y=-54*sin(q*2.53)+q*q*80,l=R(.6,1.3)*sin(q*2.96)*60;
   poly([[i,y],[i+6,y],[i+l*.68,y+l]],'#110f29')
  }c.restore()
 }c.restore()
}
function deep(){
 box(0,0,W,H,lin(0,980,'#122d4c','#228196','#0d4e78','#0c2355','#060c23'));glow(346,68,380,'#8effefb7');
 for(let i=0;i<63;i++){let x=R(0,W);poly([[x,0],[x+R(12,62),0],[x-426,R(400,910)]],lin(56,657,'#9efdf223','#99fddd00'))}
 for(let i=0;i<85;i++){let x=R(W),y=R(287,689),s=R(2,12);dot(x,y,s,'#122e5066',s*.36,-.2);poly([[x+s-2,y-2],[x+s*1.43,y-s*.5],[x+s*1.58,y+s*.21]],'#122e5066')}
 for(let j=0;j<42;j++){
  let x=j%2?R(0,215):R(690,900),y=R(573,877),b=R(-.18,.18);
  for(let i=0;i<53;i++)dot(x+sin(i*.163)*21+b*i*8,y+i*7,i*.19+2,'#071738',9)
 }ridge([[-1,652],[255,850],[601,929],[904,629]],H,'#080f2c');
}
function paint(context,i){
 c=context;seed=31661+341*i;
 if(i===1)city();
 else if(i===2)lodge();
 else if(i===3)space();
 else if(i===4){
  sky(['#241638','#703470','#df7982','#ffcc90'],.4);moon(520,561,86,'#ffe1a9');
  for(let i=0;i<13;i++)cloud(R(-120,720),R(324,610),R(110,478),'#8c416551');
  lake(661,521,'#763966','#fa9381','#ffeba8');palm(0,830,491,1);palm(910,838,389,-1)
 }else if(i===6)deep();
 else{
  if(i===0){sky(['#090e29','#212254','#5550a0','#ae8bd1','#ffc4ac']);nebula(279,238,'#c59bff');moon(384,360,69)}
  if(i===5){sky(['#0a1739','#184467','#5e98ad','#d3baba']);moon(525,351,55)}
  if(i===7){sky(['#0d102b','#2b2454','#67558a','#dc97cf'],.31);for(let j=0;j<89;j++)dot(R(W),R(130,404),R(95,252),'#29234db3',R(42,95))}
  if(i===8){sky(['#10132b','#3b3158','#ab587e','#ffb67d'],.52);moon(594,408,49)}
  for(let j=0;j<27;j++)cloud(R(-255,848),R(356,593),R(76,403),j%2?'#d8c6ff36':'#4948982b');
  mountains(i===5);shore(i===5);
  if(i===8){
   box(0,0,W,184,'#16172b');box(0,171,W,17,'#37334c');box(0,757,W,28,'#231929');box(0,785,W,295,lin(785,955,'#5e3840','#181225','#110e21'));
   for(let x of [28,784]){box(x,179,46,603,'#211729');box(x+45,179,9,605,'#6a4559')}
   dot(641,810,104,'#948098',19);dot(692,732,50,'#cb9381',40);dot(692,732,35,'#503344',29);
   box(575,683,119,108,lin(682,788,'#ccac9c','#995958'));dot(634,792,59,'#995958',11);dot(634,682,60,'#e5bea4',14);dot(634,684,53,'#4d2c28',10)
  }
 }
 box(0,0,W,200,lin(0,200,'#070b2180','#08082500'))
}
function motion(context,i,t){
 c=context;seed=32431;
 if([0,3,4,5,8].includes(i)){
  for(let n=0;n<81;n++){
   let x=R(W),y=R(87,470),a=R(6.28);
   c.globalAlpha=.48+.47*sin(t*R(.6,1.9)+a);star(x,y,R(2,5),'#fffbfa')
  }c.globalAlpha=1;
  let p=(t+6)%16;if(p<1.65){c.globalAlpha=sin(p*pi/1.65);let x=706-p*204,y=192+p*70;
   for(let k=0;k<24;k++){c.globalAlpha=(1-k/24)*sin(p*pi/1.65);stroke([[x+k*4,y-k*1.37],[x+k*4+5,y-k*1.37-1.7]],'#fffdec',2)}
   dot(x,y,2.4,'#fff');c.globalAlpha=1}
 }
 if([0,4,7,8].includes(i)){
  for(let j=0;j<86;j++){
   const x=(i===4?517:392)+R(-138,138),y=(i===4?661:699)+R(i===8?51:160);
   c.globalAlpha=(.45+.44*sin(t*R(.5,2.7)+j))*.73;dot(x+8*sin(t+j),y,R(2,19),'#fff4d7',R(.53,1.66))
  }c.globalAlpha=1
 }
 if(i===0||i===5||i===7){
  glow(668,681,65+5*sin(t*3),'#ffb46143',.76);
  for(let j=0;j<24;j++){let x=R(W),y=R(683,936),a=t*R(.25,.72)+j;
   c.globalAlpha=.54+.43*sin(a*2.73);x+=sin(a)*26;y+=cos(a)*16;glow(x,y,12,'#ffce528b');dot(x,y,R(.8,2.93),'#fff2ae')}
  c.globalAlpha=1
 }
 if(i===1||i===7){
  for(let j=0;j<216;j++){let x=R(W),y=(R(H)+t*R(323,941))%H,l=R(8,43);if(i===1&&y>836)continue;
   stroke([[x,y],[x+l*.21,y-l]],'#aecbff56',R(.54,2.6))}
  if(i===1)for(let j=0;j<37;j++){let y=(t*R(7,78)+R(864))%864,x=R(53,860)+sin(y*.041+j)*1.7;dot(x,y,3.4,'#10163499',7);dot(x,y+5,2.7,'#c3d3ffae',1.3)}
  else{let a=t%14;if(a<2.6){c.globalAlpha=Math.sin(a*pi/2.6)*.52;glow(576,346,372,'#c7b8ffb9');stroke([[636,290],[607,340],[624,341],[557,408],[577,405],[519,508]],'#f8e9ff',3);c.globalAlpha=1}}
 }
 if(i===5||i===2)for(let j=0;j<284;j++){
  let y=(R(1080)+t*R(28,102))%1080,x=(R(970)+t*17+15*sin(j+t*.74))%970-35;
  if(i===2&&(x<22||x>269||y<208||y>635))continue;
  dot(x,y,R(.61,4.4),'#f7fbffb9')
 }
 if(i===2){
  glow(616,679,268+sin(t*3)*14,'#ff781679');
  for(let j=0;j<32;j++){let x=R(473,754),y=R(698,756),h=R(63,172)+21*sin(j+t*4)+21*cos(t*5+j*7),r=R(15,37);
   c.beginPath();c.moveTo(x-r,y);c.bezierCurveTo(x-r*1.2,y-h*.5,x+28*sin(j+t*2.54),y-h*.6,x+27*cos(j+t*2),y-h);c.bezierCurveTo(x+16,y-h*.61,x+2*r,y-h*.32,x+r,y);c.fillStyle=lin(y-h,y,'#ff502293','#ff9c23bb','#fffbac');c.fill()}
  for(let j=0;j<64;j++){let a=(R(1)+t*R(.21,.78))%1;c.globalAlpha=1-a;dot(R(460,765)+12*sin(t*3+j),750-a*257,R(.6,3),'#ffe585')}
  c.globalAlpha=1;for(let j=0;j<4;j++)stroke([[441,749+j*10],[744,711+j*22]],j%2?'#461b20':'#9c3723',20)
 }
 if(i===6){
  for(let j=0;j<83;j++){
   let y=1040-(t*R(12,86)+R(1040))%1040,x=R(W)+sin(y*.016+j)*11,r=R(1,7);
   dot(x,y,r,'#93faff2c');dot(x-r*.3,y-r*.6,r*.39,'#bdfffcac',r*.17,-.6)
  }
  for(let [x,y,r] of [[328,451,84],[676,611,47],[530,283,33]]){
   y+=sin(t*1.4+r)*14;x+=cos(t*.54+r)*18;
   for(let j=-4;j<=4;j++){
    let p=[];for(let z=0;z<32;z++)p.push([x+j*r*.18+sin(z*.35-t*2+j)*r*.12,y+z*r*.085]);stroke(p,'#9cfff488',1.7)
   }
   glow(x,y,2.2*r,'#8dffe794');dot(x,y,r,'#baedff60',r*.23);
   c.beginPath();c.ellipse(x,y,r,r*(.68+.085*sin(t*1.4+r)),0,pi,pi*2);c.fillStyle=lin(y-r,y,'#d7fffe','#90eaff45');c.fill()
  }
 }
 if(i===8){
  for(let j=0;j<26;j++){let x=940-((R(1100)+t*R(380,720))%1100);box(x,R(627,715),R(42,150),3,'#ffe1aa59')}
  for(let j=0;j<5;j++){let a=(t*.28+j*.2)%1;glow(634+sin(t+j)*20,688-a*149,24+a*21,'#ffffff2a')}
 }
}
return {paint,motion}
})()
