import {mountSpatialStudy,watchSpatialRoutes} from './spatial-atelier.js?v=8cc99919ddb6576f';

const innerStories={
  flights:{type:'aircraft',tag:'THE DEPARTURE STUDY',title:'A new way<br>to take off.',link:'#/results',action:'Compare sample departures',chapters:[{label:'The airframe',title:'A little anticipation.',copy:'A sculptural aircraft study, built in three dimensions. Move your pointer to look around, or follow the three perspectives.'},{label:'The details',title:'A closer point of view.',copy:'The wing, engine and cabin separate into an airframe study. Your fare and date controls stay exactly where you left them.'},{label:'The journey',title:'Where the day could take you.',copy:'Bring the pieces together and compare the illustrative flights. No live flight availability or reservation is offered.'}]},
  results:{type:'aircraft',tag:'YOUR DEPARTURE / A SPATIAL STUDY',title:'More than<br>a way there.',link:'#/itinerary',action:'Open your journey planner'},
  fare:{type:'aircraft',tag:'THE LITTLE DETAILS / IN THREE DIMENSIONS',title:'A departure,<br>considered.',link:'#/itinerary',action:'Explore your sample journey'},
  explore:{type:'globe',tag:'THE WORLD / AN OPEN INVITATION',title:'Follow a<br>new direction.',link:'#/itinerary',action:'Plan your own route'},
  destination:{type:'globe',tag:'YOUR DESTINATION / A DIFFERENT PERSPECTIVE',title:'Get your<br>bearings.',link:'#/itinerary',action:'Make room for your own route'},
  itinerary:{type:'folios',tag:'YOUR JOURNEY / IN THE MAKING',title:'The pieces<br>of possibility.',link:'#/account',action:'Your traveller space'},
  stays:{type:'luggage',tag:'A SOFTER LANDING / AN ORIGINAL OBJECT STUDY',title:'Somewhere<br>to unpack.',link:'#/itinerary',action:'Bring a stay into your journey'},
  account:{type:'passport',tag:'MY ATLAS / A COLLECTION OF POSSIBILITIES',title:'Keep a little<br>elsewhere.',link:'#/itinerary',action:'Shape another sample journey'},
  journal:{type:'notebook',tag:'THE ATLAS EDIT / A TRAVELLER’S DESK',title:'A different<br>perspective.',link:'#/explore',action:'Find your next chapter'},
  story:{type:'notebook',tag:'FIELD NOTES / A POINT OF VIEW',title:'Leave a little<br>space for wonder.',link:'#/journal',action:'More from the Atlas edit'}
};
const contextChapters=(type)=>type==='aircraft'?innerStories.flights.chapters:type==='globe'?[
  {label:'The atlas',title:'A place in the world.',copy:'A physical atlas opens into a globe. Geography becomes a starting point for the places and experiences below.'},
  {label:'Your direction',title:'A route worth following.',copy:'An illustrative route rises above the surface. Turn your viewpoint with your pointer and follow a different angle.'},
  {label:'The possibilities',title:'Your own kind of away.',copy:'Explore the destination details, then bring the parts you like into your sample journey.'}
]:type==='luggage'?[
  {label:'Arrive',title:'A softer kind of landing.',copy:'A travel case, a room key and a few days of possibility. An original object study for the places you could call home for a while.'},
  {label:'Settle in',title:'Find your own rhythm.',copy:'The case opens into a little collection of travel objects. Take a closer look, then choose an illustrative stay style below.'},
  {label:'Go again',title:'More room for the journey.',copy:'Your stay style becomes one part of your sample itinerary. No rooms are reserved or payments taken.'}
]:[
  {label:'A first chapter',title:'A few things worth keeping.',copy:'A folded map, a travel folio and an open invitation. An original three-dimensional study of a journey in the making.'},
  {label:'The details',title:'Every piece has a place.',copy:'The folios separate into a small traveller’s desk. Explore with your pointer, or change the perspective using these chapter controls.'},
  {label:'Your next page',title:'The next chapter is yours.',copy:'Keep the useful details, leave room for discovery, and return to your sample journey whenever curiosity calls.'}
];
const poster=`<div class="atl-spatial-poster" aria-hidden="true"><div class="atl-spatial-paper-map"><svg viewBox="0 0 500 270"><path d="M27 81 71 53 112 70 144 101 115 127 130 179 108 219 84 195 75 141 46 125ZM208 57 253 31 282 63 341 46 399 67 442 105 418 145 372 138 342 183 303 167 279 202 248 162 240 119 208 108ZM368 209 418 197 456 223 430 247 384 242Z"/><path class="atl-poster-route" d="M98 98Q240-13 382 103T273 207"/><circle cx="98" cy="98" r="5"/><circle cx="382" cy="103" r="5"/></svg><span>A WORLD WORTH GOING FOR.</span></div><div class="atl-spatial-paper-plane">✈</div><div class="atl-spatial-paper-pass"><span>AERO ATLAS / YOUR NEXT CHAPTER</span><b>BOM ↗ DPS</b><small>FIND A PLACE. FOLLOW A FEELING.</small></div></div>`;

function mount(root,route){
  const home=!!root.querySelector('.atlas-launch'),slug=route.split('/').filter(Boolean)[0]||'home';
  if(home)return; // The landing story already connects these views.
  const story=innerStories[slug];
  if(!story)return;
  const chapters=story.chapters||contextChapters(story.type),section=document.createElement('section');
  section.className='atl-spatial-study'+(home?' is-odyssey':' is-contextual');section.dataset.spatialStudy='atlas';
  section.setAttribute('aria-labelledby','atlas-spatial-title');
  section.innerHTML=`<div class="atl-spatial-stage" data-spatial-stage><header class="atl-spatial-header"><span>${story.tag}</span><h2 id="atlas-spatial-title">${story.title}</h2><p>THE MAP. THE DEPARTURE.<br>THE SPACE IN BETWEEN.</p></header><div class="atl-spatial-layout"><div class="atl-spatial-copy"><span data-spatial-counter>01 / ${String(chapters.length).padStart(2,'0')}</span><h3 data-spatial-title>${chapters[0].title}</h3><p data-spatial-copy>${chapters[0].copy}</p><a href="${story.link}">${story.action}<span aria-hidden="true">↗</span></a><small>ORIGINAL SPATIAL STUDY / FICTIONAL TRAVEL</small></div><div class="atl-spatial-viewport" data-spatial-host aria-label="An original three-dimensional Aero Atlas travel study">${poster}<div class="atl-spatial-coordinate" aria-hidden="true"><span data-atl-spatial-route>BOM → DPS</span><span>FOLLOW YOUR CURIOSITY.</span></div></div></div><nav class="atl-spatial-chapters" aria-label="Explore the travel study">${chapters.map((chapter,index)=>`<button data-spatial-chapter="${index}" aria-pressed="${index===0}"><span>${String(index+1).padStart(2,'0')}</span>${chapter.label}<i aria-hidden="true">↗</i></button>`).join('')}</nav><div class="atl-spatial-progress" aria-hidden="true"><i></i></div></div>`;
  let anchor=home?root.querySelector('.atlas-intro'):slug==='destination'?root.querySelector('.destination-orientation'):root.querySelector('.page-heading,.modern-flight-search,.journal-cover,.account-welcome');
  if(!anchor)anchor=root.firstElementChild;
  anchor.after(section);
  const state={type:story.type,destination:route.split('/')[2]||'bali',from:'BOM',to:'DPS'};
  const form=root.querySelector('#flight-search'),planner=root.querySelector('#journey-form');
  const controller=new AbortController();
  function update(){
    state.from=form?.elements.from?.value||state.from;state.to=form?.elements.to?.value||state.to;
    state.destination=planner?.elements.destination?.value||state.destination;
    const label=section.querySelector('[data-atl-spatial-route]');if(label)label.textContent=state.from+' → '+state.to;
    section.dispatchEvent(new Event('spatial-study:update'));
  }
  form?.addEventListener('change',update,{signal:controller.signal});planner?.addEventListener('change',update,{signal:controller.signal});update();
  const stop=mountSpatialStudy(section,{chapters,pinned:home,loadScene:async()=>{
    const module=await import('./atlas-spatial-scene.js?v=8cc99919ddb6576f');return host=>module.createAtlasSpatial(host,state);
  }});
  return()=>{controller.abort();stop();section.remove();};
}

watchSpatialRoutes({id:5,mount});
