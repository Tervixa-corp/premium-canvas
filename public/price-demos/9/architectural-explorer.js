import * as THREE from './assets/three.module.js?v=8cc99919ddb6576f';
import {Reflector} from './assets/Reflector.js?v=8cc99919ddb6576f';
import {RoomEnvironment} from './assets/RoomEnvironment.js?v=8cc99919ddb6576f';
import {mountFloorSelector} from './floor-selector.js?v=8cc99919ddb6576f';
import {resizeDrawingBuffer} from '/price-demos/motion/render-budget.js?v=8cc99919ddb6576f';
const $=selector=>document.querySelector(selector),stage=$('#masterplan'),status=$('#canvas-status');
const floorSelector=mountFloorSelector();
let {tower,floor}=floorSelector.current();
let renderer,scene,camera,sun,water,animation=0,ambientTimer=0,hovered=null,auto=false,phase=0,last=0,visible=true,ready=false,stopped=false,reflectionDirty=true;
const plates=[],floorTargets=[],litWindows=[],reduced=matchMedia('(prefers-reduced-motion: reduce)');
let angle=.8,targetAngle=.8,pitch=.35,targetPitch=.35,distance=127,lightMix=0,targetLight=0;
const target=new THREE.Vector3(0,24,0),background=new THREE.Color('#d8e7e5'),nightBackground=new THREE.Color('#304852'),daySun=new THREE.Color('#fff2d8'),warmSun=new THREE.Color('#ffb46c');
const compact=matchMedia('(max-width: 650px)');
function selectFloor(){floorSelector.set(tower,floor);}
function colourFloors(){plates.forEach(plate=>{const selected=plate.userData.tower===tower&&plate.userData.floor===floor,hover=plate===hovered;plate.material.color.set(selected?'#8dbba9':hover?'#c99875':'#d3caba');plate.material.emissive.set(selected?'#397563':hover?'#805e40':'#000000');plate.material.emissiveIntensity=selected?.16:hover?.12:0;});}

function rounded(w,d,r){const s=new THREE.Shape(),x=-w/2,y=-d/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+d-r);s.quadraticCurveTo(x+w,y+d,x+w-r,y+d);s.lineTo(x+r,y+d);s.quadraticCurveTo(x,y+d,x,y+d-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s;}
function solid(shape,height,bevel=.06){const geometry=new THREE.ExtrudeGeometry(shape,{depth:height,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2,curveSegments:12,steps:1});geometry.rotateX(-Math.PI/2);return geometry;}
function ring(w,d,r,height){const shape=rounded(w,d,r),inner=rounded(w-.22,d-.22,Math.max(.1,r-.11));const hole=new THREE.Path(inner.getPoints(60).reverse());shape.holes.push(hole);return solid(shape,height,0);}
function add(geometry,material,x=0,y=0,z=0,parent=scene){const mesh=new THREE.Mesh(geometry,material);mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;}
// Interactions render at the display cadence; a static view only redraws its water shader.
// The expensive mirrored scene and shadow maps stay cached until their inputs change.
function canRender(){return renderer&&camera&&scene&&ready&&visible&&!document.hidden&&!stopped;}
function draw(reflect=true){reflectionDirty=reflectionDirty||reflect;if(!canRender())return;clearTimeout(ambientTimer);ambientTimer=0;if(!animation)animation=requestAnimationFrame(tick);}
function pause(){cancelAnimationFrame(animation);animation=0;clearTimeout(ambientTimer);ambientTimer=0;last=0;}
function tick(time){
 animation=0;if(!canRender())return;
 const elapsed=last?Math.min(70,time-last):16.67;
 if(compact.matches&&last&&elapsed<31){animation=requestAnimationFrame(tick);return;}
 last=time;
 const orbit=auto&&!reduced.matches;
 if(orbit)targetAngle+=elapsed*.000108;
 const cameraMoving=Math.abs(targetAngle-angle)+Math.abs(targetPitch-pitch)>.00015;
 const lightMoving=Math.abs(targetLight-lightMix)>.00025;
 if(cameraMoving){const ease=1-Math.pow(.87,elapsed/16.67);angle+=(targetAngle-angle)*ease;pitch+=(targetPitch-pitch)*ease;reflectionDirty=true;}
 else{angle=targetAngle;pitch=targetPitch;}
 if(lightMoving){lightMix+=(targetLight-lightMix)*(1-Math.pow(.955,elapsed/16.67));reflectionDirty=true;scene.background.copy(background).lerp(nightBackground,lightMix*.85);scene.fog.color.copy(scene.background);sun.color.copy(daySun).lerp(warmSun,lightMix*.7);sun.intensity=3.3-lightMix*1.8;sun.position.y=90-lightMix*65;litWindows.forEach(material=>{material.emissiveIntensity=.1+lightMix*.8;});renderer.toneMappingExposure=1.05-lightMix*.09;renderer.shadowMap.needsUpdate=true;}
 else lightMix=targetLight;
 if(water&&!reduced.matches)water.material.uniforms.waveTime.value=time*.001;
 camera.position.set(target.x+Math.sin(angle)*Math.cos(pitch)*distance,target.y+Math.sin(pitch)*distance,target.z+Math.cos(angle)*Math.cos(pitch)*distance);camera.lookAt(target);renderer.render(scene,camera);
 if(orbit||cameraMoving||lightMoving)animation=requestAnimationFrame(tick);
 else if(!reduced.matches)ambientTimer=setTimeout(()=>draw(false),compact.matches?110:75);
}
// Consolidate repeated opaque trees, fins, rails and podium details into material batches.
// Interactive floor volumes stay separate so hover, picking and selection are unchanged.
function batchStaticLandscape(){
 scene.updateMatrixWorld(true);const interactive=new Set([...plates,...floorTargets]);const batches=new Map();
 scene.traverse(mesh=>{if(!mesh.isMesh||interactive.has(mesh)||mesh===water||Array.isArray(mesh.material)||mesh.material.transparent)return;const key=mesh.material.uuid+':'+mesh.castShadow+':'+mesh.receiveShadow;if(!batches.has(key))batches.set(key,[]);batches.get(key).push(mesh);});
 batches.forEach(meshes=>{if(meshes.length<3)return;const chunks=meshes.map(mesh=>{const g=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone();g.applyMatrix4(mesh.matrixWorld);return g;});const merged=new THREE.BufferGeometry();
  for(const name of ['position','normal','uv']){if(!chunks.every(g=>g.getAttribute(name)))continue;const first=chunks[0].getAttribute(name),data=new Float32Array(chunks.reduce((n,g)=>n+g.getAttribute(name).array.length,0));let offset=0;chunks.forEach(g=>{data.set(g.getAttribute(name).array,offset);offset+=g.getAttribute(name).array.length;});merged.setAttribute(name,new THREE.BufferAttribute(data,first.itemSize));}
  merged.computeBoundingSphere();const batch=new THREE.Mesh(merged,meshes[0].material);batch.castShadow=meshes[0].castShadow;batch.receiveShadow=meshes[0].receiveShadow;scene.add(batch);meshes.forEach(mesh=>mesh.removeFromParent());chunks.forEach(g=>g.dispose());
 });
}
function setup(){
 try{renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});}catch{status.textContent='3D is unavailable on this device. Every residence is still accessible through the floor controls.';selectFloor();return;}
 renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;renderer.outputColorSpace=THREE.SRGBColorSpace;stage.prepend(renderer.domElement);renderer.domElement.setAttribute('role','img');renderer.domElement.setAttribute('aria-label','Detailed architectural masterplan: rounded limestone towers, glass balconies, planted landscape and reflective waterfront. Drag to orbit or use the accessible tower and floor controls.');
 scene=new THREE.Scene();scene.background=background.clone();scene.fog=new THREE.Fog('#d8e7e5',170,330);camera=new THREE.PerspectiveCamera(37,1,.3,500);
 const pmrem=new THREE.PMREMGenerator(renderer);const environment=new RoomEnvironment();scene.environment=pmrem.fromScene(environment,.04).texture;environment.dispose();pmrem.dispose();
 scene.add(new THREE.HemisphereLight('#e6f6f5','#6c8066',2));sun=new THREE.DirectionalLight('#fff2d8',3.3);sun.position.set(-55,90,55);sun.castShadow=true;sun.shadow.mapSize.set(compact.matches?768:1024,compact.matches?768:1024);Object.assign(sun.shadow.camera,{left:-90,right:90,top:100,bottom:-70,far:250});sun.shadow.normalBias=.08;scene.add(sun);
 const stone=new THREE.MeshStandardMaterial({color:'#d3caba',roughness:.68,metalness:.03});const soffit=new THREE.MeshStandardMaterial({color:'#9b7e60',roughness:.75});const bronze=new THREE.MeshStandardMaterial({color:'#695c4d',roughness:.3,metalness:.75});const glass=new THREE.MeshPhysicalMaterial({color:'#67827e',roughness:.12,metalness:.28,clearcoat:1,clearcoatRoughness:.1,transparent:true,opacity:.8});const railGlass=new THREE.MeshPhysicalMaterial({color:'#b8d7ce',roughness:.06,metalness:.05,transparent:true,opacity:.32,depthWrite:false,side:THREE.DoubleSide});const planted=new THREE.MeshStandardMaterial({color:'#7b9770',roughness:.95});const pathMat=new THREE.MeshStandardMaterial({color:'#d7d2be',roughness:.9});
 const landShape=new THREE.Shape();landShape.moveTo(-58,-33);landShape.lineTo(42,-33);landShape.bezierCurveTo(63,-30,66,-7,54,12);landShape.bezierCurveTo(27,37,-36,38,-56,20);landShape.bezierCurveTo(-68,8,-63,-15,-58,-33);
 add(solid(landShape,2.5,.45),planted,0,-2.1,0);add(solid(rounded(75,35,11),1.4,.25),pathMat,-1,.4,-6);
 // Real planar reflection keeps the architectural forms connected to their waterfront setting.
 water=new Reflector(new THREE.PlaneGeometry(270,220),{clipBias:.003,textureWidth:compact.matches?384:768,textureHeight:compact.matches?384:768,color:0x8ebdb4});water.rotation.x=-Math.PI/2;water.position.set(0,-1.1,80);water.material.uniforms.waveTime={value:0};water.material.fragmentShader='uniform float waveTime;\n'+water.material.fragmentShader.replace('vec4 base = texture2DProj( tDiffuse, vUv );','vec4 waveUv=vUv; waveUv.x+=sin(vUv.y*90.0+waveTime*.7)*.0015*waveUv.w; waveUv.y+=sin(vUv.x*70.0+waveTime*.5)*.001*waveUv.w; vec4 base=texture2DProj(tDiffuse,waveUv);').replace('blendOverlay( base.rgb, color )','mix(blendOverlay(base.rgb,color),color,.33)');scene.add(water);const updateReflection=water.onBeforeRender;water.onBeforeRender=function(...args){if(reflectionDirty){updateReflection.apply(this,args);reflectionDirty=false;}};
 function buildTower(name,count,x,z,w,d){const group=new THREE.Group();group.position.set(x,2,z);scene.add(group);const floorHeight=2.35;const bodyGeometry=solid(rounded(w-2.8,d-2.7,3.4),1.96,0);const slabGeometry=solid(rounded(w+1.7,d+1.7,4.5),.22,.045);const ceilingGeometry=solid(rounded(w+1.1,d+1.1,4.1),.11,.025);const railingGeometry=ring(w+1.4,d+1.4,4.3,.95);const topRail=ring(w+1.45,d+1.45,4.34,.06);
  for(let level=1;level<=count;level++){const y=(level-1)*floorHeight;const taper=level>count-3?1-(level-(count-3))*.032:1;const slab=add(slabGeometry,stone.clone(),0,y,0,group);slab.scale.set(taper,1,taper);slab.userData={tower:name,floor:level};if(level>=2)plates.push(slab);const body=add(bodyGeometry,glass,0,y+.26,0,group);body.scale.set(taper,1,taper);if(level>=2){body.userData.selectionPlate=slab;floorTargets.push(body,slab);}const ceiling=add(ceilingGeometry,soffit,0,y+2.17,0,group);ceiling.scale.set(taper,1,taper);const railing=add(railingGeometry,railGlass,0,y+.28,0,group);railing.scale.set(taper,1,taper);railing.castShadow=false;const rail=add(topRail,bronze,0,y+1.23,0,group);rail.scale.set(taper,1,taper);
   if(level%4===0){const planter=add(solid(rounded(3.1,1.3,.4),.55,.04),stone,-w*.33,y+.25,d*.37,group);const shrub=add(new THREE.IcosahedronGeometry(1.1,1),planted,-w*.33,y+1,d*.37,group);shrub.scale.set(1.4,.6,.7);}
   const lit=new THREE.MeshStandardMaterial({color:'#c6ac7d',emissive:'#e8b569',emissiveIntensity:.1,roughness:.6});litWindows.push(lit);if(level%3!==0)add(new THREE.PlaneGeometry(2.3,1.3),lit,-w*.12+(level%3)*2.2,y+1.25,d/2-1.32,group);
  }
  const perimeter=rounded(w-2.7,d-2.6,3.4).getSpacedPoints(32);
  perimeter.slice(0,-1).forEach((point,i)=>{if(i%2===1)return;const next=perimeter[i+1];const fin=add(new THREE.BoxGeometry(.13,count*floorHeight+.5,.6),bronze,point.x,count*floorHeight/2,-point.y,group);fin.rotation.y=Math.atan2(next.x-point.x,-next.y+point.y);});
  add(solid(rounded(w+1.9,d+1.9,4.6),.45,.07),stone,0,count*floorHeight,0,group);add(solid(rounded(w-5,d-5,2),.8,.05),planted,0,count*floorHeight+.5,0,group);
 }
 buildTower('Tide',24,18,-8,18,14);buildTower('Grove',14,-21,-9,17,16);
 // Curved clubhouse and outdoor rooms, using the same architectural language.
 add(solid(rounded(45,12,4),3.5,.12),glass,-2,1.2,20);add(solid(rounded(49,15,5),.35,.08),stone,-2,4.7,20);add(solid(rounded(40,10,3),.4,.06),pathMat,-2,.5,31);const pool=add(new THREE.PlaneGeometry(34,6),new THREE.MeshPhysicalMaterial({color:'#4caaa6',roughness:.06,metalness:.3,clearcoat:1}),-2,1.02,31);pool.rotation.x=-Math.PI/2;pool.castShadow=false;
 for(let i=-22;i<=19;i+=4.2)add(new THREE.CylinderGeometry(.12,.12,3.4,8),bronze,i,3,25.5);
 for(let i=0;i<7;i++){const seat=add(solid(rounded(2.2,4,.4),.45,.06),stone,-18+i*5.3,1.4,36);seat.rotation.y=-.13;}
 // Layered landscape, with original procedural palms and natural varied tree crowns.
 const trunkMaterial=new THREE.MeshStandardMaterial({color:'#837560',roughness:1}),leafMaterial=new THREE.MeshStandardMaterial({color:'#477c67',roughness:.9,side:THREE.DoubleSide});
 function palm(x,z,h,seed){add(new THREE.CylinderGeometry(.15,.28,h,7),trunkMaterial,x,h/2,z);for(let i=0;i<7;i++){const curve=new THREE.QuadraticBezierCurve3(new THREE.Vector3(0,0,0),new THREE.Vector3(0,2,2.2),new THREE.Vector3(0,-.7,4.6));const geometry=new THREE.TubeGeometry(curve,12,.16,3,false);const leaf=add(geometry,leafMaterial,x,h,z);leaf.rotation.y=i/7*Math.PI*2+seed;leaf.rotation.x=.08*(i%3);leaf.castShadow=false;}}
 for(let i=0;i<18;i++){const a=i*2.39996,r=35+(i%4)*4.2,x=Math.cos(a)*r,z=Math.sin(a)*r*.63+1;if(z>17&&Math.abs(x)<25)continue;palm(x,z,6.2+(i%4)*1.1,i*.7);}
 const crownGeometry=new THREE.IcosahedronGeometry(2.1,1);for(let i=0;i<65;i++){const a=i*2.39996,r=29+(i%7)*3.4,x=Math.cos(a)*r,z=Math.sin(a)*r*.68;if(z>15&&Math.abs(x)<28||Math.abs(x)<38&&z>-22&&z<8)continue;add(new THREE.CylinderGeometry(.22,.35,3,5),trunkMaterial,x,1.5,z);const tree=add(crownGeometry,i%3?leafMaterial:planted,x,4.2,z);tree.scale.set(1+(i%3)*.2,1+(i%4)*.16,1);}
 const promenade=add(new THREE.TorusGeometry(43,.75,4,100,Math.PI*1.25),pathMat,0,.7,-3);promenade.rotation.x=-Math.PI/2;promenade.rotation.z=-.45;
 batchStaticLandscape();
 const resize=()=>{const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;resizeDrawingBuffer(renderer,w,h,{maxDpr:compact.matches?1.15:1.5,compact:compact.matches});camera.aspect=w/h;camera.updateProjectionMatrix();if(w<600){target.set(0,25,0);distance=145;}draw();};new ResizeObserver(resize).observe(stage);resize();status.hidden=false;status.textContent='Preparing the architectural materials…';
 const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();let dragging=false,moved=false,startX=0,startY=0,lastX=0,lastY=0;
 function pick(event){const rect=renderer.domElement.getBoundingClientRect();pointer.set((event.clientX-rect.left)/rect.width*2-1,-(event.clientY-rect.top)/rect.height*2+1);raycaster.setFromCamera(pointer,camera);const hit=raycaster.intersectObjects(floorTargets,false)[0]?.object;return hit?.userData.selectionPlate||hit||null;}
 renderer.domElement.addEventListener('pointerdown',event=>{dragging=true;moved=false;startX=lastX=event.clientX;startY=lastY=event.clientY;auto=false;$('#toggle-rotation')?.setAttribute('aria-pressed','false');renderer.domElement.setPointerCapture(event.pointerId);});
 renderer.domElement.addEventListener('pointermove',event=>{if(dragging){const dx=event.clientX-lastX,dy=event.clientY-lastY;if(Math.abs(event.clientX-startX)+Math.abs(event.clientY-startY)>6)moved=true;if(moved){targetAngle-=dx*.007;targetPitch=Math.max(.12,Math.min(.83,targetPitch+dy*.003));draw();}lastX=event.clientX;lastY=event.clientY;}else if(event.pointerType!=='touch'){const hit=pick(event);if(hit!==hovered){hovered=hit;colourFloors();draw();}const label=$('#model-hover');label.hidden=!hovered;if(hovered)label.textContent=`${hovered.userData.tower} / Level ${hovered.userData.floor} · 3 sample residences`;}});
 renderer.domElement.addEventListener('pointerup',event=>{if(dragging&&!moved){const hit=pick(event);if(hit){tower=hit.userData.tower;floor=hit.userData.floor;selectFloor();}}dragging=false;});renderer.domElement.addEventListener('pointercancel',()=>dragging=false);renderer.domElement.addEventListener('pointerleave',()=>{if(hovered){hovered=null;colourFloors();draw();}$('#model-hover').hidden=true;});
 $('#model-zoom').addEventListener('input',event=>{distance=Number(event.target.value);draw();});$('#reset-view').addEventListener('click',()=>{targetAngle=.8;targetPitch=.35;distance=stage.clientWidth<600?145:127;$('#model-zoom').value=distance;auto=false;$('#toggle-rotation')?.setAttribute('aria-pressed','false');draw();});$('#toggle-rotation')?.addEventListener('click',()=>{auto=!auto;$('#toggle-rotation').setAttribute('aria-pressed',String(auto));draw();});
 $('#toggle-light').addEventListener('click',()=>{phase=(phase+1)%3;targetLight=phase===0?0:phase===1?.55:1;$('#toggle-light').textContent=['Light / daylight ◐','Light / golden hour ◑','Light / blue hour ◕'][phase];$('#toggle-light').setAttribute('aria-pressed',String(phase>0));draw();});
 new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible)draw();else pause();},{rootMargin:'100px'}).observe(stage);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else draw();});addEventListener('pagehide',()=>{stopped=true;pause();});addEventListener('pageshow',event=>{if(event.persisted&&!renderer.getContext().isContextLost()){stopped=false;draw();}});reduced.addEventListener?.('change',()=>{pause();draw();});renderer.domElement.addEventListener('webglcontextlost',event=>{event.preventDefault();stopped=true;pause();status.hidden=false;status.textContent='The 3D view paused on this device. The residence controls remain available.';});
 selectFloor();renderer.compileAsync(scene,camera).then(()=>{ready=true;stage.dataset.ready='true';status.hidden=true;draw();}).catch(()=>{status.hidden=false;status.textContent='The interactive materials could not load. Use the tower and floor controls to explore every plan.';});
}
floorSelector.onChange(next=>{({tower,floor}=next);colourFloors();draw();});
setup();
