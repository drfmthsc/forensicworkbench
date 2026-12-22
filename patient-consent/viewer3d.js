/* Realistic 3D anatomy for the Master Consent Tool.
   Geometry: Human Reference Atlas female v1.10 (NIH HuBMAP; Browne & Schlehlein) and
   BodyParts3D 4.0 (DBCLS), both CC BY 4.0, as packaged by slorksmo/Human-Atlas (MIT).
   Rendering: three.js r170 (MIT). One light from the upper left, physically based materials,
   soft studio reflections, wet-tissue clearcoat. */
import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';

const cache = {};
function loadModel(name){
  if(!cache[name]) cache[name] = import('./models/'+name+'.js').then(mod=>{
    const h=mod.head, s=atob(mod.data), u=new Uint8Array(s.length); for(let i=0;i<s.length;i++) u[i]=s.charCodeAt(i);
    const buf=u.buffer;
    const parts = h.parts.map(p=>{
      const q=new Uint16Array(buf,p.p,p.n*3), pos=new Float32Array(p.n*3);
      for(let i=0;i<p.n*3;i++) pos[i]=h.lo[i%3]+q[i]*h.sc;
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.BufferAttribute(pos,3));
      g.setAttribute('normal',new THREE.BufferAttribute(new Int16Array(buf,p.q,p.n*3),3,true));
      g.setIndex(new THREE.BufferAttribute(p.n<65536? new Uint16Array(buf,p.i,p.m) : new Uint32Array(buf,p.i,p.m),1));
      g.computeBoundingBox();
      return {k:p.k, id:p.id, g};
    });
    return parts;
  });
  cache[name].catch(()=>{ delete cache[name]; });
  return cache[name];
}

/* tissue looks: colour, roughness, clearcoat (wet sheen), opacity */
const LOOK = {
  liver:{c:0x6e2a22,r:.42,cc:.7,o:.58}, gallbladder:{c:0x4c7a3c,r:.35,cc:.9,o:.62}, cystic:{c:0x8a9a3a,r:.4,cc:.6},
  duct:{c:0x9aa548,r:.4,cc:.6}, duodenum:{c:0xc7867a,r:.5,cc:.5}, pancreas:{c:0xd9b48c,r:.6,cc:.3},
  sclera:{c:0xf1ebe2,r:.45,cc:.6,side:2}, cornea:{c:0xdfeef5,r:.05,cc:1,o:.22,side:2}, iris:{c:0x5e3f27,r:.6,side:2},
  lens:{c:0xe9ddb4,r:.85,o:.96,side:2}, ciliary:{c:0x4a2d24,r:.6,side:2}, zonule:{c:0xd8ccb4,r:.6,o:.45,side:2},
  retina:{c:0xc2554a,r:.5,side:2}, choroid:{c:0x3f1c1a,r:.6,side:2}, disc:{c:0xf0d49a,r:.5,side:2},
  skin:{c:0xc48a68,r:.55,cc:.2,o:.34,side:2}, bone:{c:0xe6dcc6,r:.7}, uterus:{c:0xb3534e,r:.45,cc:.6}, lus:{c:0xb3534e,r:.45,cc:.6},
  cervix:{c:0xc2716a,r:.5,cc:.5}, bladder:{c:0xe2c48a,r:.5,cc:.4,o:.8}, ovary:{c:0xdcb0a0,r:.6},
  muscle:{c:0x9c3f36,r:.55,cc:.4,o:.22}, vein:{c:0x2f57c4,r:.3,cc:.8,e:0x0c1c4a}, cubital:{c:0x2f57c4,r:.3,cc:.8,e:0x0c1c4a}
};
function mat(k){
  const L=LOOK[k]||{c:0x999999,r:.5};
  const m=new THREE.MeshPhysicalMaterial({color:L.c, roughness:L.r, metalness:0, clearcoat:L.cc||0, clearcoatRoughness:.35,
    emissive:L.e||0, transparent:L.o!==undefined, opacity:L.o===undefined?1:L.o, side:L.side===2?THREE.DoubleSide:THREE.FrontSide});
  if(L.o!==undefined && L.o<.9) m.depthWrite=false;
  return m;
}
function centroid(geoms){ const b=new THREE.Box3(); geoms.forEach(g=>b.union(g.boundingBox)); return b.getCenter(new THREE.Vector3()); }
function axisOf(g){ /* principal direction of a mesh (power iteration) */
  const p=g.attributes.position.array, n=p.length/3, c=new THREE.Vector3();
  for(let i=0;i<n;i++){ c.x+=p[3*i]; c.y+=p[3*i+1]; c.z+=p[3*i+2]; } c.divideScalar(n);
  const C=[0,0,0,0,0,0,0,0,0];
  for(let i=0;i<n;i++){ const d=[p[3*i]-c.x,p[3*i+1]-c.y,p[3*i+2]-c.z]; for(let a=0;a<3;a++) for(let b=0;b<3;b++) C[3*a+b]+=d[a]*d[b]; }
  let v=new THREE.Vector3(1,1,1).normalize();
  for(let it=0;it<30;it++){ v=new THREE.Vector3(C[0]*v.x+C[1]*v.y+C[2]*v.z, C[3]*v.x+C[4]*v.y+C[5]*v.z, C[6]*v.x+C[7]*v.y+C[8]*v.z).normalize(); }
  let lo=1e9, hi=-1e9; for(let i=0;i<n;i++){ const t=(p[3*i]-c.x)*v.x+(p[3*i+1]-c.y)*v.y+(p[3*i+2]-c.z)*v.z; lo=Math.min(lo,t); hi=Math.max(hi,t); }
  return {c, v, lo, hi};
}
const ease = x => x<=0?0: x>=1?1: x*x*(3-2*x);
const span = (t,a,b) => ease((t-a)/(b-a));

/* ---------- scenes ---------- */
const SCN = {
  gallCondition:{model:'gall', mode:'stones'}, gallNature:{model:'gall', mode:'remove'},
  eyeCondition:{model:'eye', mode:'cloudy'}, eyeNature:{model:'eye', mode:'iol'},
  cannula:{model:'arm', mode:'cannula'}
};
export const SCENE_KEYS = Object.keys(SCN);

export async function mount(host, key, opts={}){
  const cfg=SCN[key]; if(!cfg) throw new Error('no scene');
  const parts=await loadModel(cfg.model);
  if(opts.cancelled && opts.cancelled()) return {dispose(){}};
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const renderer=new THREE.WebGLRenderer({antialias:true, alpha:true, powerPreference:'low-power', preserveDrawingBuffer:!!opts.still});
  renderer.setPixelRatio(Math.min(2, devicePixelRatio||1));
  renderer.outputColorSpace=THREE.SRGBColorSpace; renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.05;
  renderer.localClippingEnabled=true;
  host.appendChild(renderer.domElement);
  const scene=new THREE.Scene();
  const pm=new THREE.PMREMGenerator(renderer); scene.environment=pm.fromScene(new RoomEnvironment(),0.04).texture; scene.environmentIntensity=.55;
  scene.add(new THREE.HemisphereLight(0xfff4ea,0x3a2a26,.55));
  const key1=new THREE.DirectionalLight(0xfff1e2,2.4); scene.add(key1);           // upper left, matches the drawings
  const rim=new THREE.DirectionalLight(0xbcd4ff,.7); scene.add(rim);

  const root=new THREE.Group(); scene.add(root);
  const meshes={}; const byKey=k=>meshes[k]||[];
  parts.forEach(p=>{ const m=new THREE.Mesh(p.g, mat(p.k)); m.userData.k=p.k; (meshes[p.k]=meshes[p.k]||[]).push(m); root.add(m); });
  // transparent layers draw last
  root.children.forEach(m=>{ if(m.material.transparent) m.renderOrder=m.material.opacity<.5?3:2; });
  ['vein','cubital'].forEach(k=>byKey(k).forEach(m=>{ m.renderOrder=4; m.material.depthTest=true; }));

  const anchors={}, extras=[];
  const camera=new THREE.PerspectiveCamera(30,1,0.001,10);
  let target=new THREE.Vector3(), viewDir=new THREE.Vector3(0,0,-1), frame=.2;
  const tick=[];   // per-frame animations: fn(t)

  if(cfg.model==='gall'){
    const gb=byKey('gallbladder')[0].geometry, A=axisOf(gb);
    // fundus end = the end farther from the cystic duct
    const cy=centroid(byKey('cystic').map(m=>m.geometry));
    const toCy=cy.clone().sub(A.c); const sgn=Math.sign(toCy.dot(A.v))||1;
    const stoneMat=new THREE.MeshPhysicalMaterial({color:0xb08a3c, roughness:.8, clearcoat:.3, transparent:true});
    const stones=new THREE.Group(); root.add(stones);
    const R=(A.hi-A.lo);
    [[-.30,.0042],[-.18,.0050],[-.06,.0036],[-.24,.0030],[ .04,.0032]].forEach(([f,r],i)=>{
      const s=new THREE.Mesh(new THREE.IcosahedronGeometry(r,2), stoneMat);
      const off=new THREE.Vector3(Math.sin(i*2.1),Math.cos(i*1.7),Math.sin(i*3.3)).multiplyScalar(r*.35);
      s.position.copy(A.c).addScaledVector(A.v,-sgn*f*R).add(off); s.scale.set(1,.85,.95); stones.add(s);
    });
    anchors.gallbladder=A.c.clone().addScaledVector(A.v,-sgn*.25*R);
    anchors.liver=A.c.clone().add(new THREE.Vector3(-.005,.045,-.012));
    anchors.duct=centroid(byKey('duct').map(m=>m.geometry));
    anchors.stones=stones.children[1].position.clone();
    anchors.duodenum=centroid(byKey('duodenum').map(m=>m.geometry));
    target=A.c.clone().lerp(anchors.duct,.3).add(new THREE.Vector3(.004,.006,0)); viewDir.set(-.12,-.5,-1).normalize(); frame=.12;
    if(cfg.mode==='remove'){
      const cA=axisOf(byKey('cystic')[0].geometry);
      const clipMat=new THREE.MeshStandardMaterial({color:0xc9cfd6, metalness:1, roughness:.28});
      const clips=new THREE.Group(); root.add(clips);
      [-.12,.12].forEach(f=>{
        const cl=new THREE.Mesh(new THREE.BoxGeometry(.0075,.0016,.0024), clipMat);
        cl.position.copy(cA.c).addScaledVector(cA.v,f*(cA.hi-cA.lo));
        cl.quaternion.setFromUnitVectors(new THREE.Vector3(1,0,0), new THREE.Vector3().crossVectors(cA.v,new THREE.Vector3(0,0,1)).normalize());
        clips.add(cl);
      });
      anchors.clips=cA.c.clone();
      const move=[...byKey('gallbladder'), stones];
      const out=new THREE.Vector3(0,-.07,-.06);
      tick.push(t=>{
        const T=t%10, c=span(T,1.5,3), g=span(T,4,7.2);
        clips.children.forEach(cl=>cl.scale.setScalar(Math.max(.001,c)));
        move.forEach(o=>{ o.position.copy(out).multiplyScalar(g); });
        byKey('gallbladder')[0].material.opacity=.62*(1-g*.85); stoneMat.opacity=1-g;
      });
    }
  }

  if(cfg.model==='eye'){
    const all=root.children.map(m=>m.geometry); const c=centroid(all);
    const lensG=byKey('lens')[0].geometry, L=axisOf(lensG);
    const cut=new THREE.Plane(new THREE.Vector3(-1,0,0), c.x);   // keep the far half; we look at the cut face
    root.children.forEach(m=>{ m.material.clippingPlanes=[cut]; m.material.clipShadows=true; });
    anchors.lens=lensG.boundingBox.getCenter(new THREE.Vector3());
    anchors.cornea=centroid(byKey('cornea').map(m=>m.geometry));
    anchors.iris=centroid(byKey('iris').map(m=>m.geometry));
    anchors.retina=centroid(byKey('retina').map(m=>m.geometry)).add(new THREE.Vector3(0,.004,0));
    // the front of the eye is the side the cornea sits on
    const front=anchors.cornea.clone().sub(c).normalize();
    target=c.clone().lerp(anchors.lens,.35); viewDir.copy(new THREE.Vector3(1,0,0)).addScaledVector(front,.55).add(new THREE.Vector3(0,.18,0)).normalize(); frame=.03;
    if(cfg.mode==='iol'){
      const cloudy=byKey('lens')[0];
      const iolMat=new THREE.MeshPhysicalMaterial({color:0xe8f4ff, roughness:.05, clearcoat:1, transparent:true, opacity:0, side:THREE.DoubleSide, clippingPlanes:[cut], depthWrite:false});
      const iol=new THREE.Group(); iol.position.copy(anchors.lens); root.add(iol);
      const optic=new THREE.Mesh(new THREE.SphereGeometry(.0030,32,16), iolMat); optic.scale.set(1,1,.32);
      optic.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1), front); iol.add(optic);
      [1,-1].forEach(s=>{ const h=new THREE.Mesh(new THREE.TorusGeometry(.0042,.00018,8,40,Math.PI*.55), iolMat);
        h.quaternion.copy(optic.quaternion); h.rotateZ(s>0?.2:Math.PI+.2); iol.add(h); });
      anchors.newlens=anchors.lens.clone();
      tick.push(t=>{
        const T=t%9, out=span(T,1.5,3.5), inn=span(T,4,6);
        const sc=1-out*.25; cloudy.material.opacity=.96*(1-out); cloudy.visible=out<.99; cloudy.scale.setScalar(sc);
        cloudy.position.copy(anchors.lens).multiplyScalar(1-sc);
        iolMat.opacity=.5*inn;
      });
    }
  }

  if(cfg.model==='arm'){
    const cub=byKey('cubital')[0], A=axisOf(cub.geometry);
    anchors.cubital=A.c.clone();
    { const g=byKey('vein')[1].geometry.attributes.position.array; let best=null, bd=1e9, ty=A.c.y-.07;
      for(let i=0;i<g.length;i+=3){ const d=Math.abs(g[i+1]-ty); if(d<bd){ bd=d; best=new THREE.Vector3(g[i],g[i+1],g[i+2]); } } anchors.vein=best; }
    anchors.bone=byKey('bone')[1].geometry.boundingBox.getCenter(new THREE.Vector3());
    // a cannula: thin plastic tube in the vein, with a green hub, lying along the vein
    const along=A.v.clone(); if(along.y>0) along.negate();
    const tubeMat=new THREE.MeshPhysicalMaterial({color:0xf4f6f8, roughness:.15, clearcoat:1, transparent:true, opacity:.85});
    const hubMat=new THREE.MeshPhysicalMaterial({color:0x2e9e52, roughness:.35, clearcoat:.6});
    const can=new THREE.Group(); root.add(can);
    const tube=new THREE.Mesh(new THREE.CylinderGeometry(.0006,.0006,.022,12), tubeMat); tube.position.y=-.011; can.add(tube);
    const hub=new THREE.Mesh(new THREE.CylinderGeometry(.0026,.0018,.012,20), hubMat); hub.position.y=.006; can.add(hub);
    const wing=new THREE.Mesh(new THREE.BoxGeometry(.012,.0006,.006), hubMat); wing.position.y=.002; can.add(wing);
    const dir=along.clone().add(new THREE.Vector3(0,0,.35)).normalize();     // enters at a shallow angle from the front (+Z is front in this body)
    can.quaternion.setFromUnitVectors(new THREE.Vector3(0,-1,0), dir);
    const tip=A.c.clone().addScaledVector(along,.006);
    anchors.cannula=tip.clone().addScaledVector(dir,-.03);
    const veinBase=new THREE.Color(LOOK.cubital.c), veinHot=new THREE.Color(0x6f8fe0);
    tick.push(t=>{
      const T=t%7, s=span(T,.5,2.5);
      can.position.copy(tip).addScaledVector(dir,-.03*(1-s));
      cub.material.color.copy(veinBase).lerp(veinHot,.5+.5*Math.sin(t*2.4));
    });
    target=A.c.clone().add(new THREE.Vector3(0,-.015,0)); viewDir.set(-.3,.12,1).normalize(); frame=.16;
  }

  /* camera, light placement relative to the view: key light from the viewer's upper left */
  const fitDist=frame/(2*Math.tan(THREE.MathUtils.degToRad(camera.fov/2)));
  camera.position.copy(target).addScaledVector(viewDir,fitDist*1.15);
  camera.lookAt(target);
  const right=new THREE.Vector3().crossVectors(new THREE.Vector3().subVectors(target,camera.position).normalize(), camera.up).normalize();
  key1.position.copy(camera.position).addScaledVector(right,-fitDist*.9).add(new THREE.Vector3(0,fitDist*.9,0)); key1.target.position.copy(target); scene.add(key1.target);
  rim.position.copy(target).addScaledVector(viewDir,-fitDist).addScaledVector(right,fitDist*.6);
  camera.near=fitDist/50; camera.far=fitDist*20; camera.updateProjectionMatrix();

  const controls=new OrbitControls(camera, renderer.domElement);
  controls.target.copy(target); controls.enableDamping=true; controls.enablePan=false;
  controls.minDistance=fitDist*.45; controls.maxDistance=fitDist*2.2; controls.rotateSpeed=.6;
  controls.autoRotate=!reduce && !opts.still; controls.autoRotateSpeed=.6;
  let swing=0; controls.addEventListener('start',()=>{ controls.autoRotate=false; });

  /* labels with leader lines */
  const lay=document.createElement('div'); lay.className='v3d-labels'; host.appendChild(lay);
  const svgNS='http://www.w3.org/2000/svg', svg=document.createElementNS(svgNS,'svg'); lay.appendChild(svg);
  const labs=(opts.labels||[]).filter(l=>anchors[l.key]).map(l=>{
    const d=document.createElement('div'); d.className='v3d-lab'; d.textContent=l.text; lay.appendChild(d);
    const ln=document.createElementNS(svgNS,'line'); const dot=document.createElementNS(svgNS,'circle'); dot.setAttribute('r','3');
    svg.appendChild(ln); svg.appendChild(dot); return {l,d,ln,dot};
  });
  const v=new THREE.Vector3();
  function placeLabels(W,H){
    const pts=labs.map(o=>{ v.copy(anchors[o.l.key]); v.project(camera); return {o, x:(v.x*.5+.5)*W, y:(-v.y*.5+.5)*H}; });
    const slot={};
    ['L','R'].forEach(side=>{
      const g=pts.filter(p=>(p.x<W/2)===(side==='L')).sort((a,b)=>a.y-b.y);
      let last=-1e9; g.forEach(p=>{ p.ly=Math.max(p.y, last+40, 22); last=p.ly; });
      const over=last-(H-22); if(over>0) g.forEach(p=>{ p.ly-=over; });
    });
    pts.forEach(({o,x,y,ly})=>{
      const left=x<W/2, lx=left? 14 : W-14;
      o.d.style.left=(left? lx : '')+(left?'px':''); o.d.style.right=left? '' : (W-lx)+'px';
      o.d.style.top=ly+'px'; o.d.classList.toggle('r',!left);
      const bw=o.d.offsetWidth; const ex= left? lx+bw+6 : lx-bw-6;
      o.ln.setAttribute('x1',x); o.ln.setAttribute('y1',y); o.ln.setAttribute('x2',ex); o.ln.setAttribute('y2',ly);
      o.dot.setAttribute('cx',x); o.dot.setAttribute('cy',y);
    });
  }

  let raf=0, alive=true; const t0=performance.now();
  function size(){ const W=host.clientWidth||600, H=host.clientHeight||400; renderer.setSize(W,H,false); camera.aspect=W/H;
    // keep the whole subject in view on a tall phone screen
    camera.fov = W/H<1 ? 30/Math.max(.55,W/H) : 30; camera.updateProjectionMatrix(); svg.setAttribute('viewBox',`0 0 ${W} ${H}`); return [W,H]; }
  let [W,H]=size();
  const ro=new ResizeObserver(()=>{ [W,H]=size(); }); ro.observe(host);
  function render(now){
    if(!alive) return;
    const t=reduce? 6 : (opts.time!==undefined? opts.time : (now-t0)/1000);
    tick.forEach(f=>f(t));
    if(controls.autoRotate){ swing+=.004; controls.autoRotateSpeed=.9*Math.cos(swing); }   // gentle sway, never spins away
    controls.update(); renderer.render(scene,camera); placeLabels(W,H);
    if(!opts.still) raf=requestAnimationFrame(render);
  }
  render(performance.now());
  return {
    renderAt(t){ tick.forEach(f=>f(t)); controls.update(); renderer.render(scene,camera); placeLabels(W,H); },
    dispose(){ alive=false; cancelAnimationFrame(raf); ro.disconnect(); controls.dispose();
      scene.traverse(o=>{ if(o.isMesh){ if(!parts.some(p=>p.g===o.geometry)) o.geometry.dispose(); o.material.dispose(); } });
      pm.dispose(); renderer.dispose(); host.innerHTML=''; }
  };
}
