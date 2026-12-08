import {DEPTHS,travelCamera,cameraMatrix,worldToScreen,screenToWorld,worldVector,anchorPose,routePhase} from './spatial.js';
import {buildField,contours,tangent,fieldMix,journeyPhase} from './infinite-fold.js';
import {foldOffset,passageState,geometry,chamberLock,arrivalPhase,opticalField,glassFragments,fragmentPose,vertices,edges,project4} from './dimensional.js';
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
 const canvas=root.querySelector('#environment'),display=canvas?.getContext('2d'),layers=display?DEPTHS.map(depth=>{const surface=document.createElement('canvas');return {depth,surface,ctx:surface.getContext('2d')}}):[],ctx=display,button=root.querySelector('#motion'),scenes=[...root.querySelectorAll('[data-scene]')],links=[...root.querySelectorAll('#chapters a')],media=matchMedia('(prefers-reduced-motion: reduce)'),abort=new AbortController(),signal=abort.signal;
 const passages=[...root.querySelectorAll('[data-passage]')].map(el=>({el,viewport:el.querySelector('.passage-viewport'),caption:el.querySelector('.passage-caption')}));
 const shards=glassFragments(),sheets=[...root.querySelectorAll('[data-fragment-sheet]')].map(el=>({el,parts:[...el.querySelectorAll('polygon')],host:el.closest('.passage,.showcase')}));
 const chambers=[...root.querySelectorAll('.chapter[data-mode]')];
 const planes=[...root.querySelectorAll('[data-plane]')].map(el=>({el,slot:el.parentElement,group:el.closest('.showcase,.products,.hero,.about')||el.parentElement,side:Number(el.dataset.side)||1,kind:el.dataset.plane})),stages=[...root.querySelectorAll('.feature-stage')],videos=[...root.querySelectorAll('video[data-scrub]')];
 let paused=false,w=0,h=0,frame=0,scrollFrame=0,phase=0,prev=0,active=null,scroll=0,smoothedScroll=0,color=[49,94,120],target=color.slice(),mouse={x:-1000,y:-1000,force:0},slow=0,particles=[],pulses=[],field={x:0,y:0,radius:200,energy:0,lock:0,mode:'fold'},goal={...field},locked=null,localBounds=null,mathField=null,mathPaths=[],mathKey='',mathPhase=0,mathAlpha=.4,dpr=1,camera=travelCamera(0),route={mode:'fold',p:0,energy:0,path:null},matrices=[],bufferScale=1;
 const seed=(layer)=>({x:Math.random()*w,y:Math.random()*h,z:layer/3+.08+Math.random()*.18,layer,pace:.5+Math.random()*.9,life:180+Math.random()*500,offset:Math.random()*Math.PI*2,previous:null});
 function resize(){if(!display)return;dpr=Math.min(devicePixelRatio||1,1.5,2200/Math.max(1,innerWidth),1400/Math.max(1,innerHeight));w=innerWidth;h=innerHeight;canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);display.setTransform(dpr,0,0,dpr,0,0);bufferScale=Math.min(1,1600/Math.max(1,w),1000/Math.max(1,h));for(const layer of layers){layer.surface.width=Math.max(1,Math.round(w*bufferScale));layer.surface.height=Math.max(1,Math.round(h*bufferScale));layer.ctx?.setTransform(bufferScale,0,0,bufferScale,0,0)}mathKey='';const count=Math.min(w<700?270:780,Math.floor(w*h/900));particles=Array.from({length:count},(_,i)=>seed(i%3));matrices=DEPTHS.map(z=>cameraMatrix(camera,w,h,z));}
 function refreshMath(t){if(!ctx||!w||!h)return;const key=Math.round(t*64)+'/'+w+'/'+h;if(key===mathKey)return;mathKey=key;const q=Math.round(t*64)/64;mathField=buildField(q,w<850?64:100,w<850?48:64,w/h);for(const p of particles)p.previous=null;mathPaths=contours(mathField).map(({level,segments})=>{const path=new Path2D();for(const [a,b] of segments){path.moveTo(a[0]*w,a[1]*h);path.lineTo(b[0]*w,b[1]*h)}return {path,level}})}
 function rect(el){const r=el.getBoundingClientRect();return {top:r.top,bottom:r.bottom,height:r.height}}
 function applyPose(el,p){for(const [key,value] of Object.entries(p)){const unit=['x','y','z'].includes(key)?'px':['rx','ry','rz'].includes(key)?'deg':'';el.style.setProperty('--plane-'+key,value.toFixed(3)+unit)}}
 function update(){scrollFrame=0;const viewport=innerHeight,rects=scenes.map(el=>({el,...rect(el)}));const next=activeScene(rects,viewport*.43,viewport)?.el||null;scroll=clamp(scrollY/Math.max(1,document.documentElement.scrollHeight-viewport));document.body.style.setProperty('--page-progress',scroll);
 // Scroll determines the equation, but product focus locks its visual intensity.
 const routeRects=passages.map(p=>({...p,r:rect(p.el)}));
 // The camera and equation use the same passage-local phase, stationary in chambers.
 const routeOffset=innerWidth<850?150:90;
 const phases=routeRects.map(({r})=>routePhase(r.top,r.height,viewport,routeOffset));
 mathPhase=phases.length?phases.reduce((a,b)=>a+b,0)/phases.length:0;if(!paused&&!media.matches)refreshMath(mathPhase);
 if(next!==active){active=next;const accent=next?.dataset.accent||'#315e78';target=hexColor(accent);document.body.style.setProperty('--accent',accent);for(const link of links){if(next&&link.hash==='#'+next.id)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current')}const i=links.findIndex(a=>a.hash==='#'+next?.id),label=root.querySelector('#chapter-index');if(label&&i>=0)label.textContent=String(i+1).padStart(2,'0')+' / '+String(links.length).padStart(2,'0')}
 if(paused||media.matches)return;
 const compact=innerWidth<850;
 const focus=viewport*.43;const moving=routeRects.find(({r},i)=>phases[i]>0&&phases[i]<1&&r.bottom>0&&r.top<viewport);
 const p=moving?routePhase(moving.r.top,moving.r.height,viewport,routeOffset):0,modeNow=moving?.el.dataset.passage||'fold';
 camera=travelCamera(p,modeNow,compact);matrices=DEPTHS.map(z=>cameraMatrix(camera,w,h,z));
 const routeKey=modeNow+'/'+Math.round(p*80);
 if(route.key!==routeKey){route={key:routeKey,mode:modeNow,p,energy:camera.energy,path:camera.energy>.002?new Path2D(geometry(modeNow,p)):null}}else{route.p=p;route.energy=camera.energy}
 document.body.style.setProperty('--travel-energy',camera.energy.toFixed(3));
 const chamber=chambers.find(el=>{const r=rect(el);return r.top<=focus&&r.bottom>=focus});const passage=moving||passages.find(({el})=>{const r=rect(el);return r.top<=focus&&r.bottom>=focus});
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
 for(const {el,viewport:stage,caption} of passages){if(!stage||!caption)continue;const r=rect(el);if(r.bottom< -150||r.top>viewport+150)continue;const local=routePhase(r.top,r.height,viewport,routeOffset),c=travelCamera(local,el.dataset.passage,compact),m=cameraMatrix(c,w,h,.74);const box=stage.getBoundingClientRect(),a=anchorPose(m,box.left+box.width*(el.dataset.passage==='mirror'?.67:.30),box.top+box.height*.53,w,h,compact?.35:.75);caption.style.setProperty('--anchor-x',a.x.toFixed(2)+'px');caption.style.setProperty('--anchor-y',a.y.toFixed(2)+'px');caption.style.setProperty('--anchor-scale',a.scale.toFixed(3));caption.style.setProperty('--anchor-angle',a.angle.toFixed(2)+'deg');caption.style.setProperty('--anchor-light',(.65+.35*c.energy).toFixed(3));}

 for(const {el,parts,host} of sheets){if(!host)continue;const r=rect(host);if(r.bottom< -120||r.top>viewport+120)continue;const p=progress(r.top,r.height,viewport),isChamber=host.classList.contains('showcase'),assembly=isChamber?(locked?.contains(host)?1:arrivalPhase(r.top,r.height,viewport)):Math.sin(Math.PI*p)**2;el.style.setProperty('--assembly',assembly.toFixed(3));parts.forEach((node,i)=>{const s=shards[i],pose=fragmentPose(s,assembly,p,compact);node.setAttribute('transform','translate('+pose.x.toFixed(2)+' '+pose.y.toFixed(2)+') translate('+s.cx+' '+s.cy+') rotate('+pose.angle.toFixed(2)+') scale('+pose.scale.toFixed(3)+') translate('+(-s.cx)+' '+(-s.cy)+')');node.style.opacity=String(isChamber?pose.opacity*(1-assembly)*.8:pose.opacity*.72);});}
 for(const {el,top,bottom,height} of rects){if(bottom<=0||top>=viewport)continue;const v=el.querySelector('video[data-scrub]');if(v&&Number.isFinite(v.duration)&&v.duration>0&&!v.seeking){const r=el.querySelector('.showcase')?rect(el.querySelector('.showcase')):{top,height};const t=progress(r.top,r.height,viewport)*Math.max(0,v.duration-.05);if(Math.abs(v.currentTime-t)>.08)v.currentTime=t}}
 }
 function schedule(){if(!scrollFrame)scrollFrame=requestAnimationFrame(update)}
 function draw(t){frame=0;if(paused||media.matches||document.hidden||!display)return;const elapsed=prev?t-prev:16.7;prev=t;const dt=Math.min(2,elapsed/16.7);if(elapsed>38)slow++;else slow=Math.max(0,slow-1);if(slow>25&&particles.length>180){particles.length=Math.floor(particles.length*.8);slow=0}
 phase+=.0035*dt*(1-field.lock*.52);for(const key of ['x','y','radius','energy','lock'])field[key]+=(goal[key]-field[key])*Math.min(1,.09*dt);field.mode=goal.mode;color=color.map((v,i)=>v+(target[i]-v)*.035*dt);
 const c=color.map(v=>Math.min(255,Math.round(105+v*.9))).join(','),bright=color.map(v=>Math.min(255,Math.round(175+v*.58))).join(',');
 const local=localBounds&&mouse.x>=localBounds.left&&mouse.x<=localBounds.right&&mouse.y>=localBounds.top&&mouse.y<=localBounds.bottom;
 pulses=pulses.map(p=>({...p,age:p.age+elapsed/1000})).filter(p=>p.age<PULSE_LIFE);
 // All trails are stored in world coordinates, then projected with their contours.
 for(const {ctx} of layers){if(!ctx)continue;ctx.globalCompositeOperation='destination-out';ctx.fillStyle='rgba(0,0,0,.045)';ctx.fillRect(0,0,w,h);ctx.globalCompositeOperation='source-over';ctx.lineCap='round'}
 const pointer=matrices.map(m=>screenToWorld(m,mouse.x,mouse.y));
 for(const p of particles){const layer=layers[p.layer],ctx=layer.ctx,m=matrices[p.layer];if(!ctx||!m)continue;
 const depth=layer.depth,old=worldToScreen(m,p.x,p.y),localMouse={...pointer[p.layer],force:mouse.force*(locked?(local?.38:0):1)};
 const organic=fieldVelocity(p.x,p.y,depth,phase,localMouse),v=mathField?fieldMix(tangent(mathField,p.x/w,p.y/h),organic,.98-field.lock*.32,p.layer===0?-1:1):organic;
 const impulse=pulseForce(old.x,old.y,depth,pulses),optical=opticalField(old.x,old.y,depth,field),delta=worldVector(m,impulse.vx+optical.vx*.35,impulse.vy+optical.vy*.35);
 const speed=p.pace*(.9+depth*1.6)*(1-field.lock*.48),px=p.x,py=p.y;p.x+=(v.vx*speed+delta.x)*dt;p.y+=(v.vy*speed+delta.y)*dt;p.life-=dt;
 if(p.x< -40||p.x>w+40||p.y< -40||p.y>h+40||p.life<0){Object.assign(p,seed(p.layer));continue}
 if(field.mode==='mirror'&&field.energy>.15&&p.layer===2){ctx.beginPath();ctx.moveTo(w-px,py);ctx.lineTo(w-p.x,p.y);ctx.lineWidth=.7;ctx.strokeStyle='rgba('+bright+','+field.energy*.14+')';ctx.stroke()}
 ctx.lineWidth=[.65,1,1.5][p.layer];ctx.strokeStyle='rgba('+(p.layer===2?bright:c)+','+([.16,.35,.64][p.layer])+')';ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(p.x,p.y);ctx.stroke();
 if(p.layer===2&&p.pace>1.16){ctx.fillStyle='rgba('+bright+',.8)';ctx.beginPath();ctx.arc(p.x,p.y,1.2+depth*.65,0,Math.PI*2);ctx.fill()}
 }
 mathAlpha+=(.45+camera.energy*.5-field.lock*.25-mathAlpha)*Math.min(1,.07*dt);
 display.clearRect(0,0,w,h);
 for(let i=0;i<layers.length;i++){const layer=layers[i],m=matrices[i];if(!m)continue;display.save();display.transform(m.a,m.b,m.c,m.d,m.e,m.f);display.lineJoin='round';display.lineCap='round';
 if(mathField){for(const {path,level} of mathPaths){const alpha=(.045+level*.19)*mathAlpha*[.25,1,.38][i];display.strokeStyle='rgba('+c+','+alpha+')';display.lineWidth=(level>.7?1.15:.7)/m.scale;display.stroke(path)}}
 // Hypercube, recursive mirrors and celestial geometry occupy the same space as the currents.
 if(route.path&&i===1){display.save();display.translate(w*.12,h*.08);display.scale(w*.76/800,h*.84/420);display.strokeStyle='rgba('+bright+','+(route.energy*.32)+')';display.lineWidth=1.5;display.stroke(route.path);
 if(route.mode==='fold'){const q=vertices.map(v=>project4(v,route.p));for(let n=0;n<edges.length;n+=2){const [a,b]=edges[n],s=(phase*6+n*.137)%1,x=400+(q[a][0]+(q[b][0]-q[a][0])*s)*133,y=210+(q[a][1]+(q[b][1]-q[a][1])*s)*133;display.fillStyle='rgba('+bright+','+route.energy*.85+')';display.beginPath();display.arc(x,y,1.9,0,Math.PI*2);display.fill()}}
 display.restore()}
 display.drawImage(layer.surface,0,0,layer.surface.width,layer.surface.height,0,0,w,h);display.restore();
 }
 // Ripple wavefronts remain anchored at the actual pointer position.
 for(const p of pulses){const fade=1-p.age/PULSE_LIFE;display.beginPath();display.arc(p.x,p.y,p.kind==='vortex'?24+Math.sin(p.age*4)*9+p.age*20:20+p.age*165,0,Math.PI*2);display.lineWidth=p.kind==='vortex'?1.7:1.1;display.strokeStyle='rgba('+bright+','+fade*.43+')';display.stroke()}
 mouse.force*=.978;frame=requestAnimationFrame(draw)}

 function resetTilt(){for(const stage of stages){stage.style.removeProperty('--tilt-x');stage.style.removeProperty('--tilt-y');stage.style.removeProperty('--lens-x');stage.style.removeProperty('--lens-y')}}
 function sync(){document.body.dataset.paused=String(paused||media.matches);if(button){button.textContent=paused?'Resume motion':'Pause motion';button.setAttribute('aria-pressed',String(paused));button.hidden=media.matches}const stirControl=root.querySelector('#stir-current');if(stirControl)stirControl.disabled=paused||media.matches||!ctx;if(paused||media.matches||document.hidden){cancelAnimationFrame(frame);frame=0;prev=0;resetTilt();pulses=[];mouse.force=0;if(media.matches){for(const layer of layers)layer.ctx?.clearRect(0,0,w,h);display?.clearRect(0,0,w,h)}}else if(!frame&&ctx)frame=requestAnimationFrame(draw);schedule()}
 button?.addEventListener('click',()=>{paused=!paused;sync()},{signal});media.addEventListener('change',sync,{signal});window.addEventListener('scroll',schedule,{passive:true,signal});window.addEventListener('resize',()=>{resize();schedule()},{passive:true,signal});document.addEventListener('visibilitychange',sync,{signal});window.addEventListener('pointermove',e=>{if(e.pointerType==='touch'||paused||media.matches)return;mouse={x:e.clientX,y:e.clientY,force:1}},{passive:true,signal});
 const stir=root.querySelector('#stir-current');
 function createDisturbance(x,y,kind){if(paused||media.matches||!ctx)return;if(locked&&(!localBounds||x<localBounds.left-50||x>localBounds.right+50||y<localBounds.top-50||y>localBounds.bottom+50))return;pulses=addPulse(pulses,x,y,kind)}
 // Canvas stays pointer-transparent. Only exposed environment reacts to ordinary clicks.
 root.addEventListener('click',e=>{if(e.defaultPrevented||e.detail===0||e.button!==0||!(e.target instanceof Element)||e.target.closest('a,button,input,select,textarea,label,summary,[role="button"],[contenteditable],.glass,.product,.top,.rail')||window.getSelection()?.toString())return;createDisturbance(e.clientX,e.clientY,e.shiftKey?'vortex':'ripple')},{passive:true,signal});
 stir?.addEventListener('click',e=>createDisturbance(localBounds?localBounds.left+localBounds.width*.5:w*.72,localBounds?localBounds.top+localBounds.height*.5:h*.48,e.shiftKey?'vortex':'ripple'),{signal});
 for(const stage of stages){stage.addEventListener('pointermove',e=>{if(e.pointerType==='touch'||paused||media.matches)return;const r=stage.getBoundingClientRect();stage.style.setProperty('--lens-x',((e.clientX-r.left)/Math.max(1,r.width)*100).toFixed(1)+'%');stage.style.setProperty('--lens-y',((e.clientY-r.top)/Math.max(1,r.height)*100).toFixed(1)+'%');stage.style.setProperty('--tilt-x',((.5-(e.clientY-r.top)/r.height)*10).toFixed(2)+'deg');stage.style.setProperty('--tilt-y',(((e.clientX-r.left)/r.width-.5)*10).toFixed(2)+'deg')},{passive:true,signal});stage.addEventListener('pointerleave',resetTilt,{signal})}
 for(const v of videos){v.addEventListener('loadedmetadata',schedule,{signal});v.addEventListener('seeked',schedule,{signal})}resize();sync();return()=>{abort.abort();cancelAnimationFrame(frame);cancelAnimationFrame(scrollFrame)}
}
