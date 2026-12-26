// Render with the same artwork, layout and controls used by the app, without a phone.
const {createCanvas,GlobalFonts,loadImage,Path2D}=require('@napi-rs/canvas'),fs=require("fs"),path=require('path')
global.Path2D=Path2D
const root=path.resolve(__dirname,'../app/src/main/assets')
const load=(f,fn)=>new Function(fs.readFileSync(root+'/'+f+'.js','utf8')+';return '+fn)()
const World=load('world','World'),drawPlayer=load('player','drawPlayer'),layout=load('geometry','layout')
const bank=require(root+'/catalog.json')
for(let [f,key] of [['DMSans_400Regular','DM'],['DMSans_700Bold','DM'],['Lora_400Regular','Lora']])GlobalFonts.registerFromPath(root+'/fonts/'+f+'.ttf',key)
async function preview(){
 const thumbs=await Promise.all(bank.scenes.map((_,i)=>loadImage(root+'/t'+i+'.webp')))
 const frames=await Promise.all(bank.scenes.map((_,i)=>loadImage(root+'/'+i+'.webp')))
 let folder=process.argv[2]||'.'
 for(let [W,H,scale] of [[412,892,2.5],[320,600,1],[360,780,1]]){
 const a=createCanvas(W*scale,H*scale),c=a.getContext('2d');c.scale(scale,scale)
 let top=24,bottom=17
 let screens=['','welcome','scenes','sounds','mix','timer','saved','settings','about','delete','hide','heart']
 for(let [k,page] of screens.entries()){
  let screen=page==='heart'?'saved':page
  let index=[0,0,2,5,0,1,4,6,0,8,3,7][k]
  let state={...bank.scenes[index],master:80,fade:60,black:false,playing:k>1,motion:true,remaining:page==='timer'?1500000:0,saved:['heart','delete'].includes(page)?bank.scenes.slice(0,4):[]}
  let ui={top,bottom,screen,solo:false,selected:30,scroll:0,deleteId:0}
  c.fillStyle='#090b19';c.fillRect(0,0,W,H);
  let {x,y,w,h}=layout(W,H,screen,top,bottom)
  c.save();c.translate(x,y);c.scale(w/900,h/1080);c.drawImage(frames[index],0,0,900,1080);World.motion(c,index,1);c.restore()
  let m=drawPlayer(c,W,H,state,ui,bank,thumbs)
  for(let hit of m.hits)if(!Number.isFinite(hit.y+hit.x+hit.h+hit.w)||hit.h<=0||hit.w<=0)throw Error('geometry error')
  fs.writeFileSync(folder+'/'+W+'-'+(page||'main')+'.png',a.toBuffer('image/png'))
 }
 }
}
preview()
