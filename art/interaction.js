// Bounded local interaction field. All coordinates use viewport height as the unit.
export const WAKE_CAP=12,PULSE_CAP=4,WAKE_LIFE=5.5,PULSE_LIFE=2.6;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t;
const limit=(x,y,max)=>{const d=Math.hypot(x,y);return d>max?[x*max/d,y*max/d]:[x,y]};
export function createInteraction(){return {point:[0,0],velocity:[0,0],acceleration:0,force:0,dwell:0,held:false,hold:0,inside:false,lastPoint:null,lastTime:0,lastWake:null,lastWakeTime:0,wakes:[],pulses:[],scroll:0,scrollGoal:0,scrollAge:0}}
export function move(s,point,now,pressure=1){
 if(!point.every(Number.isFinite)||!Number.isFinite(now))return;
 const dt=clamp((now-s.lastTime)/1000,.008,.15),old=s.velocity;
 if(s.lastPoint){const dx=point[0]-s.lastPoint[0],dy=point[1]-s.lastPoint[1],v=limit(dx/dt,dy/dt,5);
  s.velocity=old.map((x,i)=>mix(x,v[i],.38));s.acceleration=clamp(Math.hypot(s.velocity[0]-old[0],s.velocity[1]-old[1])/dt/35);
  if(Math.hypot(dx,dy)>.014)s.dwell=0;
 }else{s.velocity=[0,0];s.acceleration=0}
 s.point=[...point];s.lastPoint=[...point];s.lastTime=now;s.inside=true;s.force=clamp(pressure,.15,1);
 const speed=Math.hypot(...s.velocity),distance=s.lastWake?Math.hypot(point[0]-s.lastWake[0],point[1]-s.lastWake[1]):1;
 if(distance>.045&&now-s.lastWakeTime>=45&&speed>.12){
  s.wakes.push({point:[...point],vector:limit(...s.velocity,1.8),age:0,energy:clamp(.22+speed*.15+s.acceleration*.23)});
  if(s.wakes.length>WAKE_CAP)s.wakes.shift();s.lastWake=[...point];s.lastWakeTime=now;
 }
}
export function leave(s){s.inside=false;s.held=false;s.hold=0;s.dwell=0;s.lastPoint=null;s.lastWake=null;s.velocity=[0,0]}
export function press(s){s.held=true;s.hold=0}
export function release(s){s.held=false;s.hold=0}
export function impulse(s,point,kind=1){if(!point.every(Number.isFinite))return;s.pulses.push({point:[...point],age:0,kind:kind===2?2:1});if(s.pulses.length>PULSE_CAP)s.pulses.shift()}
export function scrollImpulse(s,delta,dt){s.scrollGoal=clamp(delta/Math.max(.025,dt)*2,-1,1);s.scrollAge=0}
export function evolve(s,dt){dt=clamp(dt,0,.1);s.scrollAge+=dt;if(s.scrollAge>.10)s.scrollGoal*=Math.exp(-dt*5);s.scroll=mix(s.scroll,s.scrollGoal,1-Math.exp(-dt*8));
 s.velocity=s.velocity.map(v=>v*Math.exp(-dt*4));s.acceleration*=Math.exp(-dt*6);s.force*=Math.exp(-dt*(s.inside?1.1:5));
 if(s.inside&&Math.hypot(...s.velocity)<.16){s.dwell=clamp(s.dwell+dt/2);s.force=Math.max(s.force,s.dwell*.32)}else s.dwell=Math.max(0,s.dwell-dt*2);
 s.hold=s.held?clamp(s.hold+dt*.8):Math.max(0,s.hold-dt*3);
 for(const p of s.pulses)p.age+=dt;for(const w of s.wakes)w.age+=dt;
 s.pulses=s.pulses.filter(p=>p.age<PULSE_LIFE);s.wakes=s.wakes.filter(w=>w.age<WAKE_LIFE);
}
export function clear(s){const fresh=createInteraction();Object.assign(s,fresh)}
export function pack(s){const wake=new Float32Array(WAKE_CAP*4),directions=new Float32Array(WAKE_CAP*2),pulses=new Float32Array(PULSE_CAP*4);
 s.wakes.forEach((w,i)=>{wake.set([...w.point,w.energy*Math.exp(-w.age*.68),w.age],i*4);directions.set(w.vector,i*2)});
 s.pulses.forEach((p,i)=>pulses.set([...p.point,p.age,p.kind],i*4));
 return {wake,directions,pulses,gesture:[...s.velocity,s.hold,s.dwell],motion:[s.scroll,s.acceleration,s.force,s.inside?1:0]};
}
