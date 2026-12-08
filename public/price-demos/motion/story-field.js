/* Original depth studies. No external images, hidden animation loop or scroll hijacking.
 * The host samples native scroll, then draws one perspective frame. Pointer and
 * touch offset the camera, never the page or an interactive hit target. */
const TAU=Math.PI*2;
const mix=(a,b,t)=>a+(b-a)*t;
const clamp=n=>Math.max(0,Math.min(1,n));
const smooth=(a,b,t)=>{const p=clamp((t-a)/(b-a));return p*p*(3-2*p);};
const seed=n=>{const f=Math.sin(n*173.45+2.7)*15973.338;return f-Math.floor(f);};
const themes={
  canvas:{ink:[255,126,72],light:[255,231,207],kind:'weave'},
  corp:{ink:[100,144,255],light:[209,231,255],kind:'routes'},
  forge:{ink:[236,113,49],light:[255,213,157],kind:'circuit'},
  wave:{ink:[151,238,86],light:[238,255,191],kind:'grooves'},
  atlas:{ink:[62,154,255],light:[201,238,255],kind:'flight'},
  auralis:{ink:[118,157,78],light:[220,230,173],kind:'corridor'},
  veloce:{ink:[68,161,248],light:[208,244,255],kind:'scan'},
  ora:{ink:[209,146,80],light:[255,234,205],kind:'iris'},
  aether:{ink:[92,178,169],light:[202,238,222],kind:'tides'},
};
const rgba=([r,g,b],a)=>`rgba(${r},${g},${b},${clamp(a).toFixed(3)})`;

export function createStoryField(canvas,id) {
  const theme=themes[id];
  const ctx=canvas?.getContext('2d',{alpha:true});
  if(!ctx||!theme)return null;
  let width=0,height=0,compact=false,dpr=1;
  const {ink,light,kind}=theme;
  function resize() {
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return false;
    const next=Math.min(devicePixelRatio||1,w<680?1.3:1.5,Math.sqrt(1500000/(w*h)));
    if(w!==width||h!==height||dpr!==next){
      width=w;height=h;dpr=next;compact=w<680;
      canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
      ctx.setTransform(dpr,0,0,dpr,0,0);
    }
    return true;
  }
  function render(scroll,frame,x,y,touch=0) {
    if(!resize())return;
    const p=clamp(scroll),f=clamp(frame),middle=Math.sin(p*Math.PI);
    ctx.clearRect(0,0,width,height);
    ctx.globalCompositeOperation='source-over';
    const sx=width*(compact?.51:kind==='weave'?.57:.64),sy=height*(compact?.43:.51);
    const size=Math.min(width*.43,height*.56), lens=Math.min(width,height)*.39;
    const haze=ctx.createRadialGradient(sx+x*22,sy+y*13,0,sx,sy,Math.max(size*1.64,90));
    const warmth=(kind==='weave'||kind==='routes'||kind==='circuit'||kind==='grooves')?.20:.105;
    haze.addColorStop(0,rgba(ink,warmth*(1-middle*.5)+touch*.06));haze.addColorStop(.56,rgba(ink,warmth*.20));haze.addColorStop(1,rgba(ink,0));
    ctx.fillStyle=haze;ctx.fillRect(0,0,width,height);
    const orbit=p*.46+x*.16-.13, tilt=y*.12+.08*Math.sin(p*TAU), co=Math.cos(orbit), si=Math.sin(orbit), ct=Math.cos(tilt), st=Math.sin(tilt);
    const project=(a,b,c)=>{
      const z=c*co-a*si, xx=a*co+c*si, yy=b*ct-z*st, zz=b*st+z*ct, d=1/(1+Math.max(-.63,zz)*.48);
      return [sx+(xx*d+x*.048)*size,sy+(yy*d+y*.05)*size,d];
    };
    const path=(count,fn,color,opacity,weight)=>{
      if(opacity<=.008)return;
      ctx.beginPath();
      for(let i=0;i<=count;i++){
        const [px,py]=project(...fn(i/count)); if(i===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);
      }
      ctx.lineWidth=weight;ctx.strokeStyle=rgba(color,opacity);ctx.stroke();
    };
    const spark=(point,r,alpha)=>{
      const [a,b,d]=project(...point);ctx.beginPath();ctx.arc(a,b,Math.min(4,r*d),0,TAU);ctx.fillStyle=rgba(light,alpha);ctx.fill();
    };
    ctx.globalCompositeOperation='screen';
    const resolution=compact?36:64;
    if(kind==='weave'){
      // A loose, lit sheet of strands resolves into a rectilinear web layout.
      const fold=1-smooth(.08,.62,p),angle=mix(-.34,.14,smooth(0,.78,p));
      const warp=(t,k)=>{
        const u=t*4.95-2.5,v=(k-.5)*2.45;
        return [u,mix(v*.66,Math.sin(u*1.31+v*.96)*.63+v*.27,fold)+angle*u+.15*Math.sin(t*TAU*1.2+p*4)*middle,
          v*.43+Math.cos(u*1.12+v*1.64+p*4)*.64*fold];
      };
      const strandCount=compact?43:76;
      const lightSweep=clamp(p*1.35+x*.21+.13);
      for(let i=0;i<strandCount;i++){
        const k=i/(strandCount-1),glint=Math.exp(-Math.pow((k-lightSweep)*5.6,2));
        const a=.12+glint*.46;
        path(resolution,t=>warp(t,k),i%5===0?light:ink,a*(1-middle*.22),i%9===0?1.35:.7);
        if(i%9===0)spark(warp((seed(i)+f*.78)%1,k),1.45,.42+touch*.3);
      }
      for(let j=0;j<12;j++)path(28,t=>warp((j+.5)/12,t),light,(1-fold)*.23,.73);
      const spacing=compact?25:29;
      const aimX=(x+1)*width/2,aimY=(y+1)*height/2;
      for(let j=spacing;j<height;j+=spacing)for(let i=spacing;i<width;i+=spacing){
        const dx=i-aimX,dy=j-aimY,d=Math.hypot(dx,dy);
        const force=Math.max(0,1-d/155)**2*(Math.min(1,Math.hypot(x,y)*1.8)+touch);
        const alpha=(.19+force*.71)*(1-middle*.57);
        ctx.fillStyle=force>.1?rgba(light,alpha):rgba(ink,alpha);
        ctx.beginPath();ctx.arc(i+dx*force*.18,j+dy*force*.18,.67+force*1.75,0,TAU);ctx.fill();
      }
    } else if(kind==='routes'||kind==='flight'){
      // Connected routes, not a free-floating planet: each filament starts at
      // the origin, branches and recombines at the service/itinerary handoff.
      const count=kind==='routes'?27:18;
      const route=(t,k)=>{
        const u=t*4.8-2.4, fan=Math.pow(Math.sin(t*Math.PI),1.24),arc=(k-.5)*2.6;
        const flow=smooth(.1,.64,p);
        return [u, .32+Math.sin(t*Math.PI+flow*.7)*(.2+arc*.53)-.52*fan + Math.sin(t*TAU*2+k*5)*.085*(1-flow),
          fan*(Math.cos(k*TAU+u)*.36+arc*.41)];
      };
      for(let i=0;i<count;i++){
        const k=i/(count-1), highlighted=i%Math.max(3,Math.floor(count/3))===0;
        path(resolution,t=>route(t,k),highlighted?light:ink,highlighted?.53:.18,highlighted?1.45:.74);
        if(highlighted)spark(route(.16+.64*((f*1.24+k*.41)%1),k),2.3,.87);
      }
      if(kind==='routes')for(let j=0;j<62;j++){
        const t=seed(j),k=seed(j+94),node=route(t,k);
        node[1]+=(seed(j+21)-.5)*.8;node[2]+=(seed(j+11)-.5)*1.7;
        spark(node,.7+seed(j+4)*1.1,.11+seed(j+44)*.27);
      }
    } else if(kind==='circuit'||kind==='scan'){
      // A drawing plane: the specular trace crosses successive layers as the
      // brief becomes a pipeline, or follows the bodywork scan on Veloce.
      const scan=mix(-2.2,2.0,f), rows=compact?18:31;
      for(let i=0;i<rows;i++){
        const k=i/(rows-1),z=(k-.5)*3.35;
        const track=t=>{
          const u=t*4.55-2.27, m=Math.max(0,1-Math.abs(u-scan)*.86);
          const rise=kind==='circuit'?Math.round(k*4)*.19*smooth(.13,.77,p):.13*middle;
          return [u,.59+z*.15-m*(.17+rise)+Math.sin(t*TAU*3+k)*.048,z];
        };
        path(resolution,track,i%5===0?light:ink,.14+(i%5===0?.37:.04),i%5===0?1.1:.76);
        if(i%3===0)spark(track(clamp((scan+2.27)/4.55)),1.8,.51);
      }
      for(let i=0;i<13;i++)path(18,t=>[(i/12-.5)*4.3,.58+(t-.5)*.49,(t-.5)*3.2],ink,.13,.75);
      if(kind==='circuit')for(let i=0;i<40;i++){
        const u=seed(i+10)*4.7-2.2,dy=seed(i+20)*1.7;
        path(2,t=>[u,dy-.9-t*.13-f*.48,(seed(i+80)-.5)*3],light,.1+seed(i+9)*.22,.72);
      }
    } else if(kind==='grooves'||kind==='iris'){
      // A pressure ripple resolves into vinyl grooves, or grazing light around
      // the radial machining of the watch. The pointer bends the light, not a UI widget.
      const total=compact?29:51;
      for(let i=0;i<total;i++){
        const k=i/(total-1),r=.31+k*2.1;
        const a0=p*1.55+k*.89;
        const ring=t=>{
          const a=t*TAU+a0, ripple=Math.sin(a*3.0-k*18-p*10)*.15*(1-smooth(.05,.76,p))+.11*touch;
          const rr=r+ripple;
          return [Math.cos(a)*rr*1.12,Math.sin(a)*rr*(kind==='grooves'?.52:.63)+Math.cos(a+k*6)*.15,Math.sin(a)*rr*.65];
        };
        const lit=Math.pow(.5+.5*Math.cos(k*17-p*8-x*2),8);
        path(resolution,ring,i%7===0?light:ink,.075+lit*.48,i%8===0?1.5:.7);
        if(i%8===0)path(15,t=>ring(.1+k*.18+t*.15),light,.38+touch*.18,1.34);
      }
    } else if(kind==='corridor'||kind==='tides'){
      const depth=kind==='corridor';
      for(let i=0;i<(compact?17:28);i++){
        const k=i/(compact?16:27);
        const contour=t=>{
          if(depth){const a=t*TAU,r=.45+k*2.05;return [Math.cos(a)*r*1.33,Math.sin(a)*r*.74+.14*Math.sin(a*3+p*8),mix(2.3,-.46,k)+p*.23];}
          const u=t*4.9-2.5;return [u,.53+Math.sin(u*1.8+k*11-f*6)*(.09+.12*k)+k*.47,mix(1.8,-.6,k)];
        };
        path(resolution,contour,i%6===0?light:ink,(depth?.13:.18)+.11*Math.sin(k*17-p*6),.8);
      }
    }
    // The lens also receives brief pointerdown feedback on phones; no drag,
    // preventDefault, or synthetic scroll behavior is needed.
    if(touch>.025){const xx=width*(x+1)/2,yy=height*(y+1)/2;const g=ctx.createRadialGradient(xx,yy,0,xx,yy,lens*.69);g.addColorStop(0,rgba(light,.10*touch));g.addColorStop(1,rgba(light,0));ctx.fillStyle=g;ctx.fillRect(0,0,width,height);}
    ctx.globalCompositeOperation='source-over';
  }
  return {render,clear(){ctx.clearRect(0,0,width,height);}};
}
