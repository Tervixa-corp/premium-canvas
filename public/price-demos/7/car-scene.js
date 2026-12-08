import * as THREE from './vendor/three.module.js?v=8cc99919ddb6576f';
import {GLTFLoader} from './vendor/GLTFLoader.js?v=8cc99919ddb6576f';
import {OrbitControls} from './vendor/OrbitControls.js?v=8cc99919ddb6576f';
import {resizeDrawingBuffer} from '/price-demos/motion/render-budget.js?v=8cc99919ddb6576f';

// Each edition is parsed once per document. The opening uses a lighter
// silhouette; the configurator still uses the full geometry and materials.
const sources=new Map();
const listeners = new Set();
function sourceCar(opening=false) {
  const url=(opening?new URL('./assets/car-optimized/veloce-opening-meshopt.glb?v=8cc99919ddb6576f',import.meta.url):new URL('./assets/car-optimized/veloce.glb?v=8cc99919ddb6576f',import.meta.url)).href;
  if (!sources.has(url)) {
    const manager = new THREE.LoadingManager();
    manager.onProgress = (_, loaded, total) => listeners.forEach(fn => fn(`Loading 3D assets · ${loaded}/${total}`));
    const model=(async()=>{
      const loader=new GLTFLoader(manager);
      // The compact opening is decoded locally without a WASM or worker policy change.
      if(opening)loader.setMeshoptDecoder((await import('./vendor/meshopt-decoder-reference.js?v=8cc99919ddb6576f')).MeshoptDecoder);
      return loader.loadAsync(url,event=>{
        if(event.lengthComputable&&event.total)listeners.forEach(fn=>fn(`Loading 3D model · ${Math.min(99,Math.round(event.loaded/event.total*100))}%`));
      });
    })().catch(error=>{sources.delete(url);throw error});
    sources.set(url,model);
  }
  return sources.get(url);
}
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

function studioEnvironment(renderer) {
  const room = new THREE.Scene(); room.background = new THREE.Color('#111722');
  // Large physical lightbox shapes produce crisp, continuous paint reflections.
  const panel = (size, colour, position, rotation = [0,0,0]) => {
    const box = new THREE.Mesh(new THREE.BoxGeometry(...size), new THREE.MeshBasicMaterial({color:colour}));
    box.position.set(...position); box.rotation.set(...rotation); room.add(box);
  };
  panel([15,.12,3.5], '#fafcff', [0,7,0]);
  panel([.12,5,12], '#c2d8ff', [-7,3,0]);
  panel([.12,3,12], '#2679d4', [7,2,-2]);
  panel([13,2,.1], '#8abaff', [0,3,-7]);
  panel([9,.5,.1], '#ffffff', [0,1,7]);
  const pmrem = new THREE.PMREMGenerator(renderer), environment = pmrem.fromScene(room,.035);
  room.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); pmrem.dispose();
  return environment;
}

export async function mountCar(host, options = {}) {
  if (!host?.isConnected || options.signal?.aborted) return null;
  const status = host.querySelector('.model-status');
  let renderer;
  try { renderer = new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'}); }
  catch { status.textContent = '3D is unavailable on this device. The complete imagery and specifications remain available.'; return null; }
  const mobile = innerWidth < 720;
  renderer.setClearColor(0,0); renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = !mobile; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  host.append(renderer.domElement); renderer.domElement.setAttribute('role','img');
  renderer.domElement.setAttribute('aria-label','Veloce 3D concept. Drag to rotate, or choose a camera view.');
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32,1,.1,60);
  camera.position.set(5.7,2,6.4);
  const environment = studioEnvironment(renderer); scene.environment = environment.texture; scene.environmentIntensity = .9;
  scene.add(new THREE.HemisphereLight(0xd7e7ff,0x111727,.8));
  const key = new THREE.DirectionalLight(0xf1f6ff,2); key.position.set(-3,7,5); key.castShadow = !mobile;
  key.shadow.mapSize.set(768,768); Object.assign(key.shadow.camera,{left:-5,right:5,top:5,bottom:-5}); key.shadow.bias = -.001; scene.add(key);
  const rim = new THREE.DirectionalLight(0x84aeec,1.5); rim.position.set(5,3,-4); scene.add(rim);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(100,100),new THREE.ShadowMaterial({color:'#000000',opacity:.25}));
  ground.rotation.x = -Math.PI/2; ground.position.y = -.015; ground.receiveShadow = true; scene.add(ground);
  const controls = new OrbitControls(camera,renderer.domElement); controls.target.set(0,.65,0);
  if (mobile || matchMedia('(pointer:coarse)').matches) renderer.domElement.style.touchAction = 'pan-y';
  controls.enablePan = false; controls.enableZoom = false; controls.enableDamping = true; controls.dampingFactor = .09;
  controls.minPolarAngle = .25; controls.maxPolarAngle = Math.PI/2-.035; controls.update();
  if (options.scrollDriven) { controls.enabled = false; renderer.domElement.style.pointerEvents = 'none'; }
  let car, visible = false, disposed = false, ready = false, frame = 0, targetCamera = null, damping = 0, last = 0, manualOrbit = 0;
  const paints = [], rims = [], interiors = [];
  const ownedMaterials = new Set(), events = new AbortController();
  const request = () => { if (ready && !frame && visible && !document.hidden && !disposed) frame = requestAnimationFrame(render); };
  const resize = () => { if (disposed) return; const width = host.clientWidth, height = host.clientHeight; if (!width || !height) return;
    const compact=innerWidth<720;resizeDrawingBuffer(renderer,width,height,{maxDpr:compact?1.25:1.6,compact}); camera.aspect = width/height; camera.fov = width/height < 1.05 ? 46 : 32; camera.updateProjectionMatrix(); request(); };
  const sizing = new ResizeObserver(resize); sizing.observe(host); resize();
  const observer = new IntersectionObserver(entries => { visible = entries[0].isIntersecting; if (visible) request(); else { cancelAnimationFrame(frame); frame = 0; } }); observer.observe(host);
  const setPaint = colour => { paints.forEach(m => { m.color.set(colour); m.metalness = .86; m.roughness = .23; m.clearcoat = 1; m.clearcoatRoughness = .1; }); request(); };
  const loading = message => { if (!disposed) status.textContent = message; }; listeners.add(loading);
  // A scene can leave the DOM while the shared model or GPU programs are still
  // loading. Own cleanup before the first await, not after the model is ready.
  const visibility = () => { if (document.hidden) { cancelAnimationFrame(frame); frame = 0; } else request(); };
  const restore = event => { if (event.persisted && !disposed) { last = 0; resize(); request(); } };
  const detached = new MutationObserver(() => { if (!host.isConnected) leave({persisted:false}); });
  const leave = event => {
    if (event.persisted || disposed) return;
    disposed = true; ready = false; cancelAnimationFrame(frame); frame = 0;
    listeners.delete(loading); observer.disconnect(); sizing.disconnect(); detached.disconnect(); events.abort();
    options.signal?.removeEventListener('abort',cancel);
    document.removeEventListener('visibilitychange',visibility); reduced.removeEventListener('change',request);
    window.removeEventListener('pageshow',restore); window.removeEventListener('pagehide',leave);
    controls.dispose(); environment.dispose();
    // Geometry and textures belong to the document's parsed GLB cache. Only
    // cloned materials belong to this mount; hidden emblems still share source.
    ownedMaterials.forEach(material => material.dispose()); ownedMaterials.clear();
    ground.geometry.dispose(); ground.material.dispose(); key.shadow.dispose();
    scene.clear(); renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove();
    delete host.dataset.ready;
  };
  const cancel = () => leave({persisted:false});
  options.signal?.addEventListener('abort',cancel,{once:true});
  document.addEventListener('visibilitychange',visibility); reduced.addEventListener('change',request);
  window.addEventListener('pagehide',leave); window.addEventListener('pageshow',restore);
  detached.observe(host.closest('main') || host.parentElement,{childList:true,subtree:true});
  try {
    const gltf = await sourceCar(options.scrollDriven===true); if (disposed) return null;
    if (!host.isConnected) { cancel(); return null; }
    car = gltf.scene.clone(true);
    car.traverse(o => { if (!o.isMesh) return;
      o.castShadow = !mobile; o.receiveShadow = true;
      if (/License|Emblem/i.test(o.name)) { o.visible = false; return; }
      const materials = (Array.isArray(o.material) ? o.material : [o.material]).map(material => {
        const copy = material.clone(); ownedMaterials.add(copy);
        if (/^Paint [12]/.test(material.name)) { paints.push(copy); copy.map = null; copy.normalScale?.set(.08,.08); }
        if (/^Rim/.test(material.name)) rims.push(copy);
        if (/^Interior [123]/.test(material.name)) interiors.push(copy);
        return copy;
      }); o.material = Array.isArray(o.material) ? materials : materials[0];
    });
    const size = new THREE.Box3().setFromObject(car).getSize(new THREE.Vector3()); car.scale.multiplyScalar(4.8/Math.max(size.x,size.y,size.z)); car.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(car), centre = box.getCenter(new THREE.Vector3()); car.position.x -= centre.x; car.position.z -= centre.z; car.position.y -= box.min.y;
    scene.add(car); setPaint(host.dataset.paint || '#182b46'); interiors.forEach(m => m.color.set('#c6bca8'));
    status.textContent = 'Preparing the studio materials…';
    await renderer.compileAsync(scene,camera);
    if (disposed) return null;
    if (!host.isConnected) { cancel(); return null; }
    ready = true;
    renderer.shadowMap.needsUpdate = true;
    renderer.render(scene,camera); host.dataset.ready = 'true';
    status.textContent = options.scrollDriven ? '' : 'DRAG TO EXPLORE · REAL-TIME 3D'; request();
  } catch (error) { if (!disposed) { status.textContent = 'The interactive model could not load. Continue exploring the full site.'; cancel(); console.warn('Veloce model unavailable',error.message); } return null; }
  finally { listeners.delete(loading); }

  const positions = {front:[.1,1.35,8.6],rear:[.1,1.6,-8.6],side:[8.3,1.7,.1],threequarter:[5.7,2,6.4],cabin:[2.8,2.8,2.5]};
  const api = {
    paint:setPaint,
    wheels(value) { rims.forEach(m => { m.color.set(value === 'Satin alloy' ? '#c6d2df' : '#26364a'); m.metalness = .92; m.roughness = .24; }); request(); },
    interior(value) { interiors.forEach(m => m.color.set(value === 'Ivory' ? '#c6bca8' : '#263e39')); request(); },
    view(name) { targetCamera = new THREE.Vector3(...(positions[name] || positions.threequarter)); damping = 40; request(); },
    progress(p) { const angle = .65+p*Math.PI*1.65+manualOrbit; const fit = options.fitToViewport ? Math.max(1,Math.min(2.2,.75/camera.aspect)) : 1; const distance = (8 + Math.sin(p*Math.PI)*.8)*fit; const next = new THREE.Vector3(Math.sin(angle)*distance,(1.7+Math.sin(p*Math.PI)*2.2)*Math.sqrt(fit),Math.cos(angle)*distance);
      if (options.scrollDriven) { targetCamera = null; damping = 0; camera.position.copy(next); controls.target.set(0,.65,0); camera.lookAt(controls.target); }
      else { targetCamera = next; damping = 30; }
      request(); }
  };
  controls.addEventListener('start',() => { targetCamera = null; damping = 90; request(); });
  controls.addEventListener('change',() => { damping = Math.max(damping,16); request(); });
  controls.addEventListener('end',() => { damping = 45; request(); });
  const rotate = step => { manualOrbit += step; const s = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target)); s.theta += step; targetCamera = new THREE.Vector3().setFromSpherical(s).add(controls.target); damping = 40; request(); };
  host.querySelector('[data-rotate-left]')?.addEventListener('click',() => rotate(-.45),{signal:events.signal}); host.querySelector('[data-rotate-right]')?.addEventListener('click',() => rotate(.45),{signal:events.signal});
  function render(time) {
    frame = 0; if (!ready || !visible || document.hidden || disposed) return;
    // The configurator sleeps at rest. Only the visible promotional turntable
    // needs an ambient cadence, capped at 30fps (24fps on a narrow device).
    const ambient = host.dataset.car === 'hero' && !reduced.matches && car && !targetCamera && damping <= 0;
    if (ambient && time-last < (mobile ? 41 : 32)) { request(); return; }
    last = time;
    if (targetCamera) { camera.position.lerp(targetCamera,reduced.matches ? 1 : .11); if (camera.position.distanceTo(targetCamera) < .015) targetCamera = null; }
    if (ambient) { car.rotation.y = Math.sin(time*.000065)*.07; renderer.shadowMap.needsUpdate = !mobile && Math.abs(car.rotation.y) < .001; }
    const changed = controls.update(); damping--;
    renderer.render(scene,camera);
    if (targetCamera || changed || damping > 0 || ambient) request();
  }
  api.dispose = () => leave({persisted:false});
  return api;
}
