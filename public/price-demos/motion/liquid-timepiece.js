import * as THREE from '../8/vendor/three.module.js?v=8cc99919ddb6576f';
import {resizeDrawingBuffer} from './render-budget.js?v=8cc99919ddb6576f';

/** Molten bezel and metal dust, without texture downloads or offscreen rendering. */
export function mountLiquidTimepiece(host,{signal}={}){
  if(!host?.isConnected||signal?.aborted)return null;
  let renderer;
  try{renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});}catch{return null;}
  renderer.setClearColor(0,0);renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.2;
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(34,1,.1,40);
  camera.position.set(0,.2,6.1);
  const room=new THREE.Scene();room.background=new THREE.Color('#d2cbc0');
  const panels=[];
  const panel=(w,h,color,x,y,z,ry=0)=>{
    const p=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color}));
    p.position.set(x,y,z);p.rotation.y=ry;room.add(p);panels.push(p);
  };
  panel(5,10,'#fffefa',-4,3,1,Math.PI/2);
  panel(5,10,'#1a211f',4,1,0,-Math.PI/2);
  panel(9,1.5,'#ffffff',0,4,-3,0);
  panel(2,8,'#ad9c78',0,0,4,Math.PI);
  const pmrem=new THREE.PMREMGenerator(renderer),env=pmrem.fromScene(room,.04);
  scene.environment=env.texture;scene.environmentIntensity=1;
  panels.forEach(p=>{p.geometry.dispose();p.material.dispose();});pmrem.dispose();
  scene.add(new THREE.HemisphereLight(0xffffff,0x54524a,2));
  const light=new THREE.DirectionalLight(0xffedcf,3.5);light.position.set(-3,4,5);scene.add(light);
  const cool=new THREE.DirectionalLight(0xc2d7f1,2);cool.position.set(4,-2,2);scene.add(cool);
  const group=new THREE.Group();scene.add(group);
  const uniforms={uFlow:{value:0},uResolve:{value:0}};
  const material=new THREE.MeshPhysicalMaterial({color:'#87908f',metalness:1,roughness:.16,clearcoat:1,clearcoatRoughness:.1});
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader=`uniform float uFlow;uniform float uResolve;\n`+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float breath=sin(position.x*3.1+uFlow)*cos(position.y*2.7-uFlow*.7)+sin(position.z*5.2+uFlow*.6)*.48;
      transformed+=normal*breath*.105*(1.0-uResolve*.8);
      transformed.z+=sin(position.x*2.0+uFlow*.4)*.12*(1.0-uResolve);
    `);
  };
  const bezel=new THREE.Mesh(new THREE.TorusGeometry(1.23,.075,28,128),material);group.add(bezel);
  const echoMaterial=new THREE.MeshPhysicalMaterial({color:'#747c79',metalness:1,roughness:.19,transparent:true,opacity:.7});
  const echo=new THREE.Mesh(new THREE.TorusGeometry(1.23,.018,8,112),echoMaterial);echo.position.z=-.34;group.add(echo);
  const lineMaterial=new THREE.MeshStandardMaterial({color:'#d6c6a2',metalness:1,roughness:.23});
  const line=new THREE.Mesh(new THREE.TorusGeometry(.94,.012,8,112),lineMaterial);line.position.z=.05;group.add(line);
  const grainCount=innerWidth<700?860:2200,points=new Float32Array(grainCount*3),seeds=new Float32Array(grainCount);
  const random=(i,n)=>{const a=Math.sin((i+1)*n)*43758.5453;return a-Math.floor(a)};
  for(let i=0;i<grainCount;i++){
    const turn=random(i,52.13)*Math.PI*2,d=random(i,13.61),radius=1.38+random(i,9.31)*.36;
    points.set([Math.cos(turn)*radius,Math.sin(turn)*radius,(d-.5)*.68],i*3);
    seeds[i]=random(i,77.73);
  }
  const grainGeometry=new THREE.BufferGeometry();
  grainGeometry.setAttribute('position',new THREE.BufferAttribute(points,3));
  grainGeometry.setAttribute('aSeed',new THREE.BufferAttribute(seeds,1));
  const grainUniforms={...uniforms,uPressure:{value:0},uPointer:{value:new THREE.Vector2()}};
  const grainMaterial=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:grainUniforms,
    vertexShader:`uniform float uFlow;uniform float uResolve;uniform float uPressure;uniform vec2 uPointer;attribute float aSeed;varying float vAlpha;
      void main(){
        vec3 p=position;
        float dissolve=sin(uResolve*3.14159);
        float current=sin(p.y*3.1+uFlow*1.2+aSeed*7.);
        vec2 away=p.xy-uPointer*2.7;
        float field=uPressure*exp(-dot(away,away)*.66);
        p.xy*=1.+dissolve*(aSeed*.31+.045);
        p.xy+=normalize(away+vec2(.0001))*field*.44;
        p.x+=dissolve*current*.42;p.z+=dissolve*current*.27+field*.3;
        vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;
        gl_PointSize=clamp((2.9+4.2*aSeed)/-v.z,.75,2.2);
        vAlpha=(.08+dissolve*.35+field*.3)*(.5+aSeed*.5);
      }`,
    fragmentShader:`varying float vAlpha;void main(){float roundness=1.-smoothstep(.19,.5,length(gl_PointCoord-.5));gl_FragColor=vec4(vec3(.42,.34,.23),roundness*vAlpha);}`,
  });
  const grain=new THREE.Points(grainGeometry,grainMaterial);grain.frustumCulled=false;group.add(grain);
  group.rotation.set(.8,-.5,-.15);
  host.append(renderer.domElement);renderer.domElement.setAttribute('aria-hidden','true');
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const events=new AbortController();
  let visible=false,disposed=false,frame=0,last=0,p=0,targetX=0,targetY=0,x=0,y=0,hover=0;
  const schedule=()=>{if(!frame&&!disposed&&visible&&!document.hidden)frame=requestAnimationFrame(render);};
  const resize=()=>{const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;resizeDrawingBuffer(renderer,w,h,{maxDpr:innerWidth<700?1.2:1.5,compact:innerWidth<700});camera.aspect=w/h;camera.position.z=Math.max(6.1,5.65/camera.aspect);camera.updateProjectionMatrix();schedule();};
  const sizing=new ResizeObserver(resize);sizing.observe(host);
  const visibility=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible)schedule();else{cancelAnimationFrame(frame);frame=0;}},{rootMargin:'40px'});visibility.observe(host);
  function render(time){
    frame=0;if(disposed||!visible||document.hidden)return;
    if(!reduced.matches&&time-last<33){schedule();return;}last=time;
    x+=(targetX-x)*.08;y+=(targetY-y)*.08;
    uniforms.uFlow.value=reduced.matches?0:p*5.7+x*1.2-y*.8;
    uniforms.uResolve.value=p;
    grainUniforms.uPointer.value.set(x,-y);
    grainUniforms.uPressure.value+=(hover-grainUniforms.uPressure.value)*.08;
    group.rotation.x=.48-p*.32+y*.16;group.rotation.y=-.25+p*.58+x*.20;group.rotation.z=-.2+p*.34;
    group.position.x=(p-.5)*.24;group.position.y=.02+p*.12;
    group.scale.setScalar(1+p*.09);
    echo.position.z=-.34-p*.18;echo.rotation.z=p*1.2;line.position.z=.05+p*.13;
    renderer.render(scene,camera);
    if(host.dataset.ready!=='true')host.dataset.ready='true';
    if(!reduced.matches&&Math.abs(targetX-x)+Math.abs(targetY-y)+Math.abs(hover-grainUniforms.uPressure.value)>.002)schedule();
  }
  const dispose=()=>{
    if(disposed)return;disposed=true;cancelAnimationFrame(frame);events.abort();sizing.disconnect();visibility.disconnect();
    env.dispose();bezel.geometry.dispose();echo.geometry.dispose();line.geometry.dispose();material.dispose();echoMaterial.dispose();lineMaterial.dispose();grainGeometry.dispose();grainMaterial.dispose();
    renderer.dispose();renderer.domElement.remove();host.removeAttribute('data-ready');
  };
  const surface=host.parentElement||host;
  surface.addEventListener('pointermove',e=>{if(e.pointerType==='touch'||reduced.matches)return;const r=host.getBoundingClientRect();targetX=(e.clientX-r.left)/r.width-.5;targetY=(e.clientY-r.top)/r.height-.5;hover=1;schedule();},{passive:true,signal:events.signal});
  surface.addEventListener('pointerleave',()=>{targetX=targetY=hover=0;schedule();},{signal:events.signal});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(frame);frame=0;}else schedule();},{signal:events.signal});
  reduced.addEventListener('change',schedule,{signal:events.signal});
  renderer.domElement.addEventListener('webglcontextlost',()=>{dispose();host.classList.add('reference-fallback');},{signal:events.signal});
  signal?.addEventListener('abort',dispose,{once:true});
  resize();schedule();
  return {progress(value){p=Math.max(0,Math.min(1,value));schedule();},dispose};
}
