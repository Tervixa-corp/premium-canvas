import * as THREE from '../9/assets/three.module.js?v=8cc99919ddb6576f';
import {RoomEnvironment} from '../9/assets/RoomEnvironment.js?v=8cc99919ddb6576f';
import {resizeDrawingBuffer} from './render-budget.js?v=8cc99919ddb6576f';

/** Original architectural models. The camera, daylight and exploded construction
 * are controlled by page progress, not an autoplay loop or a zoomed photograph. */
export function createSpatialStory(host,{type='towers',survey=false}={}) {
  let compact=innerWidth<700;
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
  renderer.setClearColor(0,0);renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
  renderer.shadowMap.enabled=!compact;renderer.shadowMap.type=THREE.PCFShadowMap;renderer.shadowMap.autoUpdate=false;
  host.append(renderer.domElement);renderer.domElement.setAttribute('role','img');
  renderer.domElement.setAttribute('aria-label',type==='towers'?(survey?'AETHER’s Tide and Grove towers above the waterfront gardens.':'AETHER architectural model. Scrolling or the chapter buttons orbit the towers and separate the floors.'):'Auralis pavilion model. Scrolling separates the roof, interior and terraces to reveal the architectural composition.');
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(compact?40:31,1,.1,800),model=new THREE.Group();scene.add(model);
  const resources=new Set(),materials=new Set();
  const geometry=g=>{resources.add(g);return g;};
  const material=(colour,params={})=>{const m=new THREE.MeshStandardMaterial({color:colour,...params});materials.add(m);return m;};
  const stone=material('#ddd4bf',{roughness:.55,metalness:.08}),edge=material('#cabda7',{roughness:.42,metalness:.2}),bronze=material('#7a654c',{roughness:.3,metalness:.82});
  const glazing=material('#597c78',{roughness:.12,metalness:.65}),green=material('#667c56',{roughness:.9}),poolMat=material('#6baba4',{metalness:.5,roughness:.15});
  const dark=material('#243f38',{roughness:.55}),wood=material('#987653',{roughness:.65});
  function shape(w,d,r){const s=new THREE.Shape(),x=-w/2,y=-d/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+d-r);s.quadraticCurveTo(x+w,y+d,x+w-r,y+d);s.lineTo(x+r,y+d);s.quadraticCurveTo(x,y+d,x,y+d-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s;}
  function slab(w,d,h,r=2){const g=new THREE.ExtrudeGeometry(shape(w,d,r),{depth:h,bevelEnabled:false,steps:1,curveSegments:10});g.rotateX(-Math.PI/2);return geometry(g);}
  function mesh(g,m,x=0,y=0,z=0,parent=model){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=!compact;o.receiveShadow=!compact;parent.add(o);return o;}
  const sun=new THREE.DirectionalLight('#fff1dc',3.1);sun.position.set(-45,80,60);sun.castShadow=!compact;sun.shadow.mapSize.set(768,768);Object.assign(sun.shadow.camera,{left:-70,right:70,top:100,bottom:-60,near:1,far:220});sun.shadow.normalBias=.08;scene.add(sun);
  scene.add(new THREE.HemisphereLight('#e0f3f0','#5f6b50',2.3));const fill=new THREE.DirectionalLight('#a9cbd7',1.3);fill.position.set(60,30,-40);scene.add(fill);
  const pmrem=new THREE.PMREMGenerator(renderer),room=new RoomEnvironment(),environment=pmrem.fromScene(room,.05);scene.environment=environment.texture;room.dispose();pmrem.dispose();
  const parts=[],floorBatches=[],dummy=new THREE.Object3D();
  if(type==='towers') {
    mesh(slab(79,61,2,14),stone,0,-3,0);mesh(slab(75,57,.5,13),green,0,-.9,0);
    mesh(slab(72,19,.28,7),poolMat,0,.1,24);mesh(slab(73,3,.45,1),stone,0,.3,12);
    function tower(x,z,count,w,d){
      const slabs=new THREE.InstancedMesh(slab(w+2,d+2,.38,3.7),stone,count),glass=new THREE.InstancedMesh(slab(w-1.5,d-1.5,2.17,2.5),glazing,count),rails=new THREE.InstancedMesh(slab(w+1.8,d+1.8,.15,3.6),bronze,count);
      for(const inst of [slabs,glass,rails]){inst.castShadow=!compact;inst.receiveShadow=!compact;inst.frustumCulled=false;model.add(inst);}
      floorBatches.push({x,z,count,slabs,glass,rails});
      const fins=new THREE.InstancedMesh(geometry(new THREE.BoxGeometry(.16,count*2.65,.45)),bronze,16);fins.castShadow=!compact;fins.frustumCulled=false;model.add(fins);
      for(let i=0;i<16;i++){const a=i*Math.PI*2/16;dummy.position.set(x+Math.sin(a)*(w/2-.8),count*2.65/2+.6,z+Math.cos(a)*(d/2-.8));dummy.rotation.set(0,a,0);dummy.scale.set(1,1,1);dummy.updateMatrix();fins.setMatrixAt(i,dummy.matrix);}fins.instanceMatrix.needsUpdate=true;
      const roof=mesh(slab(w+2,d+2,.7,3.7),edge,x,count*2.65+.5,z);parts.push({object:roof,base:roof.position.clone(),rise:8});
      mesh(slab(w-4,d-4,.6,2),green,x,count*2.65+1.2,z);
    }
    tower(17,-8,24,18,15);tower(-21,-9,14,18,18);
    mesh(slab(41,10,3.8,3),glazing,-3,.2,6);const clubRoof=mesh(slab(46,13,.5,4),edge,-3,4.05,6);parts.push({object:clubRoof,base:clubRoof.position.clone(),rise:4});
    const leaves=new THREE.InstancedMesh(geometry(new THREE.IcosahedronGeometry(2.9,1)),green,22),trunks=new THREE.InstancedMesh(geometry(new THREE.CylinderGeometry(.2,.28,4.6,6)),wood,22);model.add(leaves,trunks);
    for(let i=0;i<22;i++){const a=i*2.399963,x=Math.cos(a)*(i<12?34:28),z=Math.sin(a)*(i<12?24:20);dummy.position.set(x,2.1,z);dummy.rotation.set(0,a,0);dummy.scale.set(1,1,1);dummy.updateMatrix();trunks.setMatrixAt(i,dummy.matrix);dummy.position.y=5.5;dummy.scale.set(1,.65,1);dummy.updateMatrix();leaves.setMatrixAt(i,dummy.matrix);}leaves.instanceMatrix.needsUpdate=true;trunks.instanceMatrix.needsUpdate=true;
    model.rotation.y=-.2;
  } else {
    mesh(slab(42,34,1.3,3),stone,0,-2,0);mesh(slab(38,30,.35,2),green,0,-.65,0);
    mesh(slab(29,8,.3,1.2),poolMat,0,.05,10);mesh(slab(31,3,.3,.5),wood,0,.1,4.8);
    const base=mesh(slab(27,15,.5,.8),stone,0,.4,-5);parts.push({object:base,base:base.position.clone(),rise:-1});
    for(let i=0;i<3;i++){
      const x=(i-1)*9;mesh(slab(8.6,13,5.8,.15),glazing,x,.8,-5);
      const roof=mesh(slab(9.3,16,.5,.2),wood,x,6.65,-5);parts.push({object:roof,base:roof.position.clone(),rise:7+i*1.7});
      const roofEdge=mesh(slab(9.6,16.4,.22,.25),edge,x,7.15,-5);parts.push({object:roofEdge,base:roofEdge.position.clone(),rise:9+i*1.7});
      for(let j=0;j<2;j++){const bed=mesh(slab(2.6,4,.5,.2),stone,x+(j?2:-2),1.1,-6.4);parts.push({object:bed,base:bed.position.clone(),rise:2.4});mesh(geometry(new THREE.BoxGeometry(2.4,.4,.8)),edge,x+(j?2:-2),1.55,-7.8);}
    }
    const fins=new THREE.InstancedMesh(geometry(new THREE.BoxGeometry(.16,5.8,.34)),wood,48);model.add(fins);for(let i=0;i<48;i++){dummy.position.set(-13.3+i*.566,3.7,-11.5);dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);dummy.updateMatrix();fins.setMatrixAt(i,dummy.matrix);}fins.instanceMatrix.needsUpdate=true;
    const posts=new THREE.InstancedMesh(geometry(new THREE.CylinderGeometry(.12,.12,6.2,8)),bronze,8);model.add(posts);for(let i=0;i<8;i++){dummy.position.set(-13.4+i*3.83,3.7,1.8);dummy.updateMatrix();posts.setMatrixAt(i,dummy.matrix);}posts.instanceMatrix.needsUpdate=true;
    const canopies=new THREE.InstancedMesh(geometry(new THREE.IcosahedronGeometry(4.1,2)),green,8),trunks=new THREE.InstancedMesh(geometry(new THREE.CylinderGeometry(.22,.35,7,7)),wood,8);model.add(canopies,trunks);
    for(let i=0;i<8;i++){const x=(i<4?-19:19),z=-14+(i%4)*9;dummy.position.set(x,3,z);dummy.scale.set(1,1,1);dummy.updateMatrix();trunks.setMatrixAt(i,dummy.matrix);dummy.position.y=8;dummy.scale.set(1.1,.8,1);dummy.updateMatrix();canopies.setMatrixAt(i,dummy.matrix);}trunks.instanceMatrix.needsUpdate=true;canopies.instanceMatrix.needsUpdate=true;
  }
  let progress=0,ready=false,visible=true,disposed=false,frame=0,last=0;
  const target=new THREE.Vector3(),position=new THREE.Vector3();
  function compose(p) {
    progress=p;const q=reduced.matches?0:p;
    const separate=survey?0:Math.sin(Math.PI*Math.min(1,Math.max(0,(q-.12)/.76)));
    if(type==='towers') {
      for(const b of floorBatches)for(let level=0;level<b.count;level++){
        const tilt=separate*.1*Math.sin(level*.18),spread=separate*level*.25,taper=level>b.count-4?1-(level-(b.count-4))*.025:1;
        dummy.position.set(b.x+Math.sin(level*.2)*separate*3,.6+level*2.65+spread,b.z);dummy.rotation.set(0,tilt,0);dummy.scale.set(taper,1,taper);dummy.updateMatrix();b.slabs.setMatrixAt(level,dummy.matrix);
        dummy.position.y+=.4;dummy.updateMatrix();b.glass.setMatrixAt(level,dummy.matrix);dummy.position.y+=1.05;dummy.updateMatrix();b.rails.setMatrixAt(level,dummy.matrix);
      }
      floorBatches.forEach(b=>{b.slabs.instanceMatrix.needsUpdate=true;b.glass.instanceMatrix.needsUpdate=true;b.rails.instanceMatrix.needsUpdate=true;});
      const angle=survey?-.12+q*.83:.72+q*2.35;
      const distance=survey?151:((compact?155:179)+separate*12);
      target.set(0,26+separate*4,0);
      position.set(Math.sin(angle)*distance,survey?64+q*12:72+Math.sin(q*Math.PI)*30,Math.cos(angle)*distance);
    } else {
      const angle=.7+q*1.95,distance=compact?73:71;target.set(0,3+separate*2,0);position.set(Math.sin(angle)*distance,39+Math.sin(q*Math.PI)*18,Math.cos(angle)*distance);
    }
    for(const part of parts){part.object.position.copy(part.base);part.object.position.y+=part.rise*separate;}
    camera.position.copy(position);camera.lookAt(target);sun.position.x=-45+q*90;sun.position.z=60-q*40;sun.color.set(q>.7?'#ffd2a1':'#fff1dc');
    renderer.shadowMap.needsUpdate=true;request();
  }
  function render(time){frame=0;if(!ready||disposed||!visible||document.hidden)return;if(compact&&time-last<31){request();return;}last=time;renderer.render(scene,camera);host.dataset.ready='true';const status=host.querySelector('.model-status');if(status)status.textContent='';}
  function request(){if(ready&&!frame&&!disposed&&visible&&!document.hidden)frame=requestAnimationFrame(render);}
  function resize(){if(disposed)return;const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;const small=innerWidth<700,changed=small!==compact;compact=small;resizeDrawingBuffer(renderer,w,h,{maxDpr:small?1.15:1.5,compact:small});camera.fov=small?40:31;camera.aspect=w/h;camera.updateProjectionMatrix();if(changed){renderer.shadowMap.enabled=!small;compose(progress);}request();}
  const size=new ResizeObserver(resize);size.observe(host);
  const visibility=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible)request();else{cancelAnimationFrame(frame);frame=0;}},{rootMargin:'80px'});visibility.observe(host);
  const onVisibility=()=>{if(document.hidden){cancelAnimationFrame(frame);frame=0;}else request();};document.addEventListener('visibilitychange',onVisibility);
  const onReduced=()=>compose(progress);reduced.addEventListener('change',onReduced);
  resize();compose(0);
  renderer.compileAsync(scene,camera).catch(()=>{}).then(()=>{if(disposed)return;ready=true;request();});
  return {progress:compose,dispose(){if(disposed)return;disposed=true;cancelAnimationFrame(frame);size.disconnect();visibility.disconnect();document.removeEventListener('visibilitychange',onVisibility);reduced.removeEventListener('change',onReduced);resources.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());environment.dispose();renderer.dispose();renderer.domElement.remove();}};
}
