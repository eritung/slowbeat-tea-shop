/* 透明容器：液體、奶霧、冰塊、珍珠都在同一個 shader 裡用光線追蹤算出來。
   單位：1 = 10 公分，所以 1 立方單位 = 1 公升。 */
const MAXICE=14, MAXPEARL=64, ICE_R=.125, PEARL_R=.058, ICE_ML=15.6;
const vsh=`varying vec3 vL;varying vec3 vW;void main(){vL=position;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const fshLiquid=`
precision highp float; precision highp sampler3D;
varying vec3 vL; uniform vec3 cL,up,absv; uniform mat3 rot; uniform sampler2D prof; uniform float A,B,H,D,flat1,turb,unmix,foam,time,pearlTop,ripple,gain;
uniform int nIce,nPearl; uniform vec4 ice[${MAXICE}]; uniform vec4 iq[${MAXICE}]; uniform vec4 pearl[${MAXPEARL}];
uniform samplerCube env; uniform sampler3D noise;
const vec3 LD=vec3(-.42,.72,.55);
vec3 bg(vec3 d,float l){return textureLod(env,rot*d,l).rgb*gain;}
vec2 cone(vec3 o,vec3 d){ float r=A+B*o.y,a=max(d.x*d.x+d.z*d.z-B*B*d.y*d.y,1e-4),b=o.x*d.x+o.z*d.z-B*r*d.y,c=o.x*o.x+o.z*o.z-r*r,h=b*b-a*c;
  if(h<0.)return vec2(1.,-1.); h=sqrt(h); vec2 t=vec2(-b-h,-b+h)/a; float dy=abs(d.y)<1e-5?1e-5:d.y; vec2 s=vec2(-o.y,H-o.y)/dy; if(s.x>s.y)s=s.yx; return vec2(max(t.x,s.x),min(t.y,s.y)); }
vec3 wallN(vec3 p){ if(p.y<.004)return vec3(0.,-1.,0.); return normalize(vec3(p.x,-B*length(p.xz),p.z)); }
vec3 qrot(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
float pk;float hitPearl(vec3 o,vec3 d,float a,float b,out vec3 n){ float best=1e5;pk=0.; if(nPearl==0||min(o.y+d.y*a,o.y+d.y*b)>pearlTop)return best;
  for(int i=0;i<${MAXPEARL};i++){ if(i>=nPearl)break; vec3 q=o-pearl[i].xyz; float rr=fract(pearl[i].w),e=dot(q,d),h=e*e-dot(q,q)+rr*rr; if(h>0.){float t=-e-sqrt(h); float kd=floor(pearl[i].w); if(kd>2.5){ float fi=float(i); vec4 qq=normalize(vec4(sin(fi*1.7),cos(fi*2.3),sin(fi*3.1),.7)),qc=vec4(-qq.xyz,qq.w); vec3 lo=qrot(qc,q),ld=qrot(qc,d),m=1./ld,k=abs(m)*rr*.66,t1=-m*lo-k,t2=-m*lo+k; float tn=max(max(t1.x,t1.y),t1.z),tf=min(min(t2.x,t2.y),t2.z); if(tn<tf&&tn>a&&tn<b&&tn<best){ best=tn;pk=kd; vec3 bp=(lo+ld*tn)/(rr*.66); n=normalize(qrot(qq,normalize(pow(abs(bp),vec3(7.))*sign(bp)))); } } else if(t>a&&t<b&&t<best){best=t;pk=kd;n=normalize(q+d*t);}} } return best; }
float hitIce(vec3 o,vec3 d,float a,float b,out vec3 n,out float ex,out float core){ float best=1e5;
  for(int i=0;i<${MAXICE};i++){ if(i>=nIce)break; vec3 c=o-ice[i].xyz; float s=ice[i].w,e=dot(c,d); if(dot(c,c)-e*e>s*s*3.)continue;
    vec4 q=vec4(-iq[i].xyz,iq[i].w); vec3 lo=qrot(q,c),ld=qrot(q,d),m=1./ld,k=abs(m)*s,t1=-m*lo-k,t2=-m*lo+k; float tn=max(max(t1.x,t1.y),t1.z),tf=min(min(t2.x,t2.y),t2.z);
    if(tn<tf&&tn>a&&tn<b&&tn<best){ best=tn;ex=tf; vec3 p=(lo+ld*tn)/s; vec3 r=pow(abs(p),vec3(9.))*sign(p); vec3 w=texture(noise,p*.35+float(i)*.17).xyz-.5; n=normalize(qrot(iq[i],normalize(r)+w*.32)); core=exp(-(dot(c,c)-e*e)/(s*s)*2.6)*(.5+w.x*1.3); } } return best; }
vec3 col,T; vec3 gN;
void medium(vec3 o,vec3 d,float a,float b){ if(b<=a)return; int n=flat1>.5?1:14; float dt=(b-a)/float(n);
  float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.2)))*43758.5);
  for(int i=0;i<14;i++){ if(i>=n)break; vec3 p=o+d*(a+dt*(float(i)+(n>1?j:.5))); float hy=dot(p,up)/max(D,.01),pl=1.;
    if(n>1){ vec3 q=p*vec3(.62,.4,.62)+vec3(0.,time*.02,0.); vec3 w=texture(noise,q).xyz-.5; hy+=(w.x+(texture(noise,q*2.6+w).y-.5)*.5)*turb;
      if(unmix>.01){ float f=texture(noise,q*1.15+w*.62+vec3(0.,time*.035,0.)).x*.68+texture(noise,q*2.9+w*.9).y*.32; pl=mix(1.,smoothstep(.43,.62,f+(p.y/H-.45)*.10)*2.1,unmix); } }
    vec4 q4=texture(prof,vec2(clamp(hy,.008,.992),.5)); float S=q4.a*pl+.10; vec3 K=q4.rgb,q=K/S,R=1.+q-sqrt(q*q+2.*q);
    float h=clamp(D-dot(p,up),0.,2.); float L=(.40+.55*max(0.,dot(gN,LD))+.12*exp(-h*3.));
    vec3 tr=exp(-(K+S)*dt); col+=T*R*L*(1.-exp(-S*dt)); T*=tr; } }
void shadeIce(vec3 d,vec3 n,float thick,float core,float wet){ float c=max(0.,-dot(d,n)); float F=(.03+.6*pow(1.-c,4.))*(wet>.5?.45:1.); vec3 r=reflect(d,n);
  col+=T*(bg(r,1.)*F*1.3+vec3(1.)*pow(max(0.,dot(r,LD)),60.)*.7); T*=1.-F; float w=clamp(core*.42+thick*.25,0.,.6); col+=T*vec3(.80,.88,.92)*w*(.5+.5*max(0.,n.y))*.8; T*=(1.-w)*vec3(.965,.985,.99); }
void shadePearl(vec3 d,vec3 n){ vec3 r=reflect(d,n); float F=.04+.5*pow(1.-max(0.,-dot(d,n)),4.); float di=max(0.,dot(n,LD))*.7+.25; if(pk>.5){ vec3 bc=pk>4.5?vec3(.93,.66,.22):pk>3.5?vec3(.80,.84,.82):pk>2.5?vec3(.030,.020,.016):pk>1.5?vec3(.86,.40,.10):vec3(.40,.25,.50); col+=T*(bc*(di*.95+.12)+bg(r,2.5)*F*.25); T=vec3(0.); return; } col+=T*(vec3(.020,.008,.004)*di*1.6+vec3(.07,.022,.007)*pow(1.-max(0.,-dot(d,n)),3.)*.5+bg(r,2.)*F*.38+vec3(1.)*pow(max(0.,dot(r,LD)),90.)*.55); T=vec3(0.); }
bool objects(inout vec3 o,inout vec3 d,float a,float b,float wet){ vec3 pn; float tp=hitPearl(o,d,a,b,pn),cur=a; bool any=false;
  for(int k=0;k<3;k++){ vec3 n; float ex,core; float ti=hitIce(o,d,cur,min(b,tp),n,ex,core); if(ti>9e4)break; any=true; if(wet>.5)medium(o,d,cur,ti); shadeIce(d,n,max(0.,min(ex,b)-ti),core,wet); cur=min(ex,b);
    vec3 nd=normalize(d-n*(wet>.5?.035:.12)); vec3 p=o+d*cur; o=p-nd*cur; d=nd; }
  if(tp<9e4&&tp>=cur){ if(wet>.5)medium(o,d,cur,tp); shadePearl(d,pn); return true; }
  if(wet>.5)medium(o,d,cur,b); return any; }
void main(){
  col=vec3(0.);T=vec3(1.); vec3 ro=cL,rd=normalize(vL-cL); vec2 I=cone(ro,rd); if(I.y<=I.x)discard; float ta=max(I.x,0.),tb=I.y; vec3 P=ro+rd*ta; float f=dot(P,up)-D,sl=dot(rd,up); gN=wallN(P); float bub=0.; bool show=false;
  if(foam>.002)bub=texture(noise,P*3.1+.3).x*.6+texture(noise,P*7.7).y*.4;
  if(f<0.){ show=true;
    if(-f<foam*1.35){ float al=smoothstep(foam*1.3,foam*.75,-f+(bub-.5)*.07); vec3 fc=mix(vec3(.93,.86,.74),vec3(1.),.35)*mix(vec3(1.),exp(-absv*.10),.9); float L=.55+.6*max(0.,dot(gN,LD)); col+=T*al*fc*L*(.72+.5*bub)*.74; T*=1.-al; }
    vec3 d2=refract(rd,gN,.752); ro=P;rd=d2; tb=cone(ro,rd).y; ta=.0005; sl=dot(rd,up); float ts=sl>0.?-f/sl:1e5; float te=min(tb,ts); objects(ro,rd,ta,te,1.);
    vec3 E=ro+rd*te; vec3 en=ts<tb?up:wallN(E); vec3 o2=refract(rd,-en,1.33); if(dot(o2,o2)<.1)o2=reflect(rd,-en); rd=o2;
  } else { float ts=sl<0.?-f/sl+ta:1e5; bool surf=ts<tb&&D>dot(vec3(0.),up)+.0005; float te=surf?ts:tb; bool any=objects(ro,rd,ta,te,0.); show=any||surf;
    if(!show)discard;
    if(surf&&T.x>.001){ vec3 S=ro+rd*ts; vec3 w=texture(noise,vec3(S.xz*1.3,time*.12)).xyz-.5; float rr=length(S.xz); vec3 n=normalize(up+w*vec3(1.,0.,1.)*(.05+ripple*.5)+vec3(S.x,0.,S.z)*sin(rr*42.-time*22.)*ripple*.35); float edge=smoothstep(.05,0.,(A+B*S.y)-rr);
      float F=.02+.98*pow(1.-max(0.,-dot(rd,n)),5.); 
      if(foam>.002){ float b2=texture(noise,S*3.6).x*.55+texture(noise,S*9.5).y*.45; float al=clamp(foam*16.,0.,1.)*smoothstep(.32,.55,b2+foam*3.); col+=T*al*vec3(.93,.87,.76)*mix(vec3(1.),exp(-absv*.12),.9)*(.62+.55*b2)*.78; T*=1.-al; F*=.4; }
      col+=T*bg(reflect(rd,n),1.)*F; T*=1.-F; col+=T*edge*.05; gN=normalize(up+vec3(0.,0.,.3)); rd=refract(rd,n,.752); ro=S; tb=cone(ro,rd).y; objects(ro,rd,.0005,tb,1.); vec3 E=ro+rd*tb,en=wallN(E); vec3 o2=refract(rd,-en,1.33); if(dot(o2,o2)<.1)o2=reflect(rd,-en); rd=o2; } }
  col+=T*bg(rd,1.6);
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const fshShell=`
precision highp float; varying vec3 vL; uniform vec3 cL; uniform mat3 rot; uniform float A,B,H,cold,back,tint,coldTop; uniform samplerCube env; uniform sampler2D drops;
void main(){ vec3 d=normalize(vL-cL),n=vL.y<.003?vec3(0.,-1.,0.):normalize(vec3(vL.x,-B*length(vL.xz),vL.z)); float m=0.,ld=0.; vec3 n0=n; if(back>.5)n=-n;
  else if(cold>.01&&vL.y>.01){ vec4 t=texture2D(drops,vec2(atan(vL.z,vL.x)*.6366,vL.y*1.05)); m=step(1.02-cold,t.a)*t.b*smoothstep(coldTop+.12,coldTop-.05,vL.y); vec3 u=normalize(vec3(-n.z,0.,n.x)),v=cross(n,u); n=normalize(n+(u*(t.r-.5)+v*(t.g-.5))*1.5*m); ld=m*((.5-t.g)*.34+smoothstep(.62,.8,t.g)*smoothstep(.62,.4,abs(t.r-.38)+.35)*.30); }
  float c=abs(dot(d,back>.5?n:n0)),F=.035+.965*pow(1.-c,5.); vec3 r=reflect(d,n); vec3 e=min(textureLod(env,rot*r,.6).rgb,vec3(1.05)); vec3 L=normalize(vec3(-.42,.72,.55)); float sp=pow(max(0.,dot(r,L)),140.)*1.4+m*pow(max(0.,dot(r,L)),30.)*.05;
  float rim=smoothstep(H-.035,H-.012,vL.y)+smoothstep(.03,.0,vL.y)*.6; float a=clamp(tint+F*.42+rim*.12,0.,.62)*(back>.5?.55:1.);
  gl_FragColor=vec4(e*.95,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  vec3 q=gl_FragColor.rgb*a; float dk=max(-ld,0.)*.75+pow(1.-c,3.)*(back>.5?.10:.30)+rim*.10,lt=max(ld,0.)*.55; gl_FragColor=vec4(q*(1.-dk)+vec3(lt)+vec3(min(sp,1.)*(back>.5?.18:.7)),clamp(a+dk+lt*.4,0.,.95));
}`;
let noiseT,dropT;
function noise3(){ if(noiseT)return noiseT; const N=32,g=()=>{const a=new Float32Array(N**3);for(let i=0;i<a.length;i++)a[i]=Math.random();return a},d=new Uint8Array(N**3*4),W=v=>(v+N)%N;
  for(let c=0;c<4;c++){ let a=g(); for(let p=0;p<2;p++){ const b=new Float32Array(a.length); for(let z=0;z<N;z++)for(let y=0;y<N;y++)for(let x=0;x<N;x++){let s=0;for(let k=-1;k<=1;k++)for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)s+=a[W(z+k)*N*N+W(y+j)*N+W(x+i)]/((1+Math.abs(i))*(1+Math.abs(j))*(1+Math.abs(k)));b[z*N*N+y*N+x]=s} a=b }
    let lo=1e9,hi=-1e9;for(const v of a){lo=Math.min(lo,v);hi=Math.max(hi,v)} for(let i=0;i<a.length;i++)d[i*4+c]=(a[i]-lo)/(hi-lo)*255 }
  noiseT=new THREE.Data3DTexture(d,N,N,N);noiseT.format=THREE.RGBAFormat;noiseT.minFilter=noiseT.magFilter=THREE.LinearFilter;noiseT.wrapS=noiseT.wrapT=noiseT.wrapR=THREE.RepeatWrapping;noiseT.needsUpdate=true;return noiseT }
function drops2(){ if(dropT)return dropT; const S=512,d=new Uint8Array(S*S*4).fill(0);for(let i=0;i<S*S;i++)d[i*4]=d[i*4+1]=128;
  for(let k=0;k<820;k++){const r=2.2+Math.random()**4*13,cx=Math.random()*S|0,cy=Math.random()*S|0,al=Math.random()*255,st=1+Math.random()*.5;for(let y=-r*st|0;y<=r*st;y++)for(let x=-r|0;x<=r;x++){const q=(x*x+y*y/(st*st))/(r*r);if(q>1)continue;const i=(((cy+y+S)%S)*S+(cx+x+S)%S)*4;d[i]=128+x/r*120;d[i+1]=128+y/r/st*120;d[i+2]=255*Math.min(1,(1-q)*2.5);d[i+3]=al}}
  dropT=new THREE.DataTexture(d,S,S);dropT.wrapS=dropT.wrapT=THREE.RepeatWrapping;dropT.minFilter=dropT.magFilter=THREE.LinearFilter;dropT.needsUpdate=true;return dropT }
/* 液體：k 吸光（紅綠藍），s 混濁度，d 密度（決定沉或浮），e 下沉時混進沿途的比例，t 溫度 */
const LIQ={red:{k:[.55,2.9,8.2],s:0,d:1,e:.03,t:14},green:{k:[.10,.34,1.75],s:0,d:1,e:.03,t:14},oolong:{k:[.42,1.9,6.2],s:0,d:1.001,e:.03,t:14},
  milk:{k:[0,.01,.05],s:24,d:1.03,e:.036,t:5},syrup:{k:[.05,.3,1.2],s:0,d:1.3,e:.012,t:20},brown:{k:[2.6,8,19],s:.4,d:1.34,e:.022,t:24},lemon:{k:[.02,.10,1.1],s:.9,d:1.016,e:.04,t:8},
  matcha:{k:[4.6,1.0,8.5],s:7,d:1.014,e:.04,t:12},straw:{k:[.12,5.2,3.6],s:5,d:1.12,e:.02,t:8},cream:{k:[0,.05,.22],s:44,d:.6,e:.0,t:6},jasmine:{k:[.06,.22,1.25],s:0,d:1,e:.03,t:14},tgy:{k:[.34,1.55,5.4],s:0,d:1.001,e:.03,t:14},melon:{k:[.5,1.8,4.8],s:0,d:1.05,e:.02,t:14},
  oat:{k:[.03,.12,.38],s:20,d:1.032,e:.036,t:5},yak:{k:[.01,.10,.44],s:7,d:1.04,e:.034,t:5},honey:{k:[.06,.5,2.7],s:0,d:1.36,e:.012,t:20},passion:{k:[.02,.5,5.6],s:1.6,d:1.03,e:.034,t:8},grape:{k:[.02,1.5,2.3],s:1.7,d:1.028,e:.034,t:8},mango:{k:[.02,.8,6.8],s:9,d:1.12,e:.02,t:8},yam:{k:[.85,2.0,.55],s:22,d:1.2,e:.015,t:12},
  water:{k:[0,0,0],s:0,d:.998,e:.05,t:2}};
const _q=new THREE.Quaternion(),_v=new THREE.Vector3(),_u=new THREE.Vector3();
class Vessel{
  constructor(rb,rt,H,env,tint){ this.a=rb;this.b=(rt-rb)/H;this.H=H;this.g=new THREE.Group(); this.clear();
    this.pd=new Uint16Array(64*4);this.pt=new THREE.DataTexture(this.pd,64,1,THREE.RGBAFormat,THREE.HalfFloatType);this.pt.minFilter=this.pt.magFilter=THREE.LinearFilter;this.pt.needsUpdate=true;
    const U=this.U={prof:{value:this.pt},flat1:{value:1},turb:{value:0},cL:{value:new THREE.Vector3()},up:{value:new THREE.Vector3(0,1,0)},absv:{value:new THREE.Vector3()},rot:{value:new THREE.Matrix3()},A:{value:rb},B:{value:this.b},H:{value:H},D:{value:0},unmix:{value:0},foam:{value:0},time:{value:0},pearlTop:{value:0},ripple:{value:0},gain:{value:1},nIce:{value:0},nPearl:{value:0},ice:{value:Array.from({length:MAXICE},()=>new THREE.Vector4())},iq:{value:Array.from({length:MAXICE},()=>new THREE.Vector4(0,0,0,1))},pearl:{value:Array.from({length:MAXPEARL},()=>new THREE.Vector4())},env:{value:env},noise:{value:noise3()},drops:{value:drops2()},cold:{value:0},coldTop:{value:0}};
    const inner=new THREE.CylinderGeometry(rt-.004,rb-.004,H-.004,48,1); inner.translate(0,H/2,0);
    this.liq=new THREE.Mesh(inner,new THREE.ShaderMaterial({vertexShader:vsh,fragmentShader:fshLiquid,uniforms:U})); this.liq.renderOrder=2;
    const w=.014,sh=new THREE.CylinderGeometry(rt+w,rb+w,H,64,1,true); sh.translate(0,H/2,0);
    const SA={...U,A:{value:rb+w}}; const mk=(back)=>{const m=new THREE.Mesh(sh,new THREE.ShaderMaterial({vertexShader:vsh,fragmentShader:fshShell,uniforms:{...SA,back:{value:back},tint:{value:tint}},transparent:true,premultipliedAlpha:true,depthWrite:false,side:back?THREE.BackSide:THREE.FrontSide}));m.renderOrder=back?1:4;return m};
    this.shell=mk(0);this.shellB=mk(1);
    const rimM=new THREE.MeshPhysicalMaterial({color:0xffffff,transparent:true,opacity:.42,roughness:.12,clearcoat:1}); const rim=new THREE.Mesh(new THREE.TorusGeometry(rt+w,.018,10,64),rimM);rim.rotation.x=Math.PI/2;rim.position.y=H;rim.renderOrder=5;
    const base=new THREE.Mesh(new THREE.TorusGeometry(rb+.004,.014,8,48),rimM);base.rotation.x=Math.PI/2;base.position.y=.012;base.renderOrder=5;
    const sm=new THREE.Mesh(sh,new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false}));sm.castShadow=true;
    this.g.add(this.shellB,this.liq,this.shell,rim,base,sm); this.pp=new THREE.Vector3();this.pv=new THREE.Vector3();this.sl=new THREE.Vector2();this.sv=new THREE.Vector2();this.open=false;this.onHit=null }
  clear(){ this.par=[];this.unmix=0;this.turb=0;this.foam=0;this.temp=22;this.ice=[];this.pearls=[];this.melt=1;this.rip=0;this.D=0;this.str={red:1,green:1,oolong:1} }
  get ml(){let s=0;for(const p of this.par)s+=p.ml;return s}
  sum(k){let s=0;for(const p of this.par)s+=p.ml*(p.c[k]||0);return s}
  r(y){return this.a+this.b*y}
  rho(c){let s=0;for(const k in c)s+=c[k]*LIQ[k].d;return s}
  blend(p,q,f){ /* 把 q 的一部分換進 p，兩邊體積不變 */ const c={};for(const k of new Set([...Object.keys(p.c),...Object.keys(q.c)]))c[k]=(p.c[k]||0)*(1-f)+(q.c[k]||0)*f;p.c=c }
  add(k,ml){ if(ml<=0)return; const L=LIQ[k],v=this.ml,P=this.par; this.temp=(this.temp*v+L.t*ml)/(v+ml); let left=ml,i=P.length; const iced=this.ice.length>3;
    while(i>0&&this.rho(P[i-1].c)<L.d-.008){ const p=P[i-1],e=Math.min(left,ml*L.e*p.ml/15),n=p.ml+e,c={};for(const x in p.c)c[x]=p.c[x]*p.ml/n;c[k]=(c[k]||0)+e/n;p.c=c;p.ml=n;left-=e;i-- }
    if(i<P.length&&L.s>4)this.unmix=Math.min(1,this.unmix+ml/Math.max(70,v)*2.2);
    if(i===P.length&&P.length){ const top=P[P.length-1];if(!(top.c[k]>.97))this.turb=Math.min(.20,this.turb+ml*(iced?.0006:.0024)) }
    const at=P[i-1];if(left>0){ if(at&&at.ml+left<16&&(at.c[k]||0)>.93){const n=at.ml+left,c={};for(const x in at.c)c[x]=at.c[x]*at.ml/n;c[k]=(c[k]||0)+left/n;at.c=c;at.ml=n}else{const np={ml:left,c:{[k]:1}};P.splice(i,0,np);if(at&&i===P.length-1&&!((at.c[k]||0)>.93)){const f=iced?.05:.24;const o={c:{...at.c}};this.blend(at,np,f);this.blend(np,o,f)}} }
    for(let j=P.length-1;j>=0;j--)if(P[j].ml>22){const p=P[j];p.ml/=2;P.splice(j,0,{ml:p.ml,c:{...p.c}})}
    while(P.length>60){let b=1,bd=9;for(let j=1;j<P.length;j++){const d=Math.abs(this.rho(P[j].c)-this.rho(P[j-1].c))+(P[j].ml+P[j-1].ml)*.001;if(d<bd){bd=d;b=j}}const p=P[b-1],q=P[b];this.blend(p,q,q.ml/(p.ml+q.ml));p.ml+=q.ml;P.splice(b,1)}
    this.rip=Math.min(1,this.rip+.12) }
  mean(){const c={},v=this.ml||1;for(const p of this.par)for(const k in p.c)c[k]=(c[k]||0)+p.c[k]*p.ml/v;return c}
  shakeMix(f){const m={c:this.mean()};for(const p of this.par)this.blend(p,m,f)}
  ks(c){ const m=(c.milk||0)+(c.cream||0)*.4,o=[0,0,0,0];for(const k in c){const L=LIQ[k],s=(this.str[k]||1)*(1+m*2.2);for(let i=0;i<3;i++)o[i]+=L.k[i]*c[k]*s;o[3]+=L.s*c[k]}return o }
  rgb(c){const o=this.ks(c),S=o[3]+.1,w=Math.min(1,S/3);return[0,1,2].map(i=>{const q=o[i]/S,km=1+q-Math.sqrt(q*q+2*q);return km*.8*w+Math.exp(-o[i]*.62)*(1-w)})}
  band(a,b){const v=this.ml,c={};let y=0,t=0;for(const p of this.par){const lo=Math.max(y,a*v),hi=Math.min(y+p.ml,b*v);if(hi>lo){for(const k in p.c)c[k]=(c[k]||0)+p.c[k]*(hi-lo);t+=hi-lo}y+=p.ml}for(const k in c)c[k]/=t||1;return c}
  /* 分層好不好看：上下顏色差多少 */
  layers(){ if(this.ml<200)return 0;const a=this.rgb(this.band(0,.25)),b=this.rgb(this.band(.75,1)),m=this.rgb(this.band(.4,.6)),d=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]);return Math.min(1,Math.max(d(a,b),d(a,m),d(m,b))/.42) }
  addIce(x,y,z,vy=-2){ if(this.ice.length>=MAXICE)return false; const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.random()*6,Math.random()*6,Math.random()*6)); this.ice.push({p:new THREE.Vector3(x,y,z),v:new THREE.Vector3(0,vy,0),q,w:new THREE.Vector3(Math.random()*8-4,Math.random()*8-4,Math.random()*8-4),R:ICE_R*1.18,i:1});return true }
  addPearl(x,y,z,vy=-2,kind=0){ if(this.pearls.length>=MAXPEARL)return false; this.pearls.push({p:new THREE.Vector3(x,y,z),v:new THREE.Vector3((Math.random()-.5)*.6,vy,(Math.random()-.5)*.6),kind,R:PEARL_R*[1,1.32,1.32,1.75,1.35,2.2][kind]*(.93+Math.random()*.14)});return true }
  solve(up,V){ if(V<=1e-5)return -9; const H=this.H,uh=Math.hypot(up.x,up.z),n=16,dy=H/n; const vol=D=>{let s=0;for(let i=0;i<n;i++){const y=(i+.5)*dy,r=this.r(y);let e=(D-up.y*y)/Math.max(uh,1e-4)/r; e=Math.max(-1,Math.min(1,e)); s+=r*r*(Math.PI/2+Math.asin(e)+e*Math.sqrt(1-e*e))*dy}return s};
    let lo=-2.5,hi=2.8;for(let i=0;i<18;i++){const m=(lo+hi)/2;vol(m)<V?lo=m:hi=m}return (lo+hi)/2 }
  get lvl(){ // 直立時的液面高
    return this.solve(_u.set(0,1,0),this.vol()) }
  vol(){const l=this.ml/1000,iv=this.ice.length*ICE_ML/1000*this.melt**3*.9,pv=this.pearls.reduce((a,b)=>a+b.R**3,0)*4.1;return l<=.0005?0:l+Math.min(iv,l*1.6)+Math.min(pv,l*2)}
  update(dt,time,cam){ const g=this.g;g.updateMatrixWorld(); g.getWorldQuaternion(_q);const inv=_q.clone().invert(); const vx=g.position.clone().sub(this.pp).divideScalar(Math.max(dt,.001)); if(vx.length()>40)vx.set(0,0,0); const ac=vx.clone().sub(this.pv).divideScalar(Math.max(dt,.001)).clampLength(0,160); this.pp.copy(g.position);this.pv.copy(vx);
    // 液面晃動（彈簧）
    this.sv.x+=(-ac.x*.010-this.sl.x*90*dt-this.sv.x*3.2*dt);this.sv.y+=(-ac.z*.010-this.sl.y*90*dt-this.sv.y*3.2*dt);this.sl.addScaledVector(this.sv,dt);this.sl.clampLength(0,.45);
    const wu=_u.set(-this.sl.x,1,-this.sl.y).normalize().applyQuaternion(inv).clone(); this.up=wu; this.D=this.solve(wu,this.vol());
    const n=2,h=dt/n,grav=new THREE.Vector3(-ac.x*.55,-42-ac.y*.55,-ac.z*.55).applyQuaternion(inv),all=[...this.ice,...this.pearls];
    for(let s=0;s<n;s++){ for(const b of all){ const dep=this.D-b.p.dot(wu),sub=Math.max(0,Math.min(1,dep/(2*b.R)+.5)); b.v.addScaledVector(grav,h*(b.i?1:.9)*(1-sub*(b.i?1.13:.82)));b.v.multiplyScalar(Math.exp(-h*(sub*7+.4)));b.v.clampLength(0,9);b.p.addScaledVector(b.v,h); if(b.i){const l=b.w.length();if(l>.01){_q.setFromAxisAngle(_v.copy(b.w).divideScalar(l),l*h);b.q.premultiply(_q).normalize()}b.w.multiplyScalar(Math.exp(-h*(2+sub*2)))} }
      for(let it=0;it<2;it++){ for(let i=0;i<all.length;i++){const a=all[i];for(let j=i+1;j<all.length;j++){const c=all[j],R=(a.R+c.R)*(a.i&&c.i?this.melt:1);const dx=c.p.x-a.p.x;if(dx>R||dx<-R)continue;const dy=c.p.y-a.p.y;if(dy>R||dy<-R)continue;const dz=c.p.z-a.p.z,d2=dx*dx+dy*dy+dz*dz;if(d2<R*R&&d2>1e-8){const d=Math.sqrt(d2),k=(R-d)/d,wa=a.i&&!c.i?.12:c.i&&!a.i?.88:.5,rv=((c.v.x-a.v.x)*dx+(c.v.y-a.v.y)*dy+(c.v.z-a.v.z)*dz)/d;
            a.p.x-=dx*k*wa;a.p.y-=dy*k*wa;a.p.z-=dz*k*wa;c.p.x+=dx*k*(1-wa);c.p.y+=dy*k*(1-wa);c.p.z+=dz*k*(1-wa); if(rv<0){const q=rv*1.15/d;a.v.x+=dx*q*wa;a.v.y+=dy*q*wa;a.v.z+=dz*q*wa;c.v.x-=dx*q*(1-wa);c.v.y-=dy*q*(1-wa);c.v.z-=dz*q*(1-wa);if(rv<-1.6&&a.i&&c.i){this.onHit?.(-rv);a.w.set(dz,dx,-dy).multiplyScalar(30*Math.random());c.w.copy(a.w).negate()}} }}}
        for(const b of all){ const e=b.R*(b.i?this.melt*.96:1); if(b.p.y<e){b.p.y=e;if(b.v.y<0){if(b.v.y<-2&&b.i)this.onHit?.(-b.v.y);b.v.y*=-.2}b.v.x*=.97;b.v.z*=.97} if(!this.open&&b.p.y>this.H-e){b.p.y=this.H-e;if(b.v.y>0){if(b.v.y>2&&b.i)this.onHit?.(b.v.y);b.v.y*=-.35}} const r=Math.hypot(b.p.x,b.p.z),m=this.r(Math.min(this.H,b.p.y))-e;if(r>m&&b.p.y<this.H+.05){const k=m/r,nx=b.p.x/r,nz=b.p.z/r;b.p.x*=k;b.p.z*=k;const vn=b.v.x*nx+b.v.z*nz;if(vn>0){if(vn>2&&b.i)this.onHit?.(vn);b.v.x-=nx*vn*1.25;b.v.z-=nz*vn*1.25}} } } }
    this.unmix=Math.max(0,this.unmix-dt*.02);this.turb+=((this.par.length>1?.018:0)-this.turb)*Math.min(1,dt*.35);for(let i=1;i<this.par.length;i++){const p=this.par[i-1],q=this.par[i],o={c:{...p.c}},f=dt*.012;this.blend(p,q,f);this.blend(q,o,f)}this.rip*=Math.exp(-dt*3);this.foam=Math.max(0,this.foam-dt*.0012);
    const U=this.U,l=Math.max(1,this.ml); cam.getWorldPosition(U.cL.value);g.worldToLocal(U.cL.value);U.up.value.copy(wu);U.rot.value.setFromMatrix4(g.matrixWorld);U.D.value=this.D;U.time.value=time;U.foam.value=this.foam;U.ripple.value=this.rip*.22;U.turb.value=this.turb;U.unmix.value=this.unmix;
    { const N=64,d=this.pd,P=this.par;let hy=0,k=0,flat=1,f0=null;const T=Math.max(.001,this.ml);if(P.length){const o=P.map(p=>this.ks(p.c));let acc=P[0].ml;for(let i=0;i<N;i++){const y=(i+.5)/N*Math.max(.01,this.D),A=this.a,B=this.r(Math.min(this.H,y)),full=this.r(Math.min(this.H,this.D)),v=(y*(A*A+A*B+B*B))/(this.D*(A*A+A*full+full*full))*T;while(v>acc&&k<P.length-1){k++;acc+=P[k].ml}const q=o[k];for(let j=0;j<4;j++)d[i*4+j]=THREE.DataUtils.toHalfFloat(Math.min(900,q[j]));if(!f0)f0=q;else if(Math.abs(q[3]-f0[3])>.25||Math.abs(q[1]-f0[1])>.12)flat=0}const t=o[P.length-1];U.absv.value.set(t[0],t[1],t[2])}U.flat1.value=flat&&this.unmix<.02?1:0;this.pt.needsUpdate=true }
    U.nIce.value=this.ice.length;this.ice.forEach((b,i)=>{U.ice.value[i].set(b.p.x,b.p.y,b.p.z,ICE_R*this.melt);U.iq.value[i].set(b.q.x,b.q.y,b.q.z,b.q.w)}); let top=0;U.nPearl.value=this.pearls.length;this.pearls.forEach((b,i)=>{U.pearl.value[i].set(b.p.x,b.p.y,b.p.z,b.R+(b.kind||0));top=Math.max(top,b.p.y+b.R)});U.pearlTop.value=top+.01;
    const c=Math.max(0,Math.min(1,(17-this.temp)/11))*(this.ml>80?1:0);U.cold.value+=(c*.62-U.cold.value)*Math.min(1,dt*.5);U.coldTop.value=Math.min(this.H,this.D>0?this.D:0);this.liq.visible=this.par.length>0||all.length>0 }
}
