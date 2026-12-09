// GPU optical pipeline. One scene draw, two small bloom passes and a final composite.
// Feedback is a screen-space local energy/direction field, not a second visible layer.
import {vertexSource} from './shader.js';
const feedbackSource=`#version 300 es
precision highp float;
out vec4 frag;
uniform sampler2D u_previous;
uniform vec2 u_size,u_hand,u_velocity;
uniform float u_dt,u_force,u_hold,u_scroll,u_influence;
void main(){
 vec2 uv=gl_FragCoord.xy/u_size,px=1./u_size;
 vec4 old=texture(u_previous,uv);vec2 v=old.gb*2.-1.;
 vec2 drift=v*.055+vec2(sin(uv.y*13.),cos(uv.x*12.))*.009*old.r+vec2(0.,u_scroll*.035);
 vec2 at=clamp(uv-drift*u_dt,px,1.-px);
 vec4 a=texture(u_previous,at);
 vec4 avg=(texture(u_previous,at+vec2(px.x,0.))+texture(u_previous,at-vec2(px.x,0.))+texture(u_previous,at+vec2(0.,px.y))+texture(u_previous,at-vec2(0.,px.y)))*.25;
 float diffusion=clamp(u_dt*2.4,0.,.32);
 float energy=mix(a.r,avg.r,diffusion)*exp(-u_dt*.40);
 vec2 dir=mix(a.gb,avg.gb,diffusion)*2.-1.;dir*=exp(-u_dt*.62);
 vec2 delta=(uv-u_hand)*vec2(u_size.x/u_size.y,1.);
 float radius=.024+.035*u_hold;
 float source=exp(-dot(delta,delta)/(radius*radius))*u_force*u_influence;
 vec2 motion=clamp(u_velocity*.22,vec2(-.85),vec2(.85));
 float injection=source*min(1.,u_dt*7.);
 energy=clamp(energy+injection*(.45+.55*length(motion)),0.,1.);
 dir=mix(dir,motion,injection);
 // Diffusion, transport, dissipation and local injection are all bounded.
 frag=vec4(energy,clamp(dir*.5+.5,0.,1.),1.);
}
`;
const blurSource=`#version 300 es
precision highp float;
out vec4 frag;
uniform sampler2D u_image;
uniform vec2 u_size,u_axis,u_texel;
uniform float u_extract,u_hdr;
vec3 readLight(vec2 uv){vec3 c=texture(u_image,uv).rgb;
 if(u_extract>.5){if(u_hdr<.5)c=-log(max(vec3(.004),1.-c));float peak=max(c.r,max(c.g,c.b));c*=smoothstep(.28,1.25,peak);if(u_hdr<.5)c=min(c,vec3(1.));}return c;}
void main(){vec2 uv=gl_FragCoord.xy/u_size,d=u_axis*u_texel;vec3 c=readLight(uv)*.227027;
 c+=(readLight(uv+d*1.384615)+readLight(uv-d*1.384615))*.316216;
 c+=(readLight(uv+d*3.230769)+readLight(uv-d*3.230769))*.070270;
 frag=vec4(c,1.);}
`;
const finishSource=`#version 300 es
precision highp float;
out vec4 frag;
uniform sampler2D u_scene,u_bloom;
uniform vec2 u_size;
uniform float u_hdr,u_optical;
void main(){
 vec2 uv=gl_FragCoord.xy/u_size,p=uv-.5;
 vec3 base=texture(u_scene,uv).rgb;
 float intensity=max(base.r,max(base.g,base.b));
 // Tiny radial dispersion concentrated at luminous boundaries, not wholesale RGB splitting.
 vec2 offset=p*(.00065+.0013*length(p))*u_optical;
 vec3 split=vec3(texture(u_scene,uv+offset).r,base.g,texture(u_scene,uv-offset).b);
 base=mix(base,split,clamp(intensity*.65,0.,.65));
 vec3 glow=texture(u_bloom,uv).rgb;
 if(u_hdr<.5)base=-log(max(vec3(.004),1.-base));
 vec3 light=base+glow*.18*u_optical;
 frag=vec4(pow(1.-exp(-max(light,vec3(0.))),vec3(.84)),1.);
}
`;
function compile(gl,type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){const e=gl.getShaderInfoLog(s);gl.deleteShader(s);throw Error(e)}return s}
function program(gl,src,names){const v=compile(gl,gl.VERTEX_SHADER,vertexSource),f=compile(gl,gl.FRAGMENT_SHADER,src),p=gl.createProgram();gl.attachShader(p,v);gl.attachShader(p,f);gl.bindAttribLocation(p,0,'a_position');gl.linkProgram(p);gl.deleteShader(v);gl.deleteShader(f);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return {p,u:Object.fromEntries(names.map(n=>[n,gl.getUniformLocation(p,'u_'+n)]))}}
export function targetSizes(w,h){w=Math.max(1,Math.floor(w));h=Math.max(1,Math.floor(h));const f=Math.min(1,256/Math.max(w,h));return {scene:[w,h],bloom:[Math.max(1,Math.ceil(w/3)),Math.max(1,Math.ceil(h/3))],feedback:[Math.max(1,Math.round(w*f)),Math.max(1,Math.round(h*f))]}}
export function createOptics(gl){
 const feedback=program(gl,feedbackSource,['previous','size','hand','velocity','dt','force','hold','scroll','influence']),blur=program(gl,blurSource,['image','size','axis','texel','extract','hdr']),finish=program(gl,finishSource,['scene','bloom','size','hdr','optical']);
 const vao=gl.createVertexArray(),buffer=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
 let hdr=!!gl.getExtension('EXT_color_buffer_float'),scene=null,blooms=[],fields=[],front=0,sizes=null;
 const bind=(unit,tex)=>{gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,tex)};
 function make(w,h,float=false){const tex=gl.createTexture(),fb=gl.createFramebuffer();bind(7,tex);gl.texImage2D(gl.TEXTURE_2D,0,float?gl.RGBA16F:gl.RGBA8,w,h,0,gl.RGBA,float?gl.HALF_FLOAT:gl.UNSIGNED_BYTE,null);for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.LINEAR);for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){gl.deleteFramebuffer(fb);gl.deleteTexture(tex);throw Error('Incomplete optical target')}return {tex,fb,w,h}}
 function destroy(t){if(t){gl.deleteFramebuffer(t.fb);gl.deleteTexture(t.tex)}}
 function select(t){gl.bindFramebuffer(gl.FRAMEBUFFER,t?.fb??null);gl.viewport(0,0,t?.w??sizes.scene[0],t?.h??sizes.scene[1])}
 function run(p){gl.useProgram(p.p);gl.bindVertexArray(vao)}
 function reset(){for(const f of fields){select(f);gl.clearColor(0,.5,.5,1);gl.clear(gl.COLOR_BUFFER_BIT)}front=0;gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
 function resize(w,h){if(sizes&&sizes.scene[0]===w&&sizes.scene[1]===h)return;destroy(scene);blooms.forEach(destroy);fields.forEach(destroy);scene=null;blooms=[];fields=[];sizes=targetSizes(w,h);
  try{scene=make(...sizes.scene,hdr);blooms.push(make(...sizes.bloom,hdr));blooms.push(make(...sizes.bloom,hdr))}catch(e){destroy(scene);blooms.forEach(destroy);hdr=false;scene=make(...sizes.scene,false);blooms=[];blooms.push(make(...sizes.bloom,false));blooms.push(make(...sizes.bloom,false))}
  fields=[make(...sizes.feedback),make(...sizes.feedback)];reset();
 }
 function evolve(field,dt,influence){if(dt<=0)return;const dst=fields[1-front],src=fields[front];select(dst);run(feedback);bind(2,src.tex);const u=feedback.u,aspect=sizes.scene[0]/sizes.scene[1];gl.uniform1i(u.previous,2);gl.uniform2f(u.size,dst.w,dst.h);gl.uniform2f(u.hand,.5+field.point[0]/(2*aspect),.5+field.point[1]/2);gl.uniform2fv(u.velocity,field.velocity);for(const [n,v] of Object.entries({dt:Math.min(.08,dt),force:field.force,hold:field.hold,scroll:field.scroll,influence}))gl.uniform1f(u[n],v);gl.drawArrays(gl.TRIANGLES,0,3);front=1-front}
 function begin(){select(scene);bind(2,fields[front].tex);return hdr?1:0}
 function composite(optical){run(blur);let src=scene;for(let i=0;i<2;i++){const dst=blooms[i];select(dst);bind(3,src.tex);const u=blur.u;gl.uniform1i(u.image,3);gl.uniform2f(u.size,dst.w,dst.h);gl.uniform2f(u.axis,i===0?1:0,i===0?0:1);gl.uniform2f(u.texel,1/dst.w,1/dst.h);gl.uniform1f(u.extract,i===0?1:0);gl.uniform1f(u.hdr,hdr?1:0);gl.drawArrays(gl.TRIANGLES,0,3);src=dst}
  select(null);run(finish);bind(3,scene.tex);bind(4,blooms[1].tex);const u=finish.u;gl.uniform1i(u.scene,3);gl.uniform1i(u.bloom,4);gl.uniform2fv(u.size,sizes.scene);gl.uniform1f(u.hdr,hdr?1:0);gl.uniform1f(u.optical,optical);gl.drawArrays(gl.TRIANGLES,0,3)}
 function dispose(){destroy(scene);blooms.forEach(destroy);fields.forEach(destroy);for(const p of [feedback,blur,finish])gl.deleteProgram(p.p);gl.deleteBuffer(buffer);gl.deleteVertexArray(vao);scene=null;blooms=[];fields=[];sizes=null}
 return {resize,evolve,begin,composite,reset,dispose,get hdr(){return hdr}};
}
