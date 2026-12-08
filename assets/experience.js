import {buildField,contours,tangent,fieldMix,journeyPhase} from './infinite-fold.js';
import {foldOffset,passageState,geometry,chamberLock,arrivalPhase,opticalField,glassFragments,fragmentPose} from './dimensional.js';
// Single presentation controller: organic currents, depth choreography, optional media.
export const clamp=x=>Math.max(0,Math.min(1,x));
export const progress=(top,height,viewport)=>clamp((viewport-top)/(viewport+Math.max(1,height)));
export const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
function distance(s,line){return s.top<=line&&s.bottom>=line?0:Math.min(Math.abs(s.top-line),Math.abs(s.bottom-line))}
export function activeScene(scenes,line,viewport){return scenes.filter(s=>s.bottom>0&&s.top<viewport).sort((a,b)=>distance(a,line)-distance(b,line))[0]||null}
export function hexColor(v,fallback=[49,94,120]){return /^#[\da-f]{6}$/i.test(v||'')?[1,3,5].map(i=>parseInt(v.slice(i,i+2),16)):fallback}
// Entry and exit surround a stable reading zone. Position derives only from scroll.
export function planePose(p,side=1,compact=false,kind='feature'){
 const enter=1-smooth(p/.35),leave=smooth((p-.66)/.34),spread=enter+leave;
 const k=compact?.25:1,card=kind==='card'?.42:1;
 return {x:side*(enter*72-leave*54)*k*card,y:(enter*48-leave*52)*k*card,z:(-enter*145+leave*35)*k*card,rx:(enter*7-leave*4)*k*card,ry:side*(-enter*9+leave*7)*k*card,rz:side*(enter*1.8-leave*1.4)*k*card,scale:1-enter*.09*k*card+leave*.025*k*card,opacity:1-spread*.12*k};
}

// A shared phase and a moving focal point are extra choreography parameters, not physical dimensions.
export function cohesivePose(groupPhase,localPhase,side=1,compact=false,kind='feature',relativeX=side){
 const p=clamp(groupPhase),local=clamp(localPhase),k=compact?.26:1,card=kind==='card'?.55:1;
 const entry=1-smooth(p/.38),exit=smooth((p-.62)/.38),focus=(1-entry)*(1-exit);
 const spread=entry+exit,turn=Math.sin(p*Math.PI*2)*spread;
 const anchor=clamp((relativeX+1)/2)*2-1,offset=(local-p)*30*k;
 // All surfaces share a curved trajectory while their relative positions contract toward the focus.
 // At the reading plateau their original layout is restored exactly.
 return {x:(anchor*(entry*115+exit*92)+turn*32)*k*card,
 y:(entry*62-exit*70+turn*side*28)*k*card+offset*spread,
 z:(-entry*210+exit*75+turn*28)*k*card,
 rx:(entry*11-exit*8+turn*3)*k*card,
 ry:(-anchor*entry*15+anchor*exit*12+turn*4)*k*card,
 rz:(anchor*entry*3-anchor*exit*3+turn*1.5)*k*card,
 scale:1-entry*.14*k*card+exit*.045*k*card,
 opacity:1-(1-focus)*.10*k};
}
export const MAX_PULSES=6;
export const PULSE_LIFE=2.4;
export function addPulse(pulses,x,y,kind='ripple'){return [...pulses,{x,y,kind,age:0}].slice(-MAX_PULSES)}
export function pulseForce(x,y,depth,pulses){
 let vx=0,vy=0;for(const p of pulses){const dx=x-p.x,dy=y-p.y,d=Math.hypot(dx,dy);if(d<.001||p.age>=PULSE_LIFE)continue;
 const fade=Math.max(0,1-p.age/PULSE_LIFE),strength=(.55+depth)*fade;
 if(p.kind==='vortex'){const q=Math.max(0,1-d/210)*strength*4;vx+=(-dy/d-dx/d*.35)*q;vy+=(dx/d-dy/d*.35)*q}
 else{const radius=20+p.age*165,band=Math.max(0,1-Math.abs(d-radius)/58),q=band*strength*5;vx+=dx/d*q;vy+=dy/d*q}}
 const m=Math.hypot(vx,vy);return m>8?{vx:vx*8/m,vy:vy*8/m}:{vx,vy};
}

export function fieldVelocity(x,y,z,phase,mouse){const a=Math.sin(x*.007+phase)*1.7+Math.cos(y*.012-phase*.8)*1.3+.45*Math.sin((x+y)*.009+phase);let vx=Math.cos(a),vy=Math.sin(a);const dx=x-mouse.x,dy=y-mouse.y,d=Math.hypot(dx,dy);if(d<160&&mouse.force>0){const q=(1-d/160)*mouse.force*(.7+z)*2.8;vx+=(-dy/(d+8)+dx/(d+16)*.3)*q;vy+=(dx/(d+8)+dy/(d+16)*.3)*q}return {vx,vy}}
export function project(x,y,z,w,h,scroll){const scale=.78+.38*clamp(z);return {x:w*.5+(x-w*.5)*scale+Math.sin(scroll*5+z*2)*24*z,y:h*.5+(y-h*.5)*scale-Math.sin(scroll*4)*30*z}}
export function mountExperience(root=document){
 const canvas=root.querySelector('#environment'),display=canvas?.getContext('2d'),trail=display?document.createElement('canvas'):null,ctx=trail?.getContext('2d'),button=root.querySelector('#motion'),scenes=[...root.querySelectorAll('[data-scene]')],links=[...root.querySelectorAll('#chapters a')],media=matchMedia('(prefers-reduced-motion: reduce)'),abort=new AbortController(),signal=abort.signal;
 const passages=[...root.querySelectorAll('[data-passage]')].map(el=>({el,path:el.querySelector('.passage-path'),echo:el.querySelector('.passage-echo')}));
 const shards=glassFragments(),sheets=[...root.querySelectorAll('[data-fragment-sheet]')].map(el=>({el,parts:[...el.querySelectorAll('polygon')],host:el.closest('.passage,.showcase')}));
 const chambers=[...root.querySelectorAll('.chapter[data-mode]')];
 const planes=[...root.querySelectorAll('[data-plane]')].map(el=>({el,slot:el.parentElement,group:el.closest('.showcase,.products,.hero,.about')||el.parentElement,side:Number(el.dataset.side)||1,kind:el.dataset.plane})),stages=[...root.querySelectorAll('.feature-stage')],videos=[...root.querySelectorAll('video[data-scrub]')];
 let paused=false,w=0,h=0,frame=0,scrollFrame=0,phase=0,prev=0,active=null,scroll=0,smoothedScroll=0,color=[49,94,120],target=color.slice(),mouse={x:-1000,y:-1000,force:0},slow=0,particles=[],pulses=[],field={x:0,y:0,radius:200,energy:0,lock:0,mode:'fold'},goal={...field},locked=null,localBounds=null,mathField=null,mathPaths=[],mathKey='',mathPhase=0,mathAlpha=.4,dpr=1;
 const seed=(layer)=>({x:Math.random()*w,y:Math.random()*h,z:layer/3+.08+Math.random()*.18,layer,pace:.5+Math.random()*.9,life:180+Math.random()*500,offset:Math.random()*Math.PI*2,previous:null});
 function resize(){if(!ctx)return;const d=Math.min(devicePixelRatio||1,1.5);dpr=d;w=innerWidth;h=innerHeight;canvas.width=trail.width=Math.round(w*d);canvas.height=trail.height=Math.round(h*d);ctx.setTransform(d,0,0,d,0,0);display.setTransform(d,0,0,d,0,0);mathKey='';const count=Math.min(w<700?300:900,Math.floor(w*h/720));particles=Array.from({length:count},(_,i)=>seed(i%3));}
 function refreshMath(t){if(!ctx||!w||!h)return;const key=Math.round(t*64)+'/'+w+'/'+h;if(key===mathKey)return;mathKey=key;const q=Math.round(t*64)/64;mathField=buildField(q,w<850?64:100,w<850?48:64,w/h);mathPaths=contours(mathField).map(({level,segments})=>{const path=new Path2D();for(const [a,b] of segments){path.moveTo(a[0]*w,a[1]*h);path.lineTo(b[0]*w,b[1]*h)}return {path,level}})}
 function rect(el){const r=el.getBoundingClientRect();return {top:r.top,bottom:r.bottom,height:r.height}}
 function applyPose(el,p){for(const [key,value] of Object.entries(p)){const unit=['x','y','z'].includes(key)?'px':['rx','ry','rz'].includes(key)?'deg':'';el.style.setProperty('--plane-'+key,value.toFixed(3)+unit)}}
 function update(){scrollFrame=0;const viewport=innerHeight,rects=scenes.map(el=>({el,...rect(el)}));const next=activeScene(rects,viewport*.43,viewport)?.el||null;scroll=clamp(scrollY/Math.max(1,document.documentElement.scrollHeight-viewport));document.body.style.setProperty('--page-progress',scroll);
 // Scroll determines the equation, but product focus locks its visual intensity.
 mathPhase=journeyPhase(passages.map(({el})=>rect(el)),viewport*.43);if(!paused&&!media.matches)refreshMath(mathPhase);
 if(next!==active){active=next;const accent=next?.dataset.accent||'#315e78';target=hexColor(accent);document.body.style.setProperty('--accent',accent);for(const link of links){if(next&&link.hash==='#'+next.id)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current')}const i=links.findIndex(a=>a.hash==='#'+next?.id),label=root.querySelector('#chapter-index');if(label&&i>=0)label.textContent=String(i+1).padStart(2,'0')+' / '+String(links.length).padStart(2,'0')}
 if(paused||media.matches)return;
 const compact=innerWidth<850;
 const focus=viewport*.43;const chamber=chambers.find(el=>{const r=rect(el);return r.top<=focus&&r.bottom>=focus});const passage=passages.find(({el})=>{const r=rect(el);return r.top<=focus&&r.bottom>=focus});
 const lock=chamber?chamberLock(rect(chamber).top,rect(chamber).bottom,focus,viewport):0;
 locked=chamber||null;const stage=chamber?.querySelector('.stage-slot');localBounds=stage?.getBoundingClientRect()||null;
 const focal=stage||passage?.el;const bounds=focal?.getBoundingClientRect();const mode=chamber?.dataset.mode||passage?.el.dataset.passage||'fold';
 goal={x:bounds?bounds.left+bounds.width*.5:innerWidth*.65,y:bounds?Math.max(viewport*.22,Math.min(viewport*.8,bounds.top+bounds.height*.5)):viewport*.48,radius:bounds?Math.max(100,Math.min(bounds.width*.46,viewport*.38)):200,energy:chamber?1-lock*.8:passage?1:0,lock,mode};
 document.body.dataset.chamber=chamber?'locked':'travel';
 for(const el of chambers){if(el===chamber)el.dataset.locked='true';else delete el.dataset.locked;}
 // Read stable flow boxes before writing transforms. Never measure the moving plane itself.
 const groupRects=new Map();
 const poses=planes.map(p=>{if(!groupRects.has(p.group)){const b=p.group.getBoundingClientRect();groupRects.set(p.group,{top:b.top,bottom:b.bottom,height:b.height,left:b.left,width:b.width})}const r=p.slot.getBoundingClientRect();return {p,r,g:groupRects.get(p.group)}}).filter(({r})=>r.bottom>=-160&&r.top<=viewport+160);
 for(const {p,r,g} of poses){const relativeX=g.width>0?(r.left+r.width*.5-g.left-g.width*.5)/(g.width*.5):p.side;const groupP=progress(g.top,g.height,viewport),localP=progress(r.top,r.height,viewport);const stable=locked?.contains(p.el);const pose=stable?cohesivePose(.5,.5,p.side,compact,p.kind,relativeX):cohesivePose(groupP,localP,p.side,compact,p.kind,relativeX),fold=foldOffset(stable?.5:groupP,p.side,compact,p.kind);for(const key of ['x','y','z','rx','ry','rz'])pose[key]+=fold[key];pose.scale*=fold.scale;applyPose(p.el,pose);}
 for(const {el,path,echo} of passages){const r=rect(el);if(r.bottom< -100||r.top>viewport+100)continue;const p=progress(r.top,r.height,viewport),state=passageState(p,compact),d=geometry(el.dataset.passage,p);path?.setAttribute('d',d);echo?.setAttribute('d',d);for(const [key,value] of Object.entries(state))el.style.setProperty('--passage-'+key,value.toFixed(4)+(['turn'].includes(key)?'deg':['shift','split'].includes(key)?'px':''));}
 for(const {el,parts,host} of sheets){if(!host)continue;const r=rect(host);if(r.bottom< -120||r.top>viewport+120)continue;const p=progress(r.top,r.height,viewport),isChamber=host.classList.contains('showcase'),assembly=isChamber?(locked?.contains(host)?1:arrivalPhase(r.top,r.height,viewport)):Math.sin(Math.PI*p)**2;el.style.setProperty('--assembly',assembly.toFixed(3));parts.forEach((node,i)=>{const s=shards[i],pose=fragmentPose(s,assembly,p,compact);node.setAttribute('transform','translate('+pose.x.toFixed(2)+' '+pose.y.toFixed(2)+') translate('+s.cx+' '+s.cy+') rotate('+pose.angle.toFixed(2)+') scale('+pose.scale.toFixed(3)+') translate('+(-s.cx)+' '+(-s.cy)+')');node.style.opacity=String(isChamber?pose.opacity*(1-assembly)*.8:pose.opacity*.72);});}
 for(const {el,top,bottom,height} of rects){if(bottom<=0||top>=viewport)continue;const v=el.querySelector('video[data-scrub]');if(v&&Number.isFinite(v.duration)&&v.duration>0&&!v.seeking){const r=el.querySelector('.showcase')?rect(el.querySelector('.showcase')):{top,height};const t=progress(r.top,r.height,viewport)*Math.max(0,v.duration-.05);if(Math.abs(v.currentTime-t)>.08)v.currentTime=t}}
 }
 function schedule(){if(!scrollFrame)scrollFrame=requestAnimationFrame(update)}
 function draw(t){frame=0;if(paused||media.matches||document.hidden||!ctx)return;const elapsed=prev?t-prev:16.7;prev=t;const dt=Math.min(2,elapsed/16.7);if(elapsed>38)slow++;else slow=Math.max(0,slow-1);if(slow>25&&particles.length>180){particles.length=Math.floor(particles.length*.8);slow=0}phase+=.0035*dt*(1-field.lock*.52);for(const key of ['x','y','radius','energy','lock'])field[key]+=(goal[key]-field[key])*Math.min(1,.09*dt);field.mode=goal.mode;smoothedScroll+=(scroll-smoothedScroll)*.06*dt;color=color.map((v,i)=>v+(target[i]-v)*.035*dt);
 const c=color.map(v=>Math.min(255,Math.round(95+v*.85))).join(','),bright=color.map(v=>Math.min(255,Math.round(170+v*.6))).join(',');
 ctx.globalCompositeOperation='destination-out';ctx.fillStyle='rgba(0,0,0,.055)';ctx.fillRect(0,0,w,h);ctx.globalCompositeOperation='source-over';ctx.lineCap='round';
 pulses=pulses.map(p=>({...p,age:p.age+elapsed/1000})).filter(p=>p.age<PULSE_LIFE);
 for(const p of particles){const depth=clamp(p.z+Math.sin(phase*5+p.offset)*.075);const old=project(p.x,p.y,depth,w,h,smoothedScroll);const local=localBounds&&mouse.x>=localBounds.left&&mouse.x<=localBounds.right&&mouse.y>=localBounds.top&&mouse.y<=localBounds.bottom;
 const localMouse={x:p.x+(mouse.x-old.x),y:p.y+(mouse.y-old.y),force:mouse.force*(locked?(local?.38:0):1)};const organic=fieldVelocity(p.x,p.y,depth,phase,localMouse),v=mathField?fieldMix(tangent(mathField,old.x/w,old.y/h),organic,(.9-field.lock*.50),p.layer===0?-1:1):organic,impulse=pulseForce(old.x,old.y,depth,pulses),optical=opticalField(old.x,old.y,depth,field),speed=p.pace*(.7+depth*1.5)*(1-field.lock*.48);p.x+=(v.vx*speed+impulse.vx+optical.vx)*dt;p.y+=(v.vy*speed+impulse.vy+optical.vy)*dt;p.life-=dt;
 if(p.x< -80||p.x>w+80||p.y< -80||p.y>h+80||p.life<0){Object.assign(p,seed(p.layer));continue}
 const now=project(p.x,p.y,depth,w,h,smoothedScroll);const last=p.previous||old;p.previous=now;if(Math.hypot(now.x-last.x,now.y-last.y)>25)continue;
 if(field.mode==='mirror'&&field.energy>.15&&p.layer===2){ctx.beginPath();ctx.moveTo(2*field.x-last.x,last.y);ctx.lineTo(2*field.x-now.x,now.y);ctx.lineWidth=.7;ctx.strokeStyle='rgba('+bright+','+field.energy*.12+')';ctx.stroke()}
 ctx.lineWidth=[.55,.9,1.45][p.layer];ctx.strokeStyle='rgba('+(p.layer===2?bright:c)+','+([.12,.28,.55][p.layer])+')';ctx.beginPath();ctx.moveTo(last.x,last.y);ctx.lineTo(now.x,now.y);ctx.stroke();
 // Sparse brighter heads and short branching pulses, not a separate network renderer.
 if(p.layer===2&&p.pace>1.16){ctx.fillStyle='rgba('+bright+',.78)';ctx.beginPath();ctx.arc(now.x,now.y,1.15+depth*.85,0,Math.PI*2);ctx.fill();if(Math.sin(phase*9+p.offset)>.985){ctx.beginPath();ctx.moveTo(now.x,now.y);ctx.lineTo(now.x+v.vx*12-v.vy*9,now.y+v.vy*12+v.vx*9);ctx.lineWidth=.7;ctx.strokeStyle='rgba('+bright+',.35)';ctx.stroke()}}
 }
 // A luminous wavefront follows the actual particle disturbance.
 for(const p of pulses){const fade=1-p.age/PULSE_LIFE;ctx.beginPath();ctx.arc(p.x,p.y,p.kind==='vortex'?24+Math.sin(p.age*4)*9+p.age*20:20+p.age*165,0,Math.PI*2);ctx.lineWidth=p.kind==='vortex'?1.7:1.1;ctx.strokeStyle='rgba('+bright+','+fade*.43+')';ctx.stroke()}
 // Composite isolines and the actual moving traces from the same sampled field.
 mathAlpha+=(.28+field.energy*.62-field.lock*.16-mathAlpha)*Math.min(1,.06*dt);
 display.clearRect(0,0,w,h);
 if(mathField){display.lineJoin='round';display.lineCap='round';for(const {path,level} of mathPaths){const alpha=(.035+level*.15)*mathAlpha;display.strokeStyle='rgba('+c+','+alpha+')';display.lineWidth=level>.7?1.15:.7;display.stroke(path);if(level>.7){display.strokeStyle='rgba('+bright+','+(alpha*.26)+')';display.lineWidth=3.5;display.stroke(path)}}}
 display.drawImage(trail,0,0,trail.width,trail.height,0,0,w,h);
 mouse.force*=.978;frame=requestAnimationFrame(draw)}
 function resetTilt(){for(const stage of stages){stage.style.removeProperty('--tilt-x');stage.style.removeProperty('--tilt-y');stage.style.removeProperty('--lens-x');stage.style.removeProperty('--lens-y')}}
 function sync(){document.body.dataset.paused=String(paused||media.matches);if(button){button.textContent=paused?'Resume motion':'Pause motion';button.setAttribute('aria-pressed',String(paused));button.hidden=media.matches}const stirControl=root.querySelector('#stir-current');if(stirControl)stirControl.disabled=paused||media.matches||!ctx;if(paused||media.matches||document.hidden){cancelAnimationFrame(frame);frame=0;prev=0;resetTilt();pulses=[];mouse.force=0;if(media.matches){ctx?.clearRect(0,0,w,h);display?.clearRect(0,0,w,h)}}else if(!frame&&ctx)frame=requestAnimationFrame(draw);schedule()}
 button?.addEventListener('click',()=>{paused=!paused;sync()},{signal});media.addEventListener('change',sync,{signal});window.addEventListener('scroll',schedule,{passive:true,signal});window.addEventListener('resize',()=>{resize();schedule()},{passive:true,signal});document.addEventListener('visibilitychange',sync,{signal});window.addEventListener('pointermove',e=>{if(e.pointerType==='touch'||paused||media.matches)return;mouse={x:e.clientX,y:e.clientY,force:1}},{passive:true,signal});
 const stir=root.querySelector('#stir-current');
 function createDisturbance(x,y,kind){if(paused||media.matches||!ctx)return;if(locked&&(!localBounds||x<localBounds.left-50||x>localBounds.right+50||y<localBounds.top-50||y>localBounds.bottom+50))return;pulses=addPulse(pulses,x,y,kind)}
 // Canvas stays pointer-transparent. Only exposed environment reacts to ordinary clicks.
 root.addEventListener('click',e=>{if(e.defaultPrevented||e.detail===0||e.button!==0||!(e.target instanceof Element)||e.target.closest('a,button,input,select,textarea,label,summary,[role="button"],[contenteditable],.glass,.product,.top,.rail')||window.getSelection()?.toString())return;createDisturbance(e.clientX,e.clientY,e.shiftKey?'vortex':'ripple')},{passive:true,signal});
 stir?.addEventListener('click',e=>createDisturbance(localBounds?localBounds.left+localBounds.width*.5:w*.72,localBounds?localBounds.top+localBounds.height*.5:h*.48,e.shiftKey?'vortex':'ripple'),{signal});
 for(const stage of stages){stage.addEventListener('pointermove',e=>{if(e.pointerType==='touch'||paused||media.matches)return;const r=stage.getBoundingClientRect();stage.style.setProperty('--lens-x',((e.clientX-r.left)/Math.max(1,r.width)*100).toFixed(1)+'%');stage.style.setProperty('--lens-y',((e.clientY-r.top)/Math.max(1,r.height)*100).toFixed(1)+'%');stage.style.setProperty('--tilt-x',((.5-(e.clientY-r.top)/r.height)*10).toFixed(2)+'deg');stage.style.setProperty('--tilt-y',(((e.clientX-r.left)/r.width-.5)*10).toFixed(2)+'deg')},{passive:true,signal});stage.addEventListener('pointerleave',resetTilt,{signal})}
 for(const v of videos){v.addEventListener('loadedmetadata',schedule,{signal});v.addEventListener('seeked',schedule,{signal})}resize();sync();return()=>{abort.abort();cancelAnimationFrame(frame);cancelAnimationFrame(scrollFrame)}
}
