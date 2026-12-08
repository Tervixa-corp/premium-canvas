import React,{useEffect,useState} from 'react';
import {api} from './client';
import {availableAiModels} from '../shared/ai-models.js';

function ProviderConnection({provider,status,reload}){
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[note,setNote]=useState('');
 const isRouter=provider==='openrouter',isGemini=provider==='gemini',name=isGemini?'Gemini':isRouter?'OpenRouter':'Groq',connection=status?.[provider],saved=status?.[provider+'_saved'];
 const models=availableAiModels(status?.models||[]).filter(model=>model.provider===provider),counts=connection?.quota;
 async function work(run){if(busy)return;setBusy(true);setError('');setNote('');try{await run();await reload();}catch(error){setError(error.message);}finally{setBusy(false);}}
 async function save(event){event.preventDefault();const form=event.currentTarget,fields=new FormData(form);await work(async()=>{const confirmed=fields.get('free_plan')==='on';const result=await api('admin_'+provider+'_save',{key:fields.get('key'),...(isGemini?{free_tier_confirmed:confirmed,billing_disabled_confirmed:confirmed}:!isRouter?{free_plan_confirmed:confirmed}:{})});form.reset();setNote(result[provider].message);});}
 return <section className="panel ai-provider-connection" id={provider+'-connection'}>
  <p className="eyebrow">CANVAS AI / {isRouter||isGemini?'FREE MODELS':'ADDITIONAL CAPACITY'}</p><h3>{name} AI connection</h3>
  <p>{isGemini?'Connect Gemini 3.8 Flash and supported Flash-Lite models using your API project’s Free tier. Gemini 3.8 Flash becomes the first Automatic choice after access is confirmed.':isRouter?'Connect free coding and reasoning models. Canvas checks every route and blocks paid requests.':'Connect GPT-OSS 120B and GPT-OSS 20B using Groq’s separate free allowance.'}</p>
  <div className="connection-row"><span>{name} API key</span><b className={'connection-status '+(connection?.ready?'ready':'pending')}>{connection?.ready?'Read access confirmed':saved?'Saved · check access':'Needs key'}</b></div>
  <form onSubmit={save}><label>{name} API key<input name="key" type="password" required autoComplete="new-password" spellCheck={false} placeholder={isGemini?'Paste your Gemini API key':isRouter?'sk-or-v1-…':'gsk_…'} maxLength={isGemini?2048:isRouter?260:240} disabled={busy}/></label>
   {!isRouter&&<label className="agreement"><input name="free_plan" type="checkbox" required disabled={busy}/>{isGemini?'This Gemini API project shows Free tier and has no billing account linked.':'This Groq account is on the Free plan. I have not enabled paid billing.'}</label>}
   <button className="button" disabled={busy||!status}>{busy?'Working…':'Save privately & check access ↗'}</button>
  </form>
  {saved&&<div className="client-workspace-actions"><button className="button secondary" disabled={busy} onClick={()=>work(async()=>{const result=await api('admin_'+provider+'_check');setNote(result[provider].message);})}>Check access ↻</button><button className="text-link" disabled={busy} onClick={()=>{if(window.confirm('Disconnect '+name+'? Other connected AI providers will remain available.'))work(async()=>{const result=await api('admin_'+provider+'_disconnect');setNote(result.message);});}}>Disconnect {name}</button></div>}
  {connection?.checked_at&&<p className="small">Last checked {new Date(connection.checked_at).toLocaleString()}. {connection.message}</p>}
  {isRouter&&counts&&<p className={'notice '+(counts.remaining===0?'error':'')}>At the last access check: {counts.remaining} of {counts.limit} free requests remaining today ({counts.used} used). {counts.remaining===0?'Canvas will try another connected provider when this allowance is exhausted.':'Provider limits are shared across your account.'}</p>}
  {models.length>0&&<details><summary>{models.length} connected models</summary><ul>{models.map(model=><li key={model.key}>{model.name.replace(' · '+name,'')}</li>)}</ul></details>}
  <p className="small">Saving and checking access do not generate a website or use Canvas credits. Your key is encrypted in the private backend and is never returned to this page.</p>
  {isGemini&&<p className="small">Supports Google authorization keys beginning AQ. and older standard keys beginning AIza. Google validates the saved key during Check access.</p>}
  <p className="small">{isGemini?'Google AI Pro benefits and API limits are managed separately. This check confirms model access; it cannot verify your project’s billing tier. Disconnect Gemini here before enabling Google billing. Only documented Free-tier text models are allowed; paid Pro models, search tools and credit redemption are excluded.':isRouter?'Only currently verified :free routes are allowed, with a hard zero-price limit. No credit purchase or paid fallback is enabled. Free models may be busy, limited or withdrawn.':'Large drafts can exceed Groq’s free token budget. Canvas keeps the full website and tries the next connected model.'} Fallback uses one Canvas credit charge per successful request.</p>
  {isGemini&&<p className="small">Google’s Free-tier service may use submitted content to improve its products. API quotas vary by project and model; check your active limits in AI Studio.</p>}
  <a className="text-link" href={isGemini?'https://aistudio.google.com/api-keys':isRouter?'https://openrouter.ai/settings/keys':'https://console.groq.com/keys'} target="_blank" rel="noreferrer">Open {name} API keys ↗</a>
  {note&&<p className="notice" role="status">{note}</p>}{error&&<p className="notice error" role="alert">{error}</p>}
 </section>;
}
export function AiProviderSettings(){
 const [status,setStatus]=useState(null),[error,setError]=useState('');
 const load=async()=>setStatus(await api('admin_ai_status'));
 useEffect(()=>{let active=true;api('admin_ai_status').then(result=>{if(active)setStatus(result);}).catch(error=>{if(active)setError(error.message);});return()=>{active=false;};},[]);
 return <>{error&&<p className="notice error" role="alert">{error}</p>}<ProviderConnection provider="gemini" status={status} reload={load}/><ProviderConnection provider="openrouter" status={status} reload={load}/><ProviderConnection provider="groq" status={status} reload={load}/></>;
}
