import React,{useEffect,useMemo,useRef} from 'react';
import {Canvas,useFrame,useThree} from '@react-three/fiber';
import * as THREE from 'three';

/*
 * The story scene. A single website is drawn as stacked layers; scroll progress (0..1) drives:
 *   0.00–0.14  a blank sheet floats in the dark                (hero)
 *   0.14–0.34  the sheet separates into layers in depth        (01 listen)
 *   0.34–0.54  camera orbits the exploded stack, colour arrives (02 shape)
 *   0.54–0.74  layers collapse into one live page + phone       (03 preview)
 *   0.74–1.00  the page recedes into a ring of finished sites   (04 launch)
 */
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const smooth=(p,a,b)=>{const t=clamp((p-a)/(b-a));return t*t*(3-2*t);};
const mix=(a,b,t)=>a+(b-a)*t;

const INK='#0b0b12',MONO='#242432';
const blocks=[
 {id:'base',x:0,y:0,w:5.2,h:3.25,c:'#161620',layer:0,solid:true},
 {id:'nav',x:0,y:1.4,w:4.9,h:0.3,c:'#3b3bff',layer:1},
 {id:'hero',x:-0.95,y:0.28,w:3.1,h:1.745,c:'#efeadf',layer:2,image:true},
 {id:'l1',x:1.78,y:0.9,w:1.3,h:0.16,c:'#efeadf',layer:3},
 {id:'l2',x:1.68,y:0.6,w:1.1,h:0.16,c:'#9a9aff',layer:3.5},
 {id:'l3',x:1.58,y:0.3,w:0.9,h:0.16,c:'#efeadf',layer:4},
 {id:'cta',x:1.62,y:-0.12,w:0.9,h:0.28,c:'#e4ff3d',layer:6},
 {id:'c1',x:-1.75,y:-1.0,w:1.5,h:0.85,c:'#9a9aff',layer:4.5},
 {id:'c2',x:0,y:-1.0,w:1.5,h:0.85,c:'#e4ff3d',layer:5},
 {id:'c3',x:1.75,y:-1.0,w:1.5,h:0.85,c:'#efeadf',layer:5.5},
 {id:'foot',x:0,y:-1.5,w:4.9,h:0.16,c:'#2e2e40',layer:1.5},
];
const ringSites=['aether','atlas','auralis','ora','veloce','canvas','atlas'];

function Particles({progress,reduced}){
 const ref=useRef();
 const data=useMemo(()=>{
  const n=520,pos=new Float32Array(n*3),col=new Float32Array(n*3);
  const bone=new THREE.Color('#efeadf'),cit=new THREE.Color('#e4ff3d'),blue=new THREE.Color('#7777ff');
  for(let i=0;i<n;i++){
   pos[i*3]=(Math.random()-.5)*26;pos[i*3+1]=(Math.random()-.5)*15;pos[i*3+2]=-Math.random()*18+4;
   const c=Math.random()<.08?cit:Math.random()<.2?blue:bone;col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b;
  }
  return {pos,col};
 },[]);
 useFrame((state)=>{
  if(!ref.current)return;const p=reduced?.62:progress.get();
  ref.current.position.z=p*7;ref.current.rotation.y=p*.55+state.clock.elapsedTime*.008;ref.current.rotation.x=p*.12;
 });
 return <points ref={ref} frustumCulled={false}><bufferGeometry><bufferAttribute attach="attributes-position" args={[data.pos,3]}/><bufferAttribute attach="attributes-color" args={[data.col,3]}/></bufferGeometry><pointsMaterial size={0.035} sizeAttenuation vertexColors transparent opacity={0.75} depthWrite={false}/></points>;
}

function Story({progress,reduced}){
 const group=useRef(),page=useRef(),ring=useRef(),phone=useRef();
 const meshes=useRef([]),sites=useRef([]),heroImage=useRef();
 const {size,invalidate}=useThree();
 const textures=useMemo(()=>{
  const loader=new THREE.TextureLoader();
  const names=['canvas',...new Set(ringSites)];
  const map={};
  for(const n of names)map[n]=loader.load(`/story-media/${n}-desktop.webp`,t=>{t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;t.needsUpdate=true;invalidate();});
  map.phone=loader.load('/story-media/canvas-phone.webp',t=>{t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;t.needsUpdate=true;invalidate();});
  return map;
 },[invalidate]);
 useEffect(()=>()=>Object.values(textures).forEach(t=>t.dispose()),[textures]);
 const pointer=useRef({x:0,y:0,sx:0,sy:0});
 useEffect(()=>{
  const move=e=>{pointer.current.x=(e.clientX/window.innerWidth-.5)*2;pointer.current.y=(e.clientY/window.innerHeight-.5)*2;};
  window.addEventListener('pointermove',move,{passive:true});return()=>window.removeEventListener('pointermove',move);
 },[]);
 const tmp=useMemo(()=>({mono:new THREE.Color(MONO),target:new THREE.Color(),dark:new THREE.Color('#15151d'),white:new THREE.Color('#ffffff')}),[]);
 const aspect=useRef({});

 useFrame((state)=>{
  const t=state.clock.elapsedTime;
  const p=reduced?.6:progress.get();
  const narrow=size.width/size.height<.85;
  const explode=smooth(p,.14,.32)*(1-smooth(p,.54,.68));
  const colour=smooth(p,.2,.36);
  const device=smooth(p,.56,.72)*(1-smooth(p,.74,.86));
  const ringIn=smooth(p,.72,.86);
  const tight=smooth(p,.9,1);
  const px=pointer.current;px.sx+=(px.x-px.sx)*.05;px.sy+=(px.y-px.sy)*.05;

  // camera path
  const camZ=(p<.14?mix(10.5,9.2,smooth(p,0,.14)):p<.54?mix(9.2,9.8,smooth(p,.14,.4)):p<.74?mix(8,7.4,smooth(p,.54,.7)):mix(7.4,12,ringIn))-tight*2.4;
  const k=narrow?1.7:1;
  state.camera.position.z+=((camZ*k)-state.camera.position.z)*.12;
  state.camera.position.y+=((mix(.35,-.15,smooth(p,.14,.5))+px.sy*-.15)-state.camera.position.y)*.08;
  state.camera.position.x+=((px.sx*.3)-state.camera.position.x)*.08;
  state.camera.lookAt(0,narrow?.2:0,0);

  // website group
  const g=group.current;if(g){
   const spin=mix(-.42,.8,smooth(p,.14,.5));
   const settle=mix(spin,.1,smooth(p,.54,.7));
   const away=mix(settle,-.35,ringIn);
   g.rotation.y=away+px.sx*.18+(reduced?0:Math.sin(t*.4)*.03);
   g.rotation.x=mix(.2,.06,smooth(p,.14,.5))+px.sy*.06;
   g.rotation.z=mix(-.06,0,smooth(p,.04,.3));
   const lift=reduced?0:Math.sin(t*.8)*.07;
   let gx=1.3;gx=mix(gx,1.75,smooth(p,.1,.18));gx=mix(gx,-2.15,smooth(p,.32,.4));gx=mix(gx,1.1,smooth(p,.5,.58));gx=mix(gx,-2,smooth(p,.74,.84));gx=mix(gx,0,smooth(p,.92,1));
   g.position.set(narrow?0:gx,(narrow?.9:0)+lift,mix(0,-2.4,ringIn));
   const s=mix(narrow?.62:.86,narrow?.9:.9,device)*(1-.16*explode)*mix(1,.62,ringIn)*(1-tight);
   g.scale.setScalar(Math.max(.0001,s));
  }
  // layers
  for(let i=0;i<blocks.length;i++){
   const b=blocks[i],m=meshes.current[i];if(!m)continue;
   m.position.set(b.x*(1+explode*.06*b.layer),b.y*(1+explode*.04*b.layer),b.layer*.5*explode+(b.solid?0:.03));
   if(!b.solid){
    tmp.target.set(b.c);m.material.color.copy(tmp.mono).lerp(tmp.target,colour);
   }
  }
  // the real page shows on the hero layer
  const hi=heroImage.current;if(hi){
   const reveal=smooth(p,.5,.64);hi.material.color.copy(tmp.dark).lerp(tmp.white,reveal);hi.material.opacity=reveal;
  }
  // phone
  const ph=phone.current;if(ph){
   ph.visible=device>.01;
   ph.position.set(mix(4.6,2.75,device),mix(-1.2,-.55,device),mix(-1,1.2,device));
   ph.rotation.y=mix(-.7,-.28,device);ph.rotation.x=.04;ph.scale.setScalar(narrow?.8:1);
  }
  // ring of finished sites
  const r=ring.current;if(r){
   r.visible=ringIn>.01;r.scale.setScalar(Math.max(.0001,ringIn));
   const R=mix(5.4,3.8,tight);
   r.position.set(mix(-2,0,tight),mix(.4,0,tight),mix(-3.5,-1,tight));
   r.rotation.y=-(p*Math.PI*2.1);
   sites.current.forEach((m,i)=>{
    if(!m)return;const a=i/ringSites.length*Math.PI*2;
    m.position.set(Math.sin(a)*R,Math.sin(a*2+t*.4)*.12,Math.cos(a)*R);m.rotation.y=a;
    const tex=m.material.map;if(tex?.image&&!aspect.current[i]){aspect.current[i]=1;m.scale.y=tex.image.height/tex.image.width*1.6;}
   });
  }
 });

 return <>
  <ambientLight intensity={.9}/>
  <directionalLight position={[4,6,7]} intensity={2.4}/>
  <pointLight position={[-6,-3,3]} intensity={70} color="#5b5bff" distance={26}/>
  <pointLight position={[5,3,2]} intensity={30} color="#e4ff3d" distance={20}/>
  <Particles progress={progress} reduced={reduced}/>
  <group ref={group}>
   {blocks.map((b,i)=><mesh key={b.id} ref={el=>{meshes.current[i]=el;}}>
    <boxGeometry args={[b.w,b.h,b.solid?.1:.07]}/>
    <meshStandardMaterial color={b.solid?b.c:MONO} roughness={.42} metalness={.12}/>
    {b.image&&<mesh ref={heroImage} position={[0,0,.045]}><planeGeometry args={[b.w-.1,b.h-.1]}/><meshBasicMaterial map={textures.canvas} transparent opacity={0} toneMapped={false}/></mesh>}
    {b.solid&&<lineSegments position={[0,0,.06]}><edgesGeometry args={[new THREE.PlaneGeometry(b.w,b.h)]}/><lineBasicMaterial color="#e4ff3d" transparent opacity={.7}/></lineSegments>}
   </mesh>)}
  <mesh ref={phone} visible={false}>
   <boxGeometry args={[1.72,2.12,.08]}/><meshStandardMaterial color="#0b0b12" roughness={.3} metalness={.5}/>
   <mesh position={[0,0,.045]}><planeGeometry args={[1.6,2]}/><meshBasicMaterial map={textures.phone} toneMapped={false}/></mesh>
  </mesh>
  </group>
  <group ref={ring} visible={false}>
   {ringSites.map((n,i)=><mesh key={i} ref={el=>{sites.current[i]=el;}}>
    <planeGeometry args={[2.6,1.6]}/><meshBasicMaterial map={textures[n]} side={THREE.DoubleSide} toneMapped={false}/>
   </mesh>)}
  </group>
 </>;
}

export default function StoryScene({progress,active,reduced}){
 const dpr=typeof window!=='undefined'&&window.innerWidth<760?[1,1.4]:[1,1.7];
 return <Canvas className="cv-canvas" frameloop={active?(reduced?'demand':'always'):'never'} dpr={dpr} camera={{fov:34,position:[0,0,10.5],near:.1,far:60}} gl={{antialias:true,alpha:true,powerPreference:'high-performance'}} onCreated={({gl})=>{gl.setClearColor(new THREE.Color(INK),0);}}>
  <Story progress={progress} reduced={reduced}/>
 </Canvas>;
}
