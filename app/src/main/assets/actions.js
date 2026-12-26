'use strict';
// No user-supplied data is interpolated into HTML or executable JavaScript.
function Controller(bridge,bank,refresh,delayed){
 const state=JSON.parse(bridge.state()),ui={screen:state.welcomed?'':'welcome',selected:state.duration||30,solo:false,scroll:0,toast:'',top:0,bottom:0};
 const copy=o=>JSON.parse(JSON.stringify(o));
 let backTo='',timerId;
 function update(changes,soft=false){
  Object.assign(state,changes);
  bridge.apply(JSON.stringify(changes));refresh(soft)
 }
 function note(msg){
  ui.toast=msg;clearTimeout(timerId);refresh(true);
  timerId=delayed(()=>{ui.toast='';refresh(true)},1950)
 }
 function go(screen){
  if(['timer','delete','about'].includes(screen))backTo=ui.screen;
  ui.screen=screen;ui.scroll=0;ui.toast='';refresh(false,true)
 }
 function back(){
  if(ui.screen==='welcome')return;
  if(['timer','delete','about'].includes(ui.screen))go(backTo);
  else go('')
 }
 function choose(m){update(copy(m));go('')}
 function savedIndex(){return state.saved.findIndex(m=>m.index===state.index&&JSON.stringify(m.vol)===JSON.stringify(state.vol))}
 function remove(id){
  const vol=copy(state.vol);delete vol[id];
  if(!Object.keys(vol).length){note('Keep one sound or choose Solo sound');return}
  update({vol})
 }
 function answer(action,text){
  if(!text){note(action==='custom'?'Enter the number of minutes':'Give your mix a name');return}
  if(action==='custom'){
   const n=Number(text);
   if(!Number.isInteger(n)||n<1||n>1440){note('Choose 1 to 1,440 minutes');return}
   ui.selected=n;refresh(false);return
  }
  const title=text.trim().slice(0,36);if(!title){note('Give your mix a name');return}
  let saved=copy(state.saved);
  if(action==='save'){
   saved.unshift({title,index:state.index,vol:copy(state.vol)});
   update({saved,title});note('Mix saved')
  }else if(action.startsWith('rename/')){
   const k=+action.split('/')[1];if(!saved[k])return;
   saved[k].title=title;update(savedIndex()===k?{saved,title}:{saved});note('Name updated')
  }
 }
 function act(id,value){
  let [op,part]=id.split('/'),n=Number(part);
  switch(op){
   case 'back':back();break;
   case 'welcome': update({welcomed:true});go('');break;
   case 'close':go('');break;
   case 'tab':go(ui.screen===part?'':part);break;
   case 'timer':ui.selected=state.duration||30;go('timer');break;
   case 'settings':case 'about':case 'hide':go(op);break;
   case 'motion':case 'black':update({[op]:!state[op]});break;
   case 'play':bridge.toggle();break;
   case 'prev':case 'next':{
    const k=(state.index+bank.scenes.length+(op==='next'?1:-1))%bank.scenes.length;
    update(copy(bank.scenes[k]));break
   }
   case 'scene':choose(bank.scenes[n]);break;
   case 'reset':update({...copy(bank.scenes[state.index]),master:80});note('Original levels restored');break;
   case 'remove':remove(n);break;
   case 'vol':{
    update(part==='master'?{master:+value}:{vol:{...state.vol,[n]:+value}},true);
    break;
   }
   case 'solo':case 'layer':ui.solo=op==='solo';refresh(false);break;
   case 'sound':
    if(ui.solo)update({vol:{[n]:70}});
    else if(n in state.vol)remove(n);
    else update({vol:{...state.vol,[n]:48}});
    break;
   case 'heart':{
    let k=savedIndex();
    if(k>=0){ui.deleteId=k;go('delete')}
    else bridge.input('save',state.title);break
   }
   case 'load':choose(state.saved[n]);break;
   case 'rename':bridge.input(id,state.saved[n].title);break;
   case 'delete':ui.deleteId=n;go('delete');break;
   case 'confirmDelete':{
    const saved=copy(state.saved);saved.splice(ui.deleteId,1);update({saved});back();note('Mix removed');break
   }
   case 'fade':update({fade:n});break;
   case 'custom':bridge.input('custom',String(ui.selected));break;
   case 'time':
    if(n){ui.selected=n;refresh(false);break}
    bridge.timer(0);state.remaining=0;back();note('Timer canceled');break;
   case 'startTimer':{
    update({duration:ui.selected});bridge.timer(ui.selected);state.remaining=ui.selected*60000;back();note(state.playing?'Timer started':'Timer starts when you press play');break
   }
  }
 }
 return {state,ui,act,answer,back}
}
