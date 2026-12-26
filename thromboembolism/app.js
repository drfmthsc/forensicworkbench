// Code © 2026 Dr Harvinder Singh Chhabra, CC BY-NC-ND 4.0. Uses three.js (MIT).
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {META,default as B64} from './model.js';
import {STEPS} from './steps.js?v=3';
import {INFO} from './labels.js?v=3';
import {SAY} from './narration.js?v=2';
import {SLAB,default as SB64} from './slabs.js';

const $=id=>document.getElementById(id),params=new URLSearchParams(location.search),FAST=params.has('fast');
const V=a=>new THREE.Vector3(a[0],a[1],a[2]);
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),seg=(p,a,b)=>clamp((p-a)/(b-a)),mix=(a,b,t)=>a+(b-a)*t;
const ease=x=>{x=clamp(x);return x<.5?2*x*x:1-(-2*x+2)**2/2},sst=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
$('lbar').style.width='40%';

/* ---------- renderer. World unit = 10 cm; the body is stored in metres (x = body's left, y = back, z = up) ---------- */
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:FAST});
renderer.setPixelRatio(FAST?1:Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight);
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.86;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;$('view').appendChild(renderer.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color(0x0d1012);
scene.environment=new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(),.04).texture;scene.environmentIntensity=.42;
const camera=new THREE.PerspectiveCamera(35,innerWidth/innerHeight,.05,200);
const controls=new OrbitControls(camera,renderer.domElement);
Object.assign(controls,{enableDamping:true,minDistance:.5,maxDistance:60,screenSpacePanning:true,zoomToCursor:true});
scene.add(new THREE.HemisphereLight(0xf3efe8,0x262a2c,.65));
const key=new THREE.DirectionalLight(0xfff1e2,2.1);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.0005;key.shadow.normalBias=.012;scene.add(key,key.target);
const rim=new THREE.DirectionalLight(0xbfd4ff,.7);rim.position.set(-6,4,-6);scene.add(rim);

const TOP=-1.32,BOARDX=-7.2,BT=TOP+.08;
const steel=new THREE.MeshStandardMaterial({color:0x474e53,metalness:.55,roughness:.5});
const room=new THREE.Group();scene.add(room);
const box=(w,h,d,m,x,y,z)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);b.position.set(x,y,z);b.receiveShadow=true;room.add(b);return b};
box(9,.12,20,steel,0,TOP-.06,8);box(6.6,.12,20,steel,BOARDX-.2,TOP-.06,8);
box(6,.08,19,new THREE.MeshStandardMaterial({color:0x24333a,roughness:.9}),BOARDX-.2,TOP+.04,8);

const root=new THREE.Group();root.scale.setScalar(10);scene.add(root);
const Q=(x,y,z)=>new THREE.Quaternion().setFromEuler(new THREE.Euler(x,y,z));
const POSE={up:[Q(-Math.PI/2,0,0),new THREE.Vector3(0,-8,0)],sup:[Q(Math.PI,0,0),new THREE.Vector3(0,0,16.2)],pro:[Q(0,Math.PI,0),new THREE.Vector3(0,.55,16.2)]};
const setPose=k=>{root.quaternion.copy(POSE[k][0]);root.position.copy(POSE[k][1]);root.updateMatrixWorld(true)};

/* ---------- tissue shader: noise, slits that open, windows in skin and ribs, clot banding ---------- */
const NOISE=`float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float ss(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}
float fbm(vec3 p){return .55*vn(p)+.3*vn(p*2.1)+.15*vn(p*4.3);}`;
const U={dil:{value:0},win:{value:0},leg:{value:0},peri:{value:0},inf:{value:0}};
function tissue(mat,kind,own={}){
 mat.userData.u=own;
 mat.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U,own);
  const slit=kind==='slit'||kind==='clot';
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vO;'+(slit?'attribute vec2 aa;varying vec2 vA;':'')+(kind==='rv'?'uniform float dil;':''))
   .replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;'+(slit?'vA=aa;':'')+(kind==='rv'?'{vec3 c=vec3(.045,-.028,1.285);vec3 d=position-c;float w=1.-smoothstep(1.300,1.326,position.z);transformed+=normalize(d+vec3(-.004,-.004,0.))*dil*.0085*w;}':''));
  let body='',decl='varying vec3 vO;'+(slit?'varying vec2 vA;':'')+'uniform float win,leg,peri,inf;';
  if(kind==='slit'){decl+='uniform float o,w;';body='float ow=w*smoothstep(0.,.10,o*1.12-vA.y);if(vA.x<ow)discard;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.05,.04),(1.-smoothstep(ow,ow+.10,vA.x))*step(.02,ow));diffuseColor.rgb*=.9+.2*fbm(vO*260.);'}
  if(kind==='clot')body='float q=vA.x*900.+9.*fbm(vO*210.)+6.*vn(vO*95.);float s=smoothstep(.55,1.,sin(q)*.5+.5)*smoothstep(.30,.62,vn(vO*150.+5.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.38,.29),s*.6);diffuseColor.rgb*=.55+.85*fbm(vO*520.);';
  if(kind==='rv'||kind==='heart')body='float f=fbm(vO*90.);float fat=smoothstep(.50,.78,fbm(vO*60.+3.)+.10*fbm(vO*300.))*smoothstep(1.262,1.300,vO.z);diffuseColor.rgb=mix(diffuseColor.rgb*(.82+.36*f),vec3(.62,.42,.22),fat*.42);';
  if(kind==='muscle')body='float f=vn(vec3(vO.x*900.,vO.y*900.,vO.z*38.));float g=vn(vec3(vO.x*260.,vO.y*260.,vO.z*14.));diffuseColor.rgb*=.72+.28*f+.22*g;float td=own_(vO);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.74,.66),td);';
  if(kind==='muscle')decl+='uniform vec2 td;float own_(vec3 p){return ss(td.x,td.y,p.z+.018*(vn(p*90.)-.5));}';
  if(kind==='lung')body='float f=fbm(vO*70.);float c=vn(vO*190.);diffuseColor.rgb*=.80+.34*f;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.25,.13,.16),smoothstep(.62,.8,c)*.35);float dp=smoothstep(-.02,.08,vO.y);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.40,.14,.18),dp*.45);float d=distance(vO,vec3(-.082,.084,1.243))+.010*(f-.5);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.02,.035),(1.-smoothstep(.021,.026,d))*inf);';
  if(kind==='skin')body='float e=pow(abs(vO.x)/.108,3.5)+pow(abs(vO.z-1.322)/.112,3.5);if(vO.y<.015&&vO.z>1.16&&e<win)discard;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.55,.22),(1.-smoothstep(win,win*1.16+.001,e))*step(vO.y,.015)*step(.01,win));if(leg>.5&&vO.x<.0&&vO.x>-.21&&vO.z>.0785&&vO.z<.574&&vO.y<.15)discard;diffuseColor.rgb*=.95+.1*fbm(vO*60.);';
  if(kind==='rib')body='if(vO.y<.0&&vO.z>1.14&&vO.z<1.43&&abs(vO.x)<.098*win)discard;';
  if(kind==='peri')body='float a=abs(vO.x-.022-.012*sin(vO.z*30.));float l=ss(1.262,1.235,vO.z);float ow=peri*(.026+.016*l)*(1.-smoothstep(1.335,1.364,vO.z));if(vO.y<-.0&&a<ow)discard;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.70,.42),smoothstep(.55,.7,fbm(vO*55.))*.5);';
  if(kind==='legskin')body='float k=smoothstep(.10,.20,vO.z)*ss(.50,.36,vO.z);diffuseColor.rgb*=mix(vec3(1.),vec3(.90,.74,.78),k)*(.95+.1*fbm(vO*60.));';
  if(kind==='bone')body='diffuseColor.rgb*=.88+.2*fbm(vO*120.);';
  if(kind==='flesh')body='float f=vn(vO*vec3(700.,700.,120.));diffuseColor.rgb*=.72+.25*f+.35*fbm(vO*130.);';
  if(kind==='vein')body='diffuseColor.rgb*=.85+.28*fbm(vO*240.);';
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\n'+NOISE+decl).replace('#include <color_fragment>','#include <color_fragment>\n{'+body+'}');};
 mat.customProgramCacheKey=()=>'t-'+kind;return mat}
const CUT={skin:'float e=pow(abs(vO.x)/.108,3.5)+pow(abs(vO.z-1.322)/.112,3.5);if(vO.y<.015&&vO.z>1.16&&e<win)discard;if(leg>.5&&vO.x<.0&&vO.x>-.21&&vO.z>.0785&&vO.z<.574&&vO.y<.15)discard;',
 rib:'if(vO.y<.0&&vO.z>1.14&&vO.z<1.43&&abs(vO.x)<.098*win)discard;',
 peri:'float a=abs(vO.x-.022-.012*sin(vO.z*30.));float ow=peri*.042*(1.-smoothstep(1.335,1.364,vO.z));if(vO.y<.0&&a<ow)discard;',
 slit:'if(vA.x<w*smoothstep(0.,.10,o*1.12-vA.y))discard;'};
function depthCut(mesh,kind,own={}){const d=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking}),sl=kind==='slit';d.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U,own);
 sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vO;'+(sl?'attribute vec2 aa;varying vec2 vA;':'')).replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;'+(sl?'vA=aa;':''));
 sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vO;uniform float win,leg,peri;'+(sl?'varying vec2 vA;uniform float o,w;':'')).replace('#include <map_fragment>','#include <map_fragment>\n{'+CUT[kind]+'}')};d.customProgramCacheKey=()=>'d-'+kind;mesh.customDepthMaterial=d}
const ph=(c,o={})=>new THREE.MeshPhysicalMaterial({color:c,roughness:.46,clearcoat:.45,clearcoatRoughness:.35,side:THREE.DoubleSide,...o});
const mus=(c,a=9,b=10)=>tissue(ph(c,{roughness:.5}),'muscle',{td:{value:new THREE.Vector2(a,b)}});

/* ---------- unpack the model ---------- */
const bin=Uint8Array.from(atob(B64),c=>c.charCodeAt(0)).buffer,GEO={};
for(const k in META.man){const e=META.man[k],q=new Uint16Array(bin,e.p,e.n*3),p=new Float32Array(e.n*3);for(let i=0;i<p.length;i++)p[i]=e.lo[i%3]+q[i]*e.sc;
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setIndex(new THREE.BufferAttribute(e.b?new Uint32Array(bin,e.i,e.t*3):new Uint16Array(bin,e.i,e.t*3),1));
 if(e.a)g.setAttribute('aa',new THREE.BufferAttribute(new Float32Array(bin,e.a,e.n*2),2));g.computeVertexNormals();GEO[k]=g}
$('lbar').style.width='75%';

const M={},OP={},GH={};                       // meshes, current opacities, ghost (see-through) versions
const blk=new THREE.Group();root.add(blk);     // heart and lungs: one block that can be lifted out
function add(k,geo,mat,parent=root){const m=new THREE.Mesh(geo,mat);m.castShadow=m.receiveShadow=true;m.visible=false;parent.add(m);M[k]=m;OP[k]=0;return m}
const ghostMat=(c)=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.FrontSide,blending:THREE.NormalBlending,uniforms:{c:{value:new THREE.Color(c)},a:{value:0}},
 vertexShader:'varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
 fragmentShader:'uniform vec3 c;uniform float a;varying vec3 n,v;void main(){float f=pow(1.-abs(dot(normalize(n),normalize(v))),1.7);gl_FragColor=vec4(c,(.05+.95*f)*a);\n#include <colorspace_fragment>\n}'});
function ghost(k,geo,c,parent=root,order=5){const m=new THREE.Mesh(geo,ghostMat(c));m.visible=false;m.renderOrder=order;parent.add(m);GH[k]=m;OP['g:'+k]=0}

add('skin',GEO.skin,tissue(ph(0xb98f79,{roughness:.62,clearcoat:.1}),'skin'));
{const b=GEO.skin;const m=new THREE.Mesh(b,tissue(ph(0x4c1713,{side:THREE.BackSide}),'skin'));M.skin.material.side=THREE.FrontSide;M.skin.add(m)}
const boneM=()=>tissue(ph(0xe0d0b2,{roughness:.55,clearcoat:.2}),'bone');
add('ribs',GEO.ribs,tissue(ph(0xdccbad,{roughness:.55,clearcoat:.2}),'rib'));add('spine',GEO.spine,boneM());add('bones',GEO.pelvis,boneM());add('tibfib',GEO.tibfib,boneM());
add('diaphragm',GEO.diaphragm,mus(0x8b3329));
add('deep',GEO.deep,mus(0x8f3a30,.16,.09));add('legAnt',GEO.legAnt,mus(0x88352c,.17,.10));add('hams',GEO.hams,mus(0x8b372d,.47,.41));
add('gastM',GEO.gastM,mus(0x973c31,.262,.222));add('gastL',GEO.gastL,mus(0x923a30,.275,.235));add('soleus',GEO.soleus,mus(0x7f2f28,.19,.15));
{const g=GEO.achilles,ix=g.index.array,p=g.attributes.position,A=[],B=[];for(let i=0;i<ix.length;i+=3){const z=(p.getZ(ix[i])+p.getZ(ix[i+1])+p.getZ(ix[i+2]))/3;(z<.086?B:A).push(ix[i],ix[i+1],ix[i+2])}
 const ga=g.clone();ga.setIndex(A);const gb=g.clone();gb.setIndex(B);const tm=()=>tissue(ph(0xd9cdb8,{roughness:.38,clearcoat:.6}),'vein');add('ten',ga,tm());add('stub',gb,tm())}
const heartC=0x6d2a22;
add('rv',GEO.rv,tissue(ph(heartC),'rv'),blk);add('ra',GEO.ra,tissue(ph(0x7d3230),'rv'),blk);add('lv',GEO.lv,tissue(ph(heartC),'heart'),blk);add('la',GEO.la,tissue(ph(0x84392f),'heart'),blk);
add('trachea',GEO.trachea,ph(0xddd2c2),blk);
const paU={o:{value:0},w:{value:.84}};
add('paOut',GEO.paOut,tissue(ph(0xc99a8c),'slit',paU),blk);add('paIn',GEO.paIn,tissue(ph(0xe2c0ae,{roughness:.35,side:THREE.BackSide}),'slit',paU),blk);
for(const k of['lsL','liL','lsR','lmR','liR'])add(k,GEO[k],tissue(ph(0xb98380,{roughness:.55,clearcoat:.35}),'lung'),blk);
add('peri',GEO.pericardium,tissue(ph(0xcfa58c,{roughness:.4,clearcoat:.7}),'peri'));
const clotM=()=>tissue(ph(0x85281f,{roughness:.8,clearcoat:.08}),'clot');
add('emb',GEO.embolus,clotM(),blk);

ghost('skin',GEO.skin,0x9fb3bd);ghost('bones',GEO.pelvis,0xd9d3c4);ghost('tibfib',GEO.tibfib,0xd9d3c4);ghost('spine',GEO.spine,0xd9d3c4);ghost('ribs',GEO.ribs,0xd9d3c4);
for(const k of['lsL','liL','lsR','lmR','liR'])ghost(k,GEO[k],0xe0a9a4,blk);
for(const k of['rv','ra'])ghost(k,GEO[k],0xe0705f,blk,6);for(const k of['lv','la'])ghost(k,GEO[k],0xb0625a,blk,6);
ghost('paOut',GEO.paOut,0x86a9e0,blk,7);ghost('soleus',GEO.soleus,0xd8705f);ghost('gastM',GEO.gastM,0xc06a5c);ghost('gastL',GEO.gastL,0xc06a5c);

depthCut(M.skin,'skin');depthCut(M.skin.children[0],'skin');depthCut(M.ribs,'rib');depthCut(M.peri,'peri');depthCut(M.paOut,'slit',paU);depthCut(M.paIn,'slit',paU);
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
const CV=META.curves;CV['Popliteal vein.l'][0].unshift([.099,.041,.374,.0030],[.0965,.049,.391,.0032]);const cv=(n,i=0)=>CV[n][i];
const many=(names,k=1,rs=10)=>merge(names.flatMap(n=>(CV[n]||[]).map(s=>tube(catm(s),rs,k))));
const veinM=(c=0x4a5f8f)=>tissue(ph(c,{roughness:.4}),'vein');
const isPA=n=>/artery of (left|right) lung/.test(n)&&!/lobar/.test(n);
add('paBr',many(Object.keys(CV).filter(isPA)),tissue(ph(0xc99a8c),'vein'),blk);ghost('paBr',M.paBr.geometry,0x86a9e0,blk,7);
add('aorta',merge([tube([...catm(cv('Ascending aorta')),...catm(cv('Aortic arch')).slice(1)],20),many(['Brachiocephalic trunk','Left common carotid artery','Left subclavian artery','Right common carotid artery'])]),ph(0xd8b39c),blk);
add('aortaD',many(['Thoracic aorta','Abdominal aorta','Common iliac artery.l','Common iliac artery.r','External iliac artery.l','External iliac artery.r'],1,14),ph(0xd8b39c));
add('svc',many(['Superior vena cava'],1,16),veinM(0x5c5f86),blk);add('pv',many(['Left inferior pulmonary vein','Left superior pulmonary vein','Right inferior pulmonary vein','Right superior pulmonary vein']),ph(0xb98a86),blk);
add('ivcT',many(['Inferior vena cava (thoracic part)'],1,16),veinM(0x5c5f86));
add('cor',many(['Anterior interventricular artery','Right coronary artery','Circumflex artery of heart']),ph(0xb5483c),blk);
add('corV',many(['Great cardiac vein','Middle cardiac vein']),veinM(0x54587c),blk);
add('upV',many(['Left brachiocephalic vein','Right brachiocephalic vein']),veinM(0x5c5f86));
const L=(P)=>P.map(p=>p);
const legVein={pt:catm(cv('Posterior tibial veins.r')),fib:catm(cv('Fibular veins.r')),pop:catm([[-.099,.041,.374,.0030],[-.0965,.049,.391,.0032],...cv('Popliteal vein.r')]),fem:catm(cv('Femoral vein.r'))};
const vU={o:{value:0},w:{value:1.15}};
const fat=(P,k)=>P.map(p=>[p[0],p[1],p[2],p[3]*k]);
for(const k in legVein){const P=fat(legVein[k],k==='pt'||k==='fib'?1.5:1.2);legVein[k]=P;add('v_'+k,tube(P,18),tissue(ph(0x54648f,{roughness:.38}),'slit',vU));add('vi_'+k,tube(P,18,.86),tissue(ph(0xc9a7a8,{side:THREE.BackSide}),'slit',vU))}
for(const k in legVein){depthCut(M['v_'+k],'slit',vU);depthCut(M['vi_'+k],'slit',vU)}
add('ssv',many(['Small saphenous vein.r','Great saphenous vein.r']),veinM(0x5b6a92));
add('veinsL',many(['Posterior tibial veins.l','Fibular veins.l','Popliteal vein.l','Femoral vein.l','External iliac vein.l','Common iliac vein.l','Great saphenous vein.l','Internal iliac vein.l','Internal iliac vein.r']),veinM());
add('trunkV',many(['External iliac vein.r','Common iliac vein.r','Inferior vena cava (abdominal part)','Inferior vena cava (thoracic part)','Superior vena cava'],1,18),veinM());
ghost('trunkV',M.trunkV.geometry,0x86a9e0,root,7);for(const k in legVein)ghost('v_'+k,M['v_'+k].geometry,0x86a9e0,root,7);
add('legA',many(['Popliteal artery.r','Posterior tibial artery.r','Fibular artery.r']),ph(0xb5483c));
add('nerve',many(['Tibial nerve.r']).scale(1,1,1),ph(0xe6d79a));
{const P=catm(cv('Tibial nerve.r')).map(p=>[p[0],p[1],p[2],.0021]);M.nerve.geometry=tube(P,10)}

/* soleal veins (not in the source model): two channels inside the soleus, draining to the deep veins */
const SOL=[[[-.094,.064,.196,.0012],[-.097,.066,.225,.0022],[-.094,.065,.255,.0029],[-.088,.060,.285,.0030],[-.082,.050,.312,.0026],[-.080,.0415,.329,.0024]],[[-.108,.062,.215,.001],[-.112,.062,.245,.0018],[-.111,.061,.272,.0023],[-.107,.058,.295,.0022],[-.103,.0555,.318,.002]]].map(p=>catm(p));
add('sol',merge(SOL.map(p=>tube(p,12))),veinM());ghost('sol',M.sol.geometry,0x86a9e0,root,7);
/* the clot's road from the calf to the bifurcation */
const PATH=(()=>{const a=SOL[0].slice(),j=cv('Posterior tibial veins.r').slice(15);let P=[...cv('Posterior tibial veins.r').slice(15),...cv('Popliteal vein.r'),...cv('Femoral vein.r').slice(1),...cv('External iliac vein.r'),...cv('Common iliac vein.r').slice(1),...cv('Inferior vena cava (abdominal part)').slice(1),...cv('Inferior vena cava (thoracic part)').slice(1),
  [-.018,-.030,1.288,.012],[-.006,-.036,1.284,.012],[.014,-.044,1.270,.012],[.030,-.056,1.266,.012],[.034,-.060,1.284,.012],[.027,-.054,1.308,.0125],[.027,-.048,1.324,.0125],[.029,-.032,1.343,.0125],[.031,-.012,1.347,.012]];
 return catm([[-.094,.065,.255,.0029],[-.088,.060,.285,.0030],[-.082,.050,.312,.0026],...P],520)})();
const ARC=[0];for(let i=1;i<PATH.length;i++)ARC.push(ARC[i-1]+V(PATH[i]).distanceTo(V(PATH[i-1])));const PL=ARC[ARC.length-1];
function at(s){s=clamp(s,0,PL);let i=1;while(i<ARC.length-1&&ARC[i]<s)i++;const t=clamp((s-ARC[i-1])/(ARC[i]-ARC[i-1]));return PATH[i-1].map((v,q)=>mix(v,PATH[i][q],t))}
const sAt=(x,y,z)=>{let b=0,d=9;PATH.forEach((p,i)=>{const e=Math.hypot(p[0]-x,p[1]-y,p[2]-z);if(e<d){d=e;b=i}});return ARC[b]};
const S={pop0:sAt(-.086,.041,.352),pop:sAt(-.077,.064,.449),tail:sAt(-.0805,.028,.522),femTop:sAt(-.062,-.031,.70),ivc:sAt(-.010,-.0253,1.10),ra:sAt(-.018,-.030,1.288),end:PL};
// a clot lying between two points on that road, rebuilt as it grows or moves
add('worm',new THREE.BufferGeometry(),clotM(),root);let wormKey='',tipPt=PATH[0];
function worm(a,b,free){tipPt=at(b);const key=a.toFixed(4)+b.toFixed(4)+free;if(key===wormKey)return;wormKey=key;const N=54,P=[];for(let i=0;i<=N;i++){const t=i/N,p=at(mix(a,b,t));const end=Math.min(sst(0,.05,t),sst(1,.93,t));const f=free*sst(0,.15,t);const s=mix(a,b,t);
  P.push([p[0]+f*.0026*Math.sin(s*120),p[1]+f*.0022*Math.cos(s*95),p[2],Math.min(p[3]*.86,.0050)*(.35+.65*end)])}
 M.worm.geometry.dispose();M.worm.geometry=tube(P,14,1,true,a*0,.11)}
add('fixed',merge([tube(fat(SOL[0].slice(4,-3),.86),12,1,true,0,.08),tube(fat(SOL[1].slice(8,-8),.84),12,1,true,0,.08)]),clotM());
const cutP=(P,a,b)=>P.slice(Math.floor(P.length*a),Math.ceil(P.length*b));
add('legClot',merge([tube(fat(cutP(legVein.pt,.30,1),.80),14,1,true,0,.035),tube(fat(cutP(legVein.fib,.40,1),.80),14,1,true,0,.035),tube(fat(cutP(legVein.pop,0,.8),.80),14,1,true,0,.035)]),clotM());
const seglist=n=>CV[n][0];const brR=catm([...cv('Inferior lobar artery of right lung').slice(1),...seglist('Posterior basal segmental artery of right lung').slice(1,3)]),brL=catm([[.060,.033,1.322,.007],[.069,.032,1.306,.006],[.077,.031,1.292,.005],[.086,.028,1.269,.004]]);
add('brC',merge([tube(fat(brR,.86),14,1,true,0,.09),tube(fat(brL,.8),14,1,true,0,.09)]),clotM(),blk);

/* ---------- right leg skin: a grid that can swell, be cut and fold back ---------- */
const RT=META.R,NZ=RT.v.length,NP=RT.v[0].length;
const Rf=(z,ph)=>{const a=clamp((z-RT.z0)/RT.dz,0,NZ-1.001),b=((ph+180)/RT.dp%NP+NP)%NP,i=a|0,j=b|0,u=a-i,v=b-j,j2=(j+1)%NP,R=RT.v;return(R[i][j]*(1-u)+R[i+1][j]*u)*(1-v)+(R[i][j2]*(1-u)+R[i+1][j2]*u)*v};
const Cf=z=>{const a=clamp((z-RT.z0)/RT.dz,0,NZ-1.001),i=a|0,u=a-i,c=RT.c;return[mix(c[i][0],c[i+1][0],u),mix(c[i][1],c[i+1][1],u)]};
const swell=z=>1+.085*sst(.13,.24,z)*sst(.50,.38,z);
const ZA=.10,ZB=.525,NA=181,NH=100,legG={};
function legSkin(depth){const g=new THREE.BufferGeometry(),n=NA*NH,ix=[];g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));for(let i=0;i<NH-1;i++)for(let j=0;j<NA-1;j++){const a=i*NA+j,b=a+NA;depth?ix.push(a,a+1,b,b,a+1,b+1):ix.push(a,b,a+1,b,b+1,a+1)}g.setIndex(ix);g.userData={depth,key:''};return g}
function layLeg(g,fold){const key=fold.toFixed(4);if(g.userData.key===key)return;g.userData.key=key;const p=g.attributes.position.array,dep=g.userData.depth;
 for(let i=0;i<NH;i++){const z=mix(RT.z0,RT.z0+RT.dz*(NZ-1)-.0005,i/(NH-1)),[cx,cy]=Cf(z),w=sst(ZA-.012,ZA+.055,z)*sst(ZB+.02,ZB-.05,z),H=84*fold*w,k=swell(z);
  for(let j=0;j<NA;j++){const a=j/(NA-1)*360,s=a<=180?1:-1,ab=a<=180?a:360-a;let phi,r;
   if(H>.5&&ab<H){const d=H-ab;phi=s*(H+d*.93);r=Rf(z,phi)*k+.0035+(dep?.0052:0)+.010*Math.sin(Math.PI*clamp(d/H*.9+.05))*(w)}else{phi=a>180?a-360:a;r=Rf(z,phi)*k-(dep?.0045:0)-(H>.5?.0022*sst(H+16,H,ab):0)}
   const q=(i*NA+j)*3,t=phi*Math.PI/180;p[q]=cx+Math.sin(t)*r;p[q+1]=cy+Math.cos(t)*r;p[q+2]=z}}
 g.attributes.position.needsUpdate=true;g.computeVertexNormals();const nn=g.attributes.normal.array;
 for(let i=0;i<NH;i++){const a=i*NA*3,b=a+(NA-1)*3,z=p[a+2];if(84*fold*sst(ZA-.012,ZA+.055,z)*sst(ZB+.02,ZB-.05,z)>.5)continue;for(let q=0;q<3;q++){const m=(nn[a+q]+nn[b+q])/2;nn[a+q]=nn[b+q]=m}}
 g.computeBoundingSphere()}
legG.o=legSkin(0);legG.i=legSkin(1);layLeg(legG.o,0);layLeg(legG.i,0);
add('legSkin',legG.o,tissue(ph(0xb98f79,{roughness:.62,clearcoat:.1}),'legskin'));add('legFat',legG.i,tissue(ph(0xe0b255,{roughness:.5,clearcoat:.5}),'vein'));
function surf(z,phi,off=0){const[cx,cy]=Cf(z),r=Rf(z,phi)*swell(z)+off,t=phi*Math.PI/180;return new THREE.Vector3(cx+Math.sin(t)*r,cy+Math.cos(t)*r,z)}
// measuring tapes
const tapeM=new THREE.MeshStandardMaterial({color:0xf3e3a0,roughness:.6,side:THREE.DoubleSide});
{const zt=.29,P=[];for(let a=0;a<=360;a+=5)P.push(surf(zt,a,.0012).toArray());const mk=(P)=>{const g=new THREE.BufferGeometry(),pos=[],ix=[];P.forEach((p,i)=>{pos.push(p[0],p[1],p[2]-.0045,p[0],p[1],p[2]+.0045);if(i){const a=i*2;ix.push(a-2,a-1,a,a,a-1,a+1)}});g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();return g};
 add('tapeR',mk(P),tapeM.clone());const Pl=[];for(let a=0;a<=360;a+=5){const[cx,cy]=Cf(zt),r=Rf(zt,a)+.0022,t=a*Math.PI/180;Pl.push([-(cx+Math.sin(t)*r),cy+Math.cos(t)*r,zt])}add('tapeL',mk(Pl),tapeM.clone())}

/* ---------- calf muscles curling up over the thigh ---------- */
const BEND=['gastM','gastL','soleus','ten','sol','fixed'].map(k=>{const g=M[k].geometry;return{g,o:g.attributes.position.array.slice()}});let bendKey='';
const ZH=.480,LB=.13,YC=.074;
function bend(f){const key=f.toFixed(4);if(key===bendKey)return;bendKey=key;const A=2.86*f,R0=A>1e-3?LB/A:0;
 for(const{g,o}of BEND){const a=g.attributes.position.array;for(let i=0;i<a.length;i+=3){const s=ZH-o[i+2];if(s<=0||A<1e-3){a[i+1]=o[i+1];a[i+2]=o[i+2];continue}
   const n=(o[i+1]-YC)*(1-.35*f*sst(0,.05,s)),t=Math.min(s,LB)/LB*A,ex=Math.max(0,s-LB);const y=R0*(1-Math.cos(t))+ex*Math.sin(t),z=-R0*Math.sin(t)-ex*Math.cos(t);
   a[i+1]=YC+y+n*Math.cos(t);a[i+2]=ZH+z+n*Math.sin(t)}g.attributes.position.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere()}}

/* ---------- the opened lung ---------- */
const lung=new THREE.Group();scene.add(lung);const lungIn=new THREE.Group(),lungOut=new THREE.Group();lung.add(lungIn,lungOut);
const X0=META.X0,YH=.090;
{const tx=new THREE.TextureLoader().load('./lung-cut.jpg');tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=8;
 for(const k of['lsR','lmR','liR']){const sh=new THREE.Shape(META.cap[k].map(p=>new THREE.Vector2(p[0],p[1]))),g=new THREE.ShapeGeometry(sh),p=g.attributes.position,uv=g.attributes.uv;
  for(let i=0;i<p.count;i++){const y=p.getX(i),z=p.getY(i);uv.setXY(i,(y+.10)/.19,(z-1.16)/.25);p.setXYZ(i,X0,y,z)}g.computeVertexNormals();
  for(const[grp,kk]of[[lungIn,k+'In'],[lungOut,k+'Out']]){const m=new THREE.Mesh(GEO[kk],tissue(ph(0xb98380,{roughness:.55,clearcoat:.35}),'lung'));m.castShadow=m.receiveShadow=true;grp.add(m);const c=new THREE.Mesh(g,new THREE.MeshPhysicalMaterial({map:tx,color:0xd8d0cc,roughness:.8,clearcoat:.12,clearcoatRoughness:.5,envMapIntensity:.3,side:THREE.DoubleSide}));c.receiveShadow=true;c.position.x=grp===lungIn?-.0002:.0002;grp.add(c)}}}
// medial half lies with its cut face up; lateral half is hinged along the back border
lungOut.position.set(X0,YH,0);lungOut.children.forEach(c=>{c.position.x-=X0;c.position.y-=YH});
lung.scale.setScalar(10);
{const m=new THREE.Matrix4().makeBasis(new THREE.Vector3(0,-1,0),new THREE.Vector3(-1,0,0),new THREE.Vector3(0,0,-1));lung.quaternion.setFromRotationMatrix(m)}
const LUNGC=new THREE.Vector3(BOARDX,BT,9.6);lung.position.copy(LUNGC).add(new THREE.Vector3(0,0,0));
{ // rest the medial half on the board, hinge line in the middle
 const o=new THREE.Vector3(X0,YH,1.29).multiplyScalar(10).applyQuaternion(lung.quaternion);lung.position.sub(o);lung.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(lungIn);lung.position.y+=BT-b.min.y}
const lungPt=(y,z,out)=>(out?lungOut:lungIn).localToWorld(out?new THREE.Vector3(.0006,y-YH,z):new THREE.Vector3(X0-.0006,y,z));

/* ---------- slices of the ventricles ---------- */
const SL_=[0,1].map(()=>{const g=new THREE.Group();g.scale.setScalar(10);g.rotation.x=-Math.PI/2;scene.add(g);const m=new THREE.Mesh(new THREE.BufferGeometry(),[tissue(ph(0x8a3a2f,{roughness:.42,clearcoat:.6}),'flesh'),tissue(ph(0x6d2a22),'flesh')]);m.castShadow=m.receiveShadow=true;g.add(m);
 const cl=new THREE.Mesh(new THREE.CircleGeometry(.075,48),new THREE.MeshStandardMaterial({color:0x8fa0a3,roughness:.9}));cl.position.z=-.0005;cl.receiveShadow=true;cl.scale.set(1,.82,1);g.add(cl);return{g,m,key:''}});
SL_[0].g.position.set(BOARDX-.85,BT+.012,13.5);SL_[1].g.position.set(BOARDX+.88,BT+.012,13.5);
function slice(o,k){const key=k.toFixed(3);if(o.key===key)return;o.key=key;const R0=.0335,sm=(a,b)=>{const h=clamp(.5+.5*(b-a)/.003);return mix(b,a,h)-.003*h*(1-h)},cs=a=>Math.max(.02,Math.cos(a-Math.PI)),dO=mix(R0*1.35,R0*.56,k);
 const near=a=>Math.abs(a-Math.PI)<1.5,lvO=a=>near(a)?sm(R0,dO/cs(a)):R0,lvI=a=>near(a)?sm(.0185-.002*k,(dO-.0125)/cs(a)):.0185-.002*k;
 const B=.0195+.0185*k,wd=1.42+.10*k,gg=a=>{const t=(a-Math.PI)/wd;return Math.abs(t)<1?Math.cos(t*Math.PI/2)**.62:0},wl=.0040,rv=a=>R0+B*gg(a);const out=[],cav=[],lv=[];const N=160;
 for(let i=0;i<N;i++){const a=i/N*2*Math.PI,rO=gg(a)>0?rv(a):lvO(a);out.push([Math.cos(a)*rO,Math.sin(a)*rO]);const r=lvI(a)*(1+.05*Math.sin(a*7)+.03*Math.sin(a*13+1));lv.push([Math.cos(a)*r,Math.sin(a)*r])}
 const M_=70,am=wd*.93;for(let i=0;i<=M_;i++){const a=Math.PI-am+2*am*i/M_,r=Math.max(rv(a)-wl-.0004*Math.sin(a*23),lvO(a)+.0008);cav.push([Math.cos(a)*r,Math.sin(a)*r])}
 for(let i=M_;i>=0;i--){const a=Math.PI-am+2*am*i/M_,r=lvO(a)+.0002+.0002*Math.sin(a*29);cav.push([Math.cos(a)*r,Math.sin(a)*r])}
 const v2=q=>q.map(p=>new THREE.Vector2(...p));const sh=new THREE.Shape(v2(out));sh.holes.push(new THREE.Path(v2(lv)),new THREE.Path(v2(cav)));o.m.geometry.dispose();o.m.geometry=new THREE.ExtrudeGeometry(sh,{depth:.010,bevelEnabled:true,bevelSize:.0006,bevelThickness:.0006,bevelSegments:2})}
const slPt=(i,x,y)=>SL_[i].g.localToWorld(new THREE.Vector3(x,y,.0112));

let ZT;
/* ---------- soleus slices with clot in the soleal veins ---------- */
const solG=new THREE.Group();root.add(solG);const solTag=[];
META.sol.forEach((s,i)=>{const sh=new THREE.Shape(s.p.map(p=>new THREE.Vector2(p[0],-p[1])));const g=new THREE.Group();const m=new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:.006,bevelEnabled:true,bevelSize:.0004,bevelThickness:.0004,bevelSegments:1}),tissue(ph(0x5a1e19,{roughness:.6,clearcoat:.25}),'flesh'));m.castShadow=m.receiveShadow=true;g.add(m);
 for(const P of SOL){let b=null;for(let j=1;j<P.length;j++)if((P[j-1][2]-s.z)*(P[j][2]-s.z)<=0)b=P[j];if(!b)continue;const r=b[3]*1.25;const w=new THREE.Mesh(new THREE.CylinderGeometry(r*1.35,r*1.35,.0009,24),ph(0xcaa3a6)),c=new THREE.Mesh(new THREE.CylinderGeometry(r,r,.0022,24),clotFace());w.rotation.x=c.rotation.x=Math.PI/2;w.position.set(b[0],-b[1],.0066);c.position.set(b[0],-b[1],.0070);g.add(w,c);if(i===2&&P===SOL[0])solTag.push(c)}
 const bx=new THREE.Box3().setFromPoints(s.p.map(p=>new THREE.Vector3(p[0],-p[1],0))),ct=bx.getCenter(new THREE.Vector3());g.children.forEach(c=>c.position.sub(new THREE.Vector3(ct.x,ct.y,0)));g.scale.setScalar(10);g.rotation.x=-Math.PI/2;scene.add(g);g.position.set(3.25,TOP+.015,11.3+i*.72);g.userData.i=i;solG.userData['s'+i]=g});
const solPieces=[0,1,2,3,4].map(i=>solG.userData['s'+i]);

/* ---------- specimens: thrombus and post-mortem clot ---------- */
function canvasTex(draw,n=512){const c=document.createElement('canvas');c.width=c.height=n;draw(c.getContext('2d'),n);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
function zahn(x,n){const im=x.createImageData(n,n),rnd=(a,b)=>{const s=Math.sin(a*12.9898+b*78.233)*43758.5453;return s-Math.floor(s)},vn=(u,v)=>{const i=Math.floor(u),j=Math.floor(v),f=u-i,g=v-j,a=f*f*(3-2*f),b=g*g*(3-2*g);return mix(mix(rnd(i,j),rnd(i+1,j),a),mix(rnd(i,j+1),rnd(i+1,j+1),a),b)};
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const u=i/n-.5,v=j/n-.5,r=Math.hypot(u*.9,v*1.1),q=r*46+v*26+11*vn(i/95,j/95)+4*vn(i/34+9,j/34),s=sst(.35,.95,Math.sin(q)*.5+.5)*(.35+.65*vn(i/40+3,j/28)),g=.82+.3*vn(i/4,j/4),k=(j*n+i)*4;
  im.data[k]=mix(84,190,s)*g;im.data[k+1]=mix(18,140,s)*g;im.data[k+2]=mix(18,112,s)*g;im.data[k+3]=255}x.putImageData(im,0,0)}
function clotFace(){ZT=ZT||canvasTex(zahn);return new THREE.MeshPhysicalMaterial({map:ZT,roughness:.9,envMapIntensity:.4,color:0xd8cfca})}
const spec=new THREE.Group();scene.add(spec);
{const Z=16.35,dz=.95;const mk=(P,m,k)=>{const g=tube(P,28,1,true,0,k);const o=new THREE.Mesh(g,m);o.castShadow=o.receiveShadow=true;spec.add(o);return o};
 // thrombus: cast of a leg vein, ridged and branching
 const y=BT+.17;const A=[];for(let i=0;i<=40;i++){const t=i/40;A.push([BOARDX-1.55+t*2.15,y+.02*Math.sin(t*9),Z+.10*Math.sin(t*5.2),.165*(1-.25*t)*(i===0?.6:1)*(1+.10*Math.exp(-(((t-.45)/.04)**2)))])}
 const cm=ph(0x64201b,{roughness:.92,clearcoat:.02});cm.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;');sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vO;'+NOISE).replace('#include <color_fragment>','#include <color_fragment>\n{float q=vO.x*30.+9.*fbm(vO*5.)+5.*vn(vO*2.6);float s=smoothstep(.45,1.,sin(q)*.5+.5)*smoothstep(.25,.7,vn(vO*6.+4.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.50,.28,.20),s*.7);diffuseColor.rgb*=.6+.8*fbm(vO*22.);}')};
 mk(A,cm,.10);const B=[];for(let i=0;i<=14;i++){const t=i/14;B.push([BOARDX-.35+t*.62,y-.03*t,Z+.02+t*.34,.085*(1-.45*t)])}mk(B,cm,.10);
 const disc=(x,z,r,top,side)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r*1.02,.09,48),[side,top,side]);o.position.set(x,BT+.05,z);o.castShadow=o.receiveShadow=true;spec.add(o);return o};
 for(let i=0;i<2;i++)disc(BOARDX+1.02+i*.56,Z+.03,.235-.02*i,clotFace(),cm);
 // post-mortem clot: smooth, two layers
 const red=ph(0x3d0508,{roughness:.12,clearcoat:1,clearcoatRoughness:.05}),pm=red.clone();pm.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;');sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vO;'+NOISE).replace('#include <color_fragment>',`#include <color_fragment>\n{float t=(vO.x-(${(BOARDX-1.55).toFixed(3)}))/2.15;float zc=${(Z+dz).toFixed(3)}+.13*sin(t*4.+1.);float s=smoothstep(-.005,.035,zc-vO.z+.05*(fbm(vO*3.)-.5));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.36,.06),s);}`)};pm.customProgramCacheKey=()=>'pm';
 const C=[];for(let i=0;i<=48;i++){const t=i/48;C.push([BOARDX-1.55+t*2.15,y,Z+dz+.13*Math.sin(t*4+1),.17*(1-.35*t)*Math.min(1,.4+t*12,.4+(1-t)*12)])}mk(C,pm,.0001);
 const lay=canvasTex((x,n)=>{x.fillStyle='#3a0609';x.fillRect(0,0,n,n);const g=x.createLinearGradient(0,n*.36,0,n*.47);g.addColorStop(0,'#dba53b');g.addColorStop(1,'#4a0a0c');x.fillStyle=g;x.beginPath();x.moveTo(0,0);x.lineTo(n,0);x.lineTo(n,n*.44);for(let i=n;i>=0;i-=8)x.lineTo(i,n*.44+7*Math.sin(i/37));x.fill()});
 // slices stand on edge against a small wedge so that the layers show as they set: yellow above, red below
 for(let i=0;i<2;i++){const o=new THREE.Mesh(new THREE.CylinderGeometry(.235-.02*i,.235-.02*i,.09,48),[pm.clone(),new THREE.MeshPhysicalMaterial({map:lay,roughness:.75,clearcoat:.1,envMapIntensity:.4}),red]);o.material[0]=red;o.position.set(BOARDX+1.02+i*.56,BT+.05,Z+dz);o.castShadow=o.receiveShadow=true;o.rotation.y=Math.PI/2;spec.add(o)}
 spec.userData={thr:new THREE.Vector3(BOARDX-.95,y+.15,Z-.04),zah:new THREE.Vector3(BOARDX+1.02,BT+.1,Z-.08),pmc:new THREE.Vector3(BOARDX-.95,y+.15,Z+dz+.1),yel:new THREE.Vector3(BOARDX+1.02,BT+.1,Z+dz-.12),red:new THREE.Vector3(BOARDX+1.58,BT+.1,Z+dz+.1),c:new THREE.Vector3(BOARDX+.05,BT+.1,Z+dz/2)}}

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
const incP=[];for(let z=ZB;z>=ZA;z-=.012)incP.push(surf(z,0,.0006).toArray());
{const c=new THREE.CatmullRomCurve3(incP.map(V));add('inc',new THREE.TubeGeometry(c,160,.0011,6),new THREE.MeshStandardMaterial({color:0x6e0f0c,roughness:.4,emissive:0x2a0000}))}
function reveal(m,f){const n=m.geometry.index.count;m.geometry.setDrawRange(0,Math.floor(f*n/36)*36)}

/* ---------- which parts show in each step ---------- */
const all=(ks,v)=>Object.fromEntries(ks.map(k=>[k,v]));
const LUNGS=['lsL','liL','lsR','lmR','liR'],HEART=['rv','ra','lv','la'],LEGV=['v_pt','v_fib','v_pop','v_fem'],LEGVI=['vi_pt','vi_fib','vi_pop','vi_fem'],MUSC=['gastM','gastL','soleus','ten'],BLOCK=[...LUNGS,...HEART,'aorta','svc','pv','cor','corV','trachea','paOut','paIn','emb'];
const gh=(ks,v)=>all(ks.map(k=>'g:'+k),v);
const JOUR={...gh(['skin'],.34),...gh(['bones','tibfib'],.16),...gh(['spine'],.10),...gh(['ribs'],.10),...gh(LUNGS,.13),...gh(HEART,.40),...gh(['paOut'],.75),...gh(['paBr'],.45),veinsL:.55,trunkV:1,...all(LEGV,1),sol:1,svc:0};
const BODY={skin:1,legSkin:1,legFat:1};
const CHEST={...BODY,ribs:1,spine:1,diaphragm:1,aortaD:1,...all(BLOCK,1),upV:1,ivcT:1};
const PRONE={skin:1,legSkin:1,legFat:1,tibfib:1,deep:1,legAnt:1,hams:1,...all(MUSC,1),stub:1,...all([...LEGV,...LEGVI],1),legA:1,nerve:1,ssv:0};
const SCN=[
 {pose:'up',cam:[[0,-1,.12],[0,0,.87],9.3],op:p=>({...JOUR,...gh(['skin'],.5)})},
 {pose:'up',cam:[[.45,1,.12],[-.085,.05,.325],1.9],dur:9,op:p=>({...JOUR,...gh(['skin'],.26),...gh(['soleus'],.62),...gh(['gastM','gastL'],.10),sol:mix(1,.0,seg(p,.15,.4)),'g:sol':1.1,worm:1,v_pt:1,v_fib:1})},
 {pose:'up',cam:[[-.75,.75,.1],[-.075,.02,.50],2.7],dur:9,op:p=>({...JOUR,...gh(['skin'],.26),...gh(['soleus'],.25),...all(LEGV,0),...gh(LEGV,1.15),v_pt:.0,v_fib:1,'g:sol':1,sol:0,worm:1})},
 {pose:'up',cam:[[-.35,-1,.12],[-.03,-.01,.93],3.8],dur:11,op:p=>({...JOUR,...all(LEGV,0),...gh(LEGV,1.1),trunkV:0,'g:trunkV':1.1,v_pt:0,v_fib:1,sol:0,'g:sol':1,worm:1,fixed:1})},
 {pose:'up',cam:[[-.15,-1,.15],[.012,-.03,1.285],1.15],dur:10,op:p=>({...JOUR,...gh(['skin'],.0),...gh(LUNGS,.06),...gh(['ribs'],.0),...gh(HEART,.55),...gh(['lv','la'],.22),'g:paOut':.9,trunkV:0,'g:trunkV':1,worm:1})},
 {pose:'up',cam:[[.10,-1,.55],[.018,.0,1.315],1.35],dur:8,op:p=>({...JOUR,...gh(['skin','ribs'],0),...gh(LUNGS,.10),...gh(['rv','ra'],.65),...gh(['lv','la'],.2),'g:paOut':.85,'g:paBr':.75,trunkV:0,'g:trunkV':.8,worm:1-seg(p,.12,.22),emb:seg(p,.14,.26),brC:seg(p,.45,.6)})},
 {pose:'sup',cam:[[.05,-1,-.62],[0,.0,.255],2.45],dur:6,op:p=>({...BODY,tapeR:seg(p,.25,.4),tapeL:seg(p,.5,.65)})},
 {pose:'sup',cam:[[.08,-1,-.38],[.008,-.03,1.295],1.42],dur:8,op:p=>({...CHEST,peri:1})},
 {pose:'sup',cam:[[0,-1,-.10],[.014,-.03,1.335],.72],dur:12,op:p=>({...CHEST,peri:1-seg(p,0,.1),aorta:1-.9*seg(p,0,.12),svc:1-.85*seg(p,0,.12),upV:1-seg(p,0,.12),cor:1-seg(p,0,.1)})},
 {pose:'sup',cam:[[0,-1,-.12],[.004,-.03,1.29],1.65],blk:1,dur:14,op:p=>({...CHEST,aorta:1-.86*seg(p,.42,.5),svc:1-.7*seg(p,.42,.5),peri:seg(p,.3,.1),...all(LUNGS,1-.88*seg(p,.70,.80)),...all(['la','pv','corV','lv','cor'],1-.85*seg(p,.70,.80)),paBr:.45*seg(p,.70,.80),brC:seg(p,.72,.82)})},
 {pose:'sup',wcam:[[.04,1,.42],[BOARDX,BT,13.5],2.0],dur:7,slices:1,op:p=>({})},
 {pose:'sup',wcam:[[.0,1,.30],[BOARDX,BT+.2,9.65],2.3],dur:7,lung:1,op:p=>({})},
 {pose:'pro',cam:[[-.25,1,-.5],[-.07,.03,.29],3.1],dur:9,op:p=>({...PRONE,inc:seg(p,.0,.01)})},
 {pose:'pro',cam:[[-.05,1,-.35],[-.09,.05,.29],2.6],dur:8,op:p=>({...PRONE})},
 {pose:'pro',cam:[[-.25,1,-.42],[-.09,.06,.33],3.0],dur:11,op:p=>({...PRONE,sol:0})},
 {pose:'pro',cam:[[.30,1,-.30],[-.095,.045,.31],2.05],dur:11,solsl:1,op:p=>({...PRONE,sol:0,legClot:1})},
 {pose:'sup',wcam:[[.0,1,.50],[BOARDX,BT,5.55],3.0],dur:17,wcam2:[[0,1,.34],[BOARDX,BT,4.75],3.08],calfsl:1,op:p=>({})},
 {pose:'sup',wcam:[[.02,1,.34],spec.userData.c.toArray(),2.0],spec:1,op:p=>({})},
 {pose:'up',cam:[[-.2,-1,.12],[-.01,0,.83],5.9],op:p=>({...JOUR,...gh(['rv','ra'],.7),...gh(['soleus'],.35),...all(LEGV,0),...gh(LEGV,1),v_fib:0,trunkV:0,'g:trunkV':.8,legClot:1,emb:1,brC:1,sol:0})}
];
/* ---------- calf muscles sliced across: a block on the board, a long knife, slices laid out from knee to ankle ---------- */
const slG=new THREE.Group();scene.add(slG);const SZ=5.2,NS=SLAB.slab.length,BC=[-.088,.0,.29];
const blade=new THREE.Group();blade.scale.setScalar(10);slG.add(blade);
{const sh=new THREE.Shape();sh.moveTo(-.115,0);sh.quadraticCurveTo(-.125,.004,-.118,.024);sh.lineTo(.10,.026);sh.lineTo(.10,0);sh.closePath();const b=new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:.0012,bevelEnabled:false}),stl);b.position.z=-.0006;blade.add(b);const h=new THREE.Mesh(new THREE.BoxGeometry(.10,.020,.014),new THREE.MeshStandardMaterial({color:0x23282b,roughness:.6}));h.position.set(.148,.015,0);blade.add(h);blade.rotation.y=-Math.PI/2;blade.traverse(o=>o.castShadow=true)}
const sbin=Uint8Array.from(atob(SB64),c=>c.charCodeAt(0)).buffer;
const fleshS=tissue(ph(0x7a2d25,{roughness:.5,clearcoat:.35}),'flesh'),fleshG=tissue(ph(0x80382e,{roughness:.6,clearcoat:.2,envMapIntensity:.5}),'flesh'),fleshO=tissue(ph(0x5c211b,{roughness:.6,clearcoat:.2,envMapIntensity:.5}),'flesh'),tendF=ph(0xd6cab4,{roughness:.6,clearcoat:.2,envMapIntensity:.5}),fasc=ph(0xd9c7ac,{roughness:.6}),veinW=ph(0xb9c2dc,{roughness:.5,clearcoat:.2}),lumen=ph(0x2c0b10,{roughness:.6});
const fleshClot=ph(0x35080b,{roughness:.75,clearcoat:.15,envMapIntensity:.4});
const YB=(()=>{let m=9;for(const q of SLAB.sec)for(const[,P]of q)for(const a of P)m=Math.min(m,a[1]);return m})();BC[1]=YB;
function slabMesh(e,zc,lo,hi){const g=new THREE.Group(),q=new Uint16Array(sbin,e.p,e.n*3),kk=new Uint8Array(sbin,e.k,e.n),pa=new Float32Array(e.n*3);for(let i=0;i<pa.length;i++)pa[i]=e.lo[i%3]+q[i]*e.sc-(i%3===2?zc:BC[i%3]);
 const I=new Uint16Array(sbin,e.i,e.t*3),A=[],B=[];for(let i=0;i<I.length;i+=3)(kk[I[i]]?B:A).push(I[i],I[i+1],I[i+2]);
 for(const[ix,m]of[[A,fleshS],[B,tendF]]){if(!ix.length)continue;const o=new THREE.BufferGeometry();o.setAttribute('position',new THREE.BufferAttribute(pa,3));o.setIndex(ix);o.computeVertexNormals();const k=new THREE.Mesh(o,m);k.castShadow=k.receiveShadow=true;g.add(k)}
 for(const[li,sg]of[[hi,1],[lo,-1]]){if(li==null)continue;const zf=SLAB.z[li]-zc;
  SLAB.sec[li].forEach(([n,P],j)=>{const v=P.map(a=>new THREE.Vector2(a[0]-BC[0],a[1]-BC[1])),sh=new THREE.ShapeGeometry(new THREE.Shape(v));const c=new THREE.Mesh(sh,n==='achilles'?tendF:n==='soleus'?fleshO:fleshG);c.material.side=THREE.DoubleSide;c.position.z=zf+sg*(.00005+j*.00003);c.receiveShadow=true;g.add(c);
   // pale fascia around each muscle
   const pos=[],ix=[];const N=v.length;for(let i=0;i<N;i++){const a=v[(i+N-1)%N],b=v[(i+1)%N],d=new THREE.Vector2(b.y-a.y,a.x-b.x).normalize().multiplyScalar(.00042);pos.push(v[i].x-d.x,v[i].y-d.y,0,v[i].x+d.x,v[i].y+d.y,0);const w=i*2,x=((i+1)%N)*2;ix.push(w,w+1,x,x,w+1,x+1)}const f=new THREE.BufferGeometry();f.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));f.setIndex(ix);f.computeVertexNormals();const fm=new THREE.Mesh(f,fasc);fm.position.z=zf+sg*.0002;g.add(fm)});
  for(const w of SLAB.v[li]){const put=(R,t,m,h,sx=1)=>{const c=new THREE.Mesh(new THREE.CylinderGeometry(R,R,t,28),m);c.rotation.x=Math.PI/2;c.scale.x=sx;c.position.set(w.x-BC[0],w.y-BC[1],zf+sg*h);c.receiveShadow=true;g.add(c);return c};
   const R=w.r*1.35;put(R*1.28,.0008,veinW,.0003);if(w.c)put(R*.98,.0016,fleshClot,.0006);else{const c=put(R*.95,.0010,lumen,.00045);c.scale.z=.26}}}
 // side wall of the deep veins, running with the slab
 if(lo!=null&&hi!=null)for(const a of SLAB.v[lo]){const b=SLAB.v[hi].find(q=>q.k===a.k);if(!b||a.k[0]==='s')continue;const t=new THREE.Mesh(tube([[a.x-BC[0],a.y-BC[1],SLAB.z[lo]-zc,a.r*1.25],[b.x-BC[0],b.y-BC[1],SLAB.z[hi]-zc,b.r*1.25]],16,1,false),veinW);t.castShadow=true;g.add(t)}
 g.scale.setScalar(10);slG.add(g);return g}

const SLB=[];for(let k=0;k<NS;k++){const i=NS-1-k,zc=(SLAB.z[i]+SLAB.z[i+1])/2;SLB.push({g:slabMesh(SLAB.slab[i],zc,i,i+1),zc,hi:i+1})}
const remT=slabMesh(SLAB.top,.29,NS,null),remB=slabMesh(SLAB.bot,.29,null,0);
const qLie=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0,0,-1),new THREE.Vector3(0,1,0),new THREE.Vector3(-1,0,0)).transpose().invert()),qFlat=Q(-Math.PI/2,0,0);
{ // lying: knee end to the left, back of the leg up
 const m=new THREE.Matrix4().makeBasis(new THREE.Vector3(0,0,1),new THREE.Vector3(0,1,0),new THREE.Vector3(-1,0,0));qLie.setFromRotationMatrix(m)}
const LIEZ=SZ+2.35,lieX=z=>BOARDX+(.29-z)*10,slot=k=>[BOARDX+((k%6)-2.5)*1.02,SZ-1.55+Math.floor(k/6)*.98];
const T0=k=>.05+k*.048;
function sliceCalf(p){const t2=ease(seg(p,0,.05));remT.quaternion.copy(qLie);remT.position.set(lieX(.29)-.22*t2,BT+.005,LIEZ);remB.quaternion.copy(qLie);remB.position.set(lieX(.29),BT+.005,LIEZ);blade.visible=false;
 SLB.forEach((o,k)=>{const a=seg(p,T0(k),T0(k)+.030),b=ease(seg(p,T0(k)+.026,T0(k)+.095)),[sx,sz]=slot(k);
  o.g.position.set(mix(lieX(o.zc),sx,b),mix(BT+.005,BT+.055,b)+.55*Math.sin(Math.PI*b),mix(LIEZ,sz,b));o.g.quaternion.copy(qLie).slerp(qFlat,b);
  if(p>=T0(k)&&p<T0(k)+.040){blade.visible=true;blade.position.set(lieX(SLAB.z[o.hi-1])-0,mix(BT+.95,BT+.02,ease(a)),LIEZ+.35*Math.sin(a*9))}});slG.updateMatrixWorld(true)}
const slabPt=(k,x,y)=>SLB[k].g.localToWorld(new THREE.Vector3(x-BC[0],y-BC[1],SLAB.z[SLB[k].hi]-SLB[k].zc+.001));
const DUR=SCN.map(s=>s.dur||0);

/* the block travels to the board */
const BLK_C=new THREE.Vector3(.0,-.01,1.30);
function moveBlock(t){const u=ease(seg(t,0,.45)),v=ease(seg(t,.3,1));blk.position.set(-.725*v,-.20*u*(1-v)+mix(0,.043,v),0);blk.position.y+=-.06*Math.sin(Math.PI*v)}

const LX={};LUNGS.forEach(k=>LX[k]=/R$/.test(k)?-1:1);
function lungsBack(t){for(const k of LUNGS)M[k].position.set(LX[k]*.024*t,.012*t,0)}
/* ---------- state for step i at progress p ---------- */
let clock=0;const inst={};
const paL=curveAt(META.lines[0],blk),paR=curveAt(META.lines[1],blk),incC=curveAt(incP,root);
const veinS=['pt','fib','pop'].map(k=>{const P=legVein[k];return curveAt(P.filter((_,i)=>i%4===0).map(q=>[q[0],q[1]+q[3],q[2]]),root)});
function setState(i,p,instant,dt){
 const s=SCN[i];if(room.visible!==(s.pose!=='up'))room.visible=s.pose!=='up';
 setPose(s.pose);scalpel.visible=sciss.visible=false;
 moveBlock(s.blk?seg(p,.0,.30):0);lungsBack(i===7||i===8?1:i===9?1-ease(seg(p,.05,.35)):0);root.updateMatrixWorld(true);
 U.win.value=s.pose==='sup'&&i>=7?1:0;U.leg.value=s.pose==='up'?0:1;U.inf.value=i>=7?1:0;
 U.dil.value=i===5?ease(seg(p,.5,.9)):i>5?1:0;
 if(i===4){U.dil.value=0}
 U.peri.value=i===7?ease(seg(p,.2,.75)):i>7?1:0;
 paU.o.value=i===8?.74*seg(p,.14,.86):i===9?seg(p,.40,.68):i>9&&i<18?1:0;
 vU.o.value=i===15?seg(p,.05,.6):0;
 // clot on its road
 const len=.155;
 if(i===1)worm(0,mix(.012,.062,ease(p)),0);
 else if(i===2)worm(mix(0,0,p),mix(.062,S.femTop-.02,ease(p)),ease(seg(p,.5,1)));
 else if(i===3){const b=mix(S.femTop-.02,S.ra-.02,ease(p));worm(Math.max(S.pop0+.02,b-len-.1*seg(p,0,.05)*0),b,1)}
 else if(i===4){const b=mix(S.ra-.035,S.end-.004,ease(p));worm(b-.125,b,1)}
 else if(i===5)worm(S.end-.13,S.end-.004,1);
 // pericardium
 if(i===7&&p>.12&&p<.72){const u=seg(p,.16,.70);const z=mix(1.352,1.245,u);const P=blk.localToWorld(new THREE.Vector3(.022+.012*Math.sin(z*30),mix(-.052,-.083,sst(0,.6,u)),z));knife(P,new THREE.Vector3(0,0,1))}
 const cutPA=(q,mid)=>{if(q>0&&q<.5){const[P,T]=paL(q*1.0*.98);q<.17?knife(P,T):shears(P,T,clock||p*9)}else if(q>=.5&&q<1){const[P,T]=paR(seg(q,.5,1));shears(P,T,clock||p*9)}};
 if(i===8)cutPA(seg(p,.14,.86));if(i===9)cutPA(seg(p,.40,.68));
 // calf
 const fold=i===13?ease(seg(p,.1,.95)):i>13&&i<16?1:0;layLeg(legG.o,fold);layLeg(legG.i,fold);
 bend(i===14?ease(seg(p,.28,.95)):i===15?1:0);
 if(i===12){reveal(M.inc,ease(p));if(p>.005&&p<.995){const[P,T]=incC(ease(p));knife(P,T)}}
 if(i===14&&p>.03&&p<.26){const u=seg(p,.05,.24),P=root.localToWorld(new THREE.Vector3(mix(-.074,-.101,u),.090-.010*Math.sin(p*60)**2*0-.012*u*0,.086));knife(P,new THREE.Vector3(1,0,0),.8)}
 if(i===15&&p>.04&&p<.62){const q=seg(p,.05,.6);const k=Math.min(2,Math.floor(q*3));const[P,T]=veinS[k](q*3-k);shears(P,T,clock||p*9)}
 solPieces.forEach((g,n)=>{const a=i===15?ease(seg(p,.62+n*.06,.72+n*.06)):0;g.visible=a>0;g.scale.setScalar(10*Math.max(.01,a))});
 lung.visible=!!s.lung;if(s.lung){lungOut.rotation.z=-Math.PI*ease(seg(p,.12,.85));lung.updateMatrixWorld(true)}
 SL_.forEach((o,n)=>{o.g.visible=!!s.slices;if(s.slices)slice(o,n?ease(seg(p,.15,.85)):0)});
 spec.visible=!!s.spec;slG.visible=!!s.calfsl;if(s.calfsl)sliceCalf(p);
 // opacities glide towards the step's targets
 const T=s.op(p),k=instant?1:1-Math.exp(-dt*7);
 for(const n in OP){const t=T[n]||0;let v=OP[n]+(t-OP[n])*k;if(Math.abs(v-t)<.004)v=t;OP[n]=v;if(n[1]===':'&&n[0]==='g'){const m=GH[n.slice(2)];m.visible=v>0;m.material.uniforms.a.value=v}
  else{const m=M[n],on=v>.002;m.visible=on;if(!on)continue;const mt=m.material,tr=v<.985;if(mt.transparent!==tr){mt.transparent=tr;mt.needsUpdate=true}mt.opacity=v;mt.depthWrite=v>.5;m.castShadow=v>.6;if(n==='skin')m.children[0].visible=v>.5}}
}

/* ---------- camera ---------- */
let camA=null;
function area(){const W=innerWidth,H=innerHeight;if(W<=820){const c=$('card').offsetHeight+62;return{x0:6,x1:W-6,y0:78,y1:Math.max(H*.4,H-c)}}
 const l=$('steps').getBoundingClientRect().right+10,c=$('card').getBoundingClientRect();let r=W-$('tools').offsetWidth-24;if(c.height>H*.33||pk>=0)r=Math.min(r,c.left-10);return{x0:l,x1:r,y0:44,y1:H-34}}
function offs(){const W=innerWidth,H=innerHeight,f=area();camera.aspect=W/H;camera.setViewOffset(W,H,W/2-(f.x0+f.x1)/2,H/2-(f.y0+f.y1)/2,W,H);camera.updateProjectionMatrix()}
function viewOf(i){const s=SCN[i],pq=POSE[s.pose];let D,T,r;const wc=s.wcam2&&prog>=.94?s.wcam2:s.wcam;if(wc){D=V(wc[0]).normalize();T=V(wc[1]);r=wc[2]}else{D=V(s.cam[0]).normalize().applyQuaternion(pq[0]);T=V(s.cam[1]);if(s.blk)T.add(new THREE.Vector3(-.725,.043,0));T.multiplyScalar(10).applyQuaternion(pq[0]).add(pq[1]);r=s.cam[2]}
 const f=area(),vh=Math.tan(THREE.MathUtils.degToRad(camera.fov/2)),h=Math.atan(vh*Math.min((f.x1-f.x0)/innerHeight*1.0,(f.y1-f.y0)/innerHeight));return[T.clone().addScaledVector(D,r/Math.sin(h)*.98),T]}
function light(i){const p=SCN[i].pose,T=viewOf(i)[1],c=key.shadow.camera,w=p==='up'?6:4.5;Object.assign(c,{left:-w,right:w,top:w,bottom:-w,near:1,far:30});c.updateProjectionMatrix();key.target.position.copy(T);key.position.copy(T).add(p==='up'?new THREE.Vector3(3,5,SCN[i].cam[0][1]>0?-9:9):new THREE.Vector3(2.5,11,-2.5))}
function goCam(i,now){offs();const[P,T]=viewOf(i);light(i);if(now){camera.position.copy(P);controls.target.copy(T);controls.update();camA=null;return}camA={p0:camera.position.clone(),t0:controls.target.clone(),P,T,s:performance.now()}}

/* ---------- labels: columns either side, with leader lines ---------- */
function anchor(a,sp){if(Array.isArray(a)){const v=V(a);return(sp==='b'?blk:root).localToWorld(v)}
 if(a==='tip')return root.localToWorld(V(tipPt));if(a==='sol')return root.localToWorld(V(at(.03)));if(a==='brR')return blk.localToWorld(V(brR[Math.floor(brR.length*.45)]));if(a==='brL')return blk.localToWorld(V(brL[Math.floor(brL.length*.6)]));
 if(a.startsWith('v:'))return root.localToWorld(V(at((+a.slice(2))*PL)));if(a[1]===':'&&a[0]!=='k'){const q=a.slice(2).split(',').map(Number);return lungPt(q[0],q[1],a[0]==='o')}
 if(a[0]==='n')return[()=>slPt(0,-.044,.010),()=>slPt(0,-.004,.027),()=>slPt(1,-.052,.024),()=>slPt(1,-.0135,-.004),()=>slPt(1,.026,.006)][+a[1]-1]();
 if(a[0]==='k'){const[k,x]=a.slice(2).split(','),o=SLAB.v[SLB[+k].hi].find(q=>q.k===x);return x==='g'?slabPt(+k,-.112,.092):x==='o'?slabPt(+k,-.090,.062):slabPt(+k,o.x,o.y)}
 if(a==='sl')return solPieces[4].localToWorld(new THREE.Vector3(.01,0,.006));if(a==='sl2')return solTag[0]?solTag[0].getWorldPosition(new THREE.Vector3()):null;
 const u=spec.userData;return{s1:u.thr,s2:u.zah,s3:u.pmc,s4:u.yel,s5:u.red}[a].clone()}
const labs=$('labs'),lines=$('lines');let LB_=[];const _p=new THREE.Vector3();
function mkLabels(){unpick();labs.textContent='';lines.textContent='';const small=innerWidth<=820;LB_=(STEPS[cur].lb||[]).map((l,i)=>{const d=document.createElement('button');d.type='button';d.textContent=small?i+1:l[0];d.setAttribute('aria-label',l[0]+': explain');if(small)d.className='num';d.onclick=()=>pk===i?unpick(true):pick(i);labs.appendChild(d);const g=document.createElementNS('http://www.w3.org/2000/svg','g');g.innerHTML='<line stroke="#fff" stroke-opacity=".7" stroke-width="1"/><circle class="ring" r="22"/><circle r="3" fill="#e8b04a" stroke="#17120a"/>';lines.appendChild(g);return{l,d,g,w:d.offsetWidth,h:d.offsetHeight}});
 $('cNum').innerHTML=small?(STEPS[cur].lb||[]).map((l,i)=>`<li><button type="button"><b>${i+1}</b> ${l[0]}</button></li>`).join(''):'';$('cNum').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>pick(i));$('hint').textContent=small?'Tap a number on the model to see what that part is.':'Click a label on the model to see what that part is.'}
function drawLabels(){if(!LB_.length)return;const f=area(),W=innerWidth,H=innerHeight,small=W<=820,s=SCN[cur],mv=pk<0&&prog<.93&&DUR[cur]>0;
 // during play, follow-the-clot steps keep only the moving label until the end
 const vis=[];LB_.forEach((o,i)=>{let ok=!camA||!mv;if(mv){ok=['tip'].includes(o.l[1])||(cur===1&&i!==1)||(cur===13&&false)}if((cur===14||cur===16)&&prog<.93)ok=false;const a=ok?anchor(o.l[1],o.l[2]):null;if(a){_p.copy(a).project(camera);o.x=(_p.x+1)/2*W;o.y=(1-_p.y)/2*H;ok=_p.z<1&&o.x>f.x0-10&&o.x<f.x1+10&&o.y>f.y0-6&&o.y<f.y1+20}o.on=!!a&&ok;o.d.style.display=o.g.style.display=o.on?'':'none';if(o.on)vis.push(o)});
 if(!vis.length)return;vis.forEach(o=>{const c=o.g.children[1];c.setAttribute('cx',o.x);c.setAttribute('cy',o.y)});
 if(small){ // number badges, pushed apart when they would sit on each other
  vis.forEach(o=>{const q=o.d.classList.contains('sel');o.w=o.d.offsetWidth;o.h=o.d.offsetHeight;o.bx=q?clamp(o.x,o.w/2+8,W-o.w/2-8):clamp(o.x+17,22,W-22);o.by=q?o.y-38:o.y-17;o.q=q});
  for(let n=0;n<8;n++)for(let i=0;i<vis.length;i++)for(let j=i+1;j<vis.length;j++){const a=vis[i],b=vis[j],mx=(a.w+b.w)/2+4,my=(a.h+b.h)/2+4,dx=b.bx-a.bx,dy=b.by-a.by;if(Math.abs(dx)>=mx||Math.abs(dy)>=my)continue;const y=my-Math.abs(dy)<=mx-Math.abs(dx),k=y?(dy<0?-1:1)*(my-Math.abs(dy)):(dx<0?-1:1)*(mx-Math.abs(dx)),ka=a.q?0:b.q?1:.5;if(y){a.by-=k*ka;b.by+=k*(1-ka)}else{a.bx-=k*ka;b.bx+=k*(1-ka)}}
  vis.forEach(o=>{o.d.style.transform=`translate(${(o.bx-o.w/2).toFixed(1)}px,${(o.by-o.h/2).toFixed(1)}px)`;const L=o.g.firstChild;L.setAttribute('x1',o.x);L.setAttribute('y1',o.y);L.setAttribute('x2',o.bx);L.setAttribute('y2',o.by);o.g.lastChild.setAttribute('cx',o.x);o.g.lastChild.setAttribute('cy',o.y)});return}
 if(s.calfsl&&pk<0){ // labels sit above and below the rows of slices, never over them
  const mid=vis.reduce((a,o)=>a+o.y,0)/vis.length,T=_p.set(BOARDX,BT,2.6).project(camera),yT=(1-T.y)/2*H,B=_p.set(BOARDX,BT,6.15).project(camera),yB=(1-B.y)/2*H;
  for(const top of[1,0]){const g=vis.filter(o=>(o.y<mid)===!!top).sort((a,b)=>a.x-b.x),ends=[];g.forEach(o=>{const lx=clamp(o.x-o.w/2,f.x0+4,f.x1-o.w-4);let k=0;while(ends[k]!=null&&ends[k]>lx-8)k++;ends[k]=lx+o.w;const ly=top?yT-6-k*30:yB+10+k*30;o.d.style.transform=`translate(${lx.toFixed(1)}px,${(ly-o.h/2).toFixed(1)}px)`;const L=o.g.firstChild;L.setAttribute('x1',o.x);L.setAttribute('y1',o.y);L.setAttribute('x2',clamp(o.x,lx+6,lx+o.w-6));L.setAttribute('y2',top?ly+o.h/2:ly-o.h/2);o.g.lastChild.setAttribute('cx',o.x);o.g.lastChild.setAttribute('cy',o.y)})}return}
 const cx=vis.reduce((a,o)=>a+o.x,0)/vis.length,minx=Math.min(...vis.map(o=>o.x)),maxx=Math.max(...vis.map(o=>o.x));
 for(const side of[-1,1]){const g=vis.filter(o=>(o.x<=cx?-1:1)===side).sort((a,b)=>a.y-b.y);if(!g.length)continue;const gap=46;let y=-1e9;g.forEach(o=>{o.ly=Math.max(o.y,y+o.h+6);y=o.ly});const over=Math.max(0,y-(f.y1-14));let yy=1e9;for(let i=g.length-1;i>=0;i--){g[i].ly=Math.min(g[i].ly,(i===g.length-1?f.y1-14:1e9),yy-g[i].h-6);yy=g[i].ly}
  g.forEach(o=>{const lx=side<0?clamp(minx-gap-o.w,f.x0+4,f.x1-o.w):clamp(maxx+gap,f.x0,f.x1-o.w-4);o.d.style.transform=`translate(${lx.toFixed(1)}px,${(o.ly-o.h/2).toFixed(1)}px)`;const L=o.g.firstChild;L.setAttribute('x1',o.x);L.setAttribute('y1',o.y);L.setAttribute('x2',side<0?lx+o.w:lx);L.setAttribute('y2',o.ly);o.g.lastChild.setAttribute('cx',o.x);o.g.lastChild.setAttribute('cy',o.y)})}}

/* ---------- tap a label: the part lights up, the camera moves in, the card explains it ---------- */
let pk=-1;const GLOW=[],ZOOM={0:.34,10:.5,16:.36,17:.5,18:.30};
const glowMat=()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,uniforms:{c:{value:new THREE.Vector3()},r:{value:0},t:{value:0},b:{value:.16}},
 vertexShader:'varying vec3 n,v,w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;vec4 m=viewMatrix*q;n=normalize(normalMatrix*normal);v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}',
 fragmentShader:'uniform vec3 c;uniform float r,t,b;varying vec3 n,v,w;void main(){float e=pow(1.-abs(dot(normalize(n),normalize(v))),1.4),k=r>0.?1.-smoothstep(r*.65,r,distance(w,c)):1.;gl_FragColor=vec4(1.,.80,.36,k*min(.92,b+.62*e)*(.86+.14*sin(t*3.6)));\n#include <colorspace_fragment>\n}'});
function glow(keys,r,c){(keys||[]).forEach(k=>{const m=M[k],h=new THREE.Mesh(m.geometry,glowMat());h.position.copy(m.position);h.quaternion.copy(m.quaternion);h.scale.copy(m.scale);h.renderOrder=30;h.userData.of=m;h.material.uniforms.c.value.copy(c);h.material.uniforms.r.value=(r||0)*10;if(/^(v_|trunkV|nerve|tape|inc)/.test(k))h.material.uniforms.b.value=.62;else if(cur>5&&cur<18)h.material.uniforms.b.value=.30;m.parent.add(h);GLOW.push(h)})}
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
function narrate(i){stopNarr();narrDone=true;if(!voiceOn)return;narrDone=false;const k=tok,a=new Audio('audio/s'+i+'.mp3?v=2');aud=a;const bad=()=>{if(k===tok&&aud===a){aud=null;speak(i,k)}};a.onended=()=>{if(k===tok)narrDone=true};a.onerror=bad;a.play().catch(e=>{if(e.name!=='AbortError')bad()})}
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

function frame(dt,inst_){setState(cur,prog,inst_,dt);GLOW.forEach(h=>{h.geometry=h.userData.of.geometry;h.material.uniforms.t.value=clock});controls.update();renderer.render(scene,camera);drawLabels()}
let last=performance.now();
function loop(now){const dt=Math.min(.1,(now-last)/1000);last=now;clock=now/1000;
 if(playing){const was=prog;prog=Math.min(1,prog+dt/DUR[cur]);if(SCN[cur].wcam2&&was<.94&&prog>=.94)goCam(cur);scrub.value=prog*1000;if(prog>=1){playing=false;icon()}}
 if(tour&&narrDone&&prog>=1&&pk<0){if(!tourAt)tourAt=now+1200;else if(now>tourAt){if(cur<STEPS.length-1)go(cur+1,true);else setTour(false)}}
 if(camA){const k=ease((now-camA.s)/1400);camera.position.lerpVectors(camA.p0,camA.P,k);controls.target.lerpVectors(camA.t0,camA.T,k);if(k>=1)camA=null}
 frame(dt,false);requestAnimationFrame(loop)}
$('loading').remove();
if(FAST){window.__shot=(i,p)=>{cur=i;prog=p;clock=0;card();goCam(i,true);frame(0,true);frame(0,true)};window.__go=go;window.__pick=i=>{i<0?unpick(true):pick(i,true);frame(0,true);frame(0,true)};window.__n=()=>LB_.map(o=>[o.l[0],o.on,Math.round(o.x),Math.round(o.y)]);window.__ready=true}
else{prog=1;card();goCam(0,true);setState(0,1,true,0);requestAnimationFrame(loop)}
