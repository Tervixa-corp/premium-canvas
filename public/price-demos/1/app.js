(() => {
  const menu = document.querySelector('.menu-toggle');
  const nav = document.querySelector('#nav');
  menu.addEventListener('click', () => {
    const open = menu.getAttribute('aria-expanded') !== 'true';
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    nav.classList.toggle('open', open);
  });
  nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
    nav.classList.remove('open'); menu.setAttribute('aria-expanded', 'false');
    menu.setAttribute('aria-label', 'Open navigation');
  }));
  const bill = document.querySelector('#bill');
  const rupees = value => new Intl.NumberFormat('en-IN', {style:'currency',currency:'INR',maximumFractionDigits:0}).format(value);
  const update = () => {
    const value = Number(bill.value);
    document.querySelector('#bill-value').textContent = rupees(value);
    document.querySelector('#savings').textContent = rupees(Math.round(value * .8 * 12));
    document.querySelector('#capacity').textContent = `${Math.max(2, Math.ceil(value / 8 / 120))} kW`;
    bill.setAttribute('aria-valuetext', `${rupees(value)} per month`);
  };
  if(bill){bill.addEventListener('input', update); update();}
  const dialog = document.querySelector('#enquiry-dialog');
  const form = document.querySelector('#enquiry-form');
  const result = document.querySelector('#form-result');
  document.querySelectorAll('[data-enquire]').forEach(button => button.addEventListener('click', () => { result.textContent=''; dialog.showModal(); }));
  document.querySelector('.close-dialog').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if(event.target === dialog) { const box = dialog.getBoundingClientRect(); if(event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close(); } });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const data = new FormData(form);
    result.textContent = `Thanks, ${String(data.get('name')).trim() || 'sunshine'}! That is how a solar enquiry would work. This demo has not sent or saved your details.`;
    form.reset();
  });
})();
