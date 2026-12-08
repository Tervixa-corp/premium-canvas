// Bounded per-route settings verified with the same fictional website brief.
export const generationDeadlineMs=210000;
export function modelTimeoutMs(model){
 const value=Number(model.requestTimeoutMs||80000);
 return Number.isFinite(value)?Math.max(1000,Math.min(155000,value)):80000;
}
export function modelMessages(model,messages){
 if(!model.compactOutput)return messages;
 return [{...messages[0],content:messages[0].content+'\nFinish all requested sections within the output budget. Keep inline CSS under 5000 characters and the complete document under 18000 characters. Reuse styles and concise markup; avoid lengthy repeated decoration. Do not omit content or required closing elements.'},messages[1]];
}
export function googleNativeBody(model,messages,max){
 return {systemInstruction:{parts:[{text:messages[0].content}]},contents:[{role:'user',parts:[{text:messages[1].content}]}],
  generationConfig:{maxOutputTokens:max,temperature:.45,thinkingConfig:{thinkingLevel:model.reasoningEffort==='low'?'low':'minimal'}}};
}
export function googleFinalText(response){
 const parts=response?.candidates?.[0]?.content?.parts;
 return Array.isArray(parts)?parts.filter(part=>part.thought!==true&&typeof part.text==='string').map(part=>part.text).join(''):'';
}
