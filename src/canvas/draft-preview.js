// Use only HTML that has already passed DOMPurify. No scripts or sandbox permissions are added.
export function prepareDraftPreview(html){
 if(!html)return {html:'',missing:[]};
 const doc=new DOMParser().parseFromString(html,'text/html');
 const missing=[];
 const targets=[...doc.querySelectorAll('[id],a[name]')];
 const decode=value=>{try{return decodeURIComponent(value);}catch{return value;}};
 const normal=value=>decode(String(value||'')).trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'');
 const find=value=>{
  const raw=decode(value);
  return doc.getElementById(raw)||targets.find(el=>el.getAttribute('name')===raw)||
   targets.find(el=>normal(el.id||el.getAttribute('name'))===normal(raw));
 };
 const home=()=>{const el=doc.documentElement;if(!el.id){let id='canvas-preview-home';while(doc.getElementById(id))id+='-';el.id=id;}return el;};
 for(const link of doc.querySelectorAll('a[href],area[href]')){
  const href=link.getAttribute('href').trim();let target=null,local=false,fragment='';
  if(href.startsWith('#')||href.startsWith('about:srcdoc#')){
   local=true;fragment=href.slice(href.indexOf('#')+1);
   target=fragment?find(fragment):home();
  }else if(!href||/^(?:\.\/)?(?:index\.html?|home\.html?)?(?:#.*)?$/i.test(href)||['/','./','index','/index','home','/home'].includes(href)){
   local=true;fragment=href.includes('#')?href.slice(href.indexOf('#')+1):'';
   target=fragment?find(fragment):home();
  }else if(!/^[a-z][a-z0-9+.-]*:/i.test(href)&&!href.startsWith('//')){
   local=true;
   // Recover page-style menu links only when a corresponding section exists.
   const path=href.split(/[?#]/)[0].replace(/\/$/,'').split('/').pop().replace(/\.html?$/i,'');
   fragment=href.includes('#')?href.slice(href.indexOf('#')+1):'';
   target=find(fragment||path);
  }
  if(!local)continue;
  if(target){
   if(!target.id)target.id=target.getAttribute('name');
   // srcdoc inherits Canvas's base URL. An explicit URL keeps fragments inside this document.
   link.setAttribute('href','about:srcdoc#'+encodeURIComponent(target.id));
   link.setAttribute('target','_self');
  }else{
   missing.push((link.textContent?.trim()||href).slice(0,80));
   link.removeAttribute('href');link.removeAttribute('target');
   link.setAttribute('role','link');link.setAttribute('aria-disabled','true');
   link.setAttribute('title','This destination is not included in the saved draft.');
  }
 }
 return {html:'<!doctype html>\n'+doc.documentElement.outerHTML,missing:[...new Set(missing)].slice(0,8)};
}
