function layout(W,H,screen,top,bottom){
 const artH=screen==='hide'?H:top+(H-bottom-top)*.654
 const width=Math.max(W,artH/1.27),height=Math.max(artH,W*1.16)
 return {x:(W-width)/2,y:(artH-height)*.45,w:width,h:height}
}
