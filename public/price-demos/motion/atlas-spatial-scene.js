import * as THREE from '../9/assets/three.module.js?v=8cc99919ddb6576f';
import {RoomEnvironment} from '../9/assets/RoomEnvironment.js?v=8cc99919ddb6576f';
import {resizeDrawingBuffer} from './render-budget.js?v=8cc99919ddb6576f';

const clamp=n=>Math.max(0,Math.min(1,n));
const smooth=n=>{const p=clamp(n);return p*p*(3-2*p);};
const segment=(p,a,b)=>smooth((p-a)/(b-a));
const mix=(a,b,p)=>a+(b-a)*p;
const landUrl=new URL('../5/assets/world-land.geojson',import.meta.url);
let landPromise;
function land(){return landPromise||(landPromise=fetch(landUrl).then(response=>{if(!response.ok)throw new Error('Map data unavailable');return response.json();}).catch(()=>null));}
function rounded(w,h,r){const s=new THREE.Shape(),x=-w/2,y=-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s;}
function point(lat,lon,r=2.35){const a=THREE.MathUtils.degToRad(lat),b=THREE.MathUtils.degToRad(lon);return new THREE.Vector3(Math.sin(b)*Math.cos(a)*r,Math.sin(a)*r,Math.cos(b)*Math.cos(a)*r);}
const locations={bali:[-8.41,115.19],kyoto:[35.01,135.77],lisbon:[38.72,-9.14],alps:[46.82,8.23]};

/** A real deforming world sheet, a modelled airframe, and dimensional folios.
 * Every pose is a function of native scroll and the local pointer, never time. */
export function createAtlasSpatial(host,state){
  let disposed=false,compact=innerWidth<761;
  const resources=new Set(),materials=new Set(),textures=new Set();
  const geometry=value=>{resources.add(value);return value;};
  const material=(color,parameters={})=>{const value=new THREE.MeshStandardMaterial({color,roughness:.5,metalness:.06,...parameters});materials.add(value);return value;};
  const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
  renderer.setClearColor(0,0);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.2;
  renderer.domElement.setAttribute('aria-hidden','true');host.append(renderer.domElement);
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(34,1,.1,80),world=new THREE.Group();scene.add(world);
  scene.add(new THREE.HemisphereLight('#f4f8ff','#5572a5',2.6));
  const key=new THREE.DirectionalLight('#ffffff',4);key.position.set(-4,7,6);scene.add(key);
  const rim=new THREE.DirectionalLight('#a4c5ff',2.1);rim.position.set(7,3,-4);scene.add(rim);
  const room=new RoomEnvironment(),pmrem=new THREE.PMREMGenerator(renderer),environment=pmrem.fromScene(room,.05);scene.environment=environment.texture;room.dispose();pmrem.dispose();
  const blue=material('#1554ef',{metalness:.28,roughness:.24}),white=material('#f8fbff',{metalness:.15,roughness:.25}),navy=material('#152d59',{roughness:.32,metalness:.3});
  const coral=material('#ff8f59',{roughness:.35}),glass=material('#1b3457',{roughness:.12,metalness:.65}),paper=material('#f8f4e8',{roughness:.8});
  const pale=material('#bfd4ed',{roughness:.7}),gold=material('#cfa36b',{metalness:.75,roughness:.3});
  function mesh(g,m,parent=world,x=0,y=0,z=0){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);parent.add(o);return o;}
  const box=(w,h,d)=>geometry(new THREE.BoxGeometry(w,h,d));
  const sphere=(r,segments=24)=>geometry(new THREE.SphereGeometry(r,segments,Math.max(12,segments/2)));
  function extrude(w,h,d,r=.1){return geometry(new THREE.ExtrudeGeometry(rounded(w,h,r),{depth:d,bevelEnabled:true,bevelThickness:.025,bevelSize:.025,bevelSegments:2,curveSegments:8}));}
  function canvasTexture(draw,width=768,height=448){const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;const context=canvas.getContext('2d');if(!context)throw new Error('Drawing unavailable');draw(context,width,height);const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());textures.add(texture);return{canvas,context,texture};}
  function text(ctx,value,x,y,size,color='#143678',weight=500){ctx.font=`${weight} ${size}px Arial,sans-serif`;ctx.fillStyle=color;ctx.fillText(value,x,y);}
  function passTexture(kind,index){return canvasTexture((ctx,w,h)=>{
    ctx.fillStyle=kind==='passport'?'#163a8c':kind==='notebook'?'#f3eee1':'#fffaf0';ctx.fillRect(0,0,w,h);
    ctx.strokeStyle=kind==='passport'?'#bc9e65':'#c4cdd7';ctx.lineWidth=2;ctx.strokeRect(25,25,w-50,h-50);
    if(kind==='passport'){
      text(ctx,'AERO ATLAS',76,102,38,'#e7c18b',500);text(ctx,'THE CURIOUS',76,178,24,'#e7c18b');text(ctx,'TRAVELLER',76,218,24,'#e7c18b');
      ctx.strokeStyle='#cdaa70';ctx.lineWidth=2;ctx.beginPath();ctx.arc(w/2,h*.61,82,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.ellipse(w/2,h*.61,36,82,0,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.ellipse(w/2,h*.61,82,32,0,0,Math.PI*2);ctx.stroke();
      text(ctx,'A WORLD OF POSSIBILITY.',77,h-80,18,'#e7c18b');
    }else{
      text(ctx,kind==='notebook'?'THE ATLAS EDIT':'AERO ATLAS / YOUR NEXT CHAPTER',40,60,19,'#43618c',600);
      text(ctx,index===1?'A PLACE TO RETURN TO':index===2?'DAYS AT YOUR OWN PACE':`${state.from}  →  ${state.to}`,40,145,index?35:66,'#173b88',500);
      text(ctx,index===1?'SOMEWHERE GOOD.':index===2?'A LITTLE ROOM FOR DISCOVERY.':'A DIFFERENT KIND OF DEPARTURE.',40,209,22,'#516a8c');
      ctx.strokeStyle='#cfbda9';ctx.setLineDash([6,6]);ctx.beginPath();ctx.moveTo(38,260);ctx.lineTo(w-38,260);ctx.stroke();ctx.setLineDash([]);
      text(ctx,'YOUR JOURNEY / ILLUSTRATIVE ONLY',40,308,17,'#5a7190');text(ctx,'01 — ∞',40,365,31,'#173b88');
      for(let x=w-200;x<w-45;x+=7){ctx.fillStyle='#1a418e';ctx.fillRect(x,300,x%3+1,70);}ctx.fillStyle='#ff9461';ctx.fillRect(w-112,28,84,84);text(ctx,'↗',w-99,91,61,'#12306a');
    }
  },kind==='passport'?512:768,kind==='passport'?720:448);}
  const globeRoot=new THREE.Group(),aircraft=new THREE.Group(),folios=new THREE.Group(),baggage=new THREE.Group();world.add(globeRoot,aircraft,folios,baggage);
  const wantsGlobe=['odyssey','globe'].includes(state.type),wantsAircraft=['odyssey','aircraft','globe'].includes(state.type);
  globeRoot.visible=wantsGlobe;aircraft.visible=wantsAircraft;folios.visible=['odyssey','folios','passport','notebook'].includes(state.type);baggage.visible=state.type==='luggage';
  let globeGeometry,mapTexture,lastFold=-1;
  const columns=84,rows=42,radius=2.35;
  if(wantsGlobe){
    mapTexture=canvasTexture((ctx,w,h)=>drawMap(ctx,w,h,null),1536,768);
    const surface=material('#ffffff',{map:mapTexture.texture,side:THREE.DoubleSide,roughness:.6,metalness:.02});
    globeGeometry=geometry(new THREE.BufferGeometry());
    const positions=new Float32Array((columns+1)*(rows+1)*3),uv=new Float32Array((columns+1)*(rows+1)*2),indices=[];
    for(let row=0;row<=rows;row++)for(let column=0;column<=columns;column++){const i=row*(columns+1)+column;uv[i*2]=column/columns;uv[i*2+1]=1-row/rows;if(row<rows&&column<columns){const a=i,b=i+1,c=i+columns+1,d=c+1;indices.push(a,c,b,b,c,d);}}
    globeGeometry.setAttribute('position',new THREE.BufferAttribute(positions,3));globeGeometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));globeGeometry.setIndex(indices);
    mesh(globeGeometry,surface,globeRoot);
    land().then(data=>{if(disposed||!data)return;drawMap(mapTexture.context,mapTexture.canvas.width,mapTexture.canvas.height,data);mapTexture.texture.needsUpdate=true;host.dispatchEvent(new Event('spatial-study:update',{bubbles:true}));});
  }
  function drawMap(ctx,w,h,data){
    ctx.fillStyle='#e4effb';ctx.fillRect(0,0,w,h);
    ctx.strokeStyle='#b2c6e7';ctx.lineWidth=1;
    for(let x=0;x<=w;x+=w/24){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke();}
    for(let y=0;y<=h;y+=h/12){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();}
    ctx.fillStyle='#1752da';ctx.strokeStyle='#143eaf';ctx.lineWidth=.6;
    const fallback=[[[[-166,62],[-123,69],[-59,48],[-90,12],[-115,26],[-166,62]]],[[[-79,10],[-38,-7],[-55,-55],[-76,-25],[-79,10]]],[[[-12,36],[43,64],[139,54],[170,28],[113,-5],[64,5],[38,-34],[10,-15],[-12,36]]],[[[113,-12],[151,-18],[154,-39],[119,-34],[113,-12]]]];
    const polygons=data?data.features.flatMap(feature=>feature.geometry.type==='Polygon'?[feature.geometry.coordinates]:feature.geometry.type==='MultiPolygon'?feature.geometry.coordinates:[]):fallback;
    polygons.forEach(polygon=>{ctx.beginPath();polygon.forEach(ring=>ring.forEach(([lon,lat],index)=>{const x=(lon+180)/360*w,y=(90-lat)/180*h;if(index===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}));ctx.fill('evenodd');ctx.stroke();});
    [[19.08,72.88,'BOM'],[-8.41,115.19,'DPS'],[35.01,135.77,'KIX'],[38.72,-9.14,'LIS']].forEach(([lat,lon,code])=>{const x=(lon+180)/360*w,y=(90-lat)/180*h;ctx.fillStyle='#ff9663';ctx.beginPath();ctx.arc(x,y,7,0,Math.PI*2);ctx.fill();text(ctx,code,x+11,y-8,18,'#153f9b',600);});
  }
  function foldMap(fold){
    if(!globeGeometry||Math.abs(lastFold-fold)<.0001)return;lastFold=fold;
    const a=globeGeometry.attributes.position.array;
    for(let row=0;row<=rows;row++)for(let column=0;column<=columns;column++){
      const u=column/columns,v=1-row/rows,lon=(u-.5)*Math.PI*2,lat=(v-.5)*Math.PI,i=(row*(columns+1)+column)*3;
      const x=Math.sin(lon)*Math.cos(lat)*radius,y=Math.sin(lat)*radius,z=Math.cos(lon)*Math.cos(lat)*radius;
      a[i]=mix((u-.5)*9.2,x,fold);a[i+1]=mix((v-.5)*4.6,y,fold);a[i+2]=mix(Math.cos(u*Math.PI*8)*.23,z,fold);
    }
    globeGeometry.attributes.position.needsUpdate=true;globeGeometry.computeVertexNormals();globeGeometry.computeBoundingSphere();
  }
  const aircraftParts=[];
  if(wantsAircraft){
    const fuselage=mesh(geometry(new THREE.CapsuleGeometry(.18,2.8,6,20)),white,aircraft);fuselage.rotation.x=Math.PI/2;
    const cockpit=mesh(sphere(.19,24),glass,aircraft,0,.08,1.28);cockpit.scale.set(.82,.65,1.45);
    const nose=mesh(geometry(new THREE.ConeGeometry(.18,.58,20)),white,aircraft,0,0,1.72);nose.rotation.x=Math.PI/2;
    function wing(sign){
      const shape=new THREE.Shape();shape.moveTo(0,.1);shape.lineTo(sign*1.85,-.76);shape.lineTo(sign*1.85,-1.02);shape.lineTo(sign*.12,-.56);shape.closePath();
      const g=geometry(new THREE.ExtrudeGeometry(shape,{depth:.045,bevelEnabled:true,bevelThickness:.015,bevelSize:.015,bevelSegments:1}));g.rotateX(-Math.PI/2);
      const o=mesh(g,white,aircraft,0,-.03,.28);aircraftParts.push({object:o,base:o.position.clone(),direction:new THREE.Vector3(sign*.5,0,0)});
      const winglet=mesh(box(.035,.22,.24),blue,o,sign*1.84,.11,.88);winglet.rotation.z=sign*-.25;
      const engine=mesh(geometry(new THREE.CylinderGeometry(.135,.16,.62,16)),blue,aircraft,sign*.73,-.2,.25);engine.rotation.x=Math.PI/2;
      const inlet=mesh(geometry(new THREE.CylinderGeometry(.105,.105,.03,16)),navy,engine,0,.32,0);aircraftParts.push({object:engine,base:engine.position.clone(),direction:new THREE.Vector3(sign*.55,-.35,0)});
    }
    wing(1);wing(-1);
    const tailWing=mesh(box(1.2,.04,.38),blue,aircraft,0,.08,-1.26);tailWing.rotation.y=-.03;aircraftParts.push({object:tailWing,base:tailWing.position.clone(),direction:new THREE.Vector3(0,.2,-.45)});
    const tailShape=new THREE.Shape();tailShape.moveTo(0,0);tailShape.lineTo(0,.76);tailShape.lineTo(-.57,.1);tailShape.closePath();
    const finGeo=geometry(new THREE.ExtrudeGeometry(tailShape,{depth:.055,bevelEnabled:false}));finGeo.rotateY(Math.PI/2);
    const fin=mesh(finGeo,blue,aircraft,-.027,.06,-1.1);aircraftParts.push({object:fin,base:fin.position.clone(),direction:new THREE.Vector3(0,.4,-.2)});
    const windows=new THREE.InstancedMesh(box(.018,.053,.045),glass,36),dummy=new THREE.Object3D();aircraft.add(windows);
    for(let i=0;i<36;i++){dummy.position.set(i<18?-.176:.176,.055,-.98+(i%18)*.118);dummy.updateMatrix();windows.setMatrixAt(i,dummy.matrix);}windows.instanceMatrix.needsUpdate=true;
  }
  const routePoints=Array.from({length:97},(_,i)=>{const p=i/96;return point(mix(19.08,-8.41,p),mix(72.88,115.19,p),radius+.15+Math.sin(p*Math.PI)*.9);});
  const curve=new THREE.CatmullRomCurve3(routePoints),routeGeometry=geometry(new THREE.TubeGeometry(curve,96,.018,6,false));
  const routeLine=mesh(routeGeometry,coral,globeRoot),routeStart=mesh(sphere(.07),coral,globeRoot),routeEnd=mesh(sphere(.07),coral,globeRoot);routeStart.position.copy(routePoints[0]);routeEnd.position.copy(routePoints[96]);
  if(!wantsGlobe){routeLine.visible=false;routeStart.visible=false;routeEnd.visible=false;}
  const passCards=[],kind=state.type==='passport'?'passport':state.type==='notebook'?'notebook':'folio';
  const passCount=state.type==='passport'?2:3;
  if(folios.visible||baggage.visible)for(let i=0;i<passCount;i++){
    const group=new THREE.Group(),passport=kind==='passport'&&i===0,w=passport?1.7:2.85,h=passport?2.4:1.67;
    mesh(extrude(w,h,passport?.14:.065,.09),passport?navy:paper,group);
    const texture=passTexture(passport?'passport':kind,i),face=material('#ffffff',{map:texture.texture,roughness:.8,metalness:0});
    mesh(geometry(new THREE.PlaneGeometry(w-.06,h-.06)),face,group,0,0,passport?.172:.097);
    folios.add(group);passCards.push({group,texture});
  }
  if(baggage.visible){
    mesh(extrude(1.95,2.6,.56,.23),blue,baggage,0,0,-.28);
    for(let i=0;i<9;i++)mesh(box(.035,2.1,.025),pale,baggage,-.72+i*.18,0,.33);
    mesh(box(.84,.1,.18),navy,baggage,0,1.55,0);mesh(box(.09,.33,.12),navy,baggage,-.37,1.42,0);mesh(box(.09,.33,.12),navy,baggage,.37,1.42,0);
    for(const x of [-.68,.68]){const wheel=mesh(geometry(new THREE.CylinderGeometry(.17,.17,.17,16)),navy,baggage,x,-1.46,0);wheel.rotation.z=Math.PI/2;}
    const tag=new THREE.Group();mesh(extrude(.55,.82,.035,.06),coral,tag);mesh(box(.18,.03,.02),white,tag,0,.14,.055);mesh(box(.3,.02,.02),white,tag,0,-.05,.055);tag.position.set(.62,.73,.39);tag.rotation.z=-.15;baggage.add(tag);
    folios.visible=true;
  }
  const ground=mesh(geometry(new THREE.CircleGeometry(5,64)),material('#d5e4f8',{transparent:true,opacity:.36,roughness:1}),world,0,-2.85,0);ground.rotation.x=-Math.PI/2;
  const shadow=mesh(geometry(new THREE.CircleGeometry(3.1,48)),material('#b4c8e7',{transparent:true,opacity:.16,roughness:1}),world,0,-2.83,0);shadow.rotation.x=-Math.PI/2;
  const up=new THREE.Vector3(0,0,1),direction=new THREE.Vector3(),at=new THREE.Vector3(),look=new THREE.Vector3();
  let routeLabel=state.from+'/'+state.to;
  function render(progress,pointer){
    if(disposed)return;
    const p=clamp(progress),fold=state.type==='odyssey'?segment(p,.06,.37):1;
    foldMap(fold);
    globeRoot.position.set(state.type==='odyssey'?-segment(p,.73,1)*1.45:0,.25,0);
    globeRoot.scale.setScalar(state.type==='odyssey'?1-segment(p,.73,1)*.18:1.18);
    globeRoot.rotation.set(mix(-.38,.02,fold)+pointer.y*.035,mix(-.26,-1.03,fold)+p*.75+pointer.x*.1,mix(-.08,.03,fold));
    if(state.type==='globe'){
      const place=locations[state.destination]||locations.bali;globeRoot.rotation.y=-THREE.MathUtils.degToRad(place[1])+.45+(p-.5)*1.5+pointer.x*.16;
      globeRoot.rotation.x=THREE.MathUtils.degToRad(place[0])*.45+pointer.y*.08;
    }
    const routeP=segment(p,.24,.76),routeCount=Math.ceil(routeP*96)*6*6;routeGeometry.setDrawRange(0,routeCount);
    if(wantsAircraft){
      if(state.type==='aircraft'){
        aircraft.position.set(0,.2,0);aircraft.rotation.set(-.18+p*.2+pointer.y*.12,-.48+p*2.3+pointer.x*.16,-.13+Math.sin(p*Math.PI)*.1);aircraft.scale.setScalar(1.65);
        const explosion=Math.sin(segment(p,.1,.9)*Math.PI)*1.05;
        aircraftParts.forEach(part=>part.object.position.copy(part.base).addScaledVector(part.direction,explosion));
      }else{
        curve.getPointAt(clamp(.03+routeP*.92),at);curve.getTangentAt(clamp(.03+routeP*.92),direction);
        at.applyEuler(globeRoot.rotation).multiplyScalar(globeRoot.scale.x).add(globeRoot.position);direction.applyEuler(globeRoot.rotation).normalize();
        aircraft.position.copy(at);aircraft.quaternion.setFromUnitVectors(up,direction);aircraft.rotateZ(-.17);aircraft.scale.setScalar(state.type==='globe'?.35:mix(.42,.58,segment(p,.36,.58)));
        if(state.type==='odyssey'&&p<.25){aircraft.position.set(2.5,.9,1.2);aircraft.rotation.set(-.17,-.35,-.12);aircraft.scale.setScalar(.6+segment(p,0,.24)*.15);}
      }
    }
    const spread=segment(p,.15,.8);
    if(folios.visible){
      folios.position.set(state.type==='odyssey'?mix(3.7,1.85,segment(p,.68,1)):state.type==='luggage'?2:-.1,state.type==='odyssey'?mix(-2.5,.4,segment(p,.66,1)):0,state.type==='odyssey'?mix(-2.7,1.8,segment(p,.67,1)):1);
      folios.scale.setScalar(state.type==='odyssey'?segment(p,.57,.9):state.type==='luggage'?.65:1.2);
      folios.rotation.set(-.12+pointer.y*.1,-.2+pointer.x*.12,0);
      passCards.forEach(({group},i)=>{
        group.position.set((i-1)*mix(.16,1.12,spread),i*.12+(i===1?spread*.23:0),i*.22);
        group.rotation.set((i-1)*spread*.09,(i-1)*spread*.15,(i-1)*mix(.05,.19,spread));
      });
      if(routeLabel!==state.from+'/'+state.to){routeLabel=state.from+'/'+state.to;passCards.forEach(({texture},i)=>{if(i!==0||kind==='passport')return;const fresh=passTexture(kind,0);texture.texture.image=fresh.canvas;texture.texture.needsUpdate=true;fresh.texture.dispose();textures.delete(fresh.texture);});}
    }
    if(baggage.visible){baggage.position.set(-1.1,0,0);baggage.rotation.set(-.12+pointer.y*.08,-.42+p*.95+pointer.x*.15,.05);baggage.scale.setScalar(1.25);folios.position.y=-.3+spread*.65;}
    const objectOnly=!wantsGlobe;
    const orbit=state.type==='odyssey'?mix(.13,-.16,segment(p,.25,.72)):objectOnly?-.02:0;
    const distance=compact?13.8:objectOnly?10.5:11.8;
    camera.position.set(Math.sin(orbit)*distance+pointer.x*.5,objectOnly?3.8+pointer.y*.25:3.9+Math.sin(p*Math.PI)*.9+pointer.y*.3,Math.cos(orbit)*distance);
    look.set(0,objectOnly?.1:.1,0);camera.lookAt(look);
    renderer.render(scene,camera);
  }
  function resize(width,height){if(disposed)return;compact=innerWidth<761;resizeDrawingBuffer(renderer,width,height,{maxDpr:compact?1.1:1.4,compact});camera.aspect=width/height;camera.fov=compact?38:34;camera.updateProjectionMatrix();}
  return{resize,render,dispose(){if(disposed)return;disposed=true;resources.forEach(value=>value.dispose());materials.forEach(value=>value.dispose());textures.forEach(value=>value.dispose());environment.dispose();renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();}};
}
