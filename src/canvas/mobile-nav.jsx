import React,{useEffect,useRef,useState} from 'react';

export function MobileNavigation({id,label,children,className=''}){
 const [open,setOpen]=useState(false),toggle=useRef(null);
 useEffect(()=>{
  const close=()=>setOpen(false),escape=e=>{if(e.key==='Escape'&&open){setOpen(false);toggle.current?.focus();}};
  const wide=matchMedia('(min-width: 901px)');
  window.addEventListener('hashchange',close);window.addEventListener('keydown',escape);wide.addEventListener('change',close);
  return()=>{window.removeEventListener('hashchange',close);window.removeEventListener('keydown',escape);wide.removeEventListener('change',close);};
 },[open]);
 return <div className={'mobile-navigation '+className} data-open={open}>
  <button ref={toggle} type="button" className="mobile-menu-toggle" aria-expanded={open} aria-controls={id} onClick={()=>setOpen(!open)}>{open?'Close menu':'Menu'}<span aria-hidden="true">{open?'×':'☰'}</span></button>
  <nav id={id} aria-label={label} onClick={e=>{if(e.target.closest('a'))setOpen(false);}}>{children}</nav>
 </div>;
}
