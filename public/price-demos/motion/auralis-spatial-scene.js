import * as THREE from '../9/assets/three.module.js?v=8cc99919ddb6576f';
import {RoomEnvironment} from '../9/assets/RoomEnvironment.js?v=8cc99919ddb6576f';
import {resizeDrawingBuffer} from './render-budget.js?v=8cc99919ddb6576f';

const clamp=n=>Math.max(0,Math.min(1,n));
const smooth=n=>{const p=clamp(n);return p*p*(3-2*p);};
const mix=(a,b,t)=>a+(b-a)*t;
const segment=(p,a,b)=>smooth((p-a)/(b-a));
function roundShape(w,d,r){const s=new THREE.Shape(),x=-w/2,y=-d/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+d-r);s.quadraticCurveTo(x+w,y+d,x+w-r,y+d);s.lineTo(x+r,y+d);s.quadraticCurveTo(x,y+d,x,y+d-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s;}
function contour(w,d,phase){const s=new THREE.Shape();for(let i=0;i<=64;i++){const a=i/64*Math.PI*2,r=1+Math.sin(a*3+phase)*.07+Math.sin(a*5-phase)*.045,x=Math.cos(a)*w/2*r,z=Math.sin(a)*d/2*r;if(!i)s.moveTo(x,z);else s.lineTo(x,z);}s.closePath();return s;}

/** Original architectural / landscape / table objects. Roof separation, hinged
 * screens, actual daylight and the camera are driven by the reader, not autoplay. */
export function createAuralisSpatial(host,state){
  let compact=innerWidth<761,disposed=false,lastSetting='',lastPose=-1;
  const resources=new Set(),materials=new Set(),textures=new Set();
  const geometry=g=>{resources.add(g);return g;};
  const material=(color,options={})=>{const m=new THREE.MeshStandardMaterial({color,roughness:.65,metalness:.04,...options});materials.add(m);return m;};
  const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});renderer.setClearColor(0,0);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
  renderer.shadowMap.enabled=!compact;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
  renderer.domElement.setAttribute('aria-hidden','true');host.append(renderer.domElement);
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(34,1,.1,100),world=new THREE.Group();scene.add(world);
  const sun=new THREE.DirectionalLight('#fff1d0',3.6);sun.castShadow=!compact;sun.shadow.mapSize.set(512,512);Object.assign(sun.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:.1,far:32});sun.shadow.normalBias=.035;scene.add(sun);
  const sky=new THREE.HemisphereLight('#e7eee0','#5d6a4a',2.4);scene.add(sky);
  const fill=new THREE.DirectionalLight('#d2e2de',1.1);fill.position.set(6,5,-6);scene.add(fill);
  const room=new RoomEnvironment(),pmrem=new THREE.PMREMGenerator(renderer),environment=pmrem.fromScene(room,.07);scene.environment=environment.texture;room.dispose();pmrem.dispose();
  const stone=material('#d8d0b7',{roughness:.72}),timber=material('#8f724b',{roughness:.6}),edge=material('#b5a180',{metalness:.12,roughness:.42}),dark=material('#354c3c');
  const roofMaterial=material('#809071',{roughness:.8}),leaves=material('#5b7550',{roughness:.95}),trunk=material('#746141',{roughness:1}),glass=material('#71958a',{roughness:.14,metalness:.45,transparent:true,opacity:.4});
  const water=material('#71a89b',{roughness:.16,metalness:.52}),cream=material('#f0e8d8',{roughness:.55}),moss=material('#a7b38a',{roughness:1}),soil=material('#8b9471',{roughness:1});
  const gold=material('#b8a16a',{metalness:.65,roughness:.33}),linen=material('#a7b596',{roughness:.95}),coffee=material('#49412d',{roughness:.24});
  const lightMaterial=material('#ffe2a2',{emissive:'#ffa74e',emissiveIntensity:0,roughness:.4});
  function mesh(g,m,parent=world,x=0,y=0,z=0){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
  const box=(w,h,d)=>geometry(new THREE.BoxGeometry(w,h,d));
  function slab(w,d,h,r=.1,shape){const g=new THREE.ExtrudeGeometry(shape||roundShape(w,d,r),{depth:h,bevelEnabled:false,steps:1,curveSegments:8});g.rotateX(-Math.PI/2);return geometry(g);}
  function cylinder(top,bottom,height,segments=32){return geometry(new THREE.CylinderGeometry(top,bottom,height,segments));}
  function lathe(points,segments=36){return geometry(new THREE.LatheGeometry(points.map(([x,y])=>new THREE.Vector2(x,y)),segments));}
  function branch(parent,a,b,r=.025,mat=timber){const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),o=mesh(cylinder(r,r,end.distanceTo(start),8),mat,parent);o.position.copy(start).add(end).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),end.sub(start).normalize());return o;}
  function leaf(parent,x,y,z,angle=0,scale=1){
    const shape=new THREE.Shape();shape.moveTo(0,0);shape.bezierCurveTo(-.3,.2,-.32,.65,0,1);shape.bezierCurveTo(.34,.65,.3,.2,0,0);
    const o=mesh(geometry(new THREE.ExtrudeGeometry(shape,{depth:.014,bevelEnabled:false,curveSegments:9})),leaves,parent,x,y,z);o.rotation.set(.6,angle,-.6);o.scale.setScalar(scale);return o;
  }
  const architecture=new THREE.Group(),landscape=new THREE.Group(),stillLife=new THREE.Group(),sunStudy=new THREE.Group();world.add(architecture,landscape,stillLife,sunStudy);
  const isTable=state.type==='table',isFolio=state.type==='folio',isForest=['forest','landscape'].includes(state.type);
  architecture.visible=!isTable&&!isFolio&&!isForest;landscape.visible=!isTable&&!isFolio;stillLife.visible=isTable||isFolio;
  const terrain=[],roofs=[],bedParts=[],stillParts=[],folioPages=[];
  let louvers=null,trees=null,pool=null,walkLine=null;
  const dummy=new THREE.Object3D();
  if(landscape.visible){
    [[11,7.6,.38,-1.6,soil],[10.6,7.15,.28,-1.23,moss],[10,6.7,.24,-.96,soil],[9.3,6.2,.21,-.73,moss],[8.6,5.6,.15,-.52,moss]].forEach(([w,d,h,y,mat],i)=>{
      const o=mesh(slab(w,d,h,0,contour(w,d,i*.24)),mat,landscape,0,y,0);terrain.push({object:o,y,index:i});
    });
    pool=mesh(slab(4.9,2.0,.08,.45),water,landscape,.8,-.19,1.8);
    mesh(slab(5.3,2.4,.07,.5),stone,landscape,.8,-.25,1.8);
    const rippleMat=material('#b9d7bb',{roughness:.45,metalness:.2,transparent:true,opacity:.48});
    for(let i=0;i<3;i++){const o=mesh(geometry(new THREE.TorusGeometry(.28+i*.24,.008,4,48)),rippleMat,landscape,1.3,-.095,1.8);o.rotation.x=Math.PI/2;}
    const count=isForest?20:13;
    const trunks=new THREE.InstancedMesh(cylinder(.055,.1,1.65,7),trunk,count),canopies=new THREE.InstancedMesh(geometry(new THREE.IcosahedronGeometry(.58,1)),leaves,count*3);landscape.add(trunks,canopies);trunks.castShadow=true;canopies.castShadow=true;canopies.receiveShadow=true;
    const leafColors=['#61764e','#6e8257','#8b9b6b','#4b6545'];
    for(let i=0;i<count;i++){
      const a=i*2.399963,x=Math.cos(a)*(i%3===0?4.4:4.9),z=Math.sin(a)*(i%3===0?2.8:3.2),height=1.5+(i%4)*.18;
      dummy.position.set(x,height/2-.33,z);dummy.rotation.set(0,a,0);dummy.scale.set(1,height/1.65,1);dummy.updateMatrix();trunks.setMatrixAt(i,dummy.matrix);
      for(let j=0;j<3;j++){dummy.position.set(x+Math.cos(j*2.1)*.19,height-.08+j*.2,z+Math.sin(j*2.1)*.18);dummy.rotation.set(.2,a+j*.3,.1);dummy.scale.set(1+(i%3)*.12,.9,1);dummy.updateMatrix();canopies.setMatrixAt(i*3+j,dummy.matrix);canopies.setColorAt(i*3+j,new THREE.Color(leafColors[(i+j)%4]));}
    }
    trunks.instanceMatrix.needsUpdate=true;canopies.instanceMatrix.needsUpdate=true;if(canopies.instanceColor)canopies.instanceColor.needsUpdate=true;trees={trunks,canopies};
    if(isForest){
      const path=new THREE.CatmullRomCurve3([new THREE.Vector3(-3,-.22,2),new THREE.Vector3(-1.5,-.12,.4),new THREE.Vector3(.2,-.18,-.8),new THREE.Vector3(2.7,-.2,-2.3)]);
      walkLine=mesh(geometry(new THREE.TubeGeometry(path,64,.032,6,false)),edge,landscape);
      for(let i=0;i<6;i++){const rock=mesh(geometry(new THREE.DodecahedronGeometry(.22+(i%3)*.07,0)),stone,landscape,Math.sin(i*2)*2.8,-.11,Math.cos(i*1.5)*1.8);rock.scale.y=.55;}
      pool.scale.set(1.35,1,.68);pool.position.z=.6;
    }
  }
  if(architecture.visible){
    mesh(slab(7.5,3.7,.19,.12),stone,architecture,0,-.17,-.85);
    mesh(slab(7.1,3.4,.12,.06),timber,architecture,0,.03,-.85);
    mesh(slab(7.45,.6,.08,.04),timber,architecture,0,-.1,1.22);
    for(let i=0;i<3;i++){
      const x=(i-1)*2.4;
      const roof=new THREE.Group();roof.position.set(x,2.07,-.85);architecture.add(roof);
      mesh(slab(2.43,4.4,.14,.04),timber,roof);mesh(slab(2.5,4.48,.045,.04),roofMaterial,roof,0,.14,0);
      for(let j=0;j<10;j++)mesh(box(.025,.055,4.38),edge,roof,-1.1+j*.245,-.045,0);
      roofs.push({object:roof,base:roof.position.clone(),index:i});
      const bed=new THREE.Group();bed.position.set(x,.21,-1.25);architecture.add(bed);
      mesh(slab(1.6,1.85,.2,.05),timber,bed);mesh(slab(1.52,1.79,.16,.08),cream,bed,0,.2,0);mesh(slab(1.5,.65,.015,.03),linen,bed,0,.365,.47);
      mesh(slab(.6,.35,.08,.06),cream,bed,-.36,.36,-.57);mesh(slab(.6,.35,.08,.06),cream,bed,.36,.36,-.57);bedParts.push({object:bed,base:bed.position.clone()});
      const lantern=mesh(box(.15,.23,.15),lightMaterial,architecture,x,.7,-2.16);lantern.castShadow=false;
    }
    mesh(box(7.1,1.78,.065),timber,architecture,0,1.06,-2.49);
    mesh(box(.055,1.78,3.25),glass,architecture,-3.53,1.06,-.85);mesh(box(.055,1.78,3.25),glass,architecture,3.53,1.06,-.85);
    for(const z of [-2.48,.82])for(let i=0;i<6;i++)mesh(cylinder(.035,.035,2,8),edge,architecture,-3.5+i*1.4,1.1,z);
    louvers=new THREE.InstancedMesh(box(.08,1.72,.3),timber,24);louvers.castShadow=true;louvers.receiveShadow=true;architecture.add(louvers);
    const interiorLight=new THREE.PointLight('#ffb56b',0,8,2);interiorLight.position.set(0,1.3,-.8);architecture.add(interiorLight);architecture.userData.interiorLight=interiorLight;
    for(let i=0;i<4;i++){const step=mesh(slab(2.3,.38,.09,.02),stone,architecture,-2.2,-.18-i*.07,1.52+i*.29);}
    if(state.type==='sanctuary'){
      const arch=mesh(geometry(new THREE.TorusGeometry(.78,.045,8,48,Math.PI)),gold,architecture,0,1.1,.98);arch.rotation.z=0;
    }
  }
  function bowl(parent,x,y,z,r=.46){
    const object=new THREE.Group();object.position.set(x,y,z);parent.add(object);
    mesh(lathe([[0,0],[r*.78,0],[r,.09],[r*.98,.23],[r*.9,.25],[r*.85,.09],[0,.07]]),cream,object);
    return object;
  }
  function cup(parent,x,y,z){
    const group=new THREE.Group();group.position.set(x,y,z);parent.add(group);
    mesh(lathe([[0,0],[.2,0],[.25,.05],[.27,.4],[.23,.41],[.22,.08],[0,.07]],32),cream,group);
    mesh(cylinder(.21,.21,.01,32),coffee,group,0,.33,0);
    const handle=mesh(geometry(new THREE.TorusGeometry(.15,.035,8,24,Math.PI*1.6)),cream,group,.27,.21,0);handle.rotation.z=-Math.PI*.8;
    return group;
  }
  if(isTable){
    mesh(cylinder(2.7,2.7,.14,64),timber,stillLife,0,.0,0);mesh(cylinder(.75,1.3,1.7,32),dark,stillLife,0,-.92,0);
    for(const [x,z] of [[-1.25,.5],[1.15,-.35]]){
      const setting=new THREE.Group();setting.position.set(x,.11,z);stillLife.add(setting);
      mesh(cylinder(.65,.59,.055,48),cream,setting,0,0,0);mesh(cylinder(.51,.52,.025,48),stone,setting,0,.04,0);const serving=bowl(setting,0,.055,0,.36);
      for(let i=0;i<3;i++)mesh(geometry(new THREE.SphereGeometry(.08,12,8)),moss,serving,Math.cos(i*2.1)*.14,.12,Math.sin(i*2.1)*.14);
      branch(setting,[-.82,.05,-.5],[-.82,.05,.55],.02,gold);for(let i=0;i<4;i++)branch(setting,[-.88+i*.04,.05,-.48],[-.88+i*.04,.05,-.7],.012,gold);
      branch(setting,[.83,.05,-.56],[.83,.05,.55],.02,gold);mesh(box(.09,.035,.4),gold,setting,.84,.05,-.56);
      const napkin=mesh(geometry(new THREE.PlaneGeometry(.55,.95,1,2)),linen,setting,.9,.075,.4);napkin.rotation.set(-Math.PI/2,0,-.12);
      stillParts.push({object:setting,base:setting.position.clone(),rise:.45});
    }
    cup(stillLife,-.7,.14,-1.3);cup(stillLife,1.3,.14,1.18);
    const vase=mesh(lathe([[0,0],[.18,0],[.25,.22],[.18,.48],[.11,.65],[.08,.67],[.08,.2],[0,.1]],32),stone,stillLife,.22,.1,-.1);
    branch(stillLife,[.22,.4,-.1],[.12,1.55,-.14],.018,dark);
    for(let i=0;i<5;i++)leaf(stillLife,.18+(i%2?-.08:.05),.8+i*.15,-.1,i*.9,.4);
    stillLife.rotation.y=.2;
  }
  if(isFolio){
    mesh(slab(6.4,4.5,.18,1.5),stone,stillLife,0,-.33,0);
    const book=new THREE.Group();book.position.set(-.45,-.09,0);book.rotation.x=-Math.PI/2;book.rotation.z=-.12;stillLife.add(book);
    mesh(box(3.2,2.3,.1),dark,book);mesh(box(3.08,2.2,.16),cream,book,0,0,.1);
    const canvas=document.createElement('canvas');canvas.width=768;canvas.height=512;const ctx=canvas.getContext('2d');
    if(!ctx)throw new Error('Drawing unavailable');ctx.fillStyle='#f6f0de';ctx.fillRect(0,0,768,512);ctx.fillStyle='#38533b';ctx.font='18px Arial';ctx.fillText('AURALIS / FIELD NOTES',52,63);ctx.font='44px Georgia';ctx.fillText('A little more',52,157);ctx.fillText('room for you.',52,211);ctx.strokeStyle='#c5c7b2';ctx.lineWidth=1;for(let i=0;i<7;i++){ctx.beginPath();ctx.moveTo(52,275+i*23);ctx.lineTo(650-(i%3)*60,275+i*23);ctx.stroke();}ctx.font='14px Arial';ctx.fillText('THE THINGS THAT STAY.',52,467);
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;textures.add(texture);const pageMaterial=material('#ffffff',{map:texture,roughness:.9,side:THREE.DoubleSide});
    for(let i=0;i<4;i++){const pivot=new THREE.Group();pivot.position.set(-1.5,0,.18+i*.008);book.add(pivot);mesh(box(3.0,2.18,.006),i===3?dark:cream,pivot,1.5,0,0);if(i<3)mesh(geometry(new THREE.PlaneGeometry(2.98,2.16)),pageMaterial,pivot,1.5,0,.005);folioPages.push(pivot);}
    cup(stillLife,2,-.07,.5);branch(stillLife,[1.6,.01,-1.2],[2.5,.03,-.6],.025,timber);for(let i=0;i<4;i++)leaf(stillLife,1.75+i*.18,.04,-1.13+i*.13,i*.6,.4);
  }
  const sunDiscMaterial=new THREE.MeshBasicMaterial({color:'#dfba75'});materials.add(sunDiscMaterial);
  const sunDisc=mesh(geometry(new THREE.SphereGeometry(.24,24,16)),sunDiscMaterial,sunStudy);sunDisc.castShadow=false;
  const sunPath=new THREE.CatmullRomCurve3(Array.from({length:41},(_,i)=>{const p=i/40;return new THREE.Vector3(mix(-5.4,5.4,p),1.25+Math.sin(p*Math.PI)*4.25,-3.9);}));
  const sunArc=mesh(geometry(new THREE.TubeGeometry(sunPath,64,.012,5,false)),material('#b5b58c',{roughness:.7,transparent:true,opacity:.5}),sunStudy);sunArc.castShadow=false;
  sunStudy.visible=!isTable&&!isFolio;
  const ground=mesh(geometry(new THREE.CircleGeometry(8,64)),material('#dbe2ce',{roughness:1,transparent:true,opacity:.45}),world,0,isTable?-1.85:-1.64,0);ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;ground.castShadow=false;
  const cameraTarget=new THREE.Vector3(),sunPosition=new THREE.Vector3();
  function render(progress,pointer){
    if(disposed)return;
    const p=clamp(progress),separate=Math.sin(segment(p,.12,.86)*Math.PI),evening=segment(p,.65,1);
    const settingChanged=lastSetting!==state.setting;
    if(settingChanged){
      lastSetting=state.setting;water.color.set(state.setting==='water'?'#76aead':'#71a89b');moss.color.set(state.setting==='highlands'?'#a5ab83':state.setting==='water'?'#a5b79e':'#a7b38a');roofMaterial.color.set(state.setting==='water'?'#88a39a':'#809071');
      if(pool&&!isForest)pool.scale.set(state.setting==='water'?1.22:1,1,state.setting==='water'?1.16:1);
    }
    if(Math.abs(lastPose-p)>.00001||settingChanged){
      lastPose=p;
      terrain.forEach(({object,y,index})=>{object.position.y=y-separate*(4-index)*.105;object.position.x=Math.sin(index*.8)*separate*.13;});
      roofs.forEach(({object,base,index})=>{object.position.copy(base);object.position.y+=separate*(state.type==='room'?1.7:1.05+index*.24);object.rotation.z=(index-1)*separate*.025;});
      bedParts.forEach(({object,base})=>{object.position.copy(base);object.position.y+=state.type==='room'?separate*.2:0;});
      if(louvers){for(let i=0;i<24;i++){dummy.position.set(-3.35+i*.291,1.03,.83);dummy.rotation.set(0,mix(.12,1.12,segment(p,.08,.62)),0);dummy.scale.set(1,1,1);dummy.updateMatrix();louvers.setMatrixAt(i,dummy.matrix);}louvers.instanceMatrix.needsUpdate=true;}
      if(walkLine)walkLine.geometry.setDrawRange(0,Math.ceil(segment(p,.1,.88)*64)*6*6);
      stillParts.forEach(({object,base,rise},index)=>{object.position.copy(base);object.position.y+=separate*rise;object.rotation.y=(index?1:-1)*separate*.14;});
      folioPages.forEach((page,index)=>{page.rotation.y=-segment(p,.08+index*.08,.65+index*.06)*(1.05-index*.13);});
    }
    architecture.rotation.y=pointer.x*.055;landscape.rotation.y=pointer.x*.035;stillLife.rotation.y=(isTable?.2:-.08)+(p-.5)*.5+pointer.x*.13;
    sunPath.getPointAt(clamp(.02+p*.96),sunPosition);sunDisc.position.copy(sunPosition);
    sun.position.set(sunPosition.x*1.8,Math.max(2.8,sunPosition.y*2.6),4-p*7);sun.color.setRGB(mix(1,1,evening),mix(.94,.72,evening),mix(.78,.47,evening));sun.intensity=mix(3.6,2.4,evening);
    sky.intensity=mix(2.4,1.5,evening);lightMaterial.emissiveIntensity=evening*2.1;sunDiscMaterial.color.set(evening>.4?'#e9b77a':'#dfba75');
    if(architecture.userData.interiorLight)architecture.userData.interiorLight.intensity=evening*7;
    const radius=isTable?9.5:isFolio?10.2:compact?17:15.8;
    const angle=isTable?.5+p*.72:isFolio?.25+p*.3:isForest?-.2+p*.9:.48+Math.sin(p*Math.PI)*.55-p*.14;
    const elevation=isTable?7.3:isFolio?8:8.0+Math.sin(p*Math.PI)*1.4;
    camera.position.set(Math.sin(angle+pointer.x*.055)*radius,elevation-pointer.y*.45,Math.cos(angle+pointer.x*.055)*radius);
    cameraTarget.set(0,isTable?0:isFolio?0:.75,0);camera.lookAt(cameraTarget);
    renderer.shadowMap.needsUpdate=!compact;renderer.render(scene,camera);
  }
  function resize(width,height){
    if(disposed)return;const wasCompact=compact;compact=innerWidth<761;resizeDrawingBuffer(renderer,width,height,{maxDpr:compact?1.05:1.35,compact});camera.aspect=width/height;camera.fov=compact?38:34;camera.updateProjectionMatrix();
    if(wasCompact!==compact){renderer.shadowMap.enabled=!compact;sun.castShadow=!compact;renderer.shadowMap.needsUpdate=true;}
  }
  return{resize,render,dispose(){if(disposed)return;disposed=true;resources.forEach(value=>value.dispose());materials.forEach(value=>value.dispose());textures.forEach(value=>value.dispose());environment.dispose();renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();}};
}
