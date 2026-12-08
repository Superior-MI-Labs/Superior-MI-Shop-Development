// Continuous field: complex recurrence, folded 4D coordinates and a shared optical volume.
export const vertexSource=`#version 300 es
in vec2 a_position;
void main(){gl_Position=vec4(a_position,0.,1.);}
`;
export const fragmentSource=`#version 300 es
precision highp float;
out vec4 frag;
uniform vec2 u_resolution;
uniform vec3 u_position,u_forward,u_right,u_up,u_accent;
uniform float u_phase,u_time,u_travel,u_lock,u_motion;
uniform vec4 u_glass[4];
uniform vec4 u_material;
uniform vec4 u_anchors[2];
uniform vec4 u_pulses[4];
uniform vec2 u_pointer;
uniform float u_pointerForce;
const float PI=3.14159265359;
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float recurrence(vec2 z,vec2 c){float trap=4.,escape=0.;for(int i=0;i<16;i++){z=vec2(z.x*z.x-z.y*z.y,2.*z.x*z.y)+c;float d=dot(z,z);trap=min(trap,abs(length(z)-.65));if(d>32.){escape=(float(i)+1.-log2(max(.001,log(sqrt(d)))))/16.;break;}if(i==15)escape=1.;}return clamp(.77*escape+.23*exp(-trap*6.),0.,1.);}
float potential(vec3 p){
 float s=u_phase;float m=smoothstep(.17,.59,s),o=smoothstep(.62,.96,s);
 vec4 q=vec4(p.xy,p.z*.23,sin(p.z*.29+s*6.283));
 q.xw=rot(s*3.1+sin(p.z*.19)*.7)*q.xw;
 q.yw=rot(s*1.7+.4)*q.yw;
 vec2 v=q.xy/(1.+abs(q.w)*.19);
 float angle=atan(v.y,v.x),radius=length(v);
 float mirror=smoothstep(.17,.34,s)*(1.-smoothstep(.51,.69,s));
 v.y=mix(v.y,sqrt(v.y*v.y+.002)-.04,mirror*.9);
 float scale=.70+ .23*cos(p.z*.31+s*5.);
 vec2 c=vec2(-.743643887,.131825904)+v*scale;
 float a=recurrence(vec2(0.),c);
 float b=recurrence(v*.94,vec2(-.745+.14*sin(s*6.283),.113+.16*cos(s*8.)));
 float orbital=.5+.5*sin(radius*7.5-angle*3.+q.z*1.7);
 float field=mix(mix(a,b,m),orbital,o*.82);
 vec4 e=abs(abs(q)-vec4(.86));
 float edge4=min(min(length(e.xyz),length(e.xyw)),min(length(e.xzw),length(e.yzw)));
 float hyper=exp(-edge4*5.2);float fold=smoothstep(.38,.53,s)*(1.-smoothstep(.60,.75,s));
 return mix(field,hyper,fold*.30);
}
vec3 ray(vec2 uv){return normalize(u_forward+u_right*uv.x*.82+u_up*uv.y*.82);}
float boxSDF(vec2 p,vec2 r){vec2 q=abs(p)-r;return length(max(q,0.))+min(max(q.x,q.y),0.);}
vec3 tone(vec3 c){return 1.-exp(-max(c,vec3(0.)));}
void main(){
 vec2 st=gl_FragCoord.xy/u_resolution,uv=(st*2.-1.);uv.x*=u_resolution.x/u_resolution.y;
 vec2 distortion=vec2(0.);float ripple=0.;
 for(int i=0;i<4;i++){vec4 p=u_pulses[i];if(p.w<.5)continue;vec2 d=uv-p.xy;float r=length(d),age=p.z;float band=exp(-pow((r-age*.65)/.075,2.))*(1.-smoothstep(0.,2.5,age));distortion+=normalize(d+vec2(.0001))*band*.035;ripple+=band*.25;if(p.w>1.5)distortion+=vec2(-d.y,d.x)*exp(-r*r*6.)*.11*(1.-age/2.5);}
 vec2 md=uv-u_pointer;float mouse=exp(-dot(md,md)*5.)*u_pointerForce;distortion+=vec2(-md.y,md.x)*mouse*.045;
 // A pane is an optical boundary inside the field. Edges guide energy and distort the same rays.
 float glass=0.,edge=0.,facet=0.,formed=0.,cracks=0.;vec2 normal=vec2(0.);
 for(int i=0;i<4;i++){
  vec4 g=u_glass[i];if(g.z<=0.||g.w<=0.)continue;
  float assembly=clamp(u_material[i],0.,1.),broken=1.-assembly;
  vec2 p=uv-g.xy,local=p/max(g.zw,vec2(.01));
  // Irregular triangular cells share the same coordinates as the optical pane.
  vec2 grid=local*vec2(3.8,3.2),cell=floor(grid),f=fract(grid);
  float seed=hash(cell+vec2(float(i)*11.,4.));
  vec2 split=vec2(cos(seed*6.283),sin(seed*6.283))*broken*.095;
  vec2 displaced=p+split;float d=boxSDF(displaced,g.zw);
  float inside=1.-smoothstep(-.014,.014,d),rim=exp(-abs(d)*75.);
  float seam=min(min(f.x,1.-f.x),min(f.y,1.-f.y));seam=min(seam,abs(f.x+f.y-1.)*.707);
  float fracture=exp(-seam*34.)*broken*inside;
  float fragmentMask=smoothstep(.015+broken*.085,.035+broken*.085,seam);
  float piece=mix(fragmentMask,1.,assembly)*inside;
  glass=max(glass,piece);formed=max(formed,inside*assembly);
  edge=max(edge,rim*(.34+.66*assembly));
  cracks=max(cracks,fracture);facet=max(facet,fracture*(.6+.4*seed));
  normal+=(p*rim+split*piece)*(.45+.55*assembly);
 }
 vec3 rd=ray(uv+distortion+normal*.058*glass),col=vec3(.010,.021,.035);
 float opacity=0.;
 // Sample a genuine 3D ray through a recurring complex-number potential.
 for(int j=0;j<13;j++){
  float d=.65+float(j)*.55;
  vec3 pos=u_position+rd*d;
  float phi=potential(pos);
  // A destination is a persistent concentration of the same field, not a separate image.
  float basin=0.,shell=0.;
  for(int a=0;a<2;a++){vec4 anchor=u_anchors[a];vec3 delta=pos-anchor.xyz;float radius=length(delta*vec3(1.,1.,.65));
   float attract=anchor.w*exp(-radius*radius*.19);basin+=attract;
   float wave=abs(radius-1.65-.24*sin(atan(delta.y,delta.x)*5.+phi*3.));
   shell+=anchor.w*exp(-wave*9.)*exp(-abs(delta.z)*.42);}
  basin=clamp(basin,0.,1.);
  // Curved recursive isolines become closely spaced crystalline strata near a destination.
  phi=mix(phi,phi*.7+.3*basin,basin*.46);
  float band=abs(fract(phi*8.5+.5)-.5);
  float ridge=exp(-band*23.);
  // Moving phase modulates brightness on the SAME isolines; no unrelated particle texture.
  float coordinate=atan(pos.y,pos.x)*4.8+length(pos.xy)*3.1+pos.z*1.35+phi*9.;
  float swimmer=pow(max(0.,sin(coordinate-u_time*1.45*u_motion)),13.);
  float depthFade=exp(-d*.22),density=(ridge*(.073+.32*swimmer)+shell*ridge*.17)*depthFade;
  float intensity=density*(.95+.64*u_travel)*(1.-opacity*.55);
  vec3 light=mix(u_accent,vec3(.78,.93,1.),swimmer*.72+basin*.10);
  col+=light*intensity;opacity=min(.85,opacity+density*.09);
 }
 // Recursive crystalline tissue condenses at the same optical boundaries.
 float shard=exp(-abs(sin(uv.x*11.+uv.y*7.+u_phase*8.)*sin(uv.y*12.-uv.x*4.))*28.);
 float formation=glass*edge+facet*.52;
 // Fine fracture seams carry luminous signals until the pane resolves into a polished edge.
 float signal=.48+.52*sin(uv.x*17.+uv.y*11.-u_time*1.2);
 col+=u_accent*(shard*u_travel*.018+formation*.30+edge*.22+cracks*signal*.18);
 col=mix(col,col*.55+vec3(.018,.032,.045),formed*.58);
 col+=vec3(.65,.84,.92)*edge*formed*.085;
 col+=u_accent*ripple*.35+vec3(.16,.26,.35)*mouse*.035;
 float vignette=1.-.30*smoothstep(.25,1.65,length(uv));frag=vec4(tone(col*vignette),1.);
}
`;
