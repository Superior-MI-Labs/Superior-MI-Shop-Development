// A continuous, bounded page coordinate; no duplicated catalog or DOM.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function dragPosition(origin,dx,width,count){
 const max=Math.max(0,count-1),p=origin-dx/Math.max(1,width);
 if(p<0)return Math.max(-.16,p*.23);
 if(p>max)return max+Math.min(.16,(p-max)*.23);
 return p;
}
export function releasePage(origin,position,velocity,count){
 const max=Math.max(0,count-1);
 // Predict a short coast, bounded to one adjacent object per gesture.
 const projected=position+clamp(velocity,-3,3)*.14;
 const nearest=Math.round(projected);
 return clamp(nearest,Math.max(0,Math.ceil(origin)-1),Math.min(max,Math.floor(origin)+1));
}
export function settlePosition(from,to,elapsed,duration=.34){
 const t=clamp(elapsed/Math.max(.001,duration),0,1);
 // Cubic ease-out, exact endpoint; release cannot oscillate past its target.
 return t===0?from:t===1?to:to+(from-to)*(1-t)**3;
}
export function visibleSurface(index,position,count){
 return index>=0&&index<count&&Math.abs(index-position)<1.01;
}
export function clipSurface(rect,bounds){
 if(!rect||!bounds||rect.width<=0||rect.height<=0)return null;
 const left=Math.max(rect.left,bounds.left),right=Math.min(rect.right,bounds.right),top=Math.max(rect.top,bounds.top),bottom=Math.min(rect.bottom,bounds.bottom);
 if(right-left<1||bottom-top<1)return null;
 return {left,top,right,bottom,width:right-left,height:bottom-top};
}
