import {mountSpatialStudy,watchSpatialRoutes} from './spatial-atelier.js?v=8cc99919ddb6576f';

const chapters=[
  {label:'The landscape',title:'Begin with the place.',copy:'A contour. A clearing. A line of trees. The landscape comes first; the architecture finds its place within it.'},
  {label:'A sheltered world',title:'Leave a little room for outside.',copy:'Timber screens turn and the roof opens into a study of shade and shelter. A room, a terrace and the landscape become one composition.'},
  {label:'Follow the light',title:'The day has its own rhythm.',copy:'Sunlight crosses the pavilion, touching the water and drawing a different pattern through the screens. A small invitation to notice.'},
  {label:'A slower evening',title:'Let the world grow quiet.',copy:'The light warms. The rooms gather a little glow. The same place, seen differently, leaves room for a quieter end to the day.'}
];
const stories={
  stays:{type:'pavilion',tag:'THREE LANDSCAPES / ONE QUIET INTENTION',title:'A place in<br>the making.',link:'#/plan',action:'Imagine your own stay',anchor:'.modern-stays-head'},
  retreat:{type:'pavilion',tag:'YOUR HIDEAWAY / A SPATIAL STUDY',title:'Open to<br>the landscape.',link:'#/plan',action:'Plan your sample stay',anchor:'.property-navigation'},
  room:{type:'room',tag:'WITHIN THE STAY / AN ARCHITECTURAL STUDY',title:'Room for<br>your own rhythm.',link:'#/plan',action:'Imagine your stay',anchor:'.modern-room-intro'},
  rituals:{type:'forest',tag:'WAYS TO RESTORE / IN THE LANDSCAPE',title:'A little more<br>room to breathe.',link:'#/experience/forest',action:'Take the quieter path',anchor:'.modern-experience-header'},
  experience:{type:'forest',tag:'THE QUIETER PATH / A LANDSCAPE STUDY',title:'Follow<br>your nature.',link:'#/rituals',action:'Explore ways to restore',anchor:'.experience-intro'},
  dining:{type:'table',tag:'AT THE TABLE / AN ORIGINAL STILL LIFE',title:'The pleasure<br>of being here.',link:'#/journeys',action:'Leave a little time open',anchor:'.dining-intro'},
  journeys:{type:'daylight',tag:'THREE UNHURRIED DAYS / FOLLOW THE LIGHT',title:'Another way<br>to spend a day.',link:'#/plan',action:'Shape your own sample stay',anchor:'.modern-journey-header'},
  journal:{type:'folio',tag:'FIELD NOTES / THE THINGS THAT STAY',title:'A quieter<br>point of view.',link:'#/stays',action:'Find a place to pause',anchor:'.modern-journal-head,.article-body'},
  philosophy:{type:'landscape',tag:'LANDSCAPE FIRST / A CONVERSATION WITH PLACE',title:'Considered inside.<br>Connected outside.',link:'#/stays',action:'Meet the collection',anchor:'.philosophy-beliefs'},
  plan:{type:'pavilion',tag:'YOUR QUIETER CHAPTER / A LITTLE ANTICIPATION',title:'Picture your<br>own kind of away.',link:'#/stays',action:'Return to the collection',anchor:'.page-heading'},
  login:{type:'sanctuary',tag:'YOUR SANCTUARY / A PLACE TO RETURN TO',title:'Keep a little<br>quiet for yourself.',link:'#/stays',action:'A little more exploring',anchor:'.modern-member-entry'},
  member:{type:'sanctuary',tag:'YOUR SAVED CHAPTERS / A PRIVATE WORLD',title:'Somewhere<br>to come back to.',link:'#/plan',action:'Imagine another stay',anchor:'.account-meta,.modern-member-entry'}
};
const detailChapters=type=>type==='table'?[
  {label:'The setting',title:'A considered place at the table.',copy:'Ceramic, timber and a little daylight. An original three-dimensional still life, composed around the pleasure of an unhurried meal.'},
  {label:'The details',title:'Good things, thoughtfully gathered.',copy:'Bowls, linens and a simple seasonal composition separate into a study of texture and proportion. Change your viewpoint with your pointer.'},
  {label:'The company',title:'Stay for the conversation.',copy:'The evening light settles over the table. Explore the illustrative dining experience and leave a little room in the day.'}
]:type==='forest'||type==='landscape'?[
  {label:'The contours',title:'Let the place lead.',copy:'Layers of landscape rise into a small forest study. A clearing and a quiet path suggest the shape of a slower day.'},
  {label:'The canopy',title:'A different kind of perspective.',copy:'Follow the route through the trees as the viewpoint changes. The sun draws a new pattern across the landscape.'},
  {label:'The pause',title:'Notice where you are.',copy:'There is no programme to complete here. Just a fictional invitation to make a little space for the world outside.'}
]:type==='folio'?[
  {label:'The first page',title:'A little room for a thought.',copy:'A small reading still life: folded pages, a ceramic cup and a botanical study. Original objects, made in three dimensions.'},
  {label:'The details',title:'The things you take home.',copy:'The folio opens and its pages find a little space. Follow the light across the textures and turn the scene with your pointer.'},
  {label:'Another chapter',title:'Let a little quiet stay with you.',copy:'A slower morning. A longer conversation. Return to the journal for a different perspective on the ordinary moments.'}
]:[
  {label:'The setting',title:'A place shaped by its landscape.',copy:'An original architectural model, with a terrace, reflecting water and a line of trees. Explore its three spatial perspectives.'},
  {label:'The shelter',title:'Open a different point of view.',copy:'The roof and screens separate into a study of shelter, light and the space within. The illustrated plan and room controls remain available below.'},
  {label:'The light',title:'The same place, a different feeling.',copy:'Daylight warms into evening. A miniature invitation to imagine how the place might feel at your own pace.'}
];
const poster=`<div class="aur-spatial-poster" aria-hidden="true"><div class="aur-spatial-contour layer-one"></div><div class="aur-spatial-contour layer-two"></div><div class="aur-spatial-contour layer-three"></div><div class="aur-spatial-miniature"><span class="aur-spatial-mini-roof"></span><span class="aur-spatial-mini-room"></span><span class="aur-spatial-mini-deck"></span><span class="aur-spatial-mini-pool"></span></div><span class="aur-spatial-poster-sun"></span><span class="aur-spatial-poster-note">A PLACE, IN ITS OWN TIME.</span></div>`;

function mount(root,route){
  const home=!!root.querySelector('.auralis-arrival'),slug=route.split('/').filter(Boolean)[0]||'home';
  if(home)return; // Keep the landing sequence continuous; retain inner route tools.
  const story=stories[slug];
  if(!story)return;
  const notes=home?chapters:detailChapters(story.type),section=document.createElement('section');
  section.className='aur-spatial-study'+(home?' is-daylight':' is-contextual')+(['plan','login','member'].includes(slug)?' is-application':'');section.dataset.spatialStudy='auralis';section.setAttribute('aria-labelledby','auralis-spatial-title');
  section.innerHTML=`<div class="aur-spatial-stage" data-spatial-stage><div class="aur-spatial-topline"><span>${story.tag}</span><span>A CONCEPTUAL SPATIAL STUDY</span></div><div class="aur-spatial-layout"><div class="aur-spatial-copy"><h2 id="auralis-spatial-title">${story.title}</h2><div class="aur-spatial-note"><span data-spatial-counter>01 / ${String(notes.length).padStart(2,'0')}</span><h3 data-spatial-title>${notes[0].title}</h3><p data-spatial-copy>${notes[0].copy}</p></div><a class="line-link" href="${story.link}">${story.action}<span aria-hidden="true">↗</span></a></div><div class="aur-spatial-viewport" data-spatial-host aria-label="An original three-dimensional Auralis landscape and daylight study">${poster}<div class="aur-spatial-sun-path" aria-hidden="true"><span>06:00</span><i><b></b></i><span>19:00</span></div><span class="aur-spatial-setting" data-aur-spatial-setting>FOREST / A QUIETER POINT OF VIEW</span></div></div><nav class="aur-spatial-chapters" aria-label="Explore the Auralis spatial study">${notes.map((chapter,index)=>`<button data-spatial-chapter="${index}" aria-pressed="${index===0}"><span>${String(index+1).padStart(2,'0')}</span>${chapter.label}<i aria-hidden="true">↗</i></button>`).join('')}</nav><span class="aur-spatial-footnote">ORIGINAL FICTIONAL OBJECTS / ILLUSTRATIVE SPACES, NOT PROPERTY PLANS</span></div>`;
  const anchor=home?root.querySelector('.auralis-room-spotlight'):root.querySelector(story.anchor);
  (anchor||root.firstElementChild).after(section);
  const setting=route.includes('water')?'water':route.includes('highlands')||route.includes('ridge')?'highlands':'canopy';
  const state={type:story.type,setting},planner=root.querySelector('#stay-planner'),controller=new AbortController();
  function update(){
    state.setting=planner?.elements.retreat?.value||state.setting;
    const label=section.querySelector('[data-aur-spatial-setting]');if(label)label.textContent=({canopy:'FOREST',water:'WATER',highlands:'HIGHLANDS'}[state.setting]||'LANDSCAPE')+' / A QUIETER POINT OF VIEW';
    section.dispatchEvent(new Event('spatial-study:update'));
  }
  planner?.addEventListener('change',update,{signal:controller.signal});
  root.addEventListener('click',event=>{const button=event.target.closest('[data-atlas]');if(button){state.setting=button.dataset.atlas;update();}},{signal:controller.signal});update();
  const stop=mountSpatialStudy(section,{chapters:notes,pinned:home,loadScene:async()=>{
    const module=await import('./auralis-spatial-scene.js?v=8cc99919ddb6576f');return host=>module.createAuralisSpatial(host,state);
  }});
  return()=>{controller.abort();stop();section.remove();};
}

watchSpatialRoutes({id:6,mount});
