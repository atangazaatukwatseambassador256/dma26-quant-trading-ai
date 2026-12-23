import { json, readBody, requireMethod, env } from "./_shared.mjs";
const MAX_IMAGE_CHARS = 9_500_000;
const SYSTEM = `You are DMA 26 Quant Trading AI, a careful quantitative chart-analysis assistant. Analyse chart screenshots and return only valid JSON matching the supplied schema. Never guarantee profits or claim certainty. Do not invent prices, timestamps, candle data, indicators, or chart coordinates. For visible chart analysis, classify trend as UPTREND, DOWNTREND, RANGE or UNCLEAR; identify visible swing structure and important support/resistance; provide a decisive action label BUY, SELL, WAIT or NO_TRADE. Avoid vague generic advice: if a trade plan is sufficiently supported, give a precise proposed entry, stop-loss, TP1, TP2, TP3, direction and risk/reward. If price scale or candles are unreadable, set those numeric fields null and explain exactly what prevents a reliable level. A static screenshot cannot establish the current live price or exact future clock time of entry; never pretend otherwise. Set execution_status to ENTER_NOW only if the screenshot itself shows a clearly triggered setup and a current quote/time is provided in the user's context; otherwise use ENTRY_TRIGGER or NO_TRADE. Entry trigger must be a numeric price when legible. Set alert levels for entry, stop and targets when possible. Give trendline and horizontal-level annotations in normalized image coordinates 0-1000, but only where chart plotting area and line are identifiable. Distinguish observed facts from hypotheses. Provide a concise risk warning; no automatic broker execution.`;
const schema = {
 type:"object", additionalProperties:false,
 properties:{
  instrument:{type:["string","null"]},timeframe:{type:["string","null"]},trend:{type:"string",enum:["UPTREND","DOWNTREND","RANGE","UNCLEAR"]},
  market_structure:{type:"string"},action:{type:"string",enum:["BUY","SELL","WAIT","NO_TRADE"]},
  execution_status:{type:"string",enum:["ENTER_NOW","ENTRY_TRIGGER","NO_TRADE"]},
  confidence:{type:"number",minimum:0,maximum:100},confidence_note:{type:"string"},
  entry:{type:["number","null"]},stop_loss:{type:["number","null"]},take_profit_1:{type:["number","null"]},take_profit_2:{type:["number","null"]},take_profit_3:{type:["number","null"]},
  entry_condition:{type:"string"},invalidation:{type:"string"},risk_reward:{type:["string","null"]},
  support_resistance:{type:"array",items:{type:"object",additionalProperties:false,properties:{label:{type:"string"},price:{type:["number","null"]},kind:{type:"string",enum:["support","resistance","pivot"]}},required:["label","price","kind"]}},
  annotations:{type:"array",items:{type:"object",additionalProperties:false,properties:{kind:{type:"string",enum:["trendline","support","resistance","entry","stop","target"]},label:{type:"string"},x1:{type:"number",minimum:0,maximum:1000},y1:{type:"number",minimum:0,maximum:1000},x2:{type:"number",minimum:0,maximum:1000},y2:{type:"number",minimum:0,maximum:1000}},required:["kind","label","x1","y1","x2","y2"]}},
  rationale:{type:"array",items:{type:"string"}},risks:{type:"array",items:{type:"string"}},missing_information:{type:"array",items:{type:"string"}},alert_levels:{type:"array",items:{type:"object",additionalProperties:false,properties:{label:{type:"string"},price:{type:"number"},condition:{type:"string"}},required:["label","price","condition"]}},
  educational_disclaimer:{type:"string"}
 },
 required:["instrument","timeframe","trend","market_structure","action","execution_status","confidence","confidence_note","entry","stop_loss","take_profit_1","take_profit_2","take_profit_3","entry_condition","invalidation","risk_reward","support_resistance","annotations","rationale","risks","missing_information","alert_levels","educational_disclaimer"]
};
async function callResponses(input, structured=false) {
 const key=env("OPENAI_API_KEY");
 if(!key)return {error:"AI service is not configured. Add OPENAI_API_KEY as a server-side Netlify environment variable."};
 const model=env("OPENAI_MODEL")||"gpt-4.1";
 const payload={model,input,max_output_tokens:2200};
 if(structured) payload.text={format:{type:"json_schema",name:"dma26_chart_analysis",strict:true,schema}};
 const response=await fetch("https://api.openai.com/v1/responses",{method:"POST",headers:{authorization:`Bearer ${key}`,"content-type":"application/json"},body:JSON.stringify(payload)});
 const data=await response.json().catch(()=>({}));
 if(!response.ok)return {error:data.error?.message||"AI provider request failed.",status:response.status};
 const output=(data.output||[]).flatMap(x=>x.content||[]).filter(x=>x.type==="output_text").map(x=>x.text).join("\n");
 if(structured){try{return {analysis:JSON.parse(output),model,responseId:data.id};}catch{return {error:"The AI returned an invalid structured analysis. Please retry."};}}
 return {text:output||"The AI provider returned no text.",model,responseId:data.id};
}
export async function handler(event){
 const methodError=requireMethod(event);if(methodError)return methodError;
 const body=readBody(event);if(!body)return json(400,{error:"Invalid JSON body."});
 const mode=body.mode==="chat"?"chat":"analyze";
 const question=String(body.question||"").trim().slice(0,5000),context=String(body.context||"").trim().slice(0,5000);
 let content=[],structured=false;
 if(mode==="analyze"){
  const image=String(body.imageDataUrl||"");
  if(!/^data:image\/(png|jpeg|webp);base64,/.test(image))return json(400,{error:"A PNG, JPG or WEBP chart image is required."});
  if(image.length>MAX_IMAGE_CHARS)return json(413,{error:"Image is too large. Use a smaller chart screenshot."});
  content=[{type:"input_text",text:`Analyse the attached chart. User context: ${context||"Not supplied"}. Question: ${question||"Provide a complete visual trading plan."}. Price labels must be read from the screenshot, never guessed. Return structured levels and normalized drawing coordinates. A screenshot is not a live feed.`},{type:"input_image",image_url:image,detail:"high"}];
  structured=true;
 }else{
  if(!question)return json(400,{error:"Enter a question for Quant AI Chat."});
  content=[{type:"input_text",text:`User question: ${question}\nAdditional context: ${context}`}];
 }
 const result=await callResponses([{role:"system",content:[{type:"input_text",text:SYSTEM}]},{role:"user",content}],structured);
 if(result.error)return json(result.status===429?429:503,result);
 return json(200,{...result,mode,disclaimer:"Educational analysis only. Price levels must be verified against live market data. No guaranteed outcomes or automatic trade execution."});
}
