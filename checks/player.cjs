// DOM/bridge harness. Exercises the shipped scripts in load order without any network.
const vm=require('vm'),assert=require('assert/strict'),fs=require('fs'),path=require('path');
const {Path2D,Image,createCanvas}=require('@napi-rs/canvas');
const root=path.resolve(__dirname,'../app/src/main/assets'),bank=require(root+'/catalog.json');
const data={...bank.scenes[0],saved:[],playing:false,master:80,fade:60,remaining:0,motion:true,welcomed:false,black:false};
let prompt,hidden=false;
const Dream={
 state:()=>JSON.stringify(data),apply:p=>Object.assign(data,JSON.parse(p)),catalog:()=>JSON.stringify(bank),
 timer:m=>data.remaining=m*60000,remaining:()=>data.remaining,insets:()=>'[28,16]',
 input:(id,text)=>prompt=id,toggle:()=>{data.playing=!data.playing},minimize:()=>{hidden=true}
};
const frames=new Map();let n=0;
function element(id){
 let b=['front','motion'].includes(id)?createCanvas(20,20):{};
 b.children=[];Object.defineProperty(b,'textContent',{set:()=>{b.children=[]}});b.style={};b.scrollTop=0;b.replaceChildren=()=>{b.children=[]};b.appendChild=item=>b.children.push(item);
 b.addEventListener=(k,f)=>b[k]=f;b.setAttribute=(k,v)=>b[k]=v;return b
}
const byId={};const doc={body:element(),getElementById:id=>byId[id]||(byId[id]=element(id)),createElement:element,addEventListener(){}};
const ctx=vm.createContext({console,window:{innerWidth:412,innerHeight:892,devicePixelRatio:1,addEventListener(){}},document:doc,Dream,Image:class {},Path2D,performance,
 requestAnimationFrame:f=>{frames.set(++n,f);return n},cancelAnimationFrame:i=>frames.delete(i),setInterval(){},setTimeout(){},clearTimeout(){}});
const run=s=>vm.runInContext(s,ctx)
for(let a of fs.readFileSync(root+'/index.html','utf8').matchAll(/script src="(.*?)"/g))vm.runInContext(fs.readFileSync(root+'/'+a[1],'utf8'),ctx,{filename:a[1]});
function flush(){const batch=[...frames.values()];frames.clear();for(let f of batch)f(5601)}
function click(label,event='click',val){
 let b=[...byId.tap.children,...byId.extent.children].find(b=>b['aria-label']===label);
 assert.ok(b,'Missing '+label+' on '+run('ui.screen'));if(val!=null)b.value=val;b[event]();flush()
}
function js(s){run(s);flush()}
js('boot()');assert.equal(run('ui.screen'),'welcome');
click('Damn, that’s crazy.');assert.equal(data.welcomed,true);
click('Play');js('sync()');assert.equal(data.playing,true);
for(let i=0;i<9;i++)click('Next scene');
assert.equal(data.index,0);click('Scenes');click('Rainy Window');assert.equal(data.index,1);
click('Sounds');click('Solo sound');click('Crickets');assert.deepEqual(data.vol,{'18':70});
click('Layer sounds');click('Lake shore');click('Mixer');click('Lake shore','input',35);assert.equal(data.vol[0],35);
click('Master volume','input',61);assert.equal(data.master,61);
click('Save mix');assert.equal(prompt,'save');js('answer("save","Dusk & Dawn")');assert.equal(data.saved[0].title,'Dusk & Dawn');
click('Remove Lake shore');click('Remove Crickets');assert.equal(Object.keys(data.vol).length,1);
click('Saved');click('Load Dusk & Dawn');assert.equal(data.vol[0],35);
click('Saved');click('Rename Dusk & Dawn');js('answer("rename/0","Rain & Lake")');assert.equal(data.title,'Rain & Lake');
click('Delete Rain & Lake');click('Remove');assert.equal(data.saved.length,0);
click('Sleep timer');click('45 min');click('5 min');click('Set timer');assert.equal(data.remaining,2700000);assert.equal(data.fade,300);
click('Sleep timer');click('Custom duration');js('answer("custom","7")');click('Restart');assert.equal(data.remaining,420000);
click('Sleep timer');click('Cancel timer');assert.equal(data.remaining,0);
click('Back to player');click('Settings');click('AMOLED black');click('Animated scenes');click('About Dreamscape');click('Close');click('Close');
assert.ok(data.black&&!data.motion);
click('View artwork');click('Show player');click('Pause');js('sync()');assert.equal(data.playing,false);
click('Sounds');click('Solo sound');
for(let snd of bank.sounds)click(snd.name);
click('Layer sounds');
for(let snd of bank.sounds.slice(0,-1))click(snd.name);
assert.equal(Object.keys(data.vol).length,54);
click('Mixer');click('Reset scene');assert.deepEqual(data.vol,bank.scenes[1].vol);
js('goBack()');js('goBack()');assert.ok(hidden);
console.log('PASS: bootstrap, transport, all scenes & sounds, slider changes, save/rename/load/delete, timer and settings')

