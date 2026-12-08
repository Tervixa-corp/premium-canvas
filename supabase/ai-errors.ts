// Classify provider failures without returning raw error bodies, keys or account metadata.
export async function providerFailure(response:Response,provider:string){
 let value:any={};
 try{
  const reader=response.body?.getReader();let size=0;const chunks:Uint8Array[]=[];
  if(reader){while(true){const {value:part,done}=await reader.read();if(done)break;size+=part.length;if(size>32768){await reader.cancel();break;}chunks.push(part);}
   const bytes=new Uint8Array(chunks.reduce((n,p)=>n+p.length,0));let at=0;for(const part of chunks){bytes.set(part,at);at+=part.length;}
   value=JSON.parse(new TextDecoder().decode(bytes));}
 }catch{}
 const detail=value?.error||value?.[0]?.error||{};
 const message=String(detail.message||'').toLowerCase();
 const raw=String(detail.metadata?.raw||'').toLowerCase();
 const upstream=!!detail.metadata?.provider_name||String(detail.metadata?.limit_source||'').includes('upstream')||raw.includes('rate-limited upstream');
 let reason='capacity',block=false,text='The selected model is temporarily unavailable.';
 if(/data policy|free model training|privacy setting/.test(message)){reason='privacy_restriction';text='This model is unavailable under the studio’s data settings.';}
 else if(/agentic harness|approved app|only available on/.test(message)){reason='access_restriction';text='This model requires provider access that Canvas does not currently have.';}
 else if(response.status===401||response.status===403){reason='connection';block=true;text='The AI provider rejected the studio connection.';}
 else if(response.status===402){reason='rate_limit';block=true;text='The provider’s free account allowance is unavailable.';}
 else if(response.status===429){reason='rate_limit';block=provider==='openrouter'&&!upstream;text=upstream?'This model reached its upstream free limit. Other models may still be available.':'The provider’s current free limit has been reached.';}
 else if(response.status===404){reason='model_unavailable';text=/no longer available|new users/.test(message)?'This legacy model is unavailable to this account. Choose a current model.':'This model is currently unavailable.';}
 else if(response.status===400){reason=/context|token.*limit|too.*long/.test(message)?'context_limit':'request_parameters';text=reason==='context_limit'?'The draft exceeds this model’s request budget.':'This model rejected the request settings.';}
 return {error:text,ai_reason:reason,ai_block_provider:block,provider_status:response.status};
}
