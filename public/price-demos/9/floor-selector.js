import {residences,collections,readState,money} from './inventory.js?v=8cc99919ddb6576f';

let selector;
// The usable masterplan controls do not depend on the WebGL module loading.
export function mountFloorSelector(){
  if(selector)return selector;
  const range=document.querySelector('#floor-range'),units=document.querySelector('#floor-units');
  if(!range||!units)return null;
  const buttons=[...document.querySelectorAll('[data-tower]')];
  const label=document.querySelector('#floor-label'),indicator=document.querySelector('#floor-indicator');
  const listeners=new Set();
  let tower='Tide',floor=12;
  function set(nextTower,nextFloor){
    if(!['Tide','Grove'].includes(nextTower))return;
    tower=nextTower;
    const max=tower==='Tide'?24:14;
    floor=Math.max(Number(range.min)||2,Math.min(max,Math.round(Number(nextFloor)||12)));
    range.max=String(max);range.value=String(floor);
    label.textContent=`Level ${floor}`;
    indicator.textContent=`${String(floor).padStart(2,'0')} / ${max}`;
    buttons.forEach(button=>{
      const active=button.dataset.tower===tower;
      button.classList.toggle('selected',active);button.setAttribute('aria-pressed',String(active));
    });
    const saved=readState().saved;
    units.innerHTML=residences.filter(unit=>unit.tower===tower&&unit.floor===floor).map(unit=>{
      const liked=saved.includes(unit.id);
      return `<article class="floor-unit"><div><h3>${unit.id}</h3><span>${collections[unit.type].name.toUpperCase()} / ${unit.beds} BEDROOMS</span></div><p>${unit.area.toLocaleString('en-IN')} sq ft interior · ${unit.terrace} sq ft terrace<br>${unit.aspect} · ${money(unit.price)} fictional value</p><div class="unit-bottom"><a href="./${unit.route}">Explore plan & details ↗</a><button class="heart-button${liked?' saved':''}" data-save-unit="${unit.id}" aria-pressed="${liked}" aria-label="${liked?'Remove':'Save'} residence ${unit.id}">${liked?'♥':'♡'}</button></div></article>`;
    }).join('');
    listeners.forEach(listener=>listener({tower,floor}));
  }
  buttons.forEach(button=>button.addEventListener('click',()=>set(button.dataset.tower,floor)));
  range.addEventListener('input',()=>set(tower,range.value));
  selector={set,current:()=>({tower,floor}),onChange(listener){listeners.add(listener);return()=>listeners.delete(listener);}};
  set(tower,floor);
  return selector;
}
