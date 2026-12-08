import {segment,smooth} from './scroll-director.js?v=8cc99919ddb6576f';

/* The Meadow Rise Footer by Kedhareswer Naidu (21st) is the reference for
   this original Auralis canvas: painted ridges, haze and a foreground that
   meets the navigation. Ridge paths and texture are built only on resize. */
const ridges=[
  [.57,.067,1.15,'#c8d3bf','#aebfab','#e8e9d8'],
  [.65,.048,3.32,'#b0c2a7','#92aa91','#dbe3cb'],
  [.69,.065,.48,'#8daa8b','#789b80','#c8d7b7'],
  [.76,.047,2.38,'#6e9478','#59846a','#adc7a1'],
  [.81,.052,4.93,'#507a64','#3c6955','#8daf88'],
  [.87,.045,1.37,'#345f4b','#254e3f','#75a07b'],
];

function noise(x) {
  const value=Math.sin((x+.35)*32.192)*43758.5453;
  return value-Math.floor(value);
}

export function mountMeadowFooter(section,engine) {
  const canvas=section?.querySelector('canvas');
  const context=canvas?.getContext('2d');
  if(!context)return;
  let width=0,height=0,layers=[],progress=1,near=false;

  function createLayer([base,amplitude,phase,light,dark,grass],index,dpr){
    const painting=document.createElement('canvas');
    painting.width=canvas.width;painting.height=canvas.height;
    const ink=painting.getContext('2d');
    const horizon=x=>height*(base+Math.sin(x*6.5+phase)*amplitude+Math.sin(x*15.7-phase)*amplitude*.24);
    ink.scale(dpr,dpr);
    const colour=ink.createLinearGradient(0,height*(base-.14),0,height);
    colour.addColorStop(0,light);colour.addColorStop(.78,dark);
    ink.beginPath();ink.moveTo(0,horizon(0));
    for(let step=1;step<=96;step++)ink.lineTo(step/96*width,horizon(step/96));
    ink.lineTo(width,height);ink.lineTo(0,height);ink.closePath();ink.fillStyle=colour;ink.fill();
    // Fine blades along each edge bring the foreground into focus. Fixed
    // random seeds keep their position stable while the ridges rise.
    ink.beginPath();
    const count=Math.ceil(width*(index<3?.32:.76));
    for(let i=0;i<count;i++){
      const at=noise(i*1.6+index*133),x=at*width;
      const y=horizon(at)+noise(i*.62+32)*height*.075;
      const blade=(1.1+noise(i*.73+29)*2.3)*(1+index*.72);
      const lean=(noise(i*.81+index)-.25)*blade*.6;
      ink.moveTo(x,y);ink.quadraticCurveTo(x+lean*.21,y-blade*.52,x+lean,y-blade);
    }
    ink.lineWidth=index>3?.9:.6;ink.globalAlpha=index>3?.41:.3;ink.strokeStyle=grass;ink.stroke();
    return painting;
  }

  function paint(){
    if(!width||!height||!near||document.hidden)return;
    context.clearRect(0,0,canvas.width,canvas.height);
    layers.forEach((layer,i)=>{
      const rise=smooth(segment(progress,i*.045,.76+i*.045));
      const shift=(1-rise)*canvas.height*(.032+i*.017);
      context.drawImage(layer,0,shift);
    });
    section.dataset.meadowReady='true';
  }

  const visible=new IntersectionObserver(([entry])=>{near=entry.isIntersecting;if(near)paint();},{rootMargin:'120px'});
  const resize=new ResizeObserver(()=>{
    const w=section.clientWidth,h=section.clientHeight;
    if(!w||!h)return;
    width=w;height=h;
    const dpr=Math.min(1.35,devicePixelRatio||1,1560/w,920/h);
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    layers=ridges.map((ridge,i)=>createLayer(ridge,i,dpr));paint();
  });
  visible.observe(section);resize.observe(section);
  engine.add(section,(p,reduced)=>{progress=reduced?1:p;paint();},{start:.99,end:.4});
  engine.onDispose(()=>{visible.disconnect();resize.disconnect();layers=[];});
}
