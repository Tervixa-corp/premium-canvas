import React from 'react';
import {creditText,aiCreditRate,aiCreditRateFor} from '../shared/ai-usage.js';

export function AiUsageSummary({request:r}){
 if(r.state==='failed')return <>Refunded · 0 credits used</>;
 if(r.state==='pending')return <>Up to {creditText(r.ai_reserved_credits||r.cost)} credits reserved</>;
 if(!aiCreditRateFor(r.ai_billing_version))return <>{creditText(r.cost)} credits · previous fixed rate</>;
 const u=r.ai_usage;
 const earlier=r.ai_billing_version!==aiCreditRate.version;
 return <>{creditText(r.cost)} credits{earlier?' · earlier token rate':''}{u?.source==='provider'?<> · {creditText(u.input_tokens)} input / {creditText(u.output_tokens)} output tokens{u.reasoning_tokens>0?' · includes '+creditText(u.reasoning_tokens)+' reasoning tokens':''}</>:<> · usage unavailable, charge waived</>}</>;
}
export function AiCreditRate(){
 return <><p className="ai-fallback-caption">{aiCreditRate.creditsPerUnit} credits / {creditText(aiCreditRate.inputTokensPerUnit)} input tokens · {aiCreditRate.creditsPerUnit} credits / {creditText(aiCreditRate.outputTokensPerUnit)} output tokens</p><details className="ai-credit-rate"><summary>How credits are used</summary><p>{aiCreditRate.creditsPerUnit} credits per {creditText(aiCreditRate.inputTokensPerUnit)} input tokens and {aiCreditRate.creditsPerUnit} credits per {creditText(aiCreditRate.outputTokensPerUnit)} output tokens, rounded up to 0.01 credit. Input includes the brief, instructions and current website. Output includes provider-reported reasoning where present, counted once.</p><p>The shown maximum is reserved while the request runs. Your final charge cannot exceed it. Unused credits return automatically. Failed generations and unsuccessful fallbacks are free. If the provider omits usage counts, the successful draft is saved with no AI charge.</p><p>Canvas has no daily request-count cap. Connected providers still have their own free allowances and rate limits.</p></details></>;
}
