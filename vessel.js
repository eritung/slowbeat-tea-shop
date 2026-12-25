/* 透明容器：液體、奶霧、冰塊、珍珠都在同一個 shader 裡用光線追蹤算出來。
   單位：1 = 10 公分，所以 1 立方單位 = 1 公升。 */
const MAXICE=14, MAXPEARL=64, ICE_R=.125, PEARL_R=.058, ICE_ML=15.6;
const vsh=`varying vec3 vL;varying vec3 vW;void main(){vL=position;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const fshLiquid=`
precision highp float; precision highp sampler3D;
varying vec3 vL; uniform vec3 cL,up,absv; uniform mat3 rot; uniform float A,B,H,D,milk,unmix,foam,time,pearlTop,ripple,gain;
uniform int nIce,nPearl; uniform vec4 ice[${MAXICE}]; uniform vec4 iq[${MAXICE}]; uniform vec4 pearl[${MAXPEARL}];
uniform samplerCube env; uniform sampler3D noise;
const vec3 LD=vec3(-.42,.72,.55);
vec3 bg(vec3 d,float l){return textureLod(env,rot*d,l).rgb*gain;}
vec2 cone(vec3 o,vec3 d){ float r=A+B*o.y,a=max(d.x*d.x+d.z*d.z-B*B*d.y*d.y,1e-4),b=o.x*d.x+o.z*d.z-B*r*d.y,c=o.x*o.x+o.z*o.z-r*r,h=b*b-a*c;
  if(h<0.)return vec2(1.,-1.); h=sqrt(h); vec2 t=vec2(-b-h,-b+h)/a; float dy=abs(d.y)<1e-5?1e-5:d.y; vec2 s=vec2(-o.y,H-o.y)/dy; if(s.x>s.y)s=s.yx; return vec2(max(t.x,s.x),min(t.y,s.y)); }
vec3 wallN(vec3 p){ if(p.y<.004)return vec3(0.,-1.,0.); return normalize(vec3(p.x,-B*length(p.xz),p.z)); }
vec3 qrot(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
float hitPearl(vec3 o,vec3 d,float a,float b,out vec3 n){ float best=1e5; if(nPearl==0||min(o.y+d.y*a,o.y+d.y*b)>pearlTop)return best;
  for(int i=0;i<${MAXPEARL};i++){ if(i>=nPearl)break; vec3 q=o-pearl[i].xyz; float e=dot(q,d),h=e*e-dot(q,q)+pearl[i].w*pearl[i].w; if(h>0.){float t=-e-sqrt(h); if(t>a&&t<b&&t<best){best=t;n=normalize(q+d*t);}} } return best; }
float hitIce(vec3 o,vec3 d,float a,float b,out vec3 n,out float ex,out float core){ float best=1e5;
  for(int i=0;i<${MAXICE};i++){ if(i>=nIce)break; vec3 c=o-ice[i].xyz; float s=ice[i].w,e=dot(c,d); if(dot(c,c)-e*e>s*s*3.)continue;
    vec4 q=vec4(-iq[i].xyz,iq[i].w); vec3 lo=qrot(q,c),ld=qrot(q,d),m=1./ld,k=abs(m)*s,t1=-m*lo-k,t2=-m*lo+k; float tn=max(max(t1.x,t1.y),t1.z),tf=min(min(t2.x,t2.y),t2.z);
    if(tn<tf&&tn>a&&tn<b&&tn<best){ best=tn;ex=tf; vec3 p=(lo+ld*tn)/s; vec3 r=pow(abs(p),vec3(9.))*sign(p); vec3 w=texture(noise,p*.35+float(i)*.17).xyz-.5; n=normalize(qrot(iq[i],normalize(r)+w*.32)); core=exp(-(dot(c,c)-e*e)/(s*s)*2.6)*(.5+w.x*1.3); } } return best; }
vec3 col,T; vec3 gN;
void medium(vec3 o,vec3 d,float a,float b){ if(b<=a)return; int n=(milk>.002&&unmix>.02)?12:1; float dt=(b-a)/float(n);
  float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.2)))*43758.5);
  for(int i=0;i<12;i++){ if(i>=n)break; vec3 p=o+d*(a+dt*(float(i)+(n>1?j:.5))); float m=milk;
    if(n>1){ vec3 q=p*vec3(.62,.4,.62)+vec3(0.,time*.02,0.); vec3 w=texture(noise,q).xyz-.5; float f=texture(noise,q*1.15+w*.62+vec3(0.,time*.035,0.)).x*.68+texture(noise,q*2.9+w*.9).y*.32; float c=smoothstep(.43,.62,f+(p.y/H-.45)*.16); m=milk*mix(1.,c*2.1,unmix); }
    float S=m*24.+.10; vec3 K=absv*(1.+m*2.2),q=K/S,R=1.+q-sqrt(q*q+2.*q);
    float h=clamp(D-dot(p,up),0.,2.); float L=(.40+.55*max(0.,dot(gN,LD))+.12*exp(-h*3.));
    vec3 tr=exp(-(K+S)*dt); col+=T*R*L*(1.-exp(-S*dt)); T*=tr; } }
void shadeIce(vec3 d,vec3 n,float thick,float core,float wet){ float c=max(0.,-dot(d,n)); float F=(.03+.6*pow(1.-c,4.))*(wet>.5?.45:1.); vec3 r=reflect(d,n);
  col+=T*(bg(r,1.)*F*1.3+vec3(1.)*pow(max(0.,dot(r,LD)),60.)*.7); T*=1.-F; float w=clamp(core*.42+thick*.25,0.,.6); col+=T*vec3(.80,.88,.92)*w*(.5+.5*max(0.,n.y))*.8; T*=(1.-w)*vec3(.965,.985,.99); }
void shadePearl(vec3 d,vec3 n){ vec3 r=reflect(d,n); float F=.04+.5*pow(1.-max(0.,-dot(d,n)),4.); float di=max(0.,dot(n,LD))*.7+.25; col+=T*(vec3(.020,.008,.004)*di*1.6+vec3(.07,.022,.007)*pow(1.-max(0.,-dot(d,n)),3.)*.5+bg(r,2.)*F*.38+vec3(1.)*pow(max(0.,dot(r,LD)),90.)*.55); T=vec3(0.); }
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
  float c=abs(dot(d,back>.5?n:n0)),F=.035+.965*pow(1.-c,5.); vec3 r=reflect(d,n); vec3 e=textureLod(env,rot*r,.6).rgb; vec3 L=normalize(vec3(-.42,.72,.55)); float sp=pow(max(0.,dot(r,L)),140.)*1.4+m*pow(max(0.,dot(r,L)),30.)*.05;
  float rim=smoothstep(H-.035,H-.012,vL.y)+smoothstep(.03,.0,vL.y)*.6; float a=clamp(tint+F*.55+rim*.16+m*.07,0.,.9)*(back>.5?.6:1.);
  gl_FragColor=vec4(e*F*1.25+sp*(back>.5?.25:1.)+vec3(.75,.8,.82)*(tint*.55+rim*.10)+max(ld,0.)*vec3(.9,.93,.95),clamp(a+max(-ld,0.)*.9+max(ld,0.)*.25,0.,.95));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
let noiseT,dropT;
function noise3(){ if(noiseT)return noiseT; const N=32,g=()=>{const a=new Float32Array(N**3);for(let i=0;i<a.length;i++)a[i]=Math.random();return a},d=new Uint8Array(N**3*4),W=v=>(v+N)%N;
  for(let c=0;c<4;c++){ let a=g(); for(let p=0;p<2;p++){ const b=new Float32Array(a.length); for(let z=0;z<N;z++)for(let y=0;y<N;y++)for(let x=0;x<N;x++){let s=0;for(let k=-1;k<=1;k++)for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)s+=a[W(z+k)*N*N+W(y+j)*N+W(x+i)]/((1+Math.abs(i))*(1+Math.abs(j))*(1+Math.abs(k)));b[z*N*N+y*N+x]=s} a=b }
    let lo=1e9,hi=-1e9;for(const v of a){lo=Math.min(lo,v);hi=Math.max(hi,v)} for(let i=0;i<a.length;i++)d[i*4+c]=(a[i]-lo)/(hi-lo)*255 }
  noiseT=new THREE.Data3DTexture(d,N,N,N);noiseT.format=THREE.RGBAFormat;noiseT.minFilter=noiseT.magFilter=THREE.LinearFilter;noiseT.wrapS=noiseT.wrapT=noiseT.wrapR=THREE.RepeatWrapping;noiseT.needsUpdate=true;return noiseT }
function drops2(){ if(dropT)return dropT; const S=512,d=new Uint8Array(S*S*4).fill(0);for(let i=0;i<S*S;i++)d[i*4]=d[i*4+1]=128;
  for(let k=0;k<820;k++){const r=2.2+Math.random()**4*13,cx=Math.random()*S|0,cy=Math.random()*S|0,al=Math.random()*255,st=1+Math.random()*.5;for(let y=-r*st|0;y<=r*st;y++)for(let x=-r|0;x<=r;x++){const q=(x*x+y*y/(st*st))/(r*r);if(q>1)continue;const i=(((cy+y+S)%S)*S+(cx+x+S)%S)*4;d[i]=128+x/r*120;d[i+1]=128+y/r/st*120;d[i+2]=255*Math.min(1,(1-q)*2.5);d[i+3]=al}}
  dropT=new THREE.DataTexture(d,S,S);dropT.wrapS=dropT.wrapT=THREE.RepeatWrapping;dropT.minFilter=dropT.magFilter=THREE.LinearFilter;dropT.needsUpdate=true;return dropT }
const ABS={red:[.55,2.9,8.2],green:[.10,.34,1.75],oolong:[.26,1.25,4.6]};
const _q=new THREE.Quaternion(),_v=new THREE.Vector3(),_u=new THREE.Vector3();
class Vessel{
  constructor(rb,rt,H,env,tint){ this.a=rb;this.b=(rt-rb)/H;this.H=H;this.g=new THREE.Group(); this.clear();
    const U=this.U={cL:{value:new THREE.Vector3()},up:{value:new THREE.Vector3(0,1,0)},absv:{value:new THREE.Vector3()},rot:{value:new THREE.Matrix3()},A:{value:rb},B:{value:this.b},H:{value:H},D:{value:0},milk:{value:0},unmix:{value:0},foam:{value:0},time:{value:0},pearlTop:{value:0},ripple:{value:0},gain:{value:1},nIce:{value:0},nPearl:{value:0},ice:{value:Array.from({length:MAXICE},()=>new THREE.Vector4())},iq:{value:Array.from({length:MAXICE},()=>new THREE.Vector4(0,0,0,1))},pearl:{value:Array.from({length:MAXPEARL},()=>new THREE.Vector4())},env:{value:env},noise:{value:noise3()},drops:{value:drops2()},cold:{value:0},coldTop:{value:0}};
    const inner=new THREE.CylinderGeometry(rt-.004,rb-.004,H-.004,48,1); inner.translate(0,H/2,0);
    this.liq=new THREE.Mesh(inner,new THREE.ShaderMaterial({vertexShader:vsh,fragmentShader:fshLiquid,uniforms:U})); this.liq.renderOrder=2;
    const w=.014,sh=new THREE.CylinderGeometry(rt+w,rb+w,H,64,1,true); sh.translate(0,H/2,0);
    const SA={...U,A:{value:rb+w}}; const mk=(back)=>{const m=new THREE.Mesh(sh,new THREE.ShaderMaterial({vertexShader:vsh,fragmentShader:fshShell,uniforms:{...SA,back:{value:back},tint:{value:tint}},transparent:true,premultipliedAlpha:true,depthWrite:false,side:back?THREE.BackSide:THREE.FrontSide}));m.renderOrder=back?1:4;return m};
    this.shell=mk(0);this.shellB=mk(1);
    const rimM=new THREE.MeshPhysicalMaterial({color:0xffffff,transparent:true,opacity:.42,roughness:.12,clearcoat:1}); const rim=new THREE.Mesh(new THREE.TorusGeometry(rt+w,.018,10,64),rimM);rim.rotation.x=Math.PI/2;rim.position.y=H;rim.renderOrder=5;
    const base=new THREE.Mesh(new THREE.TorusGeometry(rb+.004,.014,8,48),rimM);base.rotation.x=Math.PI/2;base.position.y=.012;base.renderOrder=5;
    const sm=new THREE.Mesh(sh,new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false}));sm.castShadow=true;
    this.g.add(this.shellB,this.liq,this.shell,rim,base,sm); this.pp=new THREE.Vector3();this.pv=new THREE.Vector3();this.sl=new THREE.Vector2();this.sv=new THREE.Vector2();this.open=false;this.onHit=null }
  clear(){ this.tea={red:0,green:0,oolong:0};this.milk=0;this.syrup=0;this.water=0;this.unmix=0;this.foam=0;this.temp=24;this.ice=[];this.pearls=[];this.melt=1;this.str=1;this.rip=0;this.D=0 }
  get teaMl(){return this.tea.red+this.tea.green+this.tea.oolong}
  get ml(){return this.teaMl+this.milk+this.syrup+this.water}
  r(y){return this.a+this.b*y}
  add(k,ml){ if(ml<=0)return; const v=this.ml; if(k in this.tea)this.tea[k]+=ml; else this[k]+=ml; const t=k in this.tea?26:k==='milk'?6:22; this.temp=(this.temp*v+t*ml)/(v+ml);
    if(k==='milk'||(this.milk>1&&k in this.tea))this.unmix=Math.min(1,this.unmix+ml/Math.max(60,v+ml)*1.5); this.rip=Math.min(1,this.rip+.12) }
  addIce(x,y,z,vy=-2){ if(this.ice.length>=MAXICE)return false; const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.random()*6,Math.random()*6,Math.random()*6)); this.ice.push({p:new THREE.Vector3(x,y,z),v:new THREE.Vector3(0,vy,0),q,w:new THREE.Vector3(Math.random()*8-4,Math.random()*8-4,Math.random()*8-4),R:ICE_R*1.18,i:1});return true }
  addPearl(x,y,z,vy=-2){ if(this.pearls.length>=MAXPEARL)return false; this.pearls.push({p:new THREE.Vector3(x,y,z),v:new THREE.Vector3((Math.random()-.5)*.6,vy,(Math.random()-.5)*.6),R:PEARL_R*(.93+Math.random()*.14)});return true }
  pour(o,ml){ const v=this.ml,f=Math.min(1,ml/Math.max(v,.001)); if(v<=0)return 0; const ov=o.ml,mv=v*f; for(const k in this.tea){o.tea[k]+=this.tea[k]*f;this.tea[k]*=1-f} for(const k of['milk','syrup','water']){o[k]+=this[k]*f;this[k]*=1-f}
    o.temp=(o.temp*ov+this.temp*mv)/(ov+mv);o.unmix=(o.unmix*ov+this.unmix*mv)/(ov+mv);o.str=this.str;o.foam=Math.min(.12,o.foam+mv/700*this.foam*.9);o.rip=Math.min(1,o.rip+.1);if(v<12){this.tea={red:0,green:0,oolong:0};this.milk=this.syrup=this.water=0;this.foam=0}return mv }
  lose(ml){const f=1-Math.min(1,ml/this.ml);for(const k in this.tea)this.tea[k]*=f;this.milk*=f;this.syrup*=f;this.water*=f}
  solve(up,V){ if(V<=1e-5)return -9; const H=this.H,uh=Math.hypot(up.x,up.z),n=16,dy=H/n; const vol=D=>{let s=0;for(let i=0;i<n;i++){const y=(i+.5)*dy,r=this.r(y);let e=(D-up.y*y)/Math.max(uh,1e-4)/r; e=Math.max(-1,Math.min(1,e)); s+=r*r*(Math.PI/2+Math.asin(e)+e*Math.sqrt(1-e*e))*dy}return s};
    let lo=-2.5,hi=2.8;for(let i=0;i<18;i++){const m=(lo+hi)/2;vol(m)<V?lo=m:hi=m}return (lo+hi)/2 }
  get lvl(){ // 直立時的液面高
    return this.solve(_u.set(0,1,0),this.vol()) }
  vol(){const l=this.ml/1000,iv=this.ice.length*ICE_ML/1000*this.melt**3*.9,pv=this.pearls.length*.00082;return l<=.0005?0:l+Math.min(iv,l*1.6)+Math.min(pv,l*2)}
  update(dt,time,cam){ const g=this.g;g.updateMatrixWorld(); g.getWorldQuaternion(_q);const inv=_q.clone().invert(); const vx=g.position.clone().sub(this.pp).divideScalar(Math.max(dt,.001)); if(vx.length()>40)vx.set(0,0,0); const ac=vx.clone().sub(this.pv).divideScalar(Math.max(dt,.001)).clampLength(0,160); this.pp.copy(g.position);this.pv.copy(vx);
    // 液面晃動（彈簧）
    this.sv.x+=(-ac.x*.010-this.sl.x*90*dt-this.sv.x*3.2*dt);this.sv.y+=(-ac.z*.010-this.sl.y*90*dt-this.sv.y*3.2*dt);this.sl.addScaledVector(this.sv,dt);this.sl.clampLength(0,.45);
    const wu=_u.set(-this.sl.x,1,-this.sl.y).normalize().applyQuaternion(inv).clone(); this.up=wu; this.D=this.solve(wu,this.vol());
    const n=2,h=dt/n,grav=new THREE.Vector3(-ac.x*.55,-42-ac.y*.55,-ac.z*.55).applyQuaternion(inv),all=[...this.ice,...this.pearls];
    for(let s=0;s<n;s++){ for(const b of all){ const dep=this.D-b.p.dot(wu),sub=Math.max(0,Math.min(1,dep/(2*b.R)+.5)); b.v.addScaledVector(grav,h*(b.i?1:.9)*(1-sub*(b.i?1.13:.82)));b.v.multiplyScalar(Math.exp(-h*(sub*7+.4)));b.v.clampLength(0,9);b.p.addScaledVector(b.v,h); if(b.i){const l=b.w.length();if(l>.01){_q.setFromAxisAngle(_v.copy(b.w).divideScalar(l),l*h);b.q.premultiply(_q).normalize()}b.w.multiplyScalar(Math.exp(-h*(2+sub*2)))} }
      for(let it=0;it<2;it++){ for(let i=0;i<all.length;i++){const a=all[i];for(let j=i+1;j<all.length;j++){const c=all[j],R=(a.R+c.R)*(a.i&&c.i?this.melt:1);const dx=c.p.x-a.p.x;if(dx>R||dx<-R)continue;const dy=c.p.y-a.p.y;if(dy>R||dy<-R)continue;const dz=c.p.z-a.p.z,d2=dx*dx+dy*dy+dz*dz;if(d2<R*R&&d2>1e-8){const d=Math.sqrt(d2),k=(R-d)/d,wa=a.i&&!c.i?.12:c.i&&!a.i?.88:.5,rv=((c.v.x-a.v.x)*dx+(c.v.y-a.v.y)*dy+(c.v.z-a.v.z)*dz)/d;
            a.p.x-=dx*k*wa;a.p.y-=dy*k*wa;a.p.z-=dz*k*wa;c.p.x+=dx*k*(1-wa);c.p.y+=dy*k*(1-wa);c.p.z+=dz*k*(1-wa); if(rv<0){const q=rv*1.15/d;a.v.x+=dx*q*wa;a.v.y+=dy*q*wa;a.v.z+=dz*q*wa;c.v.x-=dx*q*(1-wa);c.v.y-=dy*q*(1-wa);c.v.z-=dz*q*(1-wa);if(rv<-1.6&&a.i&&c.i){this.onHit?.(-rv);a.w.set(dz,dx,-dy).multiplyScalar(30*Math.random());c.w.copy(a.w).negate()}} }}}
        for(const b of all){ const e=b.R*(b.i?this.melt*.96:1); if(b.p.y<e){b.p.y=e;if(b.v.y<0){if(b.v.y<-2&&b.i)this.onHit?.(-b.v.y);b.v.y*=-.2}b.v.x*=.97;b.v.z*=.97} if(!this.open&&b.p.y>this.H-e){b.p.y=this.H-e;if(b.v.y>0){if(b.v.y>2&&b.i)this.onHit?.(b.v.y);b.v.y*=-.35}} const r=Math.hypot(b.p.x,b.p.z),m=this.r(Math.min(this.H,b.p.y))-e;if(r>m&&b.p.y<this.H+.05){const k=m/r,nx=b.p.x/r,nz=b.p.z/r;b.p.x*=k;b.p.z*=k;const vn=b.v.x*nx+b.v.z*nz;if(vn>0){if(vn>2&&b.i)this.onHit?.(vn);b.v.x-=nx*vn*1.25;b.v.z-=nz*vn*1.25}} } } }
    this.unmix=Math.max(0,this.unmix-dt*.018);this.rip*=Math.exp(-dt*3);this.foam=Math.max(0,this.foam-dt*.0012);
    const U=this.U,l=Math.max(1,this.ml); cam.getWorldPosition(U.cL.value);g.worldToLocal(U.cL.value);U.up.value.copy(wu);U.rot.value.setFromMatrix4(g.matrixWorld);U.D.value=this.D;U.time.value=time;U.foam.value=this.foam;U.ripple.value=this.rip*.22;U.milk.value=this.milk/l;U.unmix.value=this.unmix;
    for(let i=0;i<3;i++){let k=0;for(const t in this.tea)k+=ABS[t][i]*this.tea[t];U.absv.value.setComponent(i,k/l*this.str+(this.syrup/l)*[.05,.3,1.2][i])}
    U.nIce.value=this.ice.length;this.ice.forEach((b,i)=>{U.ice.value[i].set(b.p.x,b.p.y,b.p.z,ICE_R*this.melt);U.iq.value[i].set(b.q.x,b.q.y,b.q.z,b.q.w)}); let top=0;U.nPearl.value=this.pearls.length;this.pearls.forEach((b,i)=>{U.pearl.value[i].set(b.p.x,b.p.y,b.p.z,b.R);top=Math.max(top,b.p.y+b.R)});U.pearlTop.value=top+.01;
    const c=Math.max(0,Math.min(1,(17-this.temp)/11))*(this.ml>80?1:0);U.cold.value+=(c*.62-U.cold.value)*Math.min(1,dt*.5);U.coldTop.value=Math.min(this.H,this.D>0?this.D:0);this.liq.visible=this.ml>0||all.length>0 }
}
