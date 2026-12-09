export const vertexSource=`#version 300 es
in vec2 a_position;void main(){gl_Position=vec4(a_position,0.,1.);}
`;
export const fragmentSource=`#version 300 es
precision highp float;
out vec4 frag;
uniform vec2 u_res,u_pointer;
uniform vec3 u_color,u_camera;
uniform vec4 u_weights,u_pulses[4],u_wakes[12],u_gesture,u_motion;
uniform vec2 u_wakeDir[12];
uniform float u_influence,u_tool;
uniform vec3 u_extraA,u_extraB;
uniform highp sampler3D u_lorenz;
uniform sampler2D u_reaction,u_feedback;
uniform float u_hdr,u_feedbackEnabled;
uniform vec4 u_localView,u_localRotation,u_portal,u_landmarks[3];
uniform vec4 u_traces[16];
uniform vec2 u_traceDir[16];
uniform float u_chartPhase,u_chartActive,u_carrierVisible;
uniform vec4 u_couplings,u_resonance,u_harmonic,u_morph,u_spatial;
uniform float u_ecology;
uniform float u_exhibit;
uniform int u_sampleCount;
uniform vec2 u_inspection;
uniform vec3 u_exhibitTint;
uniform vec4 u_exhibitStyle,u_exhibitAnchors[3],u_exhibitFocus;
uniform float u_lattice,u_phase,u_time,u_bend,u_zoom,u_dimension,u_julia,u_roll,u_force;
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
float hash(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5453);}
float ridge(float x,float k){return exp(-abs(sin(x))*k);}
vec3 palette(float x){return mix(u_color,vec3(.75,.89,1.),.42+.27*sin(x));}
vec3 spectral(float x){return .55+.45*cos(x+vec3(0.,1.7,3.4));}
vec2 fractal(vec2 v){
 vec2 c=mix(vec2(-.743643887,.131825904)+v*1.55,vec2(-.745,.113)+vec2(.07*sin(u_phase*6.283),.05*cos(u_phase*6.283)),u_julia);
 vec2 z=v*u_julia;float trap=10.,n=52.;
 for(int i=0;i<52;i++){z=vec2(z.x*z.x-z.y*z.y,2.*z.x*z.y)+c;float d=dot(z,z);trap=min(trap,abs(length(z)-.7));if(d>64.){n=float(i)+1.-log2(max(.001,log(sqrt(d))));break;}}
 return vec2(n,trap);
}
// Rotated coordinate slices of 4D, 5D and 6D hypercube edges.
float hyperEdge(vec3 p,float phase){
 vec3 a=p,b=vec3(sin(p.z*.49+phase),sin(p.x*.53-phase),cos(p.y*.42+phase*.7));
 float hand=u_influence*(u_motion.z+u_gesture.z*.7);
 // Independent plane rotations make the dimensional slice respond to the hand, not just the camera.
 vec2 extra=rot(u_gesture.x*.23*hand)*vec2(a.x,b.y);a.x=extra.x;b.y=extra.y;
 extra=rot(u_gesture.y*.23*hand)*vec2(a.y,b.z);a.y=extra.x;b.z=extra.y;
 vec2 q=rot(phase*.7+.35)*vec2(a.x,b.x);a.x=q.x;b.x=q.y;
 q=rot(phase*.92+.65)*vec2(a.y,b.y);a.y=q.x;b.y=q.y;
 q=rot(phase*.53+1.1)*vec2(a.z,b.z);a.z=q.x;b.z=q.y;
 vec3 e=abs(abs(a)-1.),f=abs(abs(b)-1.);
 float mx=max(max(e.x,e.y),e.z);
 float d4=max(0.,dot(e,e)+f.x*f.x-pow(max(mx,f.x),2.));
 float d5=max(0.,dot(e,e)+dot(f.xy,f.xy)-pow(max(mx,max(f.x,f.y)),2.));
 float d6=max(0.,dot(e,e)+dot(f,f)-pow(max(mx,max(max(f.x,f.y),f.z)),2.));
 return sqrt(mix(mix(d4,d5,smoothstep(4.,5.,u_dimension)),d6,smoothstep(5.,6.,u_dimension)));
}
// Stereographic lift to S3 and the Hopf map S3 -> S2; fibers share a base point.
vec3 hopfMap(vec3 p){float d=dot(p,p)+1.;vec4 q=vec4(2.*p,d-2.)/d;return vec3(2.*(q.x*q.z+q.y*q.w),2.*(q.y*q.z-q.x*q.w),dot(q.xy,q.xy)-dot(q.zw,q.zw));}
// Unit tangent to a Hopf fiber: stereographic inverse differential of the common S3 phase rotation.
vec3 hopfTangent(vec3 p){float d=dot(p,p)+1.;vec4 q=vec4(2.*p,d-2.)/d;vec4 dq=vec4(-q.y,q.x,-q.w,q.z);return normalize(dq.xyz+p*dq.w+vec3(.000001));}
float gyroid(vec3 p){return dot(sin(p),cos(p.yzx));}
// Analytic optical response of a thin luminous membrane: grazing Fresnel rim,
// directional specular reflection and interference tint. Artistic, not ray-traced glass.
vec3 membraneOptics(vec3 normal,vec3 view,float phase){vec3 n=normalize(normal+vec3(.000001)),v=normalize(view+vec3(.000001));float f=pow(1.-abs(dot(n,v)),4.);vec3 reflected=reflect(-v,n);float spec=pow(max(0.,dot(reflected,normalize(vec3(.45,.8,.5)))),18.);vec3 tint=spectral(phase+dot(n,v)*4.);return palette(phase)*(.22+.52*f)+tint*(.32*f+.58*spec);}
// A toroidal winding on a thin implicit tube: (p,q)=(3,2) torus knot.
float knottedFiber(vec3 p,float offset){float radial=length(p.xy),a=atan(p.y,p.x),b=atan(p.z,radial-1.1);float shell=abs(length(vec2(radial-1.1,p.z))-.36);return exp(-shell*28.-abs(sin((3.*a-2.*b+offset)*.5))*18.);}
vec3 gyroidGradient(vec3 p){return cos(p)*cos(p.yzx)-sin(p.zxy)*sin(p);}
// Nodal approximations of Schwarz P and D, continuously interpolated with the gyroid.
// Value and analytic gradient travel together so the material follows the evolving level set.
vec4 nodalSurface(vec3 p,float shape){vec3 s=sin(p),c=cos(p);float gy=dot(s,c.yzx);vec3 gg=c*c.yzx-s.zxy*s;
 if(shape<.0001)return vec4(gy,gg);
 float primitive=c.x+c.y+c.z;vec3 pg=-s;
 float diamond=s.x*s.y*s.z+s.x*c.y*c.z+c.x*s.y*c.z+c.x*c.y*s.z;
 vec3 dg=vec3(c.x*s.y*s.z+c.x*c.y*c.z-s.x*s.y*c.z-s.x*c.y*s.z,
 s.x*c.y*s.z-s.x*s.y*c.z+c.x*c.y*c.z-c.x*s.y*s.z,
 s.x*s.y*c.z-s.x*c.y*s.z-c.x*s.y*s.z+c.x*c.y*c.z);
 float a=smoothstep(0.,.52,shape),b=smoothstep(.48,1.,shape);
 return mix(mix(vec4(gy,gg),vec4(primitive,pg),a),vec4(diamond,dg),b);
}
// Regularized radial inversion and logarithmic twist avoid singular coordinates.
vec2 recursivePassage(vec2 p,float z,float strength){float r2=dot(p,p);float scale=.72+.18*sin(z*.83);vec2 folded=p*(scale/(.35+r2));float turn=.44*log(1.+r2)+z*.11;return mix(p,rot(turn)*folded,strength*.64);}
// Map the plane to the Poincare disk, apply a bounded Mobius translation,
// and return to the plane. Complex division is explicit and regularized.
// This is a coordinate warp, not a hyperbolic camera metric.
vec2 curvedChart(vec2 p,vec2 shift){
 vec2 z=p/(1.+sqrt(1.+dot(p,p)));
 vec2 denominator=vec2(1.+dot(shift,z),shift.x*z.y-shift.y*z.x);
 vec2 numerator=z+shift;float d=max(dot(denominator,denominator),.04);
 vec2 m=vec2(dot(numerator,denominator),numerator.y*denominator.x-numerator.x*denominator.y)/d;
 float r=length(m);m*=min(1.,.975/max(r,.001));
 return 2.*m/max(.05,1.-dot(m,m));
}
// Bounded piecewise triangular cell geometry. Cell gaps widen under excitation,
// and close as the fracture envelope fades; no random changes between frames.
vec3 fractureCell(vec2 p,float amount){
 vec2 u=vec2(p.x+p.y*.57735027,p.y*1.15470054)*2.6;
 vec2 cell=floor(u),f=fract(u);
 float diagonal=step(1.,f.x+f.y);float boundary=min(min(min(f.x,1.-f.x),min(f.y,1.-f.y)),abs(1.-f.x-f.y)*.7071);
 float seam=1.-smoothstep(.012,.022+amount*.12,boundary);
 vec2 id=cell+diagonal*vec2(.37,.71);
 vec2 displacement=vec2(hash(id),hash(id+vec2(4.17,1.23)))-.5;
 return vec3(displacement*amount*.18,seam*amount);
}
vec2 bendRay(vec3 normal,vec2 ray,float density){
 vec3 incident=normalize(vec3(ray,1.)),n=normalize(normal+vec3(.000001));
 if(dot(n,incident)>0.)n=-n;
 vec3 transmitted=refract(incident,n,1./1.36);
 return (transmitted.xy/max(.3,abs(transmitted.z))-incident.xy/max(.3,abs(incident.z)))*density;
}
// Power-eight Mandelbulb distance estimator. Bounded raymarch for the volumetric movement.
float bulbDE(vec3 p){vec3 z=p;float dr=1.,r=0.;for(int i=0;i<7;i++){r=length(z);if(r>2.5)break;r=max(r,.0001);float theta=acos(clamp(z.z/r,-1.,1.))*8.,phi=atan(z.y,z.x)*8.;dr=pow(r,7.)*8.*dr+1.;float zr=pow(r,8.);z=zr*vec3(sin(theta)*cos(phi),sin(theta)*sin(phi),cos(theta))+p;}return max(.0005,.5*log(max(r,.0001))*r/dr);}
float quasi(vec3 p){float w=0.;for(int i=0;i<5;i++){float a=float(i)*1.25663706;w+=cos(dot(p.xy,vec2(cos(a),sin(a)))*4.4+p.z*.72);}return w/5.;}
// Match discovery.js projection on the common local carrier plane.
vec3 inverseChart(vec3 p){p.xy=rot(u_localRotation.z*.32)*p.xy;p.yz=rot(u_localRotation.y)*p.yz;p.xz=rot(u_localRotation.x)*p.xz;return p;}
vec3 chartPoint(vec2 uv){float s=exp(-u_localView.z*.48);vec3 o=inverseChart(vec3(0.,0.,-1./.36))+vec3(u_localView.xy,u_localView.w*.13);vec3 v=inverseChart(vec3(uv*s*.36,1.));if(abs(v.z)<.001)return vec3(0.);float t=(.32-o.z)/v.z;if(t<=0.||t>40.)return vec3(0.);return vec3((o+v*t).xy,1.);}
vec2 carrier(vec2 p){return vec2(sin((p.x-.07*sin(3.1*p.y+u_chartPhase))*3.14159265359/.65),p.y-.34-.12*cos(4.*p.x+u_chartPhase)+.04*sin(3.*p.y+u_chartPhase));}
void main(){
 vec2 uv=(gl_FragCoord.xy*2.-u_res)/u_res.y;float t=u_time,phase=u_phase*6.2831853;
 // Bounded directional wakes retain energy and act on all field operators.
 vec2 mouse=uv-u_pointer;float pm=exp(-dot(mouse,mouse)*3.)*u_force*u_influence;
 vec2 warp=vec2(0.);float memory=0.,waveLight=0.;
 // Discoverable convergence points deform the common field before any operator samples it.
 vec3 landmarkLight=vec3(0.);float convergence=0.;
 float chartEnergy=0.;vec3 chart=vec3(0.);vec2 carrierValue=vec2(0.);
 if(u_chartActive>.001){chart=chartPoint(uv);if(chart.z>.5){carrierValue=carrier(chart.xy);vec2 direction=vec2(0.);
  for(int j=0;j<16;j++){vec4 trace=u_traces[j];if(trace.z<.004)continue;vec2 delta=chart.xy-trace.xy,axis=u_traceDir[j];float along=dot(delta,axis),across=dot(delta,vec2(-axis.y,axis.x));float e=trace.z*exp(-across*across*90.-along*along*14.);chartEnergy+=e;direction+=axis*e;}
  chartEnergy=clamp(chartEnergy,0.,1.5)*u_chartActive*u_influence;
  warp+=direction*.035*u_chartActive;memory+=chartEnergy*.5;
  // Both carrier isocontours are visible only near their intersections, not a full-screen grid.
  float crossField=exp(-abs(carrierValue.x)*9.-abs(carrierValue.y)*12.);
  float strands=exp(-abs(carrierValue.x)*15.-abs(carrierValue.y)*3.)+exp(-abs(carrierValue.y)*35.-abs(carrierValue.x)*3.);
  convergence+=crossField*.22*u_chartActive*u_carrierVisible;landmarkLight+=u_color*(strands*.035+crossField*.08)*u_chartActive*u_carrierVisible;
 }}
 for(int j=0;j<3;j++){vec4 node=u_landmarks[j];if(node.z<=0.)continue;vec2 d=uv-node.xy;float r=length(d),rho=r/node.z,angle=atan(d.y,d.x);float focus=node.w;float echo=u_resonance[j+1]*u_ecology;focus=min(1.25,focus+echo*.38);
  float pull=exp(-rho*rho*.48)*focus;warp+=d*pull*.32+vec2(-d.y,d.x)*pull*.23;
  // Nested optical iris: a bounded reciprocal fold reveals a second structure near an entrance.
  float opening=smoothstep(.3,.9,focus)*exp(-rho*rho*.72);vec2 iris=rot(opening*.7)*d/(1.+rho*rho*.33);warp+=(iris-d)*opening*.19;
  convergence+=pull*.3;
  float petals=sin(angle*5.+rho*4.-t*.55+float(j)*1.7);
  float filament=exp(-abs(rho-1.-petals*.16)*15.)*(.45+.55*pow(.5+.5*cos(angle*7.-t*.7),2.));
  float core=exp(-rho*rho*8.);float corona=exp(-rho*rho*1.5);float inner=exp(-abs(rho-.52-.07*sin(angle*9.+t*.4))*21.)*opening;
  vec3 tint=mix(u_color,spectral(angle+float(j)*1.7),.35);
  landmarkLight+=tint*(filament*.52+core*.36+corona*.075+inner*.20)*focus;
 }
 for(int i=0;i<12;i++){vec4 w=u_wakes[i];if(w.z<.005)continue;vec2 d=uv-w.xy,dir=u_wakeDir[i];float len=length(dir);vec2 axis=dir/max(.01,len);float along=dot(d,axis),crossing=dot(d,vec2(-axis.y,axis.x));
  float energy=w.z*exp(-crossing*crossing*32.-along*along*5.);memory+=energy;
  warp+=axis*energy*.038+vec2(-d.y,d.x)*energy*.048;}
 float hand=u_gesture.z,rest=u_gesture.w;
 // A held pointer gradually forms a local gravitational well or an outward pressure field.
 float radial=u_tool<.5?1.:u_tool>1.5?-1.:0.;
 warp+=vec2(-mouse.y,mouse.x)*pm*(.12+.22*hand)+mouse*radial*pm*(.06+.34*hand);
 warp+=u_gesture.xy*pm*.025+mouse*pm*rest*.035;
 for(int i=0;i<4;i++){vec4 p=u_pulses[i];if(p.w<.5)continue;vec2 d=uv-p.xy;float r=length(d),age=p.z;float wave=exp(-pow((r-age*.75)/.08,2.))*(1.-smoothstep(0.,2.6,age));warp+=d/max(.02,r)*wave*.075*u_influence;waveLight+=wave*u_influence;if(p.w>1.5)warp+=vec2(-d.y,d.x)*exp(-r*r*3.)*.24*(1.-age/2.6)*u_influence;}
 vec4 stored=texture(u_feedback,gl_FragCoord.xy/u_res);float residue=stored.r*u_feedbackEnabled*u_influence;
 vec2 flowDirection=stored.gb*2.-1.;
 warp+=flowDirection*residue*.095+vec2(-mouse.y,mouse.x)*residue*.022;
 uv+=clamp(warp*u_influence,vec2(-.38),vec2(.38));
 memory=clamp(memory*u_influence+residue*.68,0.,1.5);

 // During a connected descent, a shared optical fold contracts and unwinds around the entry focus.
 if(u_portal.w>.5){vec2 d=uv-u_portal.xy;float r=length(d),e=u_portal.z*exp(-r*r*.7);uv=u_portal.xy+rot(e*.95)*d*(1.+e*.44);}
 uv=rot(u_roll)*uv;vec2 center=vec2(.17*sin(phase*2.),.10*cos(phase));
 vec2 lens=uv-center;float radius=length(lens),ang=atan(lens.y,lens.x),g=abs(u_bend)*u_weights.y;
 float horizon=.13+.48*g;float grav=g/(radius*radius+.16);
 vec2 bent=rot(u_bend*grav*.78)*lens*(1.+u_bend*grav*.32)+center;uv=mix(uv,bent,g);
 vec3 col=vec3(.003,.009,.021);float depth=sin(phase)*9.+u_motion.x*.72*u_influence,flow=t*.25,op=0.;
 // The Julia-to-lattice bridge shares a coordinate deformation before either density is evaluated.
 float bridge=smoothstep(.59,.65,u_phase)*(1.-smoothstep(.76,.83,u_phase));
 float mirrorBridge=smoothstep(.375,.411,u_phase)*(1.-smoothstep(.465,.5,u_phase));
 float juliaBridge=smoothstep(.5,.532,u_phase)*(1.-smoothstep(.59,.625,u_phase));
 vec2 fold=sin(uv.yx*3.+vec2(phase,-phase));
 vec2 shared=uv+fold*bridge*.12;
 // A host may request a calm exhibition envelope; neutral for standalone art.
 shared=mix(shared,uv,u_exhibit*.38);
 // Convergence around the host's actual exhibition rectangles, in the same screen chart.
 if(u_exhibit>.001){vec2 screen=(gl_FragCoord.xy*2.-u_res)/u_res.y;for(int j=0;j<3;j++){vec4 anchor=u_exhibitAnchors[j];if(min(anchor.z,anchor.w)<.001)continue;vec2 delta=screen-anchor.xy;vec2 normalized=delta/max(anchor.zw,vec2(.03));float pull=exp(-dot(normalized,normalized)*.42)*u_exhibit;shared+=delta*pull*.17; if(u_inspection.x>.001){float r2=dot(normalized,normalized);vec2 curl=vec2(-delta.y,delta.x);shared+=(curl*.32-delta*.21)*exp(-r2*.34)*u_inspection.x;}}}
 // Mirror cells bend into complex-plane petals, then unwind into the Julia field.
 vec2 folded=rot(.45*sin(phase))*shared;vec2 cell=abs(mod(folded+1.1,2.2)-1.1);
 shared+=mirrorBridge*.28*(rot(-.45*sin(phase))*cell-shared*.32);
 float ra=length(shared),aa=atan(shared.y,shared.x);shared+=juliaBridge*.11*vec2(cos(aa*3.+ra*4.),sin(aa*3.+ra*4.));
 // Shared local camera: screen rays travel through the same mathematical domain.
 float localScale=exp(-u_localView.z*.48),detail=u_localRotation.w;
 localScale*=1.-u_portal.z*.14;
 shared=rot(u_localRotation.z*.32)*shared*localScale+u_localView.xy;
 float chemistry=0.;if(u_extraB.x>.001){chemistry=texture(u_reaction,fract(shared*.28+.5)).r;shared+=u_extraB.x*.12*vec2(sin(chemistry*6.+shared.y),cos(chemistry*6.+shared.x));}
 // Compute complex orbit once per pixel, then feed its orbit-trap signal into volumetric geometry.
 vec2 q=rot(phase*.45)*shared*exp(-u_zoom),orbitSample=vec2(0.);float orbitBoundary=0.;
 if(u_weights.w>.002){orbitSample=fractal(q);orbitBoundary=exp(-orbitSample.y*18.);}
 float resonance=u_resonance.x*u_ecology;
 vec4 harmonic=u_harmonic*u_ecology;
 float waveAmplitude=length(harmonic.xy);
 float branchStrength=u_ecology*detail;
 // A local ecosystem grows richer with depth while retaining negative space.
 float materialAmount=u_ecology*(.35+.65*detail);
 float transmittance=1.;vec2 rayShift=vec2(0.);
 int sampleCount=clamp(u_sampleCount,10,16);float sampleWeight=16./float(sampleCount);
 for(int i=0;i<16;i++){
  if(i>=sampleCount)break;
  float z=.48+float(i)*6.75/float(sampleCount-1);
  vec3 p=vec3(shared*z+u_camera.xy*.48+vec2(sin(depth+z*.7),cos(depth*.7+z*.5))*.32,z+u_camera.z*3.);
  p.xy+=rayShift*z;p.z+=u_localView.w;
  p.xz=rot(u_localRotation.x)*p.xz;p.yz=rot(u_localRotation.y)*p.yz;
  // Local detail emerges at different scales from the same coordinates.
  p.xy+=detail*.09*sin(p.yx*3.6+p.z*.7);
 float wavePhase=dot(p,vec3(1.7,-1.3,2.1));float wave=dot(harmonic.xy,vec2(cos(wavePhase),sin(wavePhase)))+.35*dot(harmonic.zw,vec2(sin(wavePhase*.71),cos(wavePhase*.71)));
 p+=wave*.065*sin(p.yzx*1.5+phase);
 // Neighbor fields deform a common sample position, not a separate composited image.
 if(u_couplings.x>.001)p.xy+=u_couplings.x*.23*orbitBoundary*sin(p.yx*4.+orbitSample.x*.13);
 if(u_couplings.z>.001){vec3 hp=p*.47-vec3(0.,0.,1.1);vec3 tangent=hopfTangent(hp);p+=tangent*u_couplings.z*.22*sin(p.z*.9+phase);}
 if(u_couplings.w>.001)p+=u_couplings.w*.18*sin(p.yzx*3.1+quasi(p)*4.);
  p.xy=rot(.19*sin(p.z*.75+phase))*p.xy;
 p.xy+=bridge*.13*sin(p.yx*2.1+p.z*.35);
 p.xy+=mirrorBridge*.18*sin(p.yx*3.2+p.z*.46)+juliaBridge*.12*sin(p.yx*2.3-p.z*.39);
 // An authored local passage bends the actual common coordinates. Ribs remain tied to depth.
 float passageDensity=0.;
 if(u_morph.x>.001){vec2 original=p.xy;float radial=length(original);float throat=1.05+.26*sin(p.z*.86+phase)+.09*sin(p.z*2.4);
  float wall=exp(-abs(radial-throat)*8.);float ribs=ridge(p.z*2.1+atan(original.y,original.x)*2.,10.);
  float nestedRing=exp(-abs(radial-throat*.51)*16.)*ridge(p.z*4.2,9.);
  // Logarithmic winding emerges through the existing depth-scaled tunnel, not a new scene.
  float spiral=ridge(atan(original.y,original.x)*3.+log(max(.035,radial))*5.-p.z*1.7,13.);
  nestedRing+=u_morph.w*.23*spiral*exp(-abs(radial-throat*.73)*7.);
  passageDensity=u_morph.x*(wall*(.11+.47*ribs)+nestedRing*.16);
  p.xy=recursivePassage(original,p.z,u_morph.x);
 }
 if(u_spatial.x>.001){vec2 shift=vec2(cos(p.z*.25+phase),sin(p.z*.25+phase))*.24*u_spatial.x;vec2 curved=curvedChart(p.xy,shift);p.xy=mix(p.xy,curved,u_spatial.x*.48);}
  float r=length(p.xy),a=atan(p.y,p.x);
  float rp=a*7.+r*1.45-p.z*.88+sin(a*3.+p.z*.46)*1.15;
  float ribbon=ridge(rp,7.5)*(.23+.77*exp(-pow((r-1.5-.35*sin(p.z*.8+phase))/1.8,2.)));
  float thread=ridge(rp*3.+.17*sin(p.z*2.),15.)*.25;
  thread+=detail*.17*ridge(rp*5.+sin(p.z*3.2+p.x),16.);
  float packet=pow(.5+.5*sin(p.z*4.1+r*2.6+a*2.-flow*4.),9.);
 packet=clamp(packet+memory*.18+pm*u_motion.y*.12+convergence*.32+resonance*.22+wave*.26,0.,1.);
  vec3 m=p;float edges=0.,planes=0.;
  if(u_weights.z>0.||u_morph.w>.001)for(int j=0;j<3;j++){m=abs(mod(m+1.45,2.9)-1.45)-vec3(.72);m.xy=rot(.32+sin(phase)*.12)*m.xy;float e=min(min(length(m.xy),length(m.xz)),length(m.yz));edges+=exp(-e*22.)/float(j+1);planes+=exp(-min(abs(m.x),abs(m.y))*18.)*.17;}
  vec3 h=mod(p+1.6,3.2)-1.6;float lattice=0.;
 if(u_lattice>0.||u_morph.w>.001||u_couplings.w>.001){lattice=exp(-hyperEdge(h,sin(phase)*2.+p.z*.18)*13.);
 // Fine recursive subcells emerge during movements 6–7, at a restrained strength.
 if(bridge+detail>.001){vec3 nested=mod(h*2.1+1.6,3.2)-1.6;lattice+=(bridge*.22+detail*.16)*exp(-hyperEdge(nested,sin(phase)*2.+p.z*.18+.7)*19.);}
  if(branchStrength>.001){vec3 micro=mod(h*4.3+1.6,3.2)-1.6;lattice+=branchStrength*.085*exp(-hyperEdge(micro,sin(phase)*2.+p.z*.18+1.3)*24.);}
 lattice*=1.+u_couplings.x*orbitBoundary*.65;
 // Adjacent octaves blend without changing the base lattice at a scale boundary.
 if(u_spatial.w>.001&&u_lattice>.015){float level=u_spatial.y,lo=floor(level),blendScale=smoothstep(0.,1.,fract(level));float frequency=exp2(lo);vec3 small=mod(p*frequency+1.6,3.2)-1.6;vec3 smaller=mod(p*min(8.,frequency*2.)+1.6,3.2)-1.6;float da=exp(-hyperEdge(small,phase+p.z*.15)*20.);float db=exp(-hyperEdge(smaller,phase+p.z*.15)*20.);lattice+=u_spatial.w*.24*mix(da,db,blendScale);}}
 float signal=pow(.5+.5*sin((p.x+p.y+p.z)*5.-flow*5.),12.);
  float newDensity=0.;vec3 materialLight=vec3(0.);
 // Slow formation advances over a spatial interference field, revealing a crystalline front.
 float growthFront=0.;float materialDensity=passageDensity;vec3 fracture=vec3(0.);
 if(u_morph.w>.001){float birth=.5+.5*sin(p.x*1.9+p.y*1.4+p.z*.86+sin(p.z*1.7)*.65-t*.16);
  float threshold=.86-u_morph.z*.60;float grown=smoothstep(threshold-.09,threshold+.07,birth);
  growthFront=exp(-abs(birth-threshold)*25.)*u_morph.w;
  float skeleton=max(lattice*.65,edges*.30);
  if(u_spatial.z>.001){fracture=fractureCell(p.xy+p.z*.17,u_spatial.z);vec3 shards=mod(p+vec3(fracture.xy,0.)+1.6,3.2)-1.6;float shardEdge=exp(-hyperEdge(shards,phase+p.z*.18)*18.);skeleton=mix(skeleton,shardEdge,u_spatial.z*.62)*(1.-fracture.z*.85);}
  materialDensity+=u_morph.z*grown*skeleton*.35+growthFront*skeleton*.15;
  materialLight+=palette(birth*7.+phase)*(growthFront*skeleton*.16+passageDensity*.15)+spectral(phase+birth*4.)*fracture.z*skeleton*.16;
 }
  if(u_extraA.x>.001){vec3 lp=vec3(rot(sin(phase)*.7)*p.xy,p.z-3.4);vec3 tc=lp/vec3(6.,6.,7.)+.5;if(all(greaterThan(tc,vec3(0.)))&&all(lessThan(tc,vec3(1.))))newDensity+=u_extraA.x*texture(u_lorenz,tc).r*(.4+packet*.9);}
  if(u_extraA.y>.001){vec3 gp=p*1.25;vec4 surfaceSample=nodalSurface(gp,u_morph.y);float gy=surfaceSample.x,membrane=exp(-abs(gy)*9.);vec3 surfaceNormal=surfaceSample.yzw;float growth=0.;
   if(u_couplings.y>.001){vec3 grad=surfaceNormal;vec3 surface=gp-gy*grad/max(dot(grad,grad),.08);float chem=texture(u_reaction,fract(surface.xy*.18+surface.z*.07+.5)).r;growth=exp(-abs(chem-.42)*12.)*u_couplings.y;}
   newDensity+=u_extraA.y*membrane*(.13+.42*signal+.75*growth);
   if(materialAmount>.001){vec3 normal=surfaceNormal;materialLight+=u_extraA.y*membrane*materialAmount*membraneOptics(normal,vec3(-shared,1.),phase+growth*2.)*(.18+.17*resonance+.14*abs(wave));}
   if(branchStrength>.001)newDensity+=u_extraA.y*membrane*branchStrength*.12*exp(-abs(gyroid(gp*3.1))*12.);
   if(u_morph.w>.001){float surfaceGrowth=membrane*(.18*growthFront+.28*u_morph.z*(.5+.5*sin(dot(gp,vec3(1.3,1.1,.7))-t*.13)));materialDensity+=u_extraA.y*surfaceGrowth;materialLight+=u_extraA.y*surfaceGrowth*membraneOptics(surfaceNormal,vec3(-shared,1.),phase+gy*3.);}
   if(u_spatial.w>.001)rayShift+=bendRay(surfaceNormal,shared+rayShift,membrane*u_extraA.y*u_spatial.w*.024*sampleWeight);
  }
  if(u_extraA.z>.001){vec3 hpoint=p*.47-vec3(0.,0.,1.1),hp=hopfMap(hpoint);float latitude=acos(clamp(hp.z,-1.,1.));float longitude=atan(hp.y,hp.x);float fibers=exp(-abs(sin(latitude*5.))*12.-abs(sin(longitude*6.))*12.);
   // Common S3 phase advances along each fiber; the Hopf base point is unchanged.
   float alongFiber=atan(hpoint.y,hpoint.x);float traveling=pow(.5+.5*cos(alongFiber*3.-flow*3.),8.);
   newDensity+=u_extraA.z*fibers*(.4+mix(signal,traveling,u_ecology*.8)*.8+resonance*.35);
   if(branchStrength>.001){newDensity+=u_extraA.z*branchStrength*.16*exp(-abs(sin(latitude*10.))*15.-abs(sin(longitude*12.))*15.);vec3 knot=vec3(p.xy*.82,(p.z-3.1)*.62);newDensity+=u_extraA.z*branchStrength*.28*knottedFiber(knot,phase*.4)*(1.+abs(wave));}
  }
  if(u_extraB.x>.001){float chem=texture(u_reaction,fract(p.xy*.18+vec2(p.z*.04,-p.z*.03)+.5)).r;newDensity+=u_extraB.x*exp(-abs(chem-.42)*14.)*(.10+.34*packet);}
  if(u_extraB.z>.001){float qv=quasi(p);newDensity+=u_extraB.z*exp(-abs(qv-.16)*20.)*(.15+.46*signal+u_couplings.w*lattice*.6);}
  float fog=exp(-z*.25),fluid=u_weights.x*(ribbon*(.19+packet*.63)+thread*.10),crystal=u_weights.z*(edges*(.16+signal*.37)+planes*.20),hyper=u_lattice*lattice*(.21+signal*.68);
  vec3 c=mix(palette(rp*.22+z*.42),spectral(a+z*.65+phase)*.85,.17+u_weights.z*.23);
  if(materialAmount>.001&&u_lattice>0.){float facets=exp(-min(min(abs(h.x),abs(h.y)),abs(h.z))*16.);vec3 axis=abs(h.x)<abs(h.y)?vec3(sign(h.x),0.,0.):vec3(0.,sign(h.y),0.);if(abs(h.z)<min(abs(h.x),abs(h.y)))axis=vec3(0.,0.,sign(h.z));materialLight+=u_lattice*lattice*facets*materialAmount*membraneOptics(axis,vec3(-shared,1.),phase+p.z*.4)*(.13+.22*orbitBoundary+.14*resonance);}
  // Additional locally formed material participates in front-to-back attenuation.
  // Keep the original field composition when morphology is neutral.
  rayShift=clamp(rayShift,vec2(-.16),vec2(.16));
  float attenuation=mix(1.,transmittance,u_morph.w*.72);
  col+=(c*(fluid+crystal+hyper+newDensity+materialDensity)+materialLight)*fog*(1.-op*.22)*attenuation*sampleWeight;
  transmittance*=exp(-materialDensity*.27*sampleWeight);op=min(1.,op+(fluid+crystal+hyper+newDensity)*.08*sampleWeight);
 }
 if(u_extraB.y>.002){
  vec3 ro=vec3(0.,0.,-3.5+clamp(u_localView.w*.18,-.5,.75)),rd=normalize(vec3(shared*.72,1.));float travel=0.,d=0.;vec3 bp=ro;
  for(int j=0;j<36;j++){bp=ro+rd*travel;bp.xz=rot(sin(phase)*.5+u_localRotation.x)*bp.xz;bp.yz=rot(u_localRotation.y)*bp.yz;bp.xy=rot(.3+sin(phase)*.35+u_localRotation.z*.32)*bp.xy;d=bulbDE(bp);if(d<.003||travel>7.)break;travel+=max(.005,d*.82);}
  if(travel<7.&&d<.012){float e=.006;vec3 normal=normalize(vec3(bulbDE(bp+vec3(e,0,0))-bulbDE(bp-vec3(e,0,0)),bulbDE(bp+vec3(0,e,0))-bulbDE(bp-vec3(0,e,0)),bulbDE(bp+vec3(0,0,e))-bulbDE(bp-vec3(0,0,e)))+vec3(.00001));float lit=.2+.8*max(0.,dot(normal,normalize(vec3(-.5,.8,-.7))));float rim=pow(1.-abs(dot(normal,rd)),2.);float lines=ridge(length(bp)*34.+atan(bp.y,bp.x)*5.,9.);col=mix(col,col*.35+palette(length(bp)*5.)*(lit*.47+rim*.6+lines*.22),u_extraB.y*.78);}
 }
 if(u_weights.w>.002){
  vec2 f=orbitSample;float n=f.x;
  float contour=ridge(n*2.2,4.7),fine=ridge(n*7.6,10.)+detail*.3*ridge(n*12.3,15.),inside=smoothstep(50.,52.,n);
  float stream=clamp(pow(.5+.5*sin(n*.65+log(max(.001,length(q)))*7.-t*.75),10.)+memory*.20,0.,1.);
  float rim=exp(-f.y*26.)*.5;
  vec3 fc=palette(n*.31)*(.10+.68*contour+.22*fine+.9*stream*contour+rim)+spectral(n*.16+phase)*rim*.55;fc*=1.-inside*.88;
  float coupling=mirrorBridge*.35+juliaBridge*.22+u_couplings.x*.18*orbitBoundary;
  col=mix(col*.62,fc+col*(.30+coupling),u_weights.w*.87);
 }
 float ring=exp(-abs(radius-horizon)*45.)*g,ring2=exp(-abs(radius-horizon-.07)*17.)*g;
 float arc=.48+.52*pow(.5+.5*cos(ang*2.+phase),3.);
 col+=spectral(ang*1.5+radius*8.+phase)*ring*arc*1.4+palette(ang)*ring2*.42;
 col*=1.-(1.-smoothstep(horizon*.65,horizon*.98,radius))*g*.96;
 vec2 st=uv*140.;float star=pow(hash(floor(st)),38.)*exp(-length(fract(st)-.5)*16.);col+=star*palette(phase)*.13;
 col+=palette(phase)*(.045*memory+.04*waveLight+.035*pm*rest+.085*chartEnergy+.035*resonance+.018*waveAmplitude)+landmarkLight;
 if(u_portal.w>.5){float pr=length((gl_FragCoord.xy*2.-u_res)/u_res.y-u_portal.xy);col+=palette(pr*8.+phase)*u_portal.z*exp(-abs(pr-.6)*12.)*.045;}
 // A quiet optical chamber assembles from the same field, with a clear center.
 if(u_exhibit>.001){
  vec2 screen=(gl_FragCoord.xy*2.-u_res)/u_res.y;
  float radial=length(screen*vec2(.78,1.)),a=atan(screen.y,screen.x),sides=max(3.,u_exhibitStyle.x);
  float boundary=radial-(.93+u_exhibitStyle.y*cos(a*sides));
  float wall=exp(-abs(boundary)*17.),ribs=exp(-abs(boundary-.12)*13.)*ridge(a*sides+phase,8.);
  float quiet=1.-smoothstep(.38,1.25,radial);col*=1.-u_exhibit*quiet*.52;
  col+=u_exhibit*u_exhibitTint*(wall*.16+ribs*.12);
  for(int j=0;j<3;j++){
   vec4 anchor=u_exhibitAnchors[j];if(min(anchor.z,anchor.w)<.001)continue;
   vec2 p=(screen-anchor.xy)/max(anchor.zw,vec2(.03));
   float arrive=smoothstep(.12,.88,u_exhibit),form=smoothstep(.32,.95,u_exhibit);
   float focus=step(.002,min(u_exhibitFocus.z,u_exhibitFocus.w))*exp(-dot(anchor.xy-u_exhibitFocus.xy,anchor.xy-u_exhibitFocus.xy)*18.)*smoothstep(.0,.10,u_exhibitFocus.z);
   // A coherent plinth grows upward from a luminous elliptical floor intersection.
   vec2 base=vec2(p.x,(p.y+.77)*4.);
   float e=length(base*vec2(1.08,1.)),ring=exp(-abs(e-.82)*19.);
   float side=exp(-abs(abs(p.x)-(.67-.09*(p.y+.75)))*28.)*smoothstep(-1.,-.86,p.y)*(1.-smoothstep(-.57,-.45,p.y));
   float plate=exp(-abs(p.y+.57)*30.)*(1.-smoothstep(.66,.78,abs(p.x)));
   float facet=exp(-abs(p.y+.66+.12*abs(p.x))*27.)*(1.-smoothstep(.66,.78,abs(p.x)));
   float chamber=exp(-dot(p,p)*.66);
   // Reserve quiet negative space for future genuine catalog media.
   col*=1.-arrive*chamber*.65;
   vec3 light=u_exhibitTint*(ring*.40*arrive+(side+plate)*.27*form+facet*.21*form*u_exhibitStyle.z);
   float lift=exp(-abs(p.y+.77)*5.)*exp(-p.x*p.x*2.5);
   float arcs=exp(-abs(length(vec2(p.x,p.y+.05))-.86)*16.)*ridge(atan(p.y+.05,p.x)*sides+float(j)*.7,8.);
   // When a surface is approached, the same material develops a nested optical aperture.
   float iris=exp(-abs(length(p*vec2(1.,.83))-.91)*20.);float fiber=ridge(atan(p.y,p.x)*sides+log(max(.04,length(p)))*3.-t*.22,12.);
   // Crystallization propagates upward from the plinth; facets converge as the
   // exhibit settles. Keep the central object silhouette free of bright clutter.
   float height=clamp((p.y+.85)/1.75,0.,1.);float front=smoothstep(-.08,.10,arrive-height);
   float seam=exp(-abs(height-arrive)*19.)*exp(-pow((abs(p.x)-.83)*5.,2.));
   vec2 crystal=rot((1.-form)*.42)*vec2(p.x,p.y+.08);float cells=abs(fract(crystal.x*3.+crystal.y*1.5)-.5)+abs(fract(crystal.y*3.)-.5);
   float facets=exp(-cells*12.)*exp(-abs(length(p)-1.05)*7.)*front;
   // A product's stable presentation identity changes only its surrounding aperture.
   // The true product image is rendered by the host, not synthesized by the shader.
   float inspection=u_inspection.x*arrive;float theta=atan(p.y,p.x),rad=length(p*vec2(1.,.9));float seed=u_inspection.y*6.2831853;
   float orbitRadius=1.12+.10*cos(theta*sides+seed);float halo=exp(-abs(rad-orbitRadius)*18.);
   float petal=exp(-abs(rad-1.22-.12*sin(theta*(sides+2.)-t*.18+seed))*15.);
   float strands=ridge(theta*sides+log(max(rad,.06))*5.+seed-t*.24,12.)*exp(-abs(rad-1.30)*5.);
   col+=inspection*(u_exhibitTint*(halo*.23+petal*.095)+spectral(theta+seed)*strands*.11);
   col+=light*(1.+focus*.55)+u_exhibitTint*(lift*.065*arrive+arcs*.10*arrive*u_exhibitStyle.w+focus*arrive*(iris*.16+fiber*exp(-abs(length(p)-1.1)*8.)*.09)+arrive*(seam*.12+facets*.09*(.4+.6*focus)));
  }
 }
 float vig=1.-.38*smoothstep(.7,2.,length(uv));vec3 radiance=max(vec3(0.),col*vig*1.45);frag=vec4(u_hdr>.5?radiance:1.-exp(-radiance),1.);
}
`;
