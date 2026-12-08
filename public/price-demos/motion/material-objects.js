import {resizeDrawingBuffer} from './render-budget.js?v=8cc99919ddb6576f';

const id=Number(location.pathname.match(/\/(?:demo|price-demos)\/([7-9])(?:\/|$)/)?.[1]);
const library=new URL(id===7?'../7/vendor/three.module.js?v=8cc99919ddb6576f':id===8?'../8/vendor/three.module.js?v=8cc99919ddb6576f':'../9/assets/three.module.js?v=8cc99919ddb6576f',import.meta.url);
library.search=new URL(import.meta.url).search;
const THREE=await import(library.href);

const clamp = n => Math.max(0,Math.min(1,n));
const ease = n => {const t=clamp(n);return t*t*(3-2*t);};

/** Original dimensional studies, not representations of production mechanisms.
 * A native-scroll timeline owns the pose. There is no idle animation clock. */
export function createMaterialStudy(host,{kind='mechanism'}={}) {
  const compact=()=>innerWidth<720;
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.3;
  renderer.setClearColor(0,0);host.append(renderer.domElement);
  renderer.domElement.setAttribute('aria-hidden','true');
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(33,1,.1,100);
  const object=new THREE.Group();scene.add(object);
  scene.add(new THREE.HemisphereLight('#e9f4ff','#494635',3));
  const key=new THREE.DirectionalLight('#ffefce',4.1);key.position.set(-5,7,10);scene.add(key);
  const rim=new THREE.DirectionalLight('#a0d8ff',3);rim.position.set(7,3,-6);scene.add(rim);
  const faces=Array.from({length:6},(_,i)=>{
    const canvas=document.createElement('canvas');canvas.width=canvas.height=128;const c=canvas.getContext('2d');
    if(!c)throw new Error('Reflection drawing unavailable');
    c.fillStyle=i===2?'#f8f5e9':'#69777b';c.fillRect(0,0,128,128);
    const wash=c.createLinearGradient(0,0,128,128);wash.addColorStop(0,'#fbf3db');wash.addColorStop(.25,'#e3eef1');wash.addColorStop(.5,'#293c45');wash.addColorStop(.7,'#d7dedc');wash.addColorStop(1,'#56605e');c.fillStyle=wash;c.fillRect(0,0,128,128);
    c.fillStyle='#ffffff';c.fillRect(i%2?13:80,12,15,92);return canvas;
  });
  const reflection=new THREE.CubeTexture(faces);reflection.colorSpace=THREE.SRGBColorSpace;reflection.needsUpdate=true;
  const pmrem=new THREE.PMREMGenerator(renderer),environment=pmrem.fromCubemap(reflection);scene.environment=environment.texture;reflection.dispose();pmrem.dispose();
  const resources=new Set(),materials=new Set(),parts=[],rotors=[];
  const geo=g=>(resources.add(g),g);
  const mat=(color,metalness=.65,roughness=.3)=>{const m=new THREE.MeshStandardMaterial({color,metalness,roughness});materials.add(m);return m;};
  const silver=mat('#c9d4d8',.88,.23),steel=mat('#63777e',.9,.26),brass=mat('#c5a569',.82,.28);
  const ink=mat('#1e2930',.55,.38),rubber=mat('#11151a',.05,.78),cream=mat('#ded8c9',.12,.55);
  const bronze=mat('#756249',.75,.36),wood=mat('#8e7250',.12,.75),green=mat('#6c7e5d',.04,.88);
  const blue=mat('#3e6caa',.68,.3),glass=mat('#688c8e',.7,.17);
  function mesh(g,m,x=0,y=0,z=0,parent=object){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);parent.add(o);return o;}
  const box=(x,y,z)=>geo(new THREE.BoxGeometry(x,y,z));
  const cylinder=(r,h,segments=64)=>{const g=geo(new THREE.CylinderGeometry(r,r,h,segments));g.rotateX(Math.PI/2);return g;};
  function part(node,spread){parts.push({node,base:node.position.clone(),spread});return node;}
  function ring(r,t,m,z=0,parent=object){return mesh(geo(new THREE.TorusGeometry(r,t,10,96)),m,0,0,z,parent);}
  function screws(radius,count,z,parent=object){
    const batch=new THREE.InstancedMesh(cylinder(.065,.045,12),silver,count),d=new THREE.Object3D();
    for(let i=0;i<count;i++){const a=i/count*Math.PI*2;d.position.set(Math.cos(a)*radius,Math.sin(a)*radius,z);d.updateMatrix();batch.setMatrixAt(i,d.matrix);}batch.instanceMatrix.needsUpdate=true;parent.add(batch);
  }
  function gear(radius,teeth,x,y,z,ratio){
    const s=new THREE.Shape(),count=teeth*4;
    for(let i=0;i<=count;i++){const a=i/count*Math.PI*2,r=radius*(i%4===0||i%4===3?.91:1);i?s.lineTo(Math.cos(a)*r,Math.sin(a)*r):s.moveTo(r,0);}
    const hole=new THREE.Path();hole.absarc(0,0,radius*.23,0,Math.PI*2,true);s.holes.push(hole);
    const g=geo(new THREE.ExtrudeGeometry(s,{depth:.13,bevelEnabled:true,bevelSegments:1,bevelSize:.015,bevelThickness:.014,steps:1,curveSegments:12}));
    const group=new THREE.Group();group.position.set(x,y,z);object.add(group);mesh(g,brass,0,0,0,group);ring(radius*.7,.026,steel,.145,group);
    const spoke=box(radius*.92,.075,.07);
    for(let i=0;i<6;i++){const a=i*Math.PI/3;const o=mesh(spoke,steel,Math.cos(a)*radius*.48,Math.sin(a)*radius*.48,.14,group);o.rotation.z=a;}
    mesh(cylinder(radius*.16,.2,32),silver,0,0,.13,group);screws(radius*.45,3,.2,group);
    part(group,new THREE.Vector3(x*.06,y*.06,.5+Math.abs(ratio)*.2));rotors.push({node:group,ratio});return group;
  }
  if(kind==='mechanism') {
    part(mesh(cylinder(3,.18),steel,0,0,-.6),new THREE.Vector3(0,0,-1.2));
    ring(2.85,.055,brass,-.48);ring(2.7,.018,silver,-.47);screws(2.62,12,-.42);
    gear(1.22,52,-.96,.65,-.2,1);gear(.88,40,1.02,.74,-.06,-1.4);gear(1.03,44,.4,-1.12,.1,1.1);gear(.59,28,-1.75,-1.18,.34,-1.8);
    const bridge=part(new THREE.Group(),new THREE.Vector3(0,.1,1.7));object.add(bridge);
    for(const [x,y,r] of [[-.96,.65,.48],[1.02,.74,-.35],[.4,-1.12,.75]]){const beam=mesh(box(1.5,.3,.16),cream,x*.6,y*.6,.65,bridge);beam.rotation.z=r;}
    screws(.72,5,.8,bridge);
    const balance=new THREE.Group();balance.position.set(1.77,-1.47,.6);part(balance,new THREE.Vector3(-.3,0,2.1));object.add(balance);ring(.57,.035,brass,0,balance);ring(.48,.012,silver,0,balance);
    const curve=new THREE.CatmullRomCurve3(Array.from({length:150},(_,i)=>{const a=i/149*Math.PI*11,r=.06+i/149*.36;return new THREE.Vector3(Math.cos(a)*r,Math.sin(a)*r,.035);}));
    mesh(geo(new THREE.TubeGeometry(curve,149,.009,5,false)),blue,0,0,0,balance);rotors.push({node:balance,ratio:-2});
    const jewels=new THREE.InstancedMesh(geo(new THREE.SphereGeometry(.075,12,8)),mat('#71404c',.5,.15),9),d=new THREE.Object3D();
    for(let i=0;i<9;i++){const a=i/9*Math.PI*2;d.position.set(Math.cos(a)*2.3,Math.sin(a)*2.3,-.38);d.updateMatrix();jewels.setMatrixAt(i,d.matrix);}jewels.instanceMatrix.needsUpdate=true;object.add(jewels);
  } else if(kind==='wheel') {
    renderer.toneMappingExposure=1.02;key.intensity=2.7;rim.intensity=1.8;scene.environmentIntensity=.8;
    const tyre=part(new THREE.Group(),new THREE.Vector3(0,0,-1));object.add(tyre);ring(2.45,.53,rubber,0,tyre);ring(2.55,.017,steel,.46,tyre);ring(2.55,.012,steel,-.46,tyre);
    const treads=new THREE.InstancedMesh(box(.04,.035,.58),rubber,96),d=new THREE.Object3D();
    for(let i=0;i<96;i++){const a=i/96*Math.PI*2;d.position.set(Math.cos(a)*2.97,Math.sin(a)*2.97,0);d.rotation.set(0,0,a+Math.PI/2);d.updateMatrix();treads.setMatrixAt(i,d.matrix);}treads.instanceMatrix.needsUpdate=true;tyre.add(treads);
    const rotor=part(mesh(cylinder(2.03,.12),steel,0,0,-.09),new THREE.Vector3(0,0,.5));
    const holes=new THREE.InstancedMesh(cylinder(.055,.13,8),rubber,90);
    for(let i=0;i<90;i++){const a=i/30*Math.PI*2+(Math.floor(i/30)*.05),r=1.4+Math.floor(i/30)*.19;d.position.set(Math.cos(a)*r,Math.sin(a)*r,0);d.updateMatrix();holes.setMatrixAt(i,d.matrix);}holes.instanceMatrix.needsUpdate=true;rotor.add(holes);
    const rimGroup=new THREE.Group();rimGroup.position.z=.48;part(rimGroup,new THREE.Vector3(0,0,1.65));object.add(rimGroup);ring(2.07,.09,silver,0,rimGroup);ring(1.92,.025,steel,.05,rimGroup);mesh(cylinder(.48,.26,48),silver,0,0,.05,rimGroup);
    const spokePath=new THREE.Shape();spokePath.moveTo(-.14,.35);spokePath.bezierCurveTo(-.05,.82,.22,1.4,.3,1.95);spokePath.lineTo(.43,1.95);spokePath.bezierCurveTo(.37,1.4,.11,.74,.12,.35);spokePath.closePath();
    const spokeGeo=geo(new THREE.ExtrudeGeometry(spokePath,{depth:.12,bevelEnabled:true,bevelSize:.027,bevelThickness:.025,bevelSegments:2,steps:1,curveSegments:12}));
    const spokeFinish=mat('#7f969e',.94,.2);
    for(let i=0;i<5;i++){const a=i/5*Math.PI*2;for(const side of [-1,1]){const spoke=mesh(spokeGeo,spokeFinish,0,0,0,rimGroup);spoke.scale.x=side;spoke.rotation.z=a;}}
    screws(.3,5,.23,rimGroup);rotors.push({node:rimGroup,ratio:.3});
    const caliper=part(new THREE.Group(),new THREE.Vector3(1.2,.1,.8));object.add(caliper);
    const caliperShape=new THREE.Shape();caliperShape.moveTo(-.25,-.7);caliperShape.quadraticCurveTo(-.5,-.7,-.5,-.4);caliperShape.lineTo(-.5,.5);caliperShape.quadraticCurveTo(-.5,.75,-.25,.75);caliperShape.lineTo(.28,.75);caliperShape.quadraticCurveTo(.5,.75,.5,.5);caliperShape.lineTo(.5,-.4);caliperShape.quadraticCurveTo(.5,-.7,.28,-.7);caliperShape.closePath();
    const caliperBody=mesh(geo(new THREE.ExtrudeGeometry(caliperShape,{depth:.42,bevelEnabled:true,bevelSegments:2,bevelSize:.045,bevelThickness:.04,steps:1,curveSegments:8})),blue,1.72,1.05,.08,caliper);caliperBody.rotation.z=-.38;
    for(let i=0;i<3;i++){const cut=mesh(box(.08,.75,.04),ink,1.55+i*.12,1.05,.57,caliper);cut.rotation.z=-.38;}
  } else {
    object.rotation.x=-Math.PI/2;
    mesh(box(7,.2,5.3),cream,0,-.2,0);mesh(box(7.3,.08,5.6),bronze,0,-.33,0);
    const walls=part(new THREE.Group(),new THREE.Vector3(0,2.5,0));object.add(walls);
    mesh(box(7,1.8,.13),cream,0,.8,-2.55,walls);mesh(box(.14,1.8,5.2),cream,-3.44,.8,0,walls);mesh(box(.12,1.8,2.6),wood,.5,.8,-1.2,walls);
    mesh(box(2.55,1.6,.05),glass,2,.72,-.05,walls);mesh(box(.08,1.8,5.1),bronze,3.45,.8,0,walls);
    for(let i=0;i<7;i++)mesh(box(.06,1.75,.07),bronze,.6+i*.47,.78,2.55,walls);
    mesh(box(2.45,.5,.85),wood,-1.6,.18,-1.7);mesh(box(2.25,.18,.7),cream,-1.6,.52,-1.7);mesh(box(.68,.22,1.15),cream,-2.4,.1,.5);
    mesh(box(1.8,.12,1.05),wood,-.5,.55,.7);mesh(box(.1,.7,.1),bronze,-1.15,.14,.7);mesh(box(.1,.7,.1),bronze,.15,.14,.7);
    for(let i=0;i<4;i++){const x=i%2?-.05:-1.05,z=i<2?1.5:-.1;mesh(box(.48,.16,.46),green,x,.3,z);mesh(box(.46,.6,.1),wood,x,.6,z+(i<2?.2:-.2));}
    mesh(box(2.35,.33,1.65),cream,2,.1,-1.4);mesh(box(1.05,.18,.45),wood,1.4,.35,-1.8);mesh(box(1.05,.18,.45),wood,2.6,.35,-1.8);
    const roof=part(mesh(box(7.3,.16,5.55),wood,0,1.9,0),new THREE.Vector3(1.2,3.5,-.5));roof.material=mat('#b7ac91',.3,.42);
    const leafGeo=geo(new THREE.IcosahedronGeometry(.3,1));for(const [x,z] of [[-2.7,1.9],[2.75,1.9]]){mesh(geo(new THREE.CylinderGeometry(.18,.13,.3,16)),bronze,x,.08,z);const crown=mesh(leafGeo,green,x,.5,z);crown.scale.y=1.4;}
    object.rotation.x=0;
  }
  let pose=0,target=0,frame=0,ready=false,dead=false,visible=false,last=0;
  let px=0,py=0,tx=0,ty=0,pointerBounds=null;
  const fine=matchMedia('(hover:hover) and (pointer:fine)');
  function compose(q) {
    const split=Math.sin(ease(q)*Math.PI)*.95;
    for(const item of parts)item.node.position.copy(item.base).addScaledVector(item.spread,split);
    for(const rotor of rotors)rotor.node.rotation.z=q*Math.PI*rotor.ratio;
    if(kind==='room'){
      object.rotation.set(.04+py*.035,-.3+q*.8+px*.08,0);
      camera.position.set(Math.sin(.65+q*.5)*12,8.5+Math.sin(q*Math.PI)*2.5,Math.cos(.65+q*.5)*12);camera.lookAt(0,.8,0);
    }else{
      object.rotation.set(.1+py*.07,-.45+q*.75+px*.12,kind==='wheel'?-.08:-.13);
      camera.position.set(Math.sin(q*Math.PI)*1.2,Math.cos(q*Math.PI)*.3,compact()?15:12.5);camera.lookAt(0,0,.3);
    }
  }
  function render(time){
    frame=0;if(dead||!ready||!visible||document.hidden)return;
    if(compact()&&time-last<30){request();return;}last=time;
    pose+=(target-pose)*.22;px+=(tx-px)*.18;py+=(ty-py)*.18;
    compose(pose);renderer.render(scene,camera);host.dataset.spatialReady='true';
    if(Math.abs(target-pose)+Math.abs(tx-px)+Math.abs(ty-py)>.001)request();
  }
  function request(){if(!frame&&!dead&&ready&&visible&&!document.hidden)frame=requestAnimationFrame(render);}
  function progress(value){target=reduced.matches?.18:clamp(value);request();}
  function resize(){if(dead||!host.clientWidth||!host.clientHeight)return;resizeDrawingBuffer(renderer,host.clientWidth,host.clientHeight,{compact:compact(),maxDpr:compact()?1.15:1.5});camera.aspect=host.clientWidth/host.clientHeight;camera.updateProjectionMatrix();pointerBounds=null;request();}
  const sizing=new ResizeObserver(resize);sizing.observe(host);
  const intersection=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible)request();else{cancelAnimationFrame(frame);frame=0;}},{rootMargin:'80px'});intersection.observe(host);
  const enter=()=>{pointerBounds=host.getBoundingClientRect();};
  const move=e=>{if(!fine.matches||reduced.matches||!pointerBounds)return;tx=clamp((e.clientX-pointerBounds.left)/pointerBounds.width)*2-1;ty=clamp((e.clientY-pointerBounds.top)/pointerBounds.height)*2-1;request();};
  const leave=()=>{tx=ty=0;pointerBounds=null;request();};
  const visibility=()=>{if(document.hidden){cancelAnimationFrame(frame);frame=0;}else request();};
  const change=()=>progress(target);
  const lost=event=>{event.preventDefault();ready=false;host.dataset.spatialReady='false';cancelAnimationFrame(frame);frame=0;};
  renderer.domElement.addEventListener('webglcontextlost',lost);
  host.addEventListener('pointerenter',enter);host.addEventListener('pointermove',move,{passive:true});host.addEventListener('pointerleave',leave);
  document.addEventListener('visibilitychange',visibility);reduced.addEventListener('change',change);
  resize();compose(.18);
  renderer.compileAsync(scene,camera).catch(()=>{}).then(()=>{if(dead)return;ready=true;request();});
  return {progress,dispose(){
    if(dead)return;dead=true;cancelAnimationFrame(frame);sizing.disconnect();intersection.disconnect();
    renderer.domElement.removeEventListener('webglcontextlost',lost);host.removeEventListener('pointerenter',enter);host.removeEventListener('pointermove',move);host.removeEventListener('pointerleave',leave);
    document.removeEventListener('visibilitychange',visibility);reduced.removeEventListener('change',change);
    resources.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());environment.dispose();renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();delete host.dataset.spatialReady;
  }};
}
