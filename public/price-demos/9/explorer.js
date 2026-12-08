import * as THREE from './assets/three.module.js?v=8cc99919ddb6576f';
import {residences,collections,readState,money} from './inventory.js?v=8cc99919ddb6576f';
const stage=document.querySelector('#masterplan'),status=document.querySelector('#canvas-status');
const $=selector=>document.querySelector(selector);
let selectedTower='Tide',selectedFloor=12;
const floors=[];const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function floorCards(){const saved=readState().saved;$('#floor-label').textContent=`Level ${selectedFloor}`;$('#floor-indicator').textContent=`${String(selectedFloor).padStart(2,'0')} / ${selectedTower==='Tide'?24:14}`;$('#floor-range').max=selectedTower==='Tide'?'24':'14';$('#floor-range').value=selectedFloor;document.querySelectorAll('[data-tower]').forEach(button=>{const active=button.dataset.tower===selectedTower;button.classList.toggle('selected',active);button.setAttribute('aria-pressed',String(active));});const units=residences.filter(unit=>unit.tower===selectedTower&&unit.floor===selectedFloor);$('#floor-units').innerHTML=units.map(unit=>`<article class="floor-unit"><div><h3>${unit.id}</h3><span>${collections[unit.type].name.toUpperCase()} / ${unit.beds} BEDROOMS</span></div><p>${unit.area.toLocaleString('en-IN')} sq ft · ${unit.terrace} sq ft terrace<br>${unit.aspect} · ${money(unit.price)} sample value</p><div class="unit-bottom"><a href="./${unit.route}">Explore this residence ↗</a><button class="heart-button ${saved.includes(unit.id)?'saved':''}" data-save-unit="${unit.id}" aria-pressed="${saved.includes(unit.id)}" aria-label="Save residence ${unit.id}">${saved.includes(unit.id)?'♥':'♡'}</button></div></article>`).join('');floors.forEach(item=>{const active=item.userData.tower===selectedTower&&item.userData.floor===selectedFloor;item.material.color.set(active?'#c5ae6b':'#d2d1bc');item.material.emissive.set(active?'#6e6130':'#000000');item.material.emissiveIntensity=active?.22:0;});render();}
document.querySelectorAll('[data-tower]').forEach(button=>button.addEventListener('click',()=>{selectedTower=button.dataset.tower;selectedFloor=Math.min(selectedFloor,selectedTower==='Tide'?24:14);floorCards();}));
$('#floor-range').addEventListener('input',event=>{selectedFloor=Number(event.target.value);floorCards();});
let renderer,scene,camera,resizeObserver,frame=0;
let angle=.8,elevation=.51,distance=120,targetAngle=.8,targetElevation=.51;let night=false;let sun;
const target=new THREE.Vector3(0,19,0);
function render(){if(!renderer||!scene||!camera)return;camera.position.set(target.x+Math.sin(angle)*Math.cos(elevation)*distance,target.y+Math.sin(elevation)*distance,target.z+Math.cos(angle)*Math.cos(elevation)*distance);camera.lookAt(target);renderer.render(scene,camera);}
function animate(){if(frame)return;const step=()=>{angle+=(targetAngle-angle)*.13;elevation+=(targetElevation-elevation)*.13;render();if(Math.abs(targetAngle-angle)+Math.abs(targetElevation-elevation)>.0005)frame=requestAnimationFrame(step);else frame=0;};frame=requestAnimationFrame(step);}
function mesh(geometry,material,x,y,z,parent=scene){const item=new THREE.Mesh(geometry,material);item.position.set(x,y,z);item.castShadow=true;item.receiveShadow=true;parent.add(item);return item;}
function prepareModel(){
 try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});}catch{status.textContent='This device cannot display 3D. The floor selector still explores every residence.';floorCards();return;}
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;stage.prepend(renderer.domElement);renderer.domElement.setAttribute('aria-label','Interactive architectural masterplan. Drag horizontally to orbit. Use the floor controls for an accessible residence selection.');renderer.domElement.setAttribute('role','img');
 scene=new THREE.Scene();scene.background=new THREE.Color('#dfe3d5');scene.fog=new THREE.Fog('#dfe3d5',150,280);camera=new THREE.PerspectiveCamera(35,1,.1,400);
 const ambient=new THREE.HemisphereLight('#fff3d8','#79907a',2.4);scene.add(ambient);sun=new THREE.DirectionalLight('#fff0d1',3.6);sun.position.set(-45,100,45);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);sun.shadow.camera.left=-80;sun.shadow.camera.right=80;sun.shadow.camera.top=80;sun.shadow.camera.bottom=-80;sun.shadow.camera.far=230;sun.shadow.normalBias=.12;scene.add(sun);
 const stone=new THREE.MeshStandardMaterial({color:'#dbd5be',roughness:.83,metalness:.02});const concrete=new THREE.MeshStandardMaterial({color:'#c4c7ad',roughness:.95});const glass=new THREE.MeshStandardMaterial({color:'#638779',roughness:.22,metalness:.55});const bronze=new THREE.MeshStandardMaterial({color:'#80745a',roughness:.45,metalness:.45});const landscape=new THREE.MeshStandardMaterial({color:'#a7ba8c',roughness:1});const darkLeaf=new THREE.MeshStandardMaterial({color:'#648258',roughness:1});const water=new THREE.MeshStandardMaterial({color:'#86b6a7',roughness:.18,metalness:.28});
 const ground=mesh(new THREE.PlaneGeometry(200,200),new THREE.MeshStandardMaterial({color:'#cbd4bb',roughness:1}),0,-1,0);ground.rotation.x=-Math.PI/2;ground.castShadow=false;
 const lagoon=mesh(new THREE.PlaneGeometry(200,90),water,0,-.65,63);lagoon.rotation.x=-Math.PI/2;lagoon.castShadow=false;
 const site=new THREE.Shape();site.moveTo(-55,-28);site.lineTo(44,-28);site.quadraticCurveTo(65,-15,47,13);site.quadraticCurveTo(20,34,-42,30);site.quadraticCurveTo(-63,15,-55,-28);
 const siteMesh=mesh(new THREE.ExtrudeGeometry(site,{depth:1.6,bevelEnabled:true,bevelSize:1,bevelThickness:.5,bevelSegments:3,steps:1}),landscape,0,.2,0);siteMesh.rotation.x=-Math.PI/2;
 mesh(new THREE.BoxGeometry(63,1.2,17),stone,-1,1.9,-3);mesh(new THREE.BoxGeometry(68,.5,21),concrete,-1,1.1,-3);
 // A lower waterfront clubhouse, pool and promenade give the towers a coherent ground plane.
 mesh(new THREE.BoxGeometry(39,3.5,10),glass,-1,2.6,18);mesh(new THREE.BoxGeometry(42,.6,12),stone,-1,4.6,18);mesh(new THREE.BoxGeometry(33,.25,6),water,-1,1.1,28);mesh(new THREE.BoxGeometry(38,.5,10),stone,-1,.5,28);
 for(let x=-19;x<=19;x+=4.7)mesh(new THREE.BoxGeometry(.24,3.3,.24),bronze,x,2.7,23.1);
 function tower(name,count,x,z,width,depth){
  const group=new THREE.Group();group.position.set(x,2.2,z);scene.add(group);
  for(let floor=1;floor<=count;floor++){
   const y=(floor-1)*2.05;
   const body=mesh(new THREE.BoxGeometry(width-1.5,1.72,depth-1.2),glass,0,y+.96,0,group);body.userData={tower:name,floor};
   const plate=mesh(new THREE.BoxGeometry(width+1.7,.25,depth+1.5),stone.clone(),0,y+.12,0,group);plate.userData={tower:name,floor};if(floor>=2)floors.push(plate);
   mesh(new THREE.BoxGeometry(width+1,.23,.3),bronze,0,y+.78,depth/2+.6,group);
   mesh(new THREE.BoxGeometry(.3,.23,depth+1),bronze,width/2+.6,y+.78,0,group);
   if(floor%3===0){mesh(new THREE.BoxGeometry(width+1.5,.15,1.9),concrete,0,y+.3,-depth/2-.5,group);}
  }
  for(let i=-width/2+1;i<=width/2;i+=3.2){mesh(new THREE.BoxGeometry(.3,count*2.05,.5),bronze,i,count*1.025,depth/2-.2,group);mesh(new THREE.BoxGeometry(.3,count*2.05,.5),bronze,i,count*1.025,-depth/2+.2,group);}
  mesh(new THREE.BoxGeometry(width+1.8,.5,depth+1.5),stone,0,count*2.05,0,group);
  mesh(new THREE.BoxGeometry(width-4,1.1,depth-4),landscape,0,count*2.05+.65,0,group);
 }
 tower('Tide',24,17,-4,17,13);tower('Grove',14,-20,-6,16,15);
 // Seeded tree distribution, avoiding towers and the waterfront clubhouse.
 const trunkGeometry=new THREE.CylinderGeometry(.2,.35,3.5,5),trunkMat=new THREE.MeshStandardMaterial({color:'#89775b',roughness:1});const leafGeometry=new THREE.IcosahedronGeometry(2.1,1);
 for(let i=0;i<72;i++){const a=i*2.3999632297,r=28+(i%8)*2.9;const x=Math.cos(a)*r,z=Math.sin(a)*r*.62-2;if(z>16&&Math.abs(x)<25)continue;if(Math.abs(x)<35&&z>-19&&z<7)continue;const h=2.6+(i%5)*.35;mesh(trunkGeometry,trunkMat,x,h/2,z);const crown=mesh(leafGeometry,i%3?darkLeaf:landscape,x,h+1.5,z);crown.scale.set(1+(i%4)*.12,1.1+(i%3)*.15,1);}
 // Small ripples and paths are geometry, so the model never needs a remote texture.
 for(let i=0;i<5;i++){const ring=mesh(new THREE.TorusGeometry(10+i*3,.035,3,80,Math.PI*.8),new THREE.MeshBasicMaterial({color:'#c0d8c8',transparent:true,opacity:.35}),-30,-.5,46+i*3);ring.rotation.x=-Math.PI/2;ring.rotation.z=-.5;ring.castShadow=false;}
 const pathMat=new THREE.MeshStandardMaterial({color:'#d8d7bd',roughness:1});const path=mesh(new THREE.TorusGeometry(39,.65,4,80,Math.PI*1.25),pathMat,0,.75,-3);path.rotation.x=-Math.PI/2;path.rotation.z=-.45;
 const resize=()=>{const width=stage.clientWidth,height=stage.clientHeight;renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();render();};resizeObserver=new ResizeObserver(resize);resizeObserver.observe(stage);resize();status.hidden=true;
 const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();let startX=0,startY=0,lastX=0,lastY=0,dragging=false,moved=false;
 renderer.domElement.addEventListener('pointerdown',event=>{dragging=true;moved=false;startX=lastX=event.clientX;startY=lastY=event.clientY;renderer.domElement.setPointerCapture(event.pointerId);});
 renderer.domElement.addEventListener('pointermove',event=>{if(!dragging)return;const dx=event.clientX-lastX,dy=event.clientY-lastY;if(Math.abs(event.clientX-startX)+Math.abs(event.clientY-startY)>7)moved=true;if(moved){targetAngle-=dx*.008;targetElevation=Math.max(.18,Math.min(.95,targetElevation+dy*.003));if(reduced.matches){angle=targetAngle;elevation=targetElevation;render();}else animate();}lastX=event.clientX;lastY=event.clientY;});
 const release=event=>{if(!dragging)return;dragging=false;if(!moved){const rect=renderer.domElement.getBoundingClientRect();pointer.set((event.clientX-rect.left)/rect.width*2-1,-(event.clientY-rect.top)/rect.height*2+1);raycaster.setFromCamera(pointer,camera);const hit=raycaster.intersectObjects(floors,false)[0];if(hit){selectedTower=hit.object.userData.tower;selectedFloor=hit.object.userData.floor;floorCards();}}};renderer.domElement.addEventListener('pointerup',release);renderer.domElement.addEventListener('pointercancel',()=>{dragging=false;});
 renderer.domElement.addEventListener('webglcontextlost',event=>{event.preventDefault();status.hidden=false;status.textContent='The 3D view paused on this device. Floor and residence controls remain available.';});
 $('#model-zoom').addEventListener('input',event=>{distance=Number(event.target.value);render();});$('#reset-view').addEventListener('click',()=>{targetAngle=.8;targetElevation=.51;distance=120;$('#model-zoom').value='120';if(reduced.matches){angle=.8;elevation=.51;render();}else animate();});
 $('#toggle-light').addEventListener('click',()=>{night=!night;$('#toggle-light').setAttribute('aria-pressed',String(night));$('#toggle-light').textContent=night?'Golden hour ◑':'Daylight ◐';sun.color.set(night?'#ffd19c':'#fff0d1');sun.intensity=night?2.4:3.6;sun.position.set(night?-75:-45,night?30:100,45);scene.background.set(night?'#c8c9b5':'#dfe3d5');scene.fog.color.copy(scene.background);renderer.toneMappingExposure=night?.96:1.15;render();});
 floorCards();
}
floorCards();prepareModel();
