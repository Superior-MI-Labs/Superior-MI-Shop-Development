// Pure gesture classification and bounded viewport-relative transforms.
const bound=(v,a,b)=>Math.max(a,Math.min(b,v));
export function gestureAxis(dx,dy){if(Math.hypot(dx,dy)<9)return null;return Math.abs(dy)>Math.abs(dx)*1.2?'journey':Math.abs(dx)>Math.abs(dy)*1.2?'orbit':null}
export function pair(a,b){return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,distance:Math.max(8,Math.hypot(a.x-b.x,a.y-b.y))}}
export function pairDelta(a,b,height){const h=Math.max(1,height);return {zoom:bound(Math.log(b.distance/a.distance)/.48,-.5,.5),panX:bound((a.x-b.x)/h*2,-.4,.4),panY:bound((b.y-a.y)/h*2,-.4,.4)}}
export function journeyDelta(dy,height){return bound(-dy/Math.max(1,height)*.14,-.12,.12)}
export function automaticQuality(width,height,touch){return touch?.48:Math.min(.60,Math.sqrt(600000/Math.max(1,width*height)))}
