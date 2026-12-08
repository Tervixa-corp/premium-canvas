// One scheduled run every 30 minutes: at most 48 KV writes per day.
// No account secrets, email credentials or customer records are used here.
const targets=[
 {name:'Canvas',url:'https://canvas.tervixa.in/api/health',database:true},
 {name:'Tervixa',url:'https://tervixa.in/'},
 {name:'Forge',url:'https://forge.tervixa.in/'},
 {name:'WaveMuzix',url:'https://wavemuzix.tervixa.in/'},
 {name:'LUMIIX',url:'https://lumiix.tervixa.in/'}
];
export default {
 async scheduled(controller,env,context){
  const checked_at=new Date().toISOString();
  const services=await Promise.all(targets.map(async t=>{
   const start=Date.now();try{const r=await fetch(t.url,{headers:{'User-Agent':'Tervixa-Canvas-Availability/1.0'},signal:AbortSignal.timeout(10000)});
    let ok=r.ok;if(t.database&&ok){const body=await r.json();ok=body.database===true&&body.status==='operational';}else if(r.body)await r.body.cancel();
    return {name:t.name,url:t.url.replace('/api/health','/'),ok,status:ok?'operational':'needs_attention',response_ms:Date.now()-start};
   }catch{return {name:t.name,url:t.url.replace('/api/health','/'),ok:false,status:'needs_attention',response_ms:null};}
  }));
  const old=await env.STATUS.get('report',{type:'json'});const previous=old?.services||[];
  const changes=services.filter(s=>s.status==='needs_attention'||previous.some(p=>p.name===s.name&&p.status==='needs_attention'))
   .filter(s=>!previous.some(p=>p.name===s.name&&p.status===s.status))
   .map(s=>({name:s.name,at:checked_at,recovered:s.ok,status:s.status}));
  const report={checked_at,services,incidents:[...changes,...(old?.incidents||[])].slice(0,30),interval_minutes:30};
  await env.STATUS.put('report',JSON.stringify(report));
 },
 async fetch(request,env){
  // Reading this worker never triggers another check or write.
  const report=await env.STATUS.get('report',{type:'json'});
  return Response.json(report||{checked_at:null,services:[],incidents:[],state:'pending'},{headers:{'Cache-Control':'public,max-age=300','X-Content-Type-Options':'nosniff'}});
 }
};

