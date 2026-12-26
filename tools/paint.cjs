const {createCanvas}=require('@napi-rs/canvas'),fs=require('fs'),path=require('path')
const root=path.resolve(__dirname,'../app/src/main/assets')
const World=new Function(fs.readFileSync(root+'/world.js','utf8')+';return World')()
for(let i=0;i<9;i++){
 const a=createCanvas(1350,1620),c=a.getContext('2d');c.scale(1.5,1.5);World.paint(c,i)
 fs.writeFileSync(root+'/'+i+'.webp',a.toBuffer('image/webp',96))
 World.motion(c,i,1.1)
 const t=createCanvas(450,540)
 t.getContext('2d').drawImage(a,0,0,450,540)
 fs.writeFileSync(root+'/t'+i+'.webp',t.toBuffer('image/webp',90))
}
