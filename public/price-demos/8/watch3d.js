import * as THREE from './vendor/three.module.js?v=8cc99919ddb6576f';
import {resizeDrawingBuffer} from '/price-demos/motion/render-budget.js?v=8cc99919ddb6576f';

/* Original ORA case, applied indices, crown and articulated wrist-form bracelet.
   All geometry, textures and the reflection environment are generated locally. */
export function startWatch(host,options={}){
  const reducedQuery=matchMedia('(prefers-reduced-motion:reduce)');
  let reduced=reducedQuery.matches;
  const coarse=matchMedia('(pointer:coarse)').matches;
  let renderer;
  try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'})}catch{throw new Error('Interactive 3D is unavailable on this device.')}
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.13;
  host.appendChild(renderer.domElement);
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(32,1,.05,100);
  const model=new THREE.Group();scene.add(model);
  const resources=new Set(),textures=new Set(),materials=new Set();
  const remember=g=>{resources.add(g);return g};
  const mat=params=>{const m=new THREE.MeshPhysicalMaterial(params);materials.add(m);return m};
  const gold=!!options.gold,dark=!!options.dark,variant=options.finishVariant===1;
  const steel=mat({color:gold?'#bba16c':dark?'#343d43':'#c3cbd1',metalness:1,roughness:variant?.17:.28,clearcoat:.35,clearcoatRoughness:.2});
  const polished=mat({color:gold?'#e2c58a':dark?'#59656b':'#d8e2e9',metalness:1,roughness:.115,clearcoat:.65,clearcoatRoughness:.11});
  const inset=mat({color:dark?'#080e13':'#111d24',metalness:.9,roughness:.38});
  const warm=mat({color:'#d0a275',metalness:1,roughness:.2});
  const glass=mat({color:'#b9dce6',metalness:.05,roughness:.04,transparent:true,opacity:.07,clearcoat:1,clearcoatRoughness:.04,depthWrite:false});
  const lume=mat({color:gold?'#ece0bd':'#d2e3dd',metalness:.18,roughness:.38});
  function mesh(geo,material,x=0,y=0,z=0,parent=model){const m=new THREE.Mesh(geo,material);m.position.set(x,y,z);parent.add(m);return m}
  function cylinder(r1,r2,h,material,z,x=0,y=0,segments=96){const m=mesh(remember(new THREE.CylinderGeometry(r1,r2,h,segments,1)),material,x,y,z);m.rotation.x=Math.PI/2;return m}
  const ring=(r,t,material,z)=>mesh(remember(new THREE.TorusGeometry(r,t,12,128)),material,0,0,z);
  function rounded(w,h,depth,r=.055){const s=new THREE.Shape(),x=-w/2,y=-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);const g=new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.018,bevelThickness:.018,curveSegments:5});g.translate(0,0,-depth/2);return remember(g)}

  // Studio reflection map: broad cool softboxes, warm edge reflection, dark flags.
  const envCanvas=document.createElement('canvas');envCanvas.width=1024;envCanvas.height=512;
  const ec=envCanvas.getContext('2d');
  let gradient=ec.createLinearGradient(0,0,0,512);gradient.addColorStop(0,'#70818e');gradient.addColorStop(.25,'#151e26');gradient.addColorStop(.58,'#111a21');gradient.addColorStop(1,'#394b58');ec.fillStyle=gradient;ec.fillRect(0,0,1024,512);
  function softbox(x,y,w,h,c){const g=ec.createLinearGradient(x,0,x+w,0);g.addColorStop(0,'rgba(210,230,245,0)');g.addColorStop(.15,c);g.addColorStop(.85,c);g.addColorStop(1,'rgba(210,230,245,0)');ec.fillStyle=g;ec.fillRect(x,y,w,h)}
  softbox(70,38,155,330,'#e9f5ff');softbox(500,45,65,310,'#c3dfef');softbox(755,115,110,230,'#f0dcc0');softbox(945,70,45,260,'#b8d4e9');
  ec.fillStyle='#05090d';ec.fillRect(280,0,160,420);ec.fillRect(655,40,65,380);
  const envTexture=new THREE.CanvasTexture(envCanvas);envTexture.mapping=THREE.EquirectangularReflectionMapping;envTexture.colorSpace=THREE.SRGBColorSpace;textures.add(envTexture);
  const pmrem=new THREE.PMREMGenerator(renderer),environment=pmrem.fromEquirectangular(envTexture);scene.environment=environment.texture;scene.environmentIntensity=.95;
  scene.add(new THREE.HemisphereLight('#d9ecff','#101a24',1.2));
  const key=new THREE.DirectionalLight('#d5e8f7',3.5);key.position.set(-4,7,5);scene.add(key);
  const edge=new THREE.DirectionalLight('#ffe2bb',1.8);edge.position.set(5,2,-2);scene.add(edge);
  const face=new THREE.DirectionalLight('#d5edff',1.1);face.position.set(1,-4,6);scene.add(face);

  // Layered, thin case and shallow sapphire; proportions are deliberately restrained.
  cylinder(1.105,1.10,.18,steel,.02);
  cylinder(1.115,1.095,.06,polished,.145);
  cylinder(1.09,1.11,.08,steel,-.105);
  cylinder(1.00,1.025,.025,inset,.185);
  ring(1.075,.036,polished,.195);
  ring(.997,.012,steel,.21);
  cylinder(1.01,1.01,.012,inset,-.16);
  ring(.87,.023,polished,-.171);
  // Four short sculpted lugs meet the articulated end links.
  const lugShape=new THREE.Shape();lugShape.moveTo(-.075,-.23);lugShape.lineTo(.10,-.23);lugShape.lineTo(.14,.16);lugShape.quadraticCurveTo(.13,.28,.065,.30);lugShape.lineTo(-.10,.27);lugShape.closePath();
  const lugGeo=remember(new THREE.ExtrudeGeometry(lugShape,{depth:.19,bevelEnabled:true,bevelSize:.035,bevelThickness:.025,bevelSegments:3,steps:1,curveSegments:8}));lugGeo.translate(0,0,-.17);
  for(const sign of [-1,1])for(const side of [-1,1]){const l=mesh(lugGeo,steel,side*.48,sign*1.04,-.015);l.rotation.z=sign<0?Math.PI:0;l.scale.x=side}
  const endLink=rounded(.87,.25,.12,.045);for(const sign of [-1,1])mesh(endLink,steel,0,sign*1.19,-.205);

  // Procedural sunburst dial, with a fine grain rather than coarse rings.
  const dialCanvas=document.createElement('canvas');dialCanvas.width=dialCanvas.height=1024;const dc=dialCanvas.getContext('2d');
  const base=new THREE.Color(options.dial||'#233a34');
  dc.fillStyle='#'+base.getHexString();dc.fillRect(0,0,1024,1024);
  let randomSeed=73431;const rand=()=>{randomSeed=(Math.imul(randomSeed,1664525)+1013904223)>>>0;return randomSeed/4294967296};
  for(let i=0;i<3200;i++){const a=i*Math.PI*2/3200,j=rand(),r=505;dc.beginPath();dc.moveTo(512+Math.cos(a)*18,512+Math.sin(a)*18);dc.lineTo(512+Math.cos(a)*r,512+Math.sin(a)*r);dc.strokeStyle=j>.5?'rgba(225,242,239,'+(.015+j*.045)+')':'rgba(0,8,12,'+(.025+j*.08)+')';dc.lineWidth=.45;dc.stroke()}
  const glow=dc.createRadialGradient(270,210,10,512,512,710);glow.addColorStop(0,'rgba(170,205,198,.14)');glow.addColorStop(.5,'rgba(5,10,18,0)');glow.addColorStop(1,'rgba(0,5,10,.28)');dc.fillStyle=glow;dc.fillRect(0,0,1024,1024);
  dc.save();dc.translate(512,512);for(let i=0;i<60;i++){dc.save();dc.rotate(i*Math.PI/30);dc.fillStyle=i%5===0?'#bdc9c8':'#8b9e9f';dc.fillRect(-.9,-476,1.8,i%5===0?15:8);dc.restore()}dc.restore();
  dc.fillStyle=gold?'#5d513b':'#d8e4e0';dc.textAlign='center';dc.font='500 49px Arial';dc.fillText('O R A',512,342);dc.font='18px Arial';dc.fillText('A T E L I E R',512,378);dc.font='17px Arial';dc.fillStyle=gold?'#746b50':'#94aaa7';dc.fillText(options.label||'MERIDIAN',512,697);dc.font='13px Arial';dc.fillText('AUTOMATIC / DESIGN STUDY',512,725);
  const dialTexture=new THREE.CanvasTexture(dialCanvas);dialTexture.colorSpace=THREE.SRGBColorSpace;dialTexture.anisotropy=4;textures.add(dialTexture);
  const dialMat=mat({map:dialTexture,roughness:.4,metalness:.58,clearcoat:.25});
  mesh(remember(new THREE.CircleGeometry(.987,128)),dialMat,0,0,.21);
  // Twelve applied indices have real bevelled metallic edges.
  const indexGeo=rounded(.038,.145,.022,.008),lumeGeo=remember(new THREE.BoxGeometry(.012,.094,.006));
  for(let i=0;i<12;i++){if(i===3)continue;const a=i*Math.PI/6,r=.86;const n=mesh(indexGeo,polished,Math.sin(a)*r,Math.cos(a)*r,.239);n.rotation.z=-a;const inner=mesh(lumeGeo,lume,Math.sin(a)*r,Math.cos(a)*r,.256);inner.rotation.z=-a;if(i===0){n.position.x-=.029;inner.position.x-=.029;const n2=mesh(indexGeo,polished,.029,r,.239);mesh(lumeGeo,lume,.029,r,.256);n2.rotation.z=0}}
  // Date window and genuine depth around the aperture.
  mesh(rounded(.19,.135,.018,.012),polished,.704,0,.24);mesh(remember(new THREE.PlaneGeometry(.151,.104)),inset,.704,0,.254);
  const dateCanvas=document.createElement('canvas');dateCanvas.width=128;dateCanvas.height=96;const dateCtx=dateCanvas.getContext('2d');dateCtx.fillStyle='#10191e';dateCtx.fillRect(0,0,128,96);dateCtx.fillStyle='#d9e8ec';dateCtx.font='42px Arial';dateCtx.textAlign='center';dateCtx.fillText('15',64,62);const dateTex=new THREE.CanvasTexture(dateCanvas);dateTex.colorSpace=THREE.SRGBColorSpace;textures.add(dateTex);mesh(remember(new THREE.PlaneGeometry(.15,.1)),mat({map:dateTex,roughness:.7}),.704,0,.259);
  function hand(length,width,angle,z){const shape=new THREE.Shape();shape.moveTo(-width/2,-.13);shape.lineTo(width/2,-.13);shape.lineTo(width*.37,length*.8);shape.lineTo(0,length);shape.lineTo(-width*.37,length*.8);shape.closePath();const g=remember(new THREE.ExtrudeGeometry(shape,{depth:.015,bevelEnabled:true,bevelSize:.008,bevelThickness:.005,bevelSegments:1,steps:1}));const h=mesh(g,polished,0,0,z);h.rotation.z=angle;const strip=mesh(remember(new THREE.BoxGeometry(width*.28,length*.6,.008)),lume,0,length*.42,.022,h);return h}
  hand(.58,.052,-(10+10/60)*Math.PI/6,.28);hand(.78,.036,-Math.PI/3,.307);
  const second=mesh(remember(new THREE.BoxGeometry(.012,1.02,.009)),dark?warm:polished,0,.29,.344);second.rotation.z=-Math.PI*.72;
  // Pivot caps and the subtly convex crystal.
  cylinder(.055,.055,.025,polished,.351,0,0,40);cylinder(.025,.025,.016,warm,.372,0,0,32);
  // A flat sapphire-style lens retains the precise dial geometry in close-up.
  mesh(remember(new THREE.CircleGeometry(1.001,128)),glass,0,0,.393);
  ring(1.002,.01,polished,.384);

  // Knurled crown with forty-two fine ridges, oriented on the case's x axis.
  const crown=new THREE.Group();crown.position.set(1.185,0,.02);crown.rotation.z=Math.PI/2;model.add(crown);
  const crownBody=mesh(remember(new THREE.CylinderGeometry(.123,.123,.17,64)),polished,0,0,0,crown);
  const ridgeGeo=remember(new THREE.BoxGeometry(.013,.16,.011));for(let i=0;i<42;i++){const a=i*Math.PI*2/42;const ridge=mesh(ridgeGeo,steel,Math.cos(a)*.121,0,Math.sin(a)*.121,crown);ridge.rotation.y=-a}
  const cap=mesh(remember(new THREE.CylinderGeometry(.103,.103,.013,64)),steel,0,-.092,0,crown);cap.rotation.x=0;
  const capRing=mesh(remember(new THREE.TorusGeometry(.075,.005,8,40)),polished,0,-.102,0,crown);capRing.rotation.x=Math.PI/2;

  // Bracelet follows a wrist ellipse, leaving an opening for the case.
  const thetaStart=.56,thetaEnd=Math.PI*2-.56,linkCount=42;
  const outerGeo=rounded(.29,.235,.10,.028),centerGeo=rounded(.34,.235,.103,.025);
  if(!options.leather){
    for(let i=0;i<linkCount;i++){
      const t=thetaStart+(thetaEnd-thetaStart)*i/(linkCount-1),y=2.13*Math.sin(t),z=1.47*Math.cos(t)-1.65,angle=Math.atan2(-1.47*Math.sin(t),2.13*Math.cos(t));
      for(let row=-1;row<=1;row++){const l=mesh(row===0?centerGeo:outerGeo,row===0?polished:steel,row*.325,y,z);l.rotation.x=angle}
    }
    const clasp=mesh(rounded(.92,.62,.08,.04),steel,0,0,-3.17);clasp.rotation.x=Math.PI;
    const claspLine=mesh(remember(new THREE.BoxGeometry(.56,.009,.005)),polished,0,-.1,-3.216);
  }else{
    const lc=document.createElement('canvas');lc.width=lc.height=256;const ctx=lc.getContext('2d');ctx.fillStyle=variant?'#2e2019':'#49301e';ctx.fillRect(0,0,256,256);for(let i=0;i<6500;i++){ctx.fillStyle=rand()>.5?'#ffffff0c':'#00000030';ctx.fillRect(rand()*256,rand()*256,rand()*2+1,rand()*2+1)}const leatherTex=new THREE.CanvasTexture(lc);leatherTex.wrapS=leatherTex.wrapT=THREE.RepeatWrapping;leatherTex.repeat.set(1,6);textures.add(leatherTex);const leather=mat({color:variant?'#4c3628':'#70513a',map:leatherTex,bumpMap:leatherTex,bumpScale:.018,roughness:.8,metalness:0});
    const vertices=[],uvs=[],indices=[],steps=80;
    for(let i=0;i<=steps;i++){const t=thetaStart+(thetaEnd-thetaStart)*i/steps;for(const side of [-1,1]){vertices.push(side*.46,2.13*Math.sin(t),1.47*Math.cos(t)-1.65);uvs.push((side+1)/2,i/steps)}if(i<steps){const k=i*2;indices.push(k,k+1,k+2,k+1,k+3,k+2)}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));g.setIndex(indices);g.computeVertexNormals();remember(g);leather.side=THREE.DoubleSide;mesh(g,leather);
    const stitchMat=new THREE.LineBasicMaterial({color:'#b38b5f'});materials.add(stitchMat);for(const side of [-1,1]){const pts=[];for(let i=0;i<=80;i++){const t=thetaStart+(thetaEnd-thetaStart)*i/80;pts.push(new THREE.Vector3(side*.405,2.14*Math.sin(t),1.48*Math.cos(t)-1.65))}const g2=remember(new THREE.BufferGeometry().setFromPoints(pts));model.add(new THREE.Line(g2,stitchMat))}
    for(let i=0;i<7;i++){const t=2.1+i*.1;const hole=mesh(remember(new THREE.CircleGeometry(.025,12)),inset,0,2.14*Math.sin(t),1.49*Math.cos(t)-1.65);hole.rotation.x=Math.atan2(-1.47*Math.sin(t),2.13*Math.cos(t))}
  }
  // Engraving on the caseback; a different, intentional view rather than an empty reverse.
  const bc=document.createElement('canvas');bc.width=bc.height=512;const bx=bc.getContext('2d');bx.fillStyle=dark?'#16212a':gold?'#8d7857':'#677b89';bx.fillRect(0,0,512,512);bx.strokeStyle='#c7d5de';bx.lineWidth=2;bx.beginPath();bx.arc(256,256,207,0,Math.PI*2);bx.stroke();bx.textAlign='center';bx.fillStyle='#d5e0e6';bx.font='42px Arial';bx.fillText('O R A',256,240);bx.font='14px Arial';bx.fillText('INDEPENDENT BY DESIGN',256,280);bx.font='11px Arial';bx.fillText('M–38 / COLLECTION 01 / FICTIONAL CONCEPT',256,325);const backTex=new THREE.CanvasTexture(bc);backTex.colorSpace=THREE.SRGBColorSpace;textures.add(backTex);const back=mesh(remember(new THREE.CircleGeometry(.865,96)),mat({map:backTex,metalness:.85,roughness:.32}),0,0,-.18);back.rotation.y=Math.PI;
  for(let i=0;i<6;i++){const a=i*Math.PI/3,bolt=cylinder(.018,.018,.009,polished,-.19,Math.cos(a)*.93,Math.sin(a)*.93,16)}

  const assemblyParts=[...model.children].map(object=>({object,base:object.position.clone()}));
  const presets={threequarter:{position:[4.8,2.7,7.8],target:[0,0,-.8]},front:{position:[0,.15,9.8],target:[0,0,-.65]},profile:{position:[8.4,1.5,1.3],target:[0,0,-.8]},macro:{position:[2.75,1.3,4.5],target:[.38,.12,.02]},back:{position:[-3,1.7,-8.2],target:[0,0,-1]}};
  const desiredCamera=new THREE.Vector3(),desiredTarget=new THREE.Vector3(),lookTarget=new THREE.Vector3();
  let currentView='threequarter',auto=!!options.autoRotate&&!reduced,disposed=false,visible=true,ready=false,dragging=false,lastX=0,lastY=0,targetRX=0,targetRY=0,lastFrame=0,animation=0,dirtyUntil=0;
  function setView(name,immediate=false){const p=presets[name]||presets.threequarter;currentView=name;desiredCamera.fromArray(p.position);desiredTarget.fromArray(p.target);targetRX=0;targetRY=0;if(immediate||reduced){camera.position.copy(desiredCamera);lookTarget.copy(desiredTarget);model.rotation.set(0,0,0)}dirtyUntil=performance.now()+1800;schedule()}
  function resize(){if(disposed)return;const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);resizeDrawingBuffer(renderer,w,h,{maxDpr:coarse?1.25:1.5,compact:coarse||innerWidth<700});camera.aspect=w/h;camera.updateProjectionMatrix();dirtyUntil=performance.now()+500;schedule()}
  function draw(now){animation=0;if(disposed||!visible||document.hidden)return;if(now-lastFrame<32&&!dragging&&!options.story){schedule();return}const dt=Math.min(.06,(now-lastFrame)/1000||.016);lastFrame=now;if(auto&&!dragging)targetRY+=dt*.12;const ease=reduced||options.story?1:1-Math.exp(-dt*8);camera.position.lerp(desiredCamera,ease);lookTarget.lerp(desiredTarget,ease);model.rotation.x=THREE.MathUtils.lerp(model.rotation.x,targetRX,ease);model.rotation.y=THREE.MathUtils.lerp(model.rotation.y,targetRY,ease);camera.lookAt(lookTarget);renderer.render(scene,camera);host.classList.add('ready');if(options.story){const status=host.querySelector('.model-status');if(status)status.textContent='';}if(!options.story&&(auto||dragging||(!reduced&&now<dirtyUntil)))schedule()}
  function schedule(){if(ready&&!disposed&&!animation&&visible&&!document.hidden)animation=requestAnimationFrame(draw)}
  const onDown=e=>{if(e.pointerType==='mouse'&&e.button!==0)return;dragging=true;lastX=e.clientX;lastY=e.clientY;host.setPointerCapture?.(e.pointerId);dirtyUntil=performance.now()+1000;schedule()};
  const onMove=e=>{if(!dragging)return;targetRY+=(e.clientX-lastX)*.009;targetRX=THREE.MathUtils.clamp(targetRX+(e.clientY-lastY)*.006,-.9,.9);lastX=e.clientX;lastY=e.clientY;dirtyUntil=performance.now()+1000;schedule()};
  const onUp=()=>{dragging=false;dirtyUntil=performance.now()+1000;schedule()};
  const onKey=e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(e.key))return;e.preventDefault();if(e.key==='Home')setView(currentView);else{targetRY+=e.key==='ArrowLeft'?-.2:e.key==='ArrowRight'?.2:0;targetRX=THREE.MathUtils.clamp(targetRX+(e.key==='ArrowUp'?-.15:e.key==='ArrowDown'?.15:0),-.9,.9);dirtyUntil=performance.now()+1200;schedule()}};
  const onVisibility=()=>{if(document.hidden){cancelAnimationFrame(animation);animation=0}else{dirtyUntil=performance.now()+500;schedule()}};
  const onMotionPreference=event=>{if(disposed)return;reduced=event.matches;if(reduced){auto=false;dragging=false;cancelAnimationFrame(animation);animation=0;camera.position.copy(desiredCamera);lookTarget.copy(desiredTarget);model.rotation.set(targetRX,targetRY,0);dirtyUntil=0;lastFrame=0;}else dirtyUntil=performance.now()+500;schedule()};
  reducedQuery.addEventListener('change',onMotionPreference);
  host.addEventListener('pointerdown',onDown);host.addEventListener('pointermove',onMove);host.addEventListener('pointerup',onUp);host.addEventListener('pointercancel',onUp);host.addEventListener('keydown',onKey);document.addEventListener('visibilitychange',onVisibility);
  const resizeObserver=new ResizeObserver(resize);resizeObserver.observe(host);
  const visibilityObserver=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible){dirtyUntil=performance.now()+500;schedule()}else{cancelAnimationFrame(animation);animation=0}},{rootMargin:'80px'});visibilityObserver.observe(host);
  setView(options.view||'threequarter',true);resize();
  // Compile material programs asynchronously before the first visible frame.
  // Controls can update their targets while the photographic fallback remains.
  renderer.compileAsync(scene,camera).then(()=>{if(disposed)return;ready=true;dirtyUntil=performance.now()+500;schedule();}).catch(()=>{if(disposed)return;ready=true;schedule();});
  const dispose=()=>{if(disposed)return;disposed=true;cancelAnimationFrame(animation);resizeObserver.disconnect();visibilityObserver.disconnect();document.removeEventListener('visibilitychange',onVisibility);reducedQuery.removeEventListener('change',onMotionPreference);host.removeEventListener('pointerdown',onDown);host.removeEventListener('pointermove',onMove);host.removeEventListener('pointerup',onUp);host.removeEventListener('pointercancel',onUp);host.removeEventListener('keydown',onKey);resources.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());environment.dispose();pmrem.dispose();renderer.dispose();renderer.domElement.remove();host.classList.remove('ready')};
  dispose.view=name=>setView(name);dispose.autoRotate=value=>{auto=!!value&&!reduced;dirtyUntil=performance.now()+1000;schedule()};
  dispose.progress=p=>{if(!options.story)return;const q=reduced?0:Math.max(0,Math.min(1,p));const spread=Math.sin(Math.PI*Math.max(0,Math.min(1,(q-.1)/.74)));assemblyParts.forEach(({object,base})=>{object.position.copy(base);if(Math.abs(base.y)>1){object.position.y+=Math.sign(base.y)*spread*.8;object.position.z-=spread*.35;}else if(base.x>1.1)object.position.x+=spread*.85;else if(base.z>=.18)object.position.z+=spread*(.5+(base.z-.18)*9);else if(base.z<-.1)object.position.z-=spread*.7;});targetRX=-.22+Math.sin(q*Math.PI)*.28;targetRY=-.45+q*Math.PI*1.6;desiredCamera.set(2.2,1.3,(innerWidth<700?12.3:10.3)+spread*4.2);desiredTarget.set(0,0,-.7);dirtyUntil=0;schedule();};
  return dispose;
}
