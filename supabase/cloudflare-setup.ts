const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
function fail(message:string,status=400):never { throw Object.assign(new Error(message),{status}); }
function checked(result:any) { if(result.error)fail(result.error.message);return result.data; }
function minorUnits(value:any) {
 const text=String(value??'');
 if(!/^\d{1,8}(?:\.\d{1,2})?$/.test(text))fail('The registrar returned an unsupported price. Review this domain in Cloudflare.');
 const [whole,fraction='']=text.split('.');return Number(whole)*100+Number(fraction.padEnd(2,'0'));
}
function registryPrice(info:any,years:number) {
 if(!info?.registrable)fail('The domain is unavailable or cannot be registered through this API. Review it in Cloudflare.');
 if(info.tier==='premium')fail('Premium domains need a separate review in the Cloudflare dashboard.');
 if(info.pricing?.currency!=='USD')fail('Review this registrar currency in Cloudflare before purchasing.');
 const annual=minorUnits(info.pricing.registration_cost),renewal=minorUnits(info.pricing.renewal_cost);
 if(annual<1||!Number.isSafeInteger(annual*years))fail('The registrar price could not be confirmed.');
 return {currency:'USD',registration_cost:info.pricing.registration_cost,renewal_cost:info.pricing.renewal_cost,total_minor:annual*years,renewal_minor:renewal};
}
function customerContact(r:any) {
 const c=r.contact||{},phone=String(c.phone||'').replace(/[\s().-]/g,''),country=String(c.country||'').toUpperCase();
 if(!/^\+[1-9]\d{7,14}$/.test(phone)||!/^[A-Z]{2}$/.test(country))fail('Update the registrant’s phone with its international country code and a two-letter country code before purchasing.');
 for(const key of ['first_name','last_name','email','address','city','state','postal_code'])if(!String(c[key]||'').trim())fail('Complete the customer’s registrant details before purchasing.');
 return {email:c.email,phone,postal_info:{name:(c.first_name+' '+c.last_name).trim(),...(c.organisation?{organization:c.organisation}:{}),address:{street:c.address,city:c.city,state:c.state,postal_code:c.postal_code,country_code:country}}};
}
async function purchaseRpc(ctx:any,operation:string,payload:any) {return checked(await ctx.db.rpc('canvas_domain_purchase',{p_actor:ctx.user.id,p_action:operation,p_data:payload}));}
async function paidRequest(ctx:any) {
 if(!uuid.test(ctx.data.request_id||''))fail('Choose a domain request.');
 const r=checked(await ctx.db.from('canvas_domain_requests').select('*').eq('id',ctx.data.request_id).single());
 if(r.status!=='paid')fail('A verified customer domain payment is required before purchasing.');
 const key=await ctx.secret(ctx.config,'razorpay_key_id');
 if(!key.startsWith('rzp_live_')||!ctx.config.razorpay_secret||ctx.config.merchant_approved!==true)fail('Domain purchases stay paused until the eligible merchant setup and live checkout are ready.');
 return r;
}
async function purchaseSnapshot(ctx:any,r:any) {
 const token=await ctx.secret(ctx.config,'cloudflare_registrar_token');
 if(!token)fail('Save a private token with Registrar Domains Admin permission in Studio connections first.');
 const metadata=await ctx.cf(token,`/accounts/${ctx.account}/registrar/extensions/${r.domain.split('.').pop()}`);
 const schema=metadata?.registration_schema,required=schema?.required||[];
 if(!schema||schema.type!=='object'||required.some((key:string)=>!['domain_name','years','contacts','auto_renew','privacy_mode'].includes(key))||Object.keys(schema.properties?.contact_extensions?.properties||{}).length||Object.keys(schema.properties?.acknowledgements?.properties||{}).length)fail('This extension requires extra registry details or agreements. Review and purchase it manually in Cloudflare using the customer’s details.');
 const period=schema.properties?.years;
 if(!Number.isInteger(r.years)||r.years<(period?.minimum||1)||r.years>(period?.maximum||10))fail('The registration period does not meet this extension’s current rules. Review the term with the customer.');
 const contacts=customerContact(r);
 const result=await ctx.cf(token,`/accounts/${ctx.account}/registrar/domain-check`,'POST',{domains:[r.domain]});
 const info=result.domains?.find((d:any)=>d.name===r.domain),price=registryPrice(info,r.years);
 if(r.registry_pricing&&(r.registry_pricing.currency!==price.currency||minorUnits(r.registry_pricing.registration_cost)!==minorUnits(price.registration_cost)||minorUnits(r.registry_pricing.renewal_cost)!==minorUnits(price.renewal_cost)))fail('The registrar price changed after the customer quote. Agree the new cost with the customer before buying.');
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(contacts))))).map(n=>n.toString(16).padStart(2,'0')).join('');
 return {token,contacts,snapshot:{domain:r.domain,years:r.years,invoice_id:r.invoice_id,contact_digest:digest,pricing:price}};
}
function workflowState(result:any) {if(result.state==='succeeded')return 'pending';if(['action_required','blocked','failed'].includes(result.state))return result.state;return 'pending';}
function workflowMessage(result:any) {
 if(result.state==='action_required')return 'Cloudflare requires an account or registrant action. Open Cloudflare Registrar and the registrant’s email, then check status here. Do not submit another purchase.';
 if(result.state==='failed')return 'Cloudflare reported a failed registration. Review the account before attempting a manual purchase.';
 if(result.state==='blocked')return 'The registrar is waiting on an external step. Check status later; do not submit another purchase.';
 return 'Registration was submitted. Check its status to confirm the active domain; a submitted request is not a completed registration.';
}
async function confirmActive(ctx:any,r:any,token:string) {
 const reg=await ctx.cf(token,`/accounts/${ctx.account}/registrar/registrations/${encodeURIComponent(r.domain)}`);
 const expiry=Date.parse(reg.expires_at),created=Date.parse(reg.created_at);
 if(reg.domain_name!==r.domain||reg.status!=='active'||!Number.isFinite(created)||!Number.isFinite(expiry)||expiry<=Date.now())return null;
 return purchaseRpc(ctx,'result',{request_id:r.id,state:'active',message:'Cloudflare verified registration. Expiry: '+reg.expires_at+'. Automatic renewal: '+(reg.auto_renew?'enabled in Cloudflare':'disabled')+'.'});
}

export async function handleCloudflareSetup(ctx:any) {
 const {action,data,config,respond,requireAdmin,secret,cf,account,zone,pages,tx}=ctx;
 if(!['admin_cloudflare_status','admin_cloudflare_check','admin_domain_purchase_review','admin_domain_purchase','admin_domain_purchase_status'].includes(action))return null;
 requireAdmin();
 if(action==='admin_cloudflare_status')return respond({account,zone,pages,publishing_saved:!!config.cloudflare_token,registrar_saved:!!config.cloudflare_registrar_token,purchase_policy:'owner_approval',checks:config.cloudflare_connection_checks||{}});
 if(action==='admin_cloudflare_check') {
  const publishing=await secret(config,'cloudflare_token'),registrar=await secret(config,'cloudflare_registrar_token'),checks:any={checked_at:new Date().toISOString()};
  const operations=[
   ['pages',publishing,`/accounts/${account}/pages/projects/${pages}`],
   ['dns',publishing,`/zones/${zone}/dns_records?per_page=1`],
   ['registrar',registrar,`/accounts/${account}/registrar/registrations?per_page=1`]
  ];
  await Promise.all(operations.map(async([name,token,path])=>{if(!token){checks[name]={ready:false,message:'No token saved.'};return;}try{await cf(token,path);checks[name]={ready:true,message:'Read access confirmed. Publishing and purchasing require the Edit / Write permission listed below.'};}catch(e){checks[name]={ready:false,message:(e as Error).message.slice(0,400)};}}));
  await tx(null,'runtime_set',{key:'cloudflare_connection_checks',value:checks});return respond(checks);
 }
 if(action==='admin_domain_purchase_review') {
  const r=await paidRequest(ctx),current=await purchaseRpc(ctx,'status',{request_id:r.id});
  if(current&&current.state!=='review')return respond({submitted:true,attempt:current});
  const reviewed=await purchaseSnapshot(ctx,r);
  const attempt=await purchaseRpc(ctx,'review',{request_id:r.id,snapshot:reviewed.snapshot});
  const invoice=checked(await ctx.db.from('canvas_invoices').select('amount').eq('id',r.invoice_id).single());
  return respond({attempt,domain:r.domain,years:r.years,registrant:reviewed.contacts.postal_info.name,registrant_email:reviewed.contacts.email,customer_paid_inr:invoice.amount,pricing:reviewed.snapshot.pricing,auto_renew:false});
 }
 if(action==='admin_domain_purchase') {
  const r=await paidRequest(ctx);
  if(data.confirm_domain!==r.domain||data.approve_charge!==true||!uuid.test(data.approval_id||''))fail('Type the exact domain name and approve the displayed registrar charge.');
  const current=await purchaseRpc(ctx,'status',{request_id:r.id});
  const approvalExpiry=Date.parse(current?.approval_expires_at);
  if(!current||current.state!=='review'||current.approval_id!==data.approval_id||!Number.isFinite(approvalExpiry)||approvalExpiry<=Date.now())fail('This purchase review expired or was already used. Review the domain again.');
  const reviewed=await purchaseSnapshot(ctx,r);
  if(JSON.stringify(current.snapshot)!==JSON.stringify(reviewed.snapshot)) {
   // Postgres JSONB may order keys differently; compare the values individually.
   if(current.snapshot.domain!==reviewed.snapshot.domain||current.snapshot.years!==reviewed.snapshot.years||current.snapshot.invoice_id!==reviewed.snapshot.invoice_id||current.snapshot.contact_digest!==reviewed.snapshot.contact_digest||current.snapshot.pricing?.total_minor!==reviewed.snapshot.pricing.total_minor||current.snapshot.pricing?.currency!==reviewed.snapshot.pricing.currency||minorUnits(current.snapshot.pricing?.registration_cost)!==minorUnits(reviewed.snapshot.pricing.registration_cost)||minorUnits(current.snapshot.pricing?.renewal_cost)!==minorUnits(reviewed.snapshot.pricing.renewal_cost))fail('The price or registrant details changed. Review the purchase again.');
  }
  await purchaseRpc(ctx,'claim',{request_id:r.id,approval_id:data.approval_id,snapshot:current.snapshot});
  let result;
  try {
   result=await cf(reviewed.token,`/accounts/${account}/registrar/registrations`,'POST',{domain_name:r.domain,years:r.years,auto_renew:false,contacts:{registrant:reviewed.contacts}},{Prefer:'respond-async'});
  } catch(e) {
   await purchaseRpc(ctx,'result',{request_id:r.id,state:'unknown',message:'The submission outcome is uncertain. Check Cloudflare registration status before any manual purchase. '+(e as Error).message.slice(0,220)});
   return respond({submitted:true,state:'unknown',message:'The outcome is uncertain. Check status here and in Cloudflare; do not buy again.'});
  }
  const attempt=await purchaseRpc(ctx,'result',{request_id:r.id,state:workflowState(result),message:workflowMessage(result)});
  return respond({submitted:true,attempt});
 }
 if(action==='admin_domain_purchase_status') {
  if(!uuid.test(data.request_id||''))fail('Choose a domain request.');
  const r=checked(await ctx.db.from('canvas_domain_requests').select('*').eq('id',data.request_id).single());
  const attempt=await purchaseRpc(ctx,'status',{request_id:r.id});
  if(!attempt||attempt.state==='review')return respond({attempt});
  if(attempt.state==='active')return respond({attempt,registered:true});
  const token=await secret(config,'cloudflare_registrar_token');if(!token)fail('Reconnect the Registrar token to check this registration.');
  let result;
  try{result=await cf(token,`/accounts/${account}/registrar/registrations/${encodeURIComponent(r.domain)}/registration-status`);}catch(e){return respond({attempt,message:'Status could not be confirmed. Review Cloudflare before any other purchase. '+(e as Error).message.slice(0,220)});}
  if(result.state==='succeeded') {
   const active=await confirmActive(ctx,r,token);if(active)return respond({attempt:active,registered:true});
  }
  return respond({attempt:await purchaseRpc(ctx,'result',{request_id:r.id,state:workflowState(result),message:workflowMessage(result)})});
 }
 return null;
}
