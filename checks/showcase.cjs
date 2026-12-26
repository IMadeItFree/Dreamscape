// Local demo renderer. Frame source is the same player and animation code as the APK.
const fs=require('fs'),path=require('path'),{spawn}=require('child_process'),{once}=require('events')
const {createCanvas,Path2D,loadImage,GlobalFonts}=require('@napi-rs/canvas')
global.Path2D=Path2D
const root=path.resolve(__dirname,'../app/src/main/assets')
const load=(f,fn)=>new Function(fs.readFileSync(root+'/'+f+'.js','utf8')+';return '+fn)()
const World=load('world','World'),draw=load('player','drawPlayer'),layout=load('geometry','layout')
const bank=require(root+'/catalog.json')
for(let [f,key] of [['DMSans_400Regular','DM'],['DMSans_700Bold','DM'],['Lora_400Regular','Lora']])GlobalFonts.registerFromPath(root+'/fonts/'+f+'.ttf',key)
const timeline=[
 [0,0,'welcome'],[3.5,0,''],[4.5,0,''],[7.5,0,'mix'],[10,0,'sounds'],[12,0,'scenes'],
 [14,1,''],[18,2,''],[21.5,3,''],[25,6,''],[28,6,'timer'],[30,0,'']
]
const end=34,fps=24;
if(process.argv[2]==='audio'){
 for(let n=0;n<timeline.length;n++){
  const [a,index]=timeline[n],b=timeline[n+1]?.[0]||end
  console.log((b-a)*50+' '+(a<4.5?'':Object.entries(bank.scenes[index].vol).map(([k,v])=>k+'='+v).join(' ')))
 }
 process.exit()
}
async function run(){
 const thumbs=await Promise.all(bank.scenes.map((_,i)=>loadImage(root+'/t'+i+'.webp')))
 const frames=await Promise.all(bank.scenes.map((_,i)=>loadImage(root+'/'+i+'.webp')))
 const W=396,H=858,z=2,w=W*z,h=H*z,top=20,bottom=16;
 const video=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',w+'x'+h,'-r',''+fps,'-i','-','-f','s16le','-ar','24000','-ac','2','-i',process.argv[2],'-af','afade=t=out:st=32:d=2,volume=2dB','-vf','fade=t=out:st=33.25:d=0.75','-c:v','libx264','-preset','veryfast','-threads','4','-crf','16','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-movflags','+faststart',process.argv[3]],{stdio:['pipe','inherit','inherit']})
 const a=createCanvas(w,h),b=createCanvas(w,h),bg=createCanvas(w,h),old=createCanvas(w,h)
 const c=a.getContext('2d'),g=b.getContext('2d'),d=bg.getContext('2d')
 let k=-1,rect
 for(let frame=0;frame<end*fps;frame++){
  let t=frame/fps
  if(k+1<timeline.length&&t>=timeline[k+1][0]){
   old.getContext('2d').drawImage(a,0,0);++k
   let [start,index,screen]=timeline[k],ui={screen,top,bottom,scroll:0,selected:30,solo:false}
   rect=layout(W,H,screen,top,bottom)
   d.fillStyle='#090b19';d.fillRect(0,0,w,h);d.drawImage(frames[index],rect.x*z,rect.y*z,rect.w*z,rect.h*z)
   g.clearRect(0,0,w,h);g.save();g.scale(z,z)
   draw(g,W,H,{...bank.scenes[index],master:80,fade:60,remaining:0,playing:start>=4.5,saved:[],motion:true},ui,bank,thumbs)
   g.restore()
  }
  const [start,index,screen]=timeline[k]
  c.drawImage(bg,0,0)
  if(!['scenes','sounds','mix'].includes(screen)){
   c.save();c.translate(rect.x*z,rect.y*z);c.scale(rect.w*z/900,rect.h*z/1080)
   World.motion(c,index,t);c.restore()
  }
  c.drawImage(b,0,0)
  if(k>0&&t-start<.26){c.globalAlpha=(1-(t-start)/.26)**2;c.drawImage(old,0,0);c.globalAlpha=1}
  if(!video.stdin.write(a.data()))await once(video.stdin,'drain')
  if(frame%120===0)console.error('frame',frame)
 }
 video.stdin.end();let [code]=await once(video,'close');if(code)throw Error('encoder failed')
}
run()
