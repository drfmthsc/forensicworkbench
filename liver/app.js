// Code © 2026 Dr Harvinder Singh Chhabra, CC BY-NC-ND 4.0. Uses three.js (MIT).
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {META,default as B64} from './model.js?v=3';
import {STEPS} from './steps.js';
import {INFO} from './labels.js';
import {SAY} from './narration.js';

/* the page draws only while something moves; wake() asks for a few more frames */
let need=8;const wake=(n=8)=>{need=Math.max(need,n)};
const $=id=>document.getElementById(id),params=new URLSearchParams(location.search),FAST=params.has('fast');
const V=a=>new THREE.Vector3(a[0],a[1],a[2]);
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),seg=(p,a,b)=>clamp((p-a)/(b-a)),mix=(a,b,t)=>a+(b-a)*t;
const ease=x=>{x=clamp(x);return x<.5?2*x*x:1-(-2*x+2)**2/2},sst=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
$('lbar').style.width='40%';

/* ---------- renderer. World unit = 10 cm; the body is stored in metres (x = body's left, y = back, z = up) ---------- */
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:FAST});
renderer.setPixelRatio(FAST?1:Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight);
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.9;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;$('view').appendChild(renderer.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color(0x0d1012);
scene.environment=new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(),.04).texture;scene.environmentIntensity=.42;
const camera=new THREE.PerspectiveCamera(35,innerWidth/innerHeight,.05,200);
const controls=new OrbitControls(camera,renderer.domElement);
Object.assign(controls,{enableDamping:true,minDistance:.5,maxDistance:60,screenSpacePanning:true,zoomToCursor:true});
scene.add(new THREE.HemisphereLight(0xf3efe8,0x262a2c,.65));
const key=new THREE.DirectionalLight(0xfff1e2,2.1);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.0005;key.shadow.normalBias=.012;scene.add(key,key.target);
const rim=new THREE.DirectionalLight(0xbfd4ff,.7);rim.position.set(-6,4,-6);scene.add(rim);

const TOP=-1.32,BOARDX=-8.6,BT=TOP+.08;
const steel=new THREE.MeshStandardMaterial({color:0x474e53,metalness:.55,roughness:.5});
const room=new THREE.Group();scene.add(room);
const box=(w,h,d,m,x,y,z)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);b.position.set(x,y,z);b.receiveShadow=true;room.add(b);return b};
box(8,.12,20,steel,0,TOP-.06,8);box(10,.12,20,steel,BOARDX-.2,TOP-.06,8);
box(9.4,.08,19,new THREE.MeshStandardMaterial({color:0x24333a,roughness:.9}),BOARDX-.2,TOP+.04,8);

const root=new THREE.Group();root.scale.setScalar(10);scene.add(root);
const Q=(x,y,z)=>new THREE.Quaternion().setFromEuler(new THREE.Euler(x,y,z));
const POSE={up:[Q(-Math.PI/2,0,0),new THREE.Vector3(0,-11.7,0)],sup:[Q(Math.PI,0,0),new THREE.Vector3(0,0,16.2)]};
const setPose=k=>{root.quaternion.copy(POSE[k][0]);root.position.copy(POSE[k][1]);root.updateMatrixWorld(true)};

/* ---------- shader helpers ---------- */
const NOISE=`float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float ss(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}
float fbm(vec3 p){return .55*vn(p)+.3*vn(p*2.1)+.15*vn(p*4.3);}
vec3 h33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
vec3 vor(vec3 x){vec3 n=floor(x),f=fract(x);float a=9.,b=9.,id=0.;for(int k=-1;k<=1;k++)for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec3 g=vec3(i,j,k),o=h33(n+g+50.);vec3 r=g+o*.9+.05-f;float d=dot(r,r);if(d<a){b=a;a=d;id=o.x;}else if(d<b)b=d;}return vec3(sqrt(a),sqrt(b),id);}
vec3 S(float r,float g,float b){return pow(vec3(r,g,b),vec3(2.2));}`;
const U={win:{value:0},rib:{value:0},diaC:{value:0},gbO:{value:0}};
const CUTS={skin:'float e=pow(abs(vO.x)/.128,4.)+pow(abs(vO.z-1.165)/.262,4.);if(vO.y<.03&&vO.z>.86&&e<win)discard;',
 rib:'if(vO.y<.02&&vO.z>1.03&&vO.z<1.43&&abs(vO.x)<.119*rib+.0*vO.z)discard;',
 dia:'if(diaC>.5&&vO.y<mix(-.028,-.055,ss(1.19,1.24,vO.z)))discard;',
 gb:'vec3 q=vO-vec3(-.050,-.078,1.128);if(gbO>.0&&abs(dot(q,normalize(vec3(.72,.12,-.55))))<.0085*gbO&&vO.y<-.055)discard;'};
function tissue(mat,kind,own={}){mat.userData.u=own;
 mat.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U,own);const slit=kind==='slit';
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vO;'+(slit?'attribute vec2 aa;varying vec2 vA;':'')).replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;'+(slit?'vA=aa;':''));
  let body='',decl='varying vec3 vO;'+(slit?'varying vec2 vA;uniform float o,w;':'')+'uniform float win,rib,diaC,gbO;';
  if(slit)body='float ow=w*smoothstep(0.,.10,o*1.12-vA.y);if(vA.x<ow)discard;diffuseColor.rgb*=.9+.2*fbm(vO*260.);';
  if(kind==='skin')body=CUTS.skin+'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.55,.22),(1.-smoothstep(win,win*1.16+.001,e))*step(vO.y,.03)*step(.01,win)*step(.80,vO.z));diffuseColor.rgb*=.95+.1*fbm(vO*60.);';
  if(kind==='rib')body=CUTS.rib;
  if(kind==='dia')body=CUTS.dia+'float f=vn(vec3(atan(vO.x+.005,vO.y+.01)*60.,length(vO.xy)*90.,vO.z*60.));diffuseColor.rgb*=.75+.45*f;float ce=ss(.062,.040,length((vO.xy-vec2(0.,-.015))*vec2(.85,1.1)))*ss(1.20,1.215,vO.z);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.47,.38),ce*.75);';
  if(kind==='lung')body='float f=fbm(vO*70.);float c=vn(vO*190.);diffuseColor.rgb*=.80+.34*f;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.25,.13,.16),smoothstep(.62,.8,c)*.35);';
  if(kind==='bone')body='diffuseColor.rgb*=.88+.2*fbm(vO*120.);';
  if(kind==='gut')body='float f=fbm(vO*120.);float v=smoothstep(.52,.60,vn(vO*vec3(300.,300.,160.)+6.*fbm(vO*50.)));diffuseColor.rgb*=.80+.34*f;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.08,.06),v*.16);';
  if(kind==='fat')body='float f=fbm(vO*150.);diffuseColor.rgb*=.72+.5*f;';
  if(kind==='gb')body=CUTS.gb+'diffuseColor.rgb*=.82+.34*fbm(vO*130.);';
  if(kind==='vein')body='diffuseColor.rgb*=.85+.28*fbm(vO*240.);';
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\n'+NOISE+decl).replace('#include <color_fragment>','#include <color_fragment>\n{'+body+'}');};
 mat.customProgramCacheKey=()=>'t-'+kind;return mat}
function depthCut(mesh,kind){const d=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});d.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);
 sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;');
 sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\n'+NOISE+'varying vec3 vO;uniform float win,rib,diaC,gbO;').replace('#include <map_fragment>','#include <map_fragment>\n{'+CUTS[kind]+'}')};d.customProgramCacheKey=()=>'d-'+kind;mesh.customDepthMaterial=d}
const ph=(c,o={})=>new THREE.MeshPhysicalMaterial({color:c,roughness:.46,clearcoat:.45,clearcoatRoughness:.35,side:THREE.DoubleSide,...o});

/* ---------- unpack the model ---------- */
const bin=(()=>{const s=atob(B64),out=new ArrayBuffer(META.size),u8=new Uint8Array(out);let o=0;const B=()=>s.charCodeAt(o++);
 for(const k in META.man){const e=META.man[k],n=e.n,m=e.t*3,p=new Uint16Array(out,e.p,n*3);
  for(let c=0;c<3;c++){let v=0;for(let i=0;i<n;i++){const z=s.charCodeAt(o+i)|s.charCodeAt(o+n+i)<<8;v+=z>>>1^-(z&1);p[i*3+c]=v}o+=2*n}
  const f=e.b?new Uint32Array(out,e.i,m):new Uint16Array(out,e.i,m);let v=0;for(let i=0;i<m;i++){const z=s.charCodeAt(o+i)|s.charCodeAt(o+m+i)<<8|(e.b?s.charCodeAt(o+2*m+i)<<16:0);v+=z>>>1^-(z&1);f[i]=v}o+=(e.b?3:2)*m;
  for(const a in e.at||{}){const[q,w]=e.at[a];for(let i=0;i<n*w;i++)u8[q+i]=B()}}
 return out})(),GEO={};
for(const k in META.man){const e=META.man[k],q=new Uint16Array(bin,e.p,e.n*3),p=new Float32Array(e.n*3);for(let i=0;i<p.length;i++)p[i]=e.lo[i%3]+q[i]*e.sc;
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setIndex(new THREE.BufferAttribute(e.b?new Uint32Array(bin,e.i,e.t*3):new Uint16Array(bin,e.i,e.t*3),1));
 for(const a in e.at||{})g.setAttribute(a,new THREE.BufferAttribute(new Uint8Array(bin,e.at[a][0],e.n*e.at[a][1]),e.at[a][1],true));g.computeVertexNormals();GEO[k]=g}
$('lbar').style.width='75%';

/* ---------- the liver. One shader paints the capsule and every cut face, in health and in each finding ----------
   md: 0 normal, 1 fatty, 2 cirrhosis, 3 nutmeg, 4 abscess, 5 deposits, 6 lacerations, 7 subcapsular haematoma, 8 stab and bullet, 9 foamy */
const LP=GEO.liver.attributes.position,LN=GEO.liver.attributes.normal;
function snap(x,z,side){let b=-1,d=9;for(let i=0;i<LP.count;i++){if(LN.getY(i)*side<.1)continue;const e=Math.hypot(LP.getX(i)-x,LP.getZ(i)-z);if(e<d-.0004){d=e;b=i}}return[new THREE.Vector3().fromBufferAttribute(LP,b),new THREE.Vector3().fromBufferAttribute(LN,b)]}
const front=(x,z)=>snap(x,z,-1)[0],back=(x,z)=>snap(x,z,1)[0];
const ZC=META.info.t.planes[4];                       // the slice used to show each finding is cut here
const HM=snap(-.088,ZC+.006,-1);                      // haematoma: centre and outward direction
const DEP=[[-.070,-.045,ZC-.002,.013],[-.090,.005,ZC+.004,.016],[-.045,.010,ZC,.009],[-.030,-.070,ZC-.003,.012],[.020,-.082,ZC+.003,.010],[-.060,.030,ZC-.001,.007],[-.100,-.030,ZC+.002,.007],[-.052,-.080,ZC+.004,.006]];
for(const[x,z,r]of[[-.080,1.215,.012],[-.050,1.235,.009],[-.030,1.200,.010],[-.092,1.150,.012],[-.060,1.140,.009],[.030,1.222,.010],[.055,1.200,.012],[.015,1.180,.008]]){const p=front(x,z);DEP.push([p.x,p.y+r*.35,p.z,r])}
// a tear is a thin wedge: a line on the surface (a to b), a direction inwards, a depth and a half-width
const LAC=[];{const L=(x0,z0,x1,z1,dep,w,n=1)=>{for(let i=0;i<n;i++){const j=(t,k)=>Math.sin(t*17+k)*.0035,u=i/n,v=(i+1)/n,A=front(mix(x0,x1,u)+(i?j(u,1):0),mix(z0,z1,u)),B=front(mix(x0,x1,v)+(i<n-1?j(v,1):0),mix(z0,z1,v));LAC.push([A,B,new THREE.Vector3(.35,.93,.05).normalize(),dep,w])}};
 L(-.070,1.222,-.066,1.135,.052,.0034,3);L(-.067,1.180,-.098,1.200,.026,.0024,1);L(-.066,1.170,-.036,1.186,.022,.0022,1);L(-.066,1.160,-.090,1.143,.02,.002,1)}
const STB=(()=>{const A=front(-.022,ZC+.016),B=front(-.012,ZC-.015);return[A,B,new THREE.Vector3(-.10,1,.0).normalize(),.040,.0014]})();
const BUL=[front(-.082,ZC),back(-.066,ZC)];BUL[0].z=BUL[1].z=ZC;
const ABS=new THREE.Vector4(-.066,.004,ZC-.004,.027);
const mapT=new THREE.TextureLoader().load('./cut-map.png',()=>{window.__map=1;wake()});mapT.flipY=false;mapT.generateMipmaps=false;mapT.minFilter=THREE.LinearFilter;
const LU={hmC:{value:HM[0]},hmN:{value:HM[1]},dp:{value:DEP.map(d=>new THREE.Vector4(...d))},la:{value:LAC.map(l=>l[0])},lb:{value:LAC.map(l=>l[1])},ld:{value:LAC.map(l=>new THREE.Vector4(l[2].x,l[2].y,l[2].z,l[3]))},lw:{value:LAC.map(l=>l[4])},
 sa:{value:STB[0]},sb:{value:STB[1]},sd:{value:new THREE.Vector4(STB[2].x,STB[2].y,STB[2].z,STB[3])},b0:{value:BUL[0]},b1:{value:BUL[1]},ab:{value:ABS},mp:{value:mapT},atl:{value:new THREE.Vector2(...META.info.atlas)}};
const LDEC=`uniform float fx;uniform int md;uniform vec3 hmC,hmN,la[${LAC.length}],lb[${LAC.length}],sa,sb,b0,b1;uniform vec4 dp[${DEP.length}],ld[${LAC.length}],sd,ab;uniform float lw[${LAC.length}];varying vec3 vO;varying float vD;
float wedge(vec3 p,vec3 a,vec3 b,vec4 d,float w,float j){vec3 q=p-a;float s=dot(q,d.xyz);vec3 r=q-d.xyz*s;vec3 e=b-a;e-=d.xyz*dot(e,d.xyz);float t=clamp(dot(r,e)/dot(e,e),0.,1.);float s1=clamp(s,-.012,d.w);float k=length(vec2(length(r-e*t),s-s1));return k-w*(1.-clamp(s1/d.w,0.,1.))+j;}
float tear(vec3 p){float j=.0022*(fbm(p*230.)-.5)+.0012*(vn(p*700.)-.5),d=9.;for(int i=0;i<${LAC.length};i++)d=min(d,wedge(p,la[i],lb[i],ld[i],lw[i],j));return d;}
float bore(vec3 p){vec3 e=b1-b0;float t=dot(p-b0,e)/dot(e,e);return length(p-b0-e*t)-mix(.0036,.0068,clamp(t,0.,1.))+.0024*(fbm(p*260.)-.5);}
float hemF(vec3 p){return pow(1.-ss(.0,.040,distance(p,hmC)),.7);}`;
function liverMat(cut,tile,o={}){const own={fx:{value:0},md:{value:0},imp:{value:0},bareK:{value:0},tl:{value:new THREE.Vector4(...(tile?META.info.tile[tile].slice(0,4):[0,0,1,1]))},uv0:{value:new THREE.Vector2(...(tile?META.info.tile[tile].slice(4):[0,0]))},ax:{value:tile&&tile[0]==='f'?1:0}};
 const m=ph(0xffffff,{roughness:cut?.62:.42,envMapIntensity:cut?.35:.8,specularIntensity:cut?.35:1,clearcoat:cut?.04:.45,clearcoatRoughness:.3,side:cut?THREE.DoubleSide:THREE.FrontSide,...o});m.userData.L=own;
 m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,LU,own);const full=!cut&&!tile&&!o.plain;
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\n'+NOISE+LDEC+(cut?'attribute float dep;':'')+(full?'attribute vec4 imp;attribute float bare;varying vec4 vI;varying float vB;':''))
   .replace('#include <begin_vertex>',`#include <begin_vertex>
vO=position;vD=${cut?'dep*.0102':'0.'};${full?'vI=imp;vB=bare;':''}
{float ed=1.-ss(.0,.0095,vD);
${cut?'':`if(md==2){vec3 v=vor(position*140.);transformed+=normal*fx*.0026*(1.-1.5*v.x);}
if(md==5){for(int i=0;i<${DEP.length};i++){float d=distance(position,dp[i].xyz)/dp[i].w;transformed+=normal*fx*.0042*(1.-ss(.45,1.05,d))*(1.-.75*(1.-ss(.0,.42,d)));}}
if(md==6)transformed-=normal*fx*.0042*(1.-ss(-.0006,.0022,tear(position)));
if(md==8)transformed-=normal*fx*.0030*(1.-ss(-.001,.0018,bore(position)));
if(md==4)transformed+=normal*fx*.004*(1.-ss(.7,1.35,distance(position,ab.xyz)/ab.w));`}
if(md==7)transformed+=hmN*fx*.0135*hemF(position)*ed;}`);
  const cutC=`vec2 q=${tile&&tile[0]==='f'?'vO.xz':'vO.xy'};vec2 px=(q-uv0)/${META.info.res};vec2 uv=(tl.xy+clamp(px,vec2(.6),tl.zw-.6))/atl;vec3 g=(texture2D(mp,uv).rgb*255.-128.)/40.;
float lob=vor(p*560.).x;col=S(.50,.265,.21)*(.80+.34*fbm(p*160.))*(.90+.22*lob);float vk=1.;
if(md==1){col=mix(col,S(.88,.70,.40)*(.86+.2*fbm(p*120.))*(.93+.14*lob),fx);vk=1.-.25*fx;}
if(md==2){vec3 v=vor(p*140.+.5*fbm(p*70.)),w=vor(p*270.+7.);float s1=ss(.10,.24,v.y-v.x),s2=mix(1.,ss(.04,.16,w.y-w.x),step(.62,v.z));vec3 nd=mix(S(.70,.45,.24),S(.80,.60,.34),v.z)*(.84+.25*fbm(p*300.));vec3 c=mix(S(.68,.60,.54),nd*.85,s1*s2);col=mix(col,c,fx);h+=fx*.0011*s1*s2*(1.-.9*v.x);vk=1.-.55*fx;}
if(md==3){vec3 v=vor(p*330.+1.2*fbm(p*150.));float a=ss(.62,.36,v.x+.35*(fbm(p*210.)-.5));vec3 c=mix(S(.80,.58,.38),S(.34,.055,.06),a);col=mix(col,c,fx);h-=fx*.00025*a;}
if(md==9){col=mix(col,S(.44,.38,.24)*(.7+.5*fbm(p*90.)),fx);vk=1.-.5*fx;}`;
  const surC=`col=S(.395,.205,.165)*(.88+.22*fbm(p*60.))*(.97+.06*vor(p*520.).x);
if(md==1)col=mix(col,S(.83,.63,.35)*(.90+.18*fbm(p*70.)),fx);
if(md==2){vec3 v=vor(p*140.);float s1=ss(.02,.20,v.y-v.x);col=mix(col,mix(S(.60,.46,.40),mix(S(.60,.35,.20),S(.73,.50,.28),v.z),s1),fx);h+=fx*.0024*s1*(1.-1.2*v.x*v.x);}
if(md==3){vec3 v=vor(p*330.);col=mix(col,mix(S(.44,.22,.17),S(.27,.08,.085),ss(.65,.3,v.x)),fx*.9);}
if(md==9)col=mix(col,mix(S(.30,.30,.20),S(.20,.23,.17),fbm(p*30.)),fx);
${full?'col=mix(col,vI.rgb*vI.rgb*.9,vI.a*imp_);col=mix(col,S(.66,.44,.34)*(.8+.4*fbm(p*300.)),vB*bareK);h+=bareK*vB*.0006*fbm(p*400.);':''}`;
  const both=`
if(md==4){float n=.0052*(fbm(p*120.)-.5)+.002*(vn(p*420.)-.5),d=distance(p,ab.xyz)-ab.w+n;${cut?`vec3 pus=mix(S(.40,.25,.19),S(.53,.37,.28),fbm(p*140.));vec3 c=mix(pus,S(.86,.78,.60),ss(-.0045,-.0012,d));c=mix(c,S(.34,.06,.06),ss(.0003,.0016,d));col=mix(col,c,fx*(1.-ss(.0022,.0055,d)));vk*=1.-fx*(1.-ss(.0,.002,d));h-=fx*.004*(1.-ss(-.006,.0,d));`:'col=mix(col,S(.74,.56,.38),fx*.8*(1.-ss(-.004,.004,d)));'}}
if(md==5){for(int i=0;i<${DEP.length};i++){vec4 e=dp[i];float d=distance(p,e.xyz)/e.w+.22*(fbm(p*230.+float(i))-.5);float a=1.-ss(.86,1.,d);vec3 c=mix(S(.72,.48,.40),S(.91,.86,.77),ss(.12,.42,d+.12*(vn(p*600.)-.5)));c=mix(c,S(.40,.09,.08),(1.-ss(.0,.11,abs(d-1.02)))*.7);col=mix(col,c*(.9+.15*vn(p*700.)),fx*max(a,(1.-ss(.0,.11,abs(d-1.02)))*.6));vk*=1.-fx*a;${cut?'h+=fx*a*.0006;h-=fx*.0012*(1.-ss(.0,.35,d));':''}}}
if(md==6){float d=tear(p);col=mix(col,S(.36,.03,.035),fx*(1.-ss(.0,.0045,d))*.85);col=mix(col,S(.24,.02,.03)*(.6+.8*fbm(p*300.)),fx*(1.-ss(-.0009,.0003,d)));h-=fx*.0032*(1.-ss(-.0016,.0004,d));vk*=1.-fx*(1.-ss(.0,.001,d));}
if(md==7){float f=hemF(p)*fx;${cut?'float T=.0082*f;float b=ss(.00035,.0007,vD)*(1.-ss(T-.0007,T+.0005,vD+.0012*(fbm(p*200.)-.5)))*ss(.05,.12,f);col=mix(col,S(.36,.03,.045)*(.6+.8*fbm(p*200.)),b);vk*=1.-b;col=mix(col,S(.40,.08,.08),ss(.05,.3,f)*(1.-ss(T,T+.0035,vD))*(1.-b)*.75);':'col=mix(col,S(.25,.045,.085)*(.8+.4*fbm(p*80.)),ss(.02,.16,f)*.95);'}}
if(md==8){float d=bore(p),t=dot(p-b0,b1-b0)/dot(b1-b0,b1-b0);${cut?'':'d=(t<.25||t>.75)?d:9.;'}vec3 e=normalize(b1-b0),r=p-b0-e*dot(p-b0,e);float an=atan(r.x,r.z),ray=${cut?'0.':'ss(.80,.98,sin(an*3.+1.)*.5+.5+.12*(vn(p*500.)-.5))*(1.-ss(.010,.021,length(r)))*step(.75,t)'};
 col=mix(col,S(.36,.03,.035),fx*.9*(1.-ss(.0005,.0065+.004*fbm(p*150.),d)));float a=max(1.-ss(-.0006,.0006,d),ray*.95);col=mix(col,S(.26,.025,.035)*(.6+.8*fbm(p*300.)),fx*a);h-=fx*.0038*a;vk*=1.-fx*a;
 float k=wedge(p,sa,sb,sd,.0014,.0003*(vn(p*500.)-.5));col=mix(col,S(.40,.04,.045),fx*.8*(1.-ss(.0,.0030,k)));a=1.-ss(-.0003,.0003,k);col=mix(col,S(.10,.008,.012),fx*a);h-=fx*.002*a;vk*=1.-fx*a;}
if(md==9){vec3 v=vor(p*150.),w=vor(p*330.+3.),x=vor(p*85.+9.);float r1=.12+.34*v.z,r2=.10+.36*w.z,r3=.10+.34*x.z;float a=max(max(1.-ss(r1-.05,r1,v.x),(1.-ss(r2-.08,r2,w.x))),(1.-ss(r3-.03,r3,x.x)));${cut?'col=mix(col,S(.13,.115,.075),fx*a*.95);h-=fx*.0022*a;':'col=mix(col,col*1.35+.01,fx*a*.7);h+=fx*.0011*(1.-ss(.0,r1,v.x))+fx*.0016*(1.-ss(.0,r3,x.x));'}}`;
  const ves=cut?`
{float pt=g.r,hv=g.g,ad=g.b;float n=.12*(vn(p*1500.)-.5);
 col=mix(col,S(.86,.72,.60),vk*(1.-ss(.55,.95,pt+n))*.92);col=mix(col,S(.36,.05,.07),vk*(1.-ss(-.10,.12,pt)));h-=vk*.0016*(1.-ss(-.5,.1,pt));
 float hw=(1.-ss(.16,.36,hv));col=mix(col,S(.60,.36,.30),vk*hw*.6);col=mix(col,S(.30,.035,.06),vk*(1.-ss(-.08,.12,hv)));h-=vk*.0016*(1.-ss(-.5,.1,hv));
 col=mix(col,S(.84,.72,.60),vk*(1.-ss(.10,.32,ad))*.8);col=mix(col,S(.50,.42,.16),vk*(1.-ss(-.1,.08,ad)));}
col=mix(col,S(.80,.66,.58),(1.-ss(.00025,.00055,vD))*.75*(1.-(md==9?fx:0.)));`:'';
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\n'+NOISE+LDEC+`uniform sampler2D mp;uniform vec2 atl,uv0;uniform vec4 tl;uniform float ax,imp_,bareK;${full?'varying vec4 vI;varying float vB;':''}float gH=0.;`)
   .replace('#include <color_fragment>',`#include <color_fragment>\n{vec3 p=vO,col;float h=0.;${cut?'':'float vk=1.;'}${cut?cutC:surC}${both}${ves}diffuseColor.rgb=col*${cut?'.72':'.92'};gH=h;}`)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>\n{vec3 sp=-vViewPosition,sx=dFdx(sp),sy=dFdy(sp);vec3 r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec2 dh=clamp(vec2(dFdx(gH),dFdy(gH))*10.,-.05,.05);vec3 gr=sign(dt)*(dh.x*r1+dh.y*r2);vec3 nn=abs(dt)*normal-gr;if(dot(nn,nn)>1e-12)normal=normalize(mix(normal,normalize(nn),.85));}`);
  sh.uniforms.imp_=own.imp};
 m.customProgramCacheKey=()=>'L'+(cut?'c':'s')+(tile?tile[0]:'')+(o.plain?'p':'');return m}

const M={},OP={},GH={};
const gL=new THREE.Group(),gU=new THREE.Group();root.add(gU,gL);         // gL: the liver unit. gU: the rest of the upper abdominal block
function add(k,geo,mat,parent=root){const m=new THREE.Mesh(geo,mat);m.castShadow=m.receiveShadow=true;m.visible=false;parent.add(m);M[k]=m;OP[k]=0;return m}
const ghostMat=(c)=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.FrontSide,uniforms:{c:{value:new THREE.Color(c)},a:{value:0}},
 vertexShader:'varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
 fragmentShader:'uniform vec3 c;uniform float a;varying vec3 n,v;void main(){float f=pow(1.-abs(dot(normalize(n),normalize(v))),1.7);gl_FragColor=vec4(c,(.05+.95*f)*a);\n#include <colorspace_fragment>\n}'});
function ghost(k,geo,c,parent=root,order=5){const m=new THREE.Mesh(geo,ghostMat(c));m.visible=false;m.renderOrder=order;parent.add(m);GH[k]=m;OP['g:'+k]=0}
/* ---------- tubes for vessels and clots ---------- */
function catm(P,n){const c=new THREE.CatmullRomCurve3(P.map(V),false,'centripetal'),L=c.getLength(),N=Math.max(4,Math.round(n||L/.004)),o=[];
 const cum=[0];for(let i=1;i<P.length;i++)cum.push(cum[i-1]+V(P[i]).distanceTo(V(P[i-1])));
 for(let i=0;i<=N;i++){const q=c.getPointAt(i/N),s=i/N*cum[cum.length-1];let j=1;while(j<P.length-1&&cum[j]<s)j++;const t=clamp((s-cum[j-1])/((cum[j]-cum[j-1])||1));o.push([q.x,q.y,q.z,mix(P[j-1][3],P[j][3],t)])}return o}
const BACK=new THREE.Vector3(0,1,0);
function ring(P,i,ref){const a=V(P[Math.max(0,i-1)]),b=V(P[Math.min(P.length-1,i+1)]),T=b.sub(a).normalize(),n=ref.clone().addScaledVector(T,-ref.dot(T));if(n.lengthSq()<1e-6)n.set(0,0,1).addScaledVector(T,-T.z);n.normalize();return[T,n,new THREE.Vector3().crossVectors(T,n)]}
// angle 0 faces the back of the body, so a slit there opens towards a prone dissector
function tube(P,rs=12,k=1,cap=true,s0=0,wob=0){const n=P.length,pos=[],aa=[],ix=[];let s=0,L=0;for(let i=1;i<n;i++)L+=V(P[i]).distanceTo(V(P[i-1]));
 for(let i=0;i<n;i++){if(i)s+=V(P[i]).distanceTo(V(P[i-1]));const[,N,B]=ring(P,i,BACK);
  for(let j=0;j<=rs;j++){const a=-Math.PI+j/rs*2*Math.PI,r=P[i][3]*k*(1+wob*(Math.sin(s*900+a*2)*.5+Math.sin(s*410-a*3)*.5));for(let q=0;q<3;q++)pos.push(P[i][q]+(N.getComponent(q)*Math.cos(a)+B.getComponent(q)*Math.sin(a))*r);aa.push(wob?s+s0:2*Math.abs(Math.sin(a/2)),wob?0:s/L)}}
 for(let i=0;i<n-1;i++)for(let j=0;j<rs;j++){const a=i*(rs+1)+j,b=a+rs+1;ix.push(a,a+1,b,b,a+1,b+1)}
 if(cap)for(const e of[0,n-1]){const c=pos.length/3;pos.push(P[e][0],P[e][1],P[e][2]);aa.push(wob?(e?s:0)+s0:9,0);for(let j=0;j<rs;j++){const a=e*(rs+1)+j;e?ix.push(c,a,a+1):ix.push(c,a+1,a)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('aa',new THREE.Float32BufferAttribute(aa,2));g.setIndex(ix);g.computeVertexNormals();return g}
function merge(gs){let n=0,m=0;gs.forEach(g=>{n+=g.attributes.position.count;m+=g.index.count});const p=new Float32Array(n*3),nn=new Float32Array(n*3),a=new Float32Array(n*2),ix=new Uint32Array(m);let o=0,q=0;
 gs.forEach(g=>{p.set(g.attributes.position.array,o*3);nn.set(g.attributes.normal.array,o*3);a.set(g.attributes.aa.array,o*2);const I=g.index.array;for(let i=0;i<I.length;i++)ix[q+i]=I[i]+o;q+=I.length;o+=g.attributes.position.count});
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(nn,3));g.setAttribute('aa',new THREE.BufferAttribute(a,2));g.setIndex(new THREE.BufferAttribute(ix,1));return g}

const CV=META.curves,cv=(n,i=0)=>CV[n][i],many=(names,k=1,rs=10)=>merge(names.flatMap(n=>CV[n].map(s=>tube(catm(s),rs,k))));
const veinM=(c=0x4a5f8f)=>tissue(ph(c,{roughness:.4}),'vein'),artM=()=>tissue(ph(0xb5483c),'vein'),ductM=()=>tissue(ph(0x7f8f3a,{roughness:.35}),'vein');

/* ---------- body ---------- */
add('skin',GEO.skin,tissue(ph(0xb98f79,{roughness:.62,clearcoat:.1}),'skin'));{const m=new THREE.Mesh(GEO.skin,tissue(ph(0x4c1713,{side:THREE.BackSide}),'skin'));M.skin.material.side=THREE.FrontSide;M.skin.add(m)}
add('ribs',GEO.ribs,tissue(ph(0xdccbad,{roughness:.55,clearcoat:.2}),'rib'));add('spine',GEO.spine,tissue(ph(0xe0d0b2,{roughness:.55,clearcoat:.2}),'bone'));
add('dia',GEO.dia,tissue(ph(0x8b3329),'dia'));add('peri',GEO.pericardium,tissue(ph(0xcfa58c,{roughness:.4,clearcoat:.7}),'fat'));
const LUNGS=['lsL','liL','lsR','lmR','liR'];for(const k of LUNGS)add(k,GEO[k],tissue(ph(0xb98380,{roughness:.55,clearcoat:.35}),'lung'));
for(const k of['skin','ribs','dia'])depthCut(M[k],k==='ribs'?'rib':k);depthCut(M.skin.children[0],'skin');
const gut=c=>tissue(ph(c,{roughness:.42}),'gut'),kid=()=>tissue(ph(0x7a3326,{clearcoat:.7}),'vein');
add('kidR',GEO.kidR,kid());add('kidL',GEO.kidL,kid());add('adrR',GEO.adrR,tissue(ph(0xd3b257),'fat'));add('adrL',GEO.adrL,tissue(ph(0xd3b257),'fat'));
for(const k of['colA','colT','colD','colS'])add(k,GEO[k],gut(0xc9998a));
add('jej',merge(CV.Jejunum.map(s=>tube(catm(s.map(p=>[p[0],p[1]+.012,p[2],p[3]*1.5])),12))),gut(0xcf9a8b));
add('gom',GEO.goment,tissue(ph(0xd9b25c,{roughness:.45}),'fat'));
add('stomach',GEO.stomach,gut(0xcf9d8d),gU);add('duod',GEO.duod,gut(0xd2a07f),gU);add('panc',GEO.panc,tissue(ph(0xd9b184,{roughness:.6}),'fat'),gU);add('spleen',GEO.spleen,tissue(ph(0x5a2636,{clearcoat:.7}),'vein'),gU);
add('lom',GEO.loment,tissue(ph(0xe2c79a,{roughness:.4,clearcoat:.6}),'fat'),gU);
add('oesT',tube(catm(cv('Oesophagus')).filter(p=>p[2]>1.232),16),gut(0xb87568));add('oesA',tube(catm(cv('Oesophagus')).filter(p=>p[2]<=1.236),16),gut(0xb87568),gU);
add('aorta',merge([tube(catm(cv('Abdominal aorta')),18),...CV['Superior mesenteric artery'].map(s=>tube(catm(s),8))]),tissue(ph(0xd8b39c),'vein'));
add('ivcB',merge([tube(catm(cv('Inferior vena cava (abdominal part)')).filter(p=>p[2]<1.168),18),...['Right renal vein','Left renal vein'].map(n=>tube(catm(cv(n)),12))]),veinM(0x5c5f86));
const IV=catm(cv('Inferior vena cava (thoracic part)'));add('ivcT',tube(IV.filter(p=>p[2]>1.250),18),veinM(0x5c5f86));
add('smv',merge([tube(catm(cv('Superior mesenteric vein').slice(-26)),12)]),veinM(),gU);add('splV',merge(CV['Splenic vein'].map(s=>tube(catm(s),10))),veinM(),gU);add('splA',merge([...CV['Splenic artery'],...CV['Left gastric artery']].map(s=>tube(catm(s),8))),artM(),gU);

/* ---------- liver unit ---------- */
add('liver',GEO.liver,liverMat(false,null),gL);
add('gb',GEO.gb,tissue(ph(0x47663a,{clearcoat:.8,roughness:.32}),'gb'),gL);depthCut(M.gb,'gb');
const SEGC=[0xc9b64a,0xd06a4c,0x4fa86c,0x4f8ad0,0xa45fc4,0xd39a35,0x4bb3b3,0xd0608f];for(let i=1;i<=8;i++)add('seg'+i,GEO['seg'+i],ph(SEGC[i-1],{roughness:.5,clearcoat:.3}),gL);
add('falc',GEO.falc,ph(0xe9d3b4,{roughness:.4,clearcoat:.6,transparent:true}),gL);for(const k of['corU','corL','triL'])add(k,GEO[k],ph(0xf0dcc0,{roughness:.4,clearcoat:.6}),gL);
add('teres',tube(catm(META.teres),12),ph(0xe3c79f),gL);
const ivS={o:{value:0},w:{value:1.0}},pvS={o:{value:0},w:{value:1.15}},bdS={o:{value:0},w:{value:1.1}},haS={o:{value:0},w:{value:1.1}};
const slitPair=(k,P,c,ci,u,par,rs=18)=>{add(k,tube(P,rs,1,false),tissue(ph(c,{roughness:.4}),'slit',u),par);add(k+'i',tube(P,rs,.86,false),tissue(ph(ci,{roughness:.35,side:THREE.BackSide}),'slit',u),par)};
slitPair('ivcL',IV.filter(p=>p[2]>1.163&&p[2]<1.254),0x5c5f86,0xb9959b,ivS,gL,22);
add('pvT',GEO.pvTree,veinM(0x4668b8),gL);add('hvT',GEO.hvTree,veinM(0x6d4a8c),gL);add('haT',GEO.haTree,artM(),gL);add('bdT',GEO.bdTree,ductM(),gL);
/* the hepatoduodenal ligament: two lengths, one as it lies and one with the liver drawn up so that its contents can be seen */
const HDL={pv:[[-.0035,-.0310,1.146,.0056],[-.008,-.034,1.152,.0058],[-.014,-.038,1.158,.0060],[-.0195,-.041,1.164,.0060]],
 ha:[[.006,-.032,1.156,.0036],[.001,-.043,1.148,.0032],[-.004,-.049,1.145,.0030],[-.0085,-.0505,1.149,.0026],[-.012,-.050,1.156,.0025],[-.016,-.047,1.163,.0024]],
 gd:[[-.004,-.049,1.145,.0021],[-.010,-.051,1.137,.0019],[-.015,-.053,1.125,.0014]],
 bd:[[-.0255,-.046,1.164,.0027],[-.0245,-.047,1.157,.0028],[-.0225,-.0465,1.149,.0031],[-.020,-.0435,1.138,.0031],[-.0205,-.040,1.127,.0030],[-.027,-.036,1.117,.0029],[-.041,-.034,1.107,.0028],[-.050,-.031,1.097,.0026]],
 cy:[[-.0315,-.0385,1.1565,.0019],[-.0290,-.043,1.1585,.0014],[-.0265,-.046,1.1550,.0014],[-.0232,-.0466,1.151,.0015]]};
const STR=.034,st=P=>P.map(p=>[p[0],p[1],p[2]+STR*sst(1.142,1.163,p[2]),p[3]]);
const FL=P=>catm(P,46);
slitPair('pv',FL(HDL.pv),0x4668b8,0xc3a0a8,pvS,gU);add('ha',merge([tube(FL(HDL.ha),12),tube(FL(HDL.gd),8)]),artM(),gU);add('bd',tube(FL(HDL.bd),12),ductM(),gU);add('cy',tube(FL(HDL.cy),10),ductM(),gL);
slitPair('xpv',FL(st(HDL.pv)),0x4668b8,0xc3a0a8,pvS,gU,22);slitPair('xha',FL(st(HDL.ha)),0xb5483c,0xe6b9a4,haS,gU,16);add('xgd',tube(FL(HDL.gd),8),artM(),gU);slitPair('xbd',FL(st(HDL.bd)),0x7f8f3a,0xa8a43c,bdS,gU,16);add('xcy',tube(FL(HDL.cy.map((p,i)=>i<2?[p[0],p[1],p[2]+STR,p[3]]:[p[0],p[1],p[2]+STR*sst(1.142,1.163,p[2]),p[3]])),10),ductM(),gU);
for(const[k,g,c,par,o]of[['skin',GEO.skin,0x9fb3bd],['ribs',GEO.ribs,0xd9d3c4],['spine',GEO.spine,0xd9d3c4],['dia',GEO.dia,0xd07a62],['stomach',GEO.stomach,0xe0a996,gU],['duod',GEO.duod,0xe6b277,gU],['panc',GEO.panc,0xe6cf90,gU],['spleen',GEO.spleen,0xa05a7c,gU],['liver',GEO.liver,0xd07058,gL,6],['colT',GEO.colT,0xc0a2c8],['colA',GEO.colA,0xc0a2c8],['peri',GEO.pericardium,0xd9a08a],['gb',GEO.gb,0x8bc060,gL,6]])ghost(k,g,c,par||root,o||5);
for(const k of LUNGS)ghost(k,GEO[k],0xe0a9a4);
/* a drape over the hips and thighs, shown on the table */
{const pos=[],ix=[],NX=40,NZ=40;for(let j=0;j<=NZ;j++)for(let i=0;i<=NX;i++){const u=i/NX*2-1,z=.90-j/NZ*.72,x=u*.33,e=Math.abs(u),fold=.0035*Math.sin(u*31+z*9)*e+.003*Math.sin(z*46+u*5);const y=-.140+(e<.62?.030*e*e:.0115+.232*Math.pow((e-.62)/.38,1.5))+fold;pos.push(x,Math.min(y,.128),z)}
 for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const a=j*(NX+1)+i,b=a+NX+1;ix.push(a,b,a+1,a+1,b,b+1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();add('drape',g,new THREE.MeshStandardMaterial({color:0x1f4d49,roughness:.92,side:THREE.DoubleSide}))}
/* cut line on the liver capsule and pools of blood */
{const P=[];for(let i=0;i<60;i++){const a=i/60*2*Math.PI,q=2/3.2,c=Math.cos(a),s=Math.sin(a);P.push(new THREE.Vector2(.118*Math.sign(c)*Math.abs(c)**q,1.03+.158*Math.sign(s)*Math.abs(s)**q))}
 const g=new THREE.ShapeGeometry(new THREE.Shape(P),12),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setXYZ(i,p.getX(i),0,p.getY(i));g.computeVertexNormals();
 add('blood',g,new THREE.MeshPhysicalMaterial({color:0x5c060a,roughness:.55,clearcoat:0,envMapIntensity:.25,specularIntensity:.10,side:THREE.DoubleSide}))}

/* ---------- moving an organ unit to the board ---------- */
const FLOOR=-(BT)/10-.0003;                                  // board height in body coordinates (y grows downwards on the table)
function lowest(g,q){let m=-9;const v=new THREE.Vector3();g.children.forEach(c=>{if(!c.isMesh||!c.userData.rest)return;const p=c.geometry.attributes.position;for(let i=0;i<p.count;i+=3){v.fromBufferAttribute(p,i).applyQuaternion(q);if(v.y>m)m=v.y}});return m}
for(const k of['liver'])M[k].userData.rest=1;for(const k of['stomach','duod','panc','spleen'])M[k].userData.rest=1;
const QI=new THREE.Quaternion(),QF=Q(0,0,Math.PI);
const LC=new THREE.Vector3(-.011,-.023,1.174);
function pose3(g,q,x,y,z){g.quaternion.copy(q);g.position.set(x,y,z)}
const target=(q,cx,cz,h)=>{const c=LC.clone().applyQuaternion(q);return new THREE.Vector3(cx-c.x,FLOOR-h,cz-c.z)};
const hL0=lowest(gL,QI),hLF=lowest(gL,QF),hUF=Math.max(lowest(gU,QF),hLF);
const T1=target(QI,BOARDX/10,1.174,hL0),T2=target(QF,BOARDX/10,1.174,hUF),T1a=target(QI,-.505,1.174,hL0),T2a=target(QF,-.515,1.174,hUF);
function fly(g,q,T,u,up=.22){const a=ease(seg(u,0,.4)),b=ease(seg(u,.25,1));g.quaternion.copy(QI).slerp(q,b);g.position.set(T.x*b,T.y*b-up*Math.sin(Math.PI*clamp(b*.9+.1*a))*1,T.z*b)}
/* ---------- slices: Ludwig's two planes ---------- */
const SL={},qT=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(1,0,0),new THREE.Vector3(0,0,1),new THREE.Vector3(0,-1,0))),qS=Q(Math.PI,0,0);
const wallM=liverMat(false,null,{plain:true});
for(const ax of['t','f']){const I=ax==='t'?2:1,ps=META.info[ax].planes,g=new THREE.Group();scene.add(g);g.visible=false;const L=[];
 for(let i=0;i<=ps.length;i++){const o=new THREE.Group(),c=[-.011,-.023,1.174];const lo=i?ps[i-1]:ps[0]-.019,hi=i<ps.length?ps[i]:ps[ps.length-1]+.012;c[I]=(lo+hi)/2;const bb=new THREE.Box3().setFromBufferAttribute(GEO['slab'+ax+i].attributes.position);
  const cc=bb.getCenter(new THREE.Vector3());const inn=new THREE.Group();inn.position.copy(cc).negate();o.add(inn);const w=new THREE.Mesh(GEO['slab'+ax+i],wallM);w.castShadow=w.receiveShadow=true;inn.add(w);
  for(const[pi,s]of[[i-1,-1],[i,1]]){if(pi<0||pi>=ps.length)continue;const m=new THREE.Mesh(GEO['cap'+ax+pi],liverMat(true,ax+pi));m.receiveShadow=true;m.position.setComponent(I,s*.00005);inn.add(m)}
  o.scale.setScalar(10);g.add(o);L.push({g:o,c:cc,h:bb.getSize(new THREE.Vector3()).getComponent(I),bb,lo,hi})}
 SL[ax]={g,L}}
const blade=new THREE.Group();blade.scale.setScalar(10);scene.add(blade);
/* ---------- instruments ---------- */
const stl=new THREE.MeshStandardMaterial({color:0xdfe4e8,metalness:1,roughness:.22}),stlD=new THREE.MeshStandardMaterial({color:0x9aa3aa,metalness:.95,roughness:.3});
const _m=new THREE.Matrix4();function orient(o,dir,ref){const a=dir.clone().normalize(),b=ref.clone().addScaledVector(a,-ref.dot(a)).normalize(),c=new THREE.Vector3().crossVectors(a,b);o.quaternion.setFromRotationMatrix(_m.makeBasis(a,b,c))}
const scalpel=new THREE.Group();scalpel.scale.setScalar(10);scene.add(scalpel);
{const h=new THREE.Mesh(new THREE.BoxGeometry(.11,.008,.0025),stlD);h.position.x=-.095;scalpel.add(h);const sh=new THREE.Shape();sh.moveTo(0,0);sh.quadraticCurveTo(-.012,-.0075,-.03,-.0058);sh.lineTo(-.04,-.003);sh.lineTo(-.04,.0035);sh.lineTo(-.012,.0032);sh.quadraticCurveTo(-.004,.002,0,0);const bl=new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:.0005,bevelEnabled:false}),stl);bl.position.z=-.00025;scalpel.add(bl);scalpel.traverse(o=>o.castShadow=true)}
const sciss=new THREE.Group();sciss.scale.setScalar(10);scene.add(sciss);const scA=new THREE.Group(),scB=new THREE.Group();sciss.add(scA,scB);
function half(g,s){const sh=new THREE.Shape();sh.moveTo(0,.0012*s);sh.lineTo(.032,.0002*s);sh.quadraticCurveTo(.036,0,.032,-.001*s);sh.lineTo(0,-.0022*s);sh.closePath();const b=new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:.0014,bevelEnabled:false}),stl);b.position.z=s>0?0:-.0014;g.add(b);const k=new THREE.Mesh(new THREE.BoxGeometry(.06,.0028,.0022),stl);k.position.set(-.03,-.004*s,s>0?.0007:-.0007);k.rotation.z=.12*s;g.add(k);const r=new THREE.Mesh(new THREE.TorusGeometry(.0085,.0017,10,28),stl);r.position.set(-.066,-.0115*s,0);g.add(r);g.traverse(o=>o.castShadow=true)}
half(scA,1);half(scB,-1);
const UPW=new THREE.Vector3(0,1,0);
function knife(P,T,lean=.75){scalpel.visible=true;const d=UPW.clone().multiplyScalar(-lean).addScaledVector(T,1-lean*.55).normalize();orient(scalpel,d,T.clone().negate());scalpel.position.copy(P)}
function shears(P,T,t){sciss.visible=true;const d=T.clone().multiplyScalar(.86).addScaledVector(UPW,-.5).normalize();orient(sciss,d,UPW);sciss.position.copy(P).addScaledVector(d,-.31);const o=.16+.16*Math.sin(t*26);scA.rotation.z=o;scB.rotation.z=-o}
const curveAt=(pts,parent)=>{const c=new THREE.CatmullRomCurve3(pts.map(V));return u=>{u=clamp(u,.001,.99);return[parent.localToWorld(c.getPointAt(u)),c.getTangentAt(u).transformDirection(parent.matrixWorld)]}};

{const sh=new THREE.Shape();sh.moveTo(-.145,0);sh.quadraticCurveTo(-.160,.004,-.150,.026);sh.lineTo(.15,.028);sh.lineTo(.15,0);sh.closePath();const b=new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:.0012,bevelEnabled:false}),stl);b.position.z=-.0006;blade.add(b);const h=new THREE.Mesh(new THREE.BoxGeometry(.11,.022,.016),new THREE.MeshStandardMaterial({color:0x23282b,roughness:.6}));h.position.set(.205,.015,0);blade.add(h);blade.traverse(o=>o.castShadow=true)}
// where each slice comes to rest
const SZ=8.6,LZ=5.0;
const lieAt=(L)=>new THREE.Vector3(BOARDX+(L.c.x+.011)*10,BT+(hL0-L.c.y)*10,LZ+(1.174-L.c.z)*10);
const ORD={t:[0,1,2,3,4,5,6,7,8,9],f:[0,1,2,3,4,5,6,7,8]},SLOT={t:k=>[BOARDX-2.3+(k%3)*2.3,7.5+Math.floor(k/3)*1.72],f:k=>[BOARDX-2.3+(k%3)*2.3,7.7+Math.floor(k/3)*1.92]};
function sliceAll(ax,p){const n=SL[ax].L.length,dt=.88/n;blade.visible=false;SL[ax].L.forEach((L,i)=>{const k=i,t0=.03+k*dt,a=seg(p,t0,t0+dt*.5),b=ease(seg(p,t0+dt*.42,t0+dt*1.35)),A=lieAt(L),[sx,sz]=SLOT[ax](k);
  L.g.position.set(mix(A.x,sx,b),mix(A.y,BT+L.h*5+.006,b)+.8*Math.sin(Math.PI*b),mix(A.z,sz,b));L.g.quaternion.copy(qS).slerp(ax==='t'?qT:qS,b);
  if(p>=t0&&p<t0+dt*.62&&i<n-1){blade.visible=true;if(ax==='t'){blade.rotation.set(0,0,0);blade.position.set(BOARDX+.35*Math.sin(a*8),mix(BT+2.0,BT+.03,ease(a)),LZ+(1.174-L.hi)*10)}else{blade.rotation.set(-Math.PI/2,0,0);blade.position.set(BOARDX+.35*Math.sin(a*8),BT+(hL0-L.hi)*10,mix(LZ+1.35,LZ-1.0,ease(a)))}}})}
/* ---------- one finding at a time: the whole liver and the slice cut through it ---------- */
const FG=new THREE.Group();scene.add(FG);const fL=new THREE.Group(),fS=new THREE.Group();FG.add(fL,fS);const FM=[];
{const m=new THREE.Mesh(GEO.liver,liverMat(false,null));m.castShadow=m.receiveShadow=true;fL.add(m);FM.push(m.material);const g=new THREE.Mesh(GEO.gb,M.gb.material);g.castShadow=true;fL.add(g);fL.userData.gb=g;
 const w=new THREE.Mesh(GEO.slabt5,(()=>{const q=liverMat(false,null,{plain:true});FM.push(q);return q})());w.castShadow=w.receiveShadow=true;fS.add(w);const c=new THREE.Mesh(GEO.capt4,liverMat(true,'t4'));c.receiveShadow=true;c.position.z=-.00005;fS.add(c);FM.push(c.material);
 fL.scale.setScalar(10);fS.scale.setScalar(10);fL.quaternion.copy(qS);fS.quaternion.copy(qT);
 fL.position.set(BOARDX+.11,BT+hL0*8.2,3.62+11.74);fS.position.set(0,0,0);fS.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(w),C=b.getCenter(new THREE.Vector3());fS.position.set(BOARDX-C.x,BT+.005-b.min.y,5.62-C.z);FG.updateMatrixWorld(true)}
const FV={0:new THREE.Color(0xffffff)};
function finding(md,x,sc=1){FM.forEach(m=>{const u=m.userData.L;u.md.value=md;u.fx.value=x;if(m===FM[2]){m.roughness=md===1?mix(.62,.42,x):.62;return}m.roughness=md===1?mix(.5,.30,x):.5;m.clearcoat=md===2||md===9?mix(.5,.25,x):.5});const s=1+(sc-1)*x;fL.scale.set(10*s,8.2*s,10*s);fL.position.y=BT+hL0*8.2*s;fL.position.z=3.62+11.74*s}
const probes=new THREE.Group();FG.add(probes);
const probeRod=(a,b)=>{const d=b.clone().sub(a),L=d.length(),m=new THREE.Mesh(new THREE.CylinderGeometry(.0011,.0011,L,10),stl);m.position.copy(a).addScaledVector(d,.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());m.castShadow=true;return m};
{const e=BUL[1].clone().sub(BUL[0]).normalize();const r1=probeRod(BUL[0].clone().addScaledVector(e,-.085),BUL[1].clone().addScaledVector(e,.004));fL.add(r1);probes.userData.w=[r1];
 const m=STB[0].clone().lerp(STB[1],.5),r2=probeRod(m.clone().addScaledVector(STB[2],-.085),m.clone().addScaledVector(STB[2],.036));fL.add(r2);probes.userData.w.push(r2)}
/* ---------- weighing scale, ruler and stones ---------- */
const scaleG=new THREE.Group();scene.add(scaleG);
{const b=new THREE.Mesh(new THREE.BoxGeometry(2.7,.22,2.5),new THREE.MeshStandardMaterial({color:0xb9c0c2,roughness:.5,metalness:.2}));b.position.set(0,.11,0);const t=new THREE.Mesh(new THREE.BoxGeometry(2.6,.04,2.15),stl.clone());t.material.roughness=.4;t.position.set(0,.25,-.12);
 const cn=document.createElement('canvas');cn.width=512;cn.height=128;const x=cn.getContext('2d');x.fillStyle='#0c1a12';x.fillRect(0,0,512,128);x.fillStyle='#8df5b0';x.font='700 92px ui-monospace,Menlo,Consolas,monospace';x.textAlign='center';x.fillText('1 480 g',256,98);const tx=new THREE.CanvasTexture(cn);tx.colorSpace=THREE.SRGBColorSpace;const d=new THREE.Mesh(new THREE.PlaneGeometry(1.0,.25),new THREE.MeshBasicMaterial({map:tx,toneMapped:false}));d.rotation.x=-Math.PI/2+.0;d.position.set(0,.2215,1.12);
 scaleG.add(b,t,d);scaleG.position.set(BOARDX,BT,4.45);scaleG.traverse(o=>{o.castShadow=o.receiveShadow=true})}
const stones=new THREE.Group();gL.add(stones);for(const[x,y,z,r]of[[-.049,-.066,1.124,.0032],[-.045,-.063,1.129,.0026],[-.053,-.067,1.130,.0028],[-.049,-.060,1.134,.0024]]){const m=new THREE.Mesh(new THREE.DodecahedronGeometry(r,1),ph(0x8a7a34,{roughness:.6}));m.position.set(x,y,z);m.castShadow=true;stones.add(m)}
const ties=new THREE.Group();root.add(ties);const tie=(p,d,r)=>{const m=new THREE.Mesh(new THREE.TorusGeometry(r,.0009,8,28),ph(0xf4f4ee));m.position.set(...p);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),V(d).normalize());ties.add(m)};
tie([.0025,-.003,1.226],[0,.35,1],.0078);tie([.0022,-.001,1.232],[0,.35,1],.0078);tie([.030,-.026,1.121],[.5,-.2,1],.0118);

/* ---------- which parts show in each step ---------- */
const all=(ks,v)=>Object.fromEntries(ks.map(k=>[k,v])),gh=(ks,v)=>all(ks.map(k=>'g:'+k),v);
const LIG=['falc','corU','corL','triL','teres'],HD=['pv','pvi','ha','bd','cy'],XHD=['xpv','xpvi','xha','xhai','xgd','xbd','xbdi','xcy'],UP=['stomach','duod','panc','spleen','oesA','splV','splA','smv'],LU_=['liver','gb','ivcL','ivcLi'];
const BACKG={kidR:1,kidL:1,adrR:1,adrL:1,colA:1,colT:1,colD:1,colS:1,jej:1,aorta:1,ivcB:1,spine:1,ribs:1,dia:1,skin:1};
const CHEST={...all(LUNGS,1),peri:1,ivcT:1,oesT:1};
const BODY={drape:1,...BACKG,...CHEST,...all(LU_,1),...all(UP,1),...all(HD,1),lom:1,...all(LIG,1)};
const TWO={wcam:[[.0,1,.34],[BOARDX,BT+.1,4.62],2.12],dur:5,pose:'sup',find:1,op:p=>({})};
const TWO_=0,F=(md,o={})=>({...TWO,md,...o});
const SCN=[
 {pose:'up',cam:[[-.12,-1,.10],[0,-.01,1.16],3.4],op:p=>({...gh(['skin'],.5),...gh(['ribs'],.16),...gh(['spine'],.12),...gh(LUNGS,.12),...gh(['stomach'],.32),liver:1,gb:1})},
 {pose:'up',cam:[[-.30,-1,.12],[-.008,-.02,1.185],1.98],dur:6,op:p=>({...gh(['skin'],.16*(1-seg(p,.1,.4))),ribs:mix(1,.0,seg(p,.35,.75)),...gh(['ribs'],.55*seg(p,.35,.7)),spine:mix(1,.0,seg(p,.35,.75)),...gh(['spine'],.16*seg(p,.35,.75)),...gh(['dia'],.0),...gh(LUNGS,.24*seg(p,.5,.85)),liver:1,gb:1,...gh(['stomach'],.35*seg(p,.5,.85))})},
 {pose:'up',cam:[[-.10,-1,.10],[-.011,-.03,1.172],1.36],op:p=>({liver:1,gb:1,falc:1,teres:1,ivcL:1,ivcLi:1})},
 {pose:'up',cam:[[-.22,1,.62],[-.012,-.01,1.195],1.36],bare:1,op:p=>({liver:1,gb:1,...all(LIG,1),ivcL:1,ivcLi:1,ivcT:0})},
 {pose:'up',cam:[[-.42,-1,.16],[.0,-.02,1.245],2.0],dur:7,op:p=>{const s=1-seg(p,.25,.6);return{liver:1,gb:1,dia:1-seg(p,.05,.28)*.0-1*seg(p,.55,.9),...gh(['dia'],1.1*seg(p,.55,.9)),...all(LUNGS,s),...gh(LUNGS,.5*(1-s)),peri:1-.0*s,spine:.0,...gh(['spine'],.14),stomach:0,ivcT:1}}},
 {pose:'up',cam:[[-.05,-.20,-1],[-.011,-.03,1.165],1.50],dur:8,lift:1,op:p=>{const a=1-seg(p,.30,.55);return{liver:1,gb:1,ivcL:1,ivcLi:1,teres:1,stomach:a,duod:a,colA:a,colT:a,kidR:a,adrR:a,oesA:a}}},
 {pose:'up',cam:[[-.20,-1,-.42],[-.014,-.045,1.158],.82],lift:2,op:p=>({liver:1,gb:1,duod:1,panc:1,...gh(['stomach'],.55),...all(XHD,1),smv:1,splV:1,ivcL:1,ivcB:1,aorta:1})},
 {pose:'up',cam:[[-.12,-1,.12],[-.011,-.03,1.172],1.34],dur:9,tree:1,op:p=>({...gh(['liver'],.75),...gh(['gb'],.35),pvT:1,pv:1,smv:0,haT:seg(p,.45,.6),bdT:seg(p,.45,.6),ha:seg(p,.45,.6),bd:seg(p,.45,.6),hvT:1,ivcL:1,ivcLi:1,gb:0})},
 {pose:'up',cam:[[-.12,-1,.14],[-.011,-.03,1.190],1.95],dur:6,segs:1,op:p=>({...all([1,2,3,4,5,6,7,8].map(i=>'seg'+i),1)})},
 {pose:'sup',cam:[[.02,-1,-.30],[0,-.05,1.13],2.15],dur:7,op:p=>({...BODY,gom:1-seg(p,.35,.6)})},
 {pose:'sup',cam:[[-.05,-1,-.34],[-.006,-.05,1.165],1.55],wcam2:[[0,1,.36],[-2.75,-.6,5.0],3.7],at2:.70,dur:18,m1:1,op:p=>({...BODY,falc:1-seg(p,.13,.16),teres:1-seg(p,.03,.06),corU:1-seg(p,.55,.62),corL:1-seg(p,.55,.62),triL:1-seg(p,.36,.42),lom:1-seg(p,.22,.28)})},
 {pose:'sup',cam:[[.02,-1,-.34],[.004,-.05,1.155],1.75],wcam2:[[0,1,.36],[-2.95,-.6,5.1],3.85],at2:.62,dur:16,m2:1,op:p=>({...BODY,colT:1-seg(p,.05,.15),jej:1-.0*seg(p,.05,.15),falc:0,teres:0,corU:1-seg(p,.36,.44),corL:1-seg(p,.36,.44),triL:1-seg(p,.36,.44)})},
 {pose:'sup',wcam:[[.10,1,.42],[BOARDX+.10,BT+.9,4.75],1.32],dur:16,hd:1,op:p=>({...all(LU_,1),...all(UP,1),...all(XHD,1)})},
 {pose:'sup',wcam:[[.0,1,.55],[BOARDX,BT+.5,4.55],1.85],dur:7,wt:1,op:p=>({liver:1,gb:1,ivcL:1,ivcLi:1})},
 {pose:'sup',wcam:[[.0,1,.36],[BOARDX,BT,8.6],4.9],wcam2:[[0,1,.26],[BOARDX,BT,10.05],3.75],dur:22,sl:'t',op:p=>({})},
 {pose:'sup',wcam:[[.0,1,.36],[BOARDX,BT,8.4],4.8],wcam2:[[0,1,.26],[BOARDX,BT,9.6],3.6],dur:20,sl:'f',op:p=>({})},
 {pose:'sup',wcam:[[.0,1,.16],[BOARDX,BT+.1,5.62],1.32],find:1,md:0,one:1,op:p=>({})},
 F(1,{sc:1.07}),F(2,{sc:.90}),F(3),F(4),F(5,{sc:1.06}),
 {pose:'sup',cam:[[-.10,-1,-.36],[-.022,-.05,1.14],1.65],dur:7,insitu:6,op:p=>({...BODY,falc:.0,lom:1,blood:1})},
 F(6),F(7),F(8,{probe:1,dur:7}),F(9),
 {pose:'up',cam:[[-.12,-1,.10],[0,-.02,1.17],2.2],op:p=>({...gh(['skin'],.4),...gh(['ribs'],.16),...gh(['spine'],.12),...gh(['stomach','spleen'],.4),...gh(['dia'],.3),liver:1,gb:1,...all(HD,1)})}
];
const DUR=SCN.map(s=>s.dur||0);
const TILT=Q(-.42,0,0),HLC=new THREE.Vector3(-.0195,-.041,1.163);
const liverP=(k)=>M.liver.material.userData.L[k];
const cutC=(pts,parent)=>{const c=new THREE.CatmullRomCurve3(pts.map(V));return u=>{u=clamp(u,.002,.998);return[parent.localToWorld(c.getPointAt(u)),c.getTangentAt(u).transformDirection(parent.matrixWorld)]}};
const cFal=cutC(META.sh.falc.map(p=>[p[0],p[1]-.012,p[2]]),root),cTer=cutC([[-.012,-.098,1.128],[.012,-.098,1.128]],root),cHd=cutC([[-.034,-.052,1.151],[-.018,-.055,1.150],[.006,-.052,1.150]],root),cTri=cutC(META.sh.triL.map(p=>[p[0],p[1]-.002,p[2]+.004]),root),cCor=cutC(META.sh.corU.map(p=>[p[0]*1.05,p[1]-.01,p[2]+.004]),root);
const hdc={iv:null};
let clock=0,gliding=false;
function setState(i,p,instant,dt){
 const s=SCN[i];room.visible=s.pose!=='up';setPose(s.pose);scalpel.visible=sciss.visible=blade.visible=false;
 U.win.value=s.pose==='sup'?1:0;U.rib.value=s.pose==='sup'?1:0;U.diaC.value=s.pose==='sup'?1:i===4?0:0;U.gbO.value=s.wt?ease(seg(p,.45,.85)):0;stones.visible=!!s.wt&&p>.5;
 for(const k of LUNGS)M[k].position.set((/R$/.test(k)?-1:1)*(s.pose==='sup'?.012:0),s.pose==='sup'?.012:0,0);
 // liver unit and block
 gL.scale.set(1,s.wt?.82:1,1);gL.quaternion.identity();gL.position.set(0,0,0);gU.quaternion.identity();gU.position.set(0,0,0);
 if(s.lift===2)gL.position.z=STR;
 if(s.m1){const u=seg(p,.70,1);if(u>0){if(u<.15){}fly(gL,QI,T1a,u)}else gL.position.y=-.012*ease(seg(p,.16,.5))}
 if(s.m2){const u=seg(p,.62,1);if(u>0){fly(gL,QF,T2a,u,.26);gU.quaternion.copy(gL.quaternion);gU.position.copy(gL.position)}}
 if(s.hd){pose3(gU,QF,T2.x,T2.y,T2.z);const d=new THREE.Vector3(0,0,STR);pose3(gL,QF,T2.x+d.x,T2.y,T2.z+d.z)}
 if(s.wt){const u=ease(seg(p,0,.30));pose3(gL,QI,T1.x,FLOOR-.027-hL0*.82-.12*(1-u),T1.z+(1.62-.445)-1.174)}
 root.updateMatrixWorld(true);
 ties.visible=!!s.m2&&p>.16&&p<.66;ties.children.forEach((t,n)=>t.visible=p>.18+n*.05);
 // incisions made with a blade or scissors
 const w=(c,a,b,f)=>{if(p>a&&p<b){const[P,T]=c(seg(p,a,b));f(P,T,clock||p*12)}};
 if(s.m1){w(cTer,.01,.06,knife);w(cFal,.07,.16,knife);w(cHd,.20,.30,shears);w(cTri,.34,.43,knife)}
 ivS.o.value=s.hd?seg(p,.04,.20):0;pvS.o.value=s.hd?seg(p,.24,.44):0;haS.o.value=s.hd?seg(p,.50,.66):0;bdS.o.value=s.hd?seg(p,.72,.94):0;
 if(s.hd){const g=(P,par,a,b)=>w(cutC(P.filter((_,n)=>n%4===0).map(q=>[q[0],q[1]+q[3],q[2]]),par),a,b,shears);g(IV.filter(q=>q[2]>1.165&&q[2]<1.250),gL,.04,.20);g(FL(st(HDL.pv)),gU,.24,.44);g(FL(st(HDL.ha)),gU,.50,.66);g(FL(st(HDL.bd)),gU,.72,.94)}
 // liver shader state
 liverP('md').value=s.insitu||0;liverP('fx').value=s.insitu?1:0;liverP('imp').value=s.lift===1?ease(seg(p,.40,.75)):0;liverP('bareK').value=s.bare?1:0;
 if(s.insitu)M.blood.position.set(0,mix(.050,-.050,ease(p)),0);
 if(s.segs){const e=ease(seg(p,.1,.9)),D=[[.05,.2,2.3],[1,0,.35],[1,-.2,-.35],[.12,-.55,.05],[-.5,-.35,-.55],[-1,.15,-.6],[-1,.55,.25],[-.45,-.1,.75]];D.forEach((d,n)=>M['seg'+(n+1)].position.set(...d.map(v=>v*.034*e)))}
 if(s.tree){const n=M.pvT.geometry.index.count,m=M.hvT.geometry.index.count;M.pvT.geometry.setDrawRange(0,Infinity);M.hvT.geometry.setDrawRange(0,Infinity)}
 for(const ax of['t','f'])SL[ax].g.visible=s.sl===ax;if(s.sl)sliceAll(s.sl,p);
 FG.visible=!!s.find;if(s.find){finding(s.md,s.dur?ease(seg(p,.12,.8)):0,s.sc||1);fL.visible=!s.one;const pr=probes.userData.w;pr.forEach((r,n)=>{r.visible=!!s.probe&&p>.72})}
 scaleG.visible=!!s.wt;
 const T=s.op(p),k=instant?1:1-Math.exp(-dt*7);
 gliding=false;for(const n in OP){const t=T[n]||0;let v=OP[n]+(t-OP[n])*k;if(Math.abs(v-t)<.004)v=t;else gliding=true;OP[n]=v;if(n[1]===':'&&n[0]==='g'){const m=GH[n.slice(2)];m.visible=v>0;m.material.uniforms.a.value=v}
  else{const m=M[n],on=v>.002;m.visible=on;if(!on)continue;const mt=m.material,tr=v<.985;if(mt.transparent!==tr){mt.transparent=tr;mt.needsUpdate=true}mt.opacity=v;mt.depthWrite=v>.5;m.castShadow=v>.6;if(n==='skin')m.children[0].visible=v>.5}}
}
/* ---------- camera ---------- */
let camA=null;
function area(){const W=innerWidth,H=innerHeight;if(W<=820){const c=$('card').offsetHeight+62;return{x0:6,x1:W-6,y0:78,y1:Math.max(H*.4,H-c)}}
 const l=$('steps').getBoundingClientRect().right+10,c=$('card').getBoundingClientRect();let r=W-$('tools').offsetWidth-24;if(c.height>H*.33||pk>=0)r=Math.min(r,c.left-10);return{x0:l,x1:r,y0:44,y1:H-34}}
function offs(){const W=innerWidth,H=innerHeight,f=area();camera.aspect=W/H;camera.setViewOffset(W,H,W/2-(f.x0+f.x1)/2,H/2-(f.y0+f.y1)/2,W,H);camera.updateProjectionMatrix()}
function viewOf(i){const s=SCN[i],pq=POSE[s.pose];let D,T,r;const wc=s.wcam2&&prog>=(s.at2||.94)?s.wcam2:s.wcam;if(wc){D=V(wc[0]).normalize();T=V(wc[1]);r=wc[2]}else{D=V(s.cam[0]).normalize().applyQuaternion(pq[0]);T=V(s.cam[1]);T.multiplyScalar(10).applyQuaternion(pq[0]).add(pq[1]);r=s.cam[2]}
 const f=area(),vh=Math.tan(THREE.MathUtils.degToRad(camera.fov/2)),h=Math.atan(vh*Math.min((f.x1-f.x0)/innerHeight*1.0,(f.y1-f.y0)/innerHeight));return[T.clone().addScaledVector(D,r/Math.sin(h)*.98),T]}
function light(i){const p=SCN[i].pose,T=viewOf(i)[1],c=key.shadow.camera,w=p==='up'?6:4.5;Object.assign(c,{left:-w,right:w,top:w,bottom:-w,near:1,far:30});c.updateProjectionMatrix();key.target.position.copy(T);key.position.copy(T).add(p==='up'?new THREE.Vector3(3,5,SCN[i].cam[0][1]>0?-9:9):new THREE.Vector3(2.5,11,-2.5))}
function goCam(i,now){offs();const[P,T]=viewOf(i);light(i);if(now){camera.position.copy(P);controls.target.copy(T);controls.update();camA=null;return}camA={p0:camera.position.clone(),t0:controls.target.clone(),P,T,s:performance.now()}}

/* ---------- labels: columns either side, with leader lines ---------- */
// surface points are searched for once and then remembered
function find(a,sp){const k=a[0],q=a.slice(2).split(',').map(Number);
 if(k==='a')return[sp==='F'?fL:gL,front(q[0],q[1])];if(k==='p')return[sp==='F'?fL:gL,back(q[0],q[1])];
 if(k==='u'){let b=null,d=9;for(let i=0;i<LP.count;i++){if(LN.getZ(i)>-.1)continue;const e=Math.hypot(LP.getX(i)-q[0],LP.getY(i)-q[1]);if(e<d){d=e;b=i}}return[gL,new THREE.Vector3().fromBufferAttribute(LP,b)]}
 if(k==='g'){const m=M['seg'+q[0]],g=m.geometry;g.computeBoundingBox();const c=g.boundingBox.getCenter(new THREE.Vector3());let b=0,e=9;const p=g.attributes.position;for(let i=0;i<p.count;i++){const d=Math.hypot(p.getX(i)-c.x,p.getZ(i)-c.z)+(p.getY(i)-c.y)*.6;if(d<e){e=d;b=i}}return[m,new THREE.Vector3().fromBufferAttribute(p,b)]}}
const AC=new Map();
function anchor(a,sp){
 if(typeof a==='string'&&'apug'.includes(a[0])){let r=AC.get(a+(sp||''));if(!r){r=find(a,sp);AC.set(a+(sp||''),r)}return r[0].localToWorld(r[1].clone())}
 if(Array.isArray(a)){const v=V(a);return(sp==='L'?gL:sp==='U'?gU:root).localToWorld(v)}
 const k=a[0],q=a.slice(2).split(',').map(Number);
  if(k==='c')return fS.localToWorld(new THREE.Vector3(q[0],q[1],ZC-.0004));
 if(k==='s'){const L=SL[SCN[cur].sl].L[q[0]];return L.g.localToWorld(new THREE.Vector3(q[1],q[2],q[3]).sub(L.c))}
 return V(q)}
const labs=$('labs'),lines=$('lines');let LB_=[];const _p=new THREE.Vector3();
function mkLabels(){unpick();labs.textContent='';lines.textContent='';const small=innerWidth<=820;LB_=(STEPS[cur].lb||[]).map((l,i)=>{const d=document.createElement('button');d.type='button';d.textContent=small?i+1:l[0];d.setAttribute('aria-label',l[0]+': explain');if(small)d.className='num';d.onclick=()=>pk===i?unpick(true):pick(i);labs.appendChild(d);const g=document.createElementNS('http://www.w3.org/2000/svg','g');g.innerHTML='<line stroke="#fff" stroke-opacity=".7" stroke-width="1"/><circle class="ring" r="22"/><circle r="3" fill="#e8b04a" stroke="#17120a"/>';lines.appendChild(g);return{l,d,g,w:d.offsetWidth,h:d.offsetHeight}});
 $('cNum').innerHTML=small?(STEPS[cur].lb||[]).map((l,i)=>`<li><button type="button"><b>${i+1}</b> ${l[0]}</button></li>`).join(''):'';$('cNum').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>pick(i));$('hint').textContent=small?'Tap a number on the model to see what that part is.':'Click a label on the model to see what that part is.'}
function drawLabels(){if(!LB_.length)return;const f=area(),W=innerWidth,H=innerHeight,small=W<=820,s=SCN[cur],mv=pk<0&&prog<.93&&DUR[cur]>0;
 // during play, follow-the-clot steps keep only the moving label until the end
 const vis=[];LB_.forEach((o,i)=>{let ok=!camA||!mv;if(mv)ok=false;const a=ok?anchor(o.l[1],o.l[2]):null;if(a){_p.copy(a).project(camera);o.x=(_p.x+1)/2*W;o.y=(1-_p.y)/2*H;ok=_p.z<1&&o.x>f.x0-10&&o.x<f.x1+10&&o.y>f.y0-6&&o.y<f.y1+20}o.on=!!a&&ok;o.d.style.display=o.g.style.display=o.on?'':'none';if(o.on)vis.push(o)});
 if(!vis.length)return;vis.forEach(o=>{const c=o.g.children[1];c.setAttribute('cx',o.x);c.setAttribute('cy',o.y)});
 if(small){ // number badges, pushed apart when they would sit on each other
  vis.forEach(o=>{const q=o.d.classList.contains('sel');o.w=o.d.offsetWidth;o.h=o.d.offsetHeight;o.bx=q?clamp(o.x,o.w/2+8,W-o.w/2-8):clamp(o.x+17,22,W-22);o.by=q?o.y-38:o.y-17;o.q=q});
  for(let n=0;n<8;n++)for(let i=0;i<vis.length;i++)for(let j=i+1;j<vis.length;j++){const a=vis[i],b=vis[j],mx=(a.w+b.w)/2+4,my=(a.h+b.h)/2+4,dx=b.bx-a.bx,dy=b.by-a.by;if(Math.abs(dx)>=mx||Math.abs(dy)>=my)continue;const y=my-Math.abs(dy)<=mx-Math.abs(dx),k=y?(dy<0?-1:1)*(my-Math.abs(dy)):(dx<0?-1:1)*(mx-Math.abs(dx)),ka=a.q?0:b.q?1:.5;if(y){a.by-=k*ka;b.by+=k*(1-ka)}else{a.bx-=k*ka;b.bx+=k*(1-ka)}}
  vis.forEach(o=>{o.d.style.transform=`translate(${(o.bx-o.w/2).toFixed(1)}px,${(o.by-o.h/2).toFixed(1)}px)`;const L=o.g.firstChild;L.setAttribute('x1',o.x);L.setAttribute('y1',o.y);L.setAttribute('x2',o.bx);L.setAttribute('y2',o.by);o.g.lastChild.setAttribute('cx',o.x);o.g.lastChild.setAttribute('cy',o.y)});return}
 const cx=vis.reduce((a,o)=>a+o.x,0)/vis.length,minx=Math.min(...vis.map(o=>o.x)),maxx=Math.max(...vis.map(o=>o.x));
 for(const side of[-1,1]){const g=vis.filter(o=>(o.x<=cx?-1:1)===side).sort((a,b)=>a.y-b.y);if(!g.length)continue;const gap=46;let y=-1e9;g.forEach(o=>{o.ly=Math.max(o.y,y+o.h+6);y=o.ly});const over=Math.max(0,y-(f.y1-14));let yy=1e9;for(let i=g.length-1;i>=0;i--){g[i].ly=Math.min(g[i].ly,(i===g.length-1?f.y1-14:1e9),yy-g[i].h-6);yy=g[i].ly}
  g.forEach(o=>{const lx=side<0?clamp(minx-gap-o.w,f.x0+4,f.x1-o.w):clamp(maxx+gap,f.x0,f.x1-o.w-4);o.d.style.transform=`translate(${lx.toFixed(1)}px,${(o.ly-o.h/2).toFixed(1)}px)`;const L=o.g.firstChild;L.setAttribute('x1',o.x);L.setAttribute('y1',o.y);L.setAttribute('x2',side<0?lx+o.w:lx);L.setAttribute('y2',o.ly);o.g.lastChild.setAttribute('cx',o.x);o.g.lastChild.setAttribute('cy',o.y)})}}

/* ---------- tap a label: the part lights up, the camera moves in, the card explains it ---------- */
let pk=-1;const GLOW=[],ZOOM={14:.42,15:.42};
const glowMat=()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,uniforms:{c:{value:new THREE.Vector3()},r:{value:0},t:{value:0},b:{value:.16}},
 vertexShader:'varying vec3 n,v,w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;vec4 m=viewMatrix*q;n=normalize(normalMatrix*normal);v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}',
 fragmentShader:'uniform vec3 c;uniform float r,t,b;varying vec3 n,v,w;void main(){float e=pow(1.-abs(dot(normalize(n),normalize(v))),1.4),k=r>0.?1.-smoothstep(r*.65,r,distance(w,c)):1.;gl_FragColor=vec4(1.,.80,.36,k*min(.92,b+.62*e)*(.86+.14*sin(t*3.6)));\n#include <colorspace_fragment>\n}'});
function glow(keys,r,c){(keys||[]).forEach(k=>{const m=k==='@L'?fL.children[0]:k==='@C'?fS.children[1]:M[k],h=new THREE.Mesh(m.geometry,glowMat());h.position.copy(m.position);h.quaternion.copy(m.quaternion);h.scale.copy(m.scale);h.renderOrder=30;h.userData.of=m;h.material.uniforms.c.value.copy(c);h.material.uniforms.r.value=(r||0)*10;if(/^(pv|hv|ha|bd|cy|x|ivc|teres|falc|cor|tri)/.test(k))h.material.uniforms.b.value=.62;else if(cur>8)h.material.uniforms.b.value=.26;m.parent.add(h);GLOW.push(h)})}
function unglow(){GLOW.forEach(h=>{h.parent.remove(h);h.material.dispose()});GLOW.length=0}
function sized(){document.documentElement.style.setProperty('--cardh',$('card').offsetHeight+'px')}
function unpick(back){if(pk<0)return;const o=LB_[pk],small=innerWidth<=820;if(o){o.d.classList.remove('sel');o.g.classList.remove('sel');if(small){o.d.textContent=pk+1;o.d.className='num'}}
 pk=-1;unglow();$('card').classList.remove('picked');document.body.classList.remove('picking');sized();if(back){goCam(cur);if(o)o.d.focus({preventScroll:true})}}
function pick(i,now){const n=LB_.length;if(!n)return;i=(i+n)%n;unpick();
 if(prog<1){prog=1;scrub.value=1000}playing=false;icon();setState(cur,prog,true,0);root.updateMatrixWorld(true);
 const o=LB_[i],[txt,keys,r]=INFO[cur][i],T=anchor(o.l[1],o.l[2]).clone();pk=i;o.d.className='sel';o.d.textContent=o.l[0];o.g.classList.add('sel');o.w=o.d.offsetWidth;o.h=o.d.offsetHeight;
 $('pN').textContent=i+1;$('pT').textContent=o.l[0];$('pD').textContent=txt;$('pC').textContent=(i+1)+' of '+n;$('card').classList.add('picked');$('card').scrollTop=0;document.body.classList.add('picking','hinted');sized();
 glow(keys,r,T);offs();const[P0,T0]=viewOf(cur),dir=camera.position.clone().sub(controls.target).normalize(),P=T.clone().addScaledVector(dir,P0.distanceTo(T0)*(ZOOM[cur]||(r?.5:.66)));
 if(now){camera.position.copy(P);controls.target.copy(T);controls.update();camA=null}else camA={p0:camera.position.clone(),t0:controls.target.clone(),P,T,s:performance.now()}}
$('pX').onclick=()=>unpick(true);$('pB').onclick=()=>pick(pk-1);$('pF').onclick=()=>pick(pk+1);

/* ---------- page controls ---------- */
const nav=$('steps');nav.innerHTML=STEPS.map((s,i)=>(s.g?`<div class="grp">${s.g}</div>`:'')+`<button data-i="${i}" aria-label="${s.t}"><b>${i}</b><span>${s.t}</span></button>`).join('');
const btns=[...nav.querySelectorAll('button')];btns.forEach(b=>b.onclick=()=>go(+b.dataset.i,true));
let cur=0,prog=0,playing=false;const scrub=$('scrub'),playB=$('play'),icon=()=>playB.innerHTML=playing?'&#10074;&#10074;':'&#9654;';
function card(){const s=STEPS[cur];$('cK').textContent=s.k;$('cT').textContent=s.t;$('cTerm').textContent=s.term;$('cTxt').textContent=s.txt;$('cNote').textContent=s.note||'';$('cNote').style.display=s.note?'':'none';
 $('cLook').innerHTML=(s.look||[]).map(([a,b])=>`<li><b>${a}</b> ${b}</li>`).join('');$('cLook').style.display=s.look?'':'none';$('card').scrollTop=0;
 btns.forEach((b,i)=>{b.classList.toggle('on',i===cur);b.classList.toggle('done',i<cur)});btns[cur].scrollIntoView({block:'nearest',inline:'nearest'});mkLabels();
 const dis=!DUR[cur];playB.style.visibility=scrub.style.visibility=dis?'hidden':'';document.documentElement.style.setProperty('--cardh',$('card').offsetHeight+'px')}
$('tLic').onclick=()=>$('lic').showModal();$('licX').onclick=()=>$('lic').close();$('lic').onclick=e=>{if(e.target===$('lic'))$('lic').close()};
let voiceOn=false,tour=false,narrDone=true,aud=null,tok=0,tourAt=0;
function stopNarr(){tok++;if(aud){aud.pause();aud=null}try{speechSynthesis.cancel()}catch(e){}}
function speak(i,k){if(!('speechSynthesis'in window)){narrDone=true;return}const q=SAY[i].replace(/\s+/g,' ').split(/(?<=[.!?])\s+/);let n=0;const nx=()=>{if(k!==tok)return;if(n>=q.length){narrDone=true;return}const u=new SpeechSynthesisUtterance(q[n++]);u.lang='en-GB';u.rate=.9;u.onend=()=>setTimeout(nx,400);speechSynthesis.speak(u)};nx()}
function narrate(i){stopNarr();narrDone=true;if(!voiceOn)return;narrDone=false;const k=tok,a=new Audio('audio/s'+i+'.mp3');aud=a;const bad=()=>{if(k===tok&&aud===a){aud=null;speak(i,k)}};a.onended=()=>{if(k===tok)narrDone=true};a.onerror=bad;a.play().catch(e=>{if(e.name!=='AbortError')bad()})}
$('tVoice').onchange=e=>{voiceOn=e.target.checked;if(voiceOn)narrate(cur);else{stopNarr();narrDone=true;if(tour)setTour(false)}};
function setTour(on){tour=on;tourAt=0;$('tTour').innerHTML=on?'&#10074;&#10074; Stop tour':'&#9654; Guided tour';$('tTour').setAttribute('aria-pressed',on);if(on){voiceOn=true;$('tVoice').checked=true;const c=cur===STEPS.length-1?0:cur;cur=-1;go(c,true)}else{stopNarr();narrDone=true}}
$('tTour').onclick=()=>setTour(!tour);
function go(i,play){const was=cur,wp=cur>=0?SCN[cur].pose:'';cur=clamp(i,0,STEPS.length-1);prog=DUR[cur]?0:1;tourAt=0;if(was!==cur)narrate(cur);card();const jump=wp!==SCN[cur].pose;goCam(cur,jump);if(jump)setState(cur,prog,true,0);playing=!!play&&DUR[cur]>0;if(matchMedia('(prefers-reduced-motion:reduce)').matches&&!tour){playing=false;prog=1}scrub.value=prog*1000;icon()}
playB.onclick=()=>{if(prog>=1)prog=0;playing=!playing;icon()};scrub.oninput=()=>{prog=scrub.value/1000;playing=false;icon()};
$('prev').onclick=()=>go(cur-1,true);$('next').onclick=()=>go(cur+1,true);$('tView').onclick=()=>{unpick();goCam(cur)};
$('tLabels').onchange=e=>{if(!e.target.checked&&pk>=0)unpick(true);document.body.classList.toggle('nolabels',!e.target.checked);sized()};
$('tPan').onchange=e=>{const o=e.target.checked;controls.mouseButtons.LEFT=o?THREE.MOUSE.PAN:THREE.MOUSE.ROTATE;controls.mouseButtons.RIGHT=o?THREE.MOUSE.ROTATE:THREE.MOUSE.PAN};
renderer.domElement.addEventListener('pointerdown',()=>camA=null);
addEventListener('keydown',e=>{if($('lic').open)return;if(pk>=0){if(e.key==='Escape')return unpick(true);if(e.key==='ArrowRight')return pick(pk+1);if(e.key==='ArrowLeft')return pick(pk-1);if(e.key===' ')return}if(e.target.tagName==='INPUT'&&e.target.type==='range')return;if(e.key==='ArrowRight')go(cur+1,true);if(e.key==='ArrowLeft')go(cur-1,true);if(e.key===' '&&e.target.tagName!=='BUTTON'){e.preventDefault();playB.click()}});
$('cFold').onclick=()=>{const f=$('card').classList.toggle('folded');$('cFold').textContent=f?'Show text':'Hide text';document.documentElement.style.setProperty('--cardh',$('card').offsetHeight+'px');goCam(cur)};
let rz;addEventListener('resize',()=>{renderer.setSize(innerWidth,innerHeight);offs();clearTimeout(rz);rz=setTimeout(()=>{const k=pk;card();goCam(cur,true);if(k>=0)pick(k,true)},150)});

function frame(dt,inst_){setState(cur,prog,inst_,dt);GLOW.forEach(h=>{h.geometry=h.userData.of.geometry;h.material.uniforms.t.value=clock});if(FAST)controls.update();renderer.render(scene,camera);drawLabels()}
const FULL=()=>Math.min(devicePixelRatio,2),SOFT=()=>Math.max(.8,FULL()*.66);
let last=performance.now(),soft=false,still=0,drew=false,held=false;const pv=new THREE.Vector3();const slow=[];
const sharp=on=>{if(soft!==on)return;soft=!on;renderer.setPixelRatio(on?FULL():SOFT());frame(0,false);wake(2)};
if(!FAST){renderer.shadowMap.autoUpdate=false;addEventListener('pointerdown',()=>held=true,true);for(const e of['pointerup','pointercancel','blur'])addEventListener(e,()=>held=false,true);for(const e of['click','input','change','keydown','pointerdown','wheel','resize','focus'])addEventListener(e,()=>wake(),{capture:true,passive:true});
 document.addEventListener('visibilitychange',()=>{slow.length=0;wake()});renderer.domElement.addEventListener('webglcontextrestored',()=>wake())}
function loop(now){const gap=now-last,dt=Math.min(.1,gap/1000);last=now;clock=now/1000;
 if(playing){const was=prog;prog=Math.min(1,prog+dt/DUR[cur]);{const A2=SCN[cur].at2||.94;if(SCN[cur].wcam2&&was<A2&&prog>=A2)goCam(cur)}scrub.value=prog*1000;wake(2);if(prog>=1){playing=false;icon()}}
 if(tour&&narrDone&&prog>=1&&pk<0){if(!tourAt)tourAt=now+1200;else if(now>tourAt){if(cur<STEPS.length-1)go(cur+1,true);else setTour(false)}}
 if(camA){const k=ease((now-camA.s)/1400);camera.position.lerpVectors(camA.p0,camA.P,k);controls.target.lerpVectors(camA.t0,camA.T,k);wake(2);if(k>=1)camA=null}
 if(drew){slow.push(gap>38);if(slow.length>12)slow.shift();if(!soft&&slow.length===12&&slow.filter(Boolean).length>8)sharp(false)} // time taken by the frame just drawn
 // the glide after a drag lasts the same time on every device, and ends once it is too small to see
 controls.dampingFactor=1-Math.pow(.95,Math.min(gap,250)*.06);pv.copy(camera.position);let turned=controls.update();
 if(turned&&!held&&!camA&&pv.distanceTo(camera.position)<.0006*camera.position.distanceTo(controls.target)){controls.enableDamping=false;controls.update();controls.enableDamping=true}
 const parts=need>0||gliding,busy=turned||parts||GLOW.length>0;
 if(busy){ // shadows are redrawn only when parts move, not when the viewer merely turns the model
  if(parts)renderer.shadowMap.needsUpdate=true;if(need>0)need--;frame(dt,false);
  drew=true;still=now}
 else{drew=false;if(now-still>250){slow.length=0;if(soft)sharp(true)}}
 requestAnimationFrame(loop)}
$('loading').remove();
if(FAST){window.__shot=(i,p)=>{cur=i;prog=p;clock=0;card();goCam(i,true);frame(0,true);frame(0,true)};window.__go=go;window.__pick=i=>{i<0?unpick(true):pick(i,true);frame(0,true);frame(0,true)};window.__n=()=>LB_.map(o=>[o.l[0],o.on,Math.round(o.x),Math.round(o.y)]);window.__ready=true}
else{prog=1;card();goCam(0,true);setState(0,1,true,0);requestAnimationFrame(loop)}
