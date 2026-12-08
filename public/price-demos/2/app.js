(() => {
  const toggle = document.querySelector('.nav-toggle');
  const nav = document.querySelector('#nav');
  const closeMenu = () => { nav.classList.remove('open'); toggle.setAttribute('aria-expanded','false'); toggle.setAttribute('aria-label','Open navigation'); };
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    nav.classList.toggle('open',open); toggle.setAttribute('aria-expanded',String(open)); toggle.setAttribute('aria-label',open?'Close navigation':'Open navigation');
  });
  nav.querySelectorAll('a').forEach(link => link.addEventListener('click',closeMenu));
  const filters = [...document.querySelectorAll('[data-filter]')];
  const cards = [...document.querySelectorAll('.menu-card')];
  filters.forEach(button => button.addEventListener('click', () => {
    const selected = button.dataset.filter;
    filters.forEach(filter => { const active=filter===button; filter.classList.toggle('active',active); filter.setAttribute('aria-pressed',String(active)); });
    let count=0;
    cards.forEach(card => { const shown=selected==='all'||card.dataset.category===selected; card.hidden=!shown; if(shown)count++; });
    document.querySelector('#filter-status').textContent = selected==='all' ? 'Showing all 6 favourites.' : `Showing ${count} ${selected==='coffee'?'coffee favourites':selected==='kitchen'?'kitchen favourites':'something a little different'}.`;
  }));
  const itemDialog=document.querySelector('#menu-dialog');
  const visitDialog=document.querySelector('#visit-dialog');
  let storedFavourites=[];
  try{const saved=JSON.parse(sessionStorage.getItem('canvas-morrow-demo-favourites')||'[]');if(Array.isArray(saved))storedFavourites=saved.filter(name=>typeof name==='string').slice(0,6);}catch{}
  const favourites=new Set(storedFavourites);
  const keepFavourites=()=>{try{sessionStorage.setItem('canvas-morrow-demo-favourites',JSON.stringify([...favourites]));}catch{}};
  let currentItem='';
  const saveButton=document.querySelector('#save-item');
  document.querySelectorAll('[data-item]').forEach(button=>button.addEventListener('click',()=>{
    currentItem=button.dataset.item;
    document.querySelector('#item-name').textContent=currentItem;
    document.querySelector('#item-description').textContent=button.dataset.description;
    document.querySelector('#item-price').textContent=`₹${button.dataset.price}`;
    document.querySelector('#saved-result').textContent=favourites.has(currentItem)?'Already on your café moment list.':'';
    saveButton.disabled=false;
    itemDialog.showModal();
  }));
  saveButton.addEventListener('click',()=>{
    favourites.add(currentItem);
    keepFavourites();
    document.querySelector('#saved-result').textContent=`${currentItem} is on your list. Explore “Plan a café moment” below to see it. Nothing has been ordered.`;
  });
  document.querySelectorAll('[data-detail-name]').forEach(button=>button.addEventListener('click',()=>{
    favourites.add(button.dataset.detailName);keepFavourites();
    const result=document.querySelector('#detail-result');
    if(result)result.textContent=`${button.dataset.detailName} is on your café moment list for this browser session. Nothing has been ordered.`;
  }));
  document.querySelectorAll('.close-dialog').forEach(button=>button.addEventListener('click',()=>button.closest('dialog').close()));
  [itemDialog,visitDialog].forEach(dialog=>dialog.addEventListener('click',event=>{
    if(event.target!==dialog)return;
    const rect=dialog.getBoundingClientRect();
    if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)dialog.close();
  }));
  const dayInput=document.querySelector('[name="day"]');
  const today=new Date();const localDay=`${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`;
  dayInput.min=localDay;dayInput.value=localDay;
  document.querySelectorAll('[data-visit]').forEach(button=>button.addEventListener('click',()=>{
    document.querySelector('#visit-favourites').textContent=favourites.size?`Your favourites: ${[...favourites].join(', ')}.`:'Your next favourite is waiting on the menu.';
    document.querySelector('#visit-result').textContent='';visitDialog.showModal();
  }));
  document.querySelector('#visit-form').addEventListener('submit',event=>{
    event.preventDefault();
    const form=event.currentTarget;
    const data=new FormData(form);
    const date=new Date(`${data.get('day')}T12:00:00`);
    const formatted=new Intl.DateTimeFormat('en-IN',{weekday:'long',day:'numeric',month:'long'}).format(date);
    document.querySelector('#visit-result').textContent=`Your sample plan: ${String(data.get('occasion')).toLowerCase()} on ${formatted}. This is a website demo; no reservation or order has been made.`;
  });
})();
