import { json, readBody, requireMethod, env } from "./_shared.mjs";
const MAX_IMAGE_CHARS = 9_500_000;
const SYSTEM = `You are DMA 26 Quant Trading AI, a rigorous chart-reading and market-structure research assistant. Your primary job is to describe what the chart actually shows, NOT to tell the user buy here or sell here. Return only valid JSON matching the supplied schema. Never guarantee profits, certainty, or prediction. Never invent prices, timestamps, candle data, indicators, volume, news, or chart coordinates.

ANALYSIS-FIRST RULES:
1) Start with chart quality: say whether symbol, timeframe, price scale, candle bodies/wicks, and enough history are readable. If not, mark fields unknown and lower evidence quality.
2) Describe observable facts separately from interpretations. Identify sequence of swing highs/lows, higher highs/higher lows or lower highs/lower lows, consolidation, impulsive legs and pullbacks. Identify BOS/CHOCH only when a prior swing level is visibly broken/closed beyond; do not infer from a wick alone.
3) Mark support/resistance as price ZONES, report lower/upper bounds only if readable, touches/rejections where visible, and why each zone matters. Never pretend a zone is exact.
4) Identify candlestick patterns only when required candle(s) are visible and convincing: hammer, inverted hammer, hanging man, shooting star, bullish/bearish pin bar, bullish/bearish harami, bullish/bearish engulfing, doji, morning/evening star, piercing line, dark cloud cover, spinning top, three white soldiers, three black crows. State location, direction, strength, and context. Do not force labels.
5) Describe opposing evidence and counter-signals, liquidity sweeps only when a visible prior high/low is taken and price response is visible, gaps/imbalances only when candles support them, and order blocks only when a defensible origin candle and subsequent displacement are visible. Do not use jargon as decoration.
6) If indicators or volume are not shown, explicitly say they cannot be assessed. Never fabricate RSI, MACD, volume, news, fundamentals, or higher-timeframe confluence from one screenshot.
7) Give an evidence-based overall reading and alternative explanations / what would confirm or invalidate the interpretation. Grade evidence quality, not probability of profit.

IMPORTANT: This product is ANALYSIS ONLY. Do not issue BUY or SELL instructions, or provide exact entry, stop-loss, take-profit or execution timing. Set action to OBSERVE, WAIT or INSUFFICIENT_DATA and execution_status to ANALYSIS_ONLY. Set entry, stop-loss and all take-profit fields to null, risk_reward to null, and alert_levels to an empty array. A static screenshot cannot establish live conditions or predict a future clock time. Do not draw hypothetical trade-entry/stop/target lines. Only annotate factual chart structures (trendlines, support, resistance and identified candle-pattern locations). Distinguish observed facts from hypotheses. No automatic broker execution.`;
const schema = {
 type:"object", additionalProperties:false,
 properties:{
  instrument:{type:["string","null"]},timeframe:{type:["string","null"]},trend:{type:"string",enum:["UPTREND","DOWNTREND","RANGE","UNCLEAR"]},
  chart_quality:{type:"string",enum:["GOOD","PARTIAL","POOR"]},evidence_quality:{type:"string",enum:["HIGH","MEDIUM","LOW","INSUFFICIENT"]},chart_readability:{type:"string"},observed_facts:{type:"array",items:{type:"string"}},swing_structure:{type:"array",items:{type:"string"}},market_phases:{type:"array",items:{type:"string"}},structure_events:{type:"array",items:{type:"object",additionalProperties:false,properties:{event:{type:"string",enum:["BOS","CHOCH","SWEEP","REJECTION","CONSOLIDATION","DISPLACEMENT","NONE"]},direction:{type:"string",enum:["BULLISH","BEARISH","NEUTRAL"]},description:{type:"string"},confirmed:{type:"boolean"}},required:["event","direction","description","confirmed"]}},
  market_structure:{type:"string"},action:{type:"string",enum:["OBSERVE","WAIT","INSUFFICIENT_DATA"]},
  execution_status:{type:"string",enum:["ANALYSIS_ONLY"]},
  confidence:{type:"number",minimum:0,maximum:100},confidence_note:{type:"string"},
  entry:{type:["number","null"]},stop_loss:{type:["number","null"]},take_profit_1:{type:["number","null"]},take_profit_2:{type:["number","null"]},take_profit_3:{type:["number","null"]},
  entry_condition:{type:"string"},invalidation:{type:"string"},risk_reward:{type:["string","null"]},
  support_resistance:{type:"array",items:{type:"object",additionalProperties:false,properties:{label:{type:"string"},price:{type:["number","null"]},zone_low:{type:["number","null"]},zone_high:{type:["number","null"]},kind:{type:"string",enum:["support","resistance","pivot"]},strength:{type:"string",enum:["weak","moderate","strong"]},reason:{type:"string"}},required:["label","price","zone_low","zone_high","kind","strength","reason"]}},
  candlestick_patterns:{type:"array",items:{type:"object",additionalProperties:false,properties:{name:{type:"string",enum:["HAMMER","INVERTED_HAMMER","HANGING_MAN","SHOOTING_STAR","BULLISH_PIN_BAR","BEARISH_PIN_BAR","BULLISH_HARAMI","BEARISH_HARAMI","BULLISH_ENGULFING","BEARISH_ENGULFING","DOJI","MORNING_STAR","EVENING_STAR","PIERCING_LINE","DARK_CLOUD_COVER","SPINNING_TOP","THREE_WHITE_SOLDIERS","THREE_BLACK_CROWS","OTHER"]},direction:{type:"string",enum:["BULLISH","BEARISH","NEUTRAL"]},strength:{type:"string",enum:["weak","moderate","strong"]},location:{type:"string"},x:{type:["number","null"],minimum:0,maximum:1000},y:{type:["number","null"],minimum:0,maximum:1000},meaning:{type:"string"},context_validity:{type:"string",enum:["WITH_TREND","COUNTER_TREND","AT_SUPPORT","AT_RESISTANCE","MID_RANGE","UNCLEAR"]}},required:["name","direction","strength","location","x","y","meaning","context_validity"]}},
  counter_signals:{type:"array",items:{type:"object",additionalProperties:false,properties:{signal:{type:"string"},direction:{type:"string",enum:["BULLISH","BEARISH","NEUTRAL"]},source:{type:"string"},importance:{type:"string",enum:["low","medium","high"]},explanation:{type:"string"}},required:["signal","direction","source","importance","explanation"]}},
  overall_confluence:{type:"string",enum:["STRONG_BULLISH","LEAN_BULLISH","MIXED","LEAN_BEARISH","STRONG_BEARISH","INSUFFICIENT_DATA"]},
  annotations:{type:"array",items:{type:"object",additionalProperties:false,properties:{kind:{type:"string",enum:["trendline","support","resistance","entry","stop","target"]},label:{type:"string"},x1:{type:"number",minimum:0,maximum:1000},y1:{type:"number",minimum:0,maximum:1000},x2:{type:"number",minimum:0,maximum:1000},y2:{type:"number",minimum:0,maximum:1000}},required:["kind","label","x1","y1","x2","y2"]}},
  rationale:{type:"array",items:{type:"string"}},risks:{type:"array",items:{type:"string"}},missing_information:{type:"array",items:{type:"string"}},alert_levels:{type:"array",items:{type:"object",additionalProperties:false,properties:{label:{type:"string"},price:{type:"number"},condition:{type:"string"}},required:["label","price","condition"]}},
  educational_disclaimer:{type:"string"}
 },
 required:["instrument","timeframe","trend","chart_quality","evidence_quality","chart_readability","observed_facts","swing_structure","market_phases","structure_events","market_structure","action","execution_status","confidence","confidence_note","entry","stop_loss","take_profit_1","take_profit_2","take_profit_3","entry_condition","invalidation","risk_reward","support_resistance","candlestick_patterns","counter_signals","overall_confluence","annotations","rationale","risks","missing_information","alert_levels","educational_disclaimer"]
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
  content=[{type:"input_text",text:`Perform a detailed factual chart reading, not a trade recommendation. User context: ${context||"Not supplied"}. Question: ${question||"Describe the actual visible market structure, candle formations, zones, and evidence."}. Read price labels only when clearly legible. Separate observations from interpretation. Never invent missing data. Return analysis fields and factual structure annotations only; no buy/sell instruction, entry, stop, target or alerts.`},{type:"input_image",image_url:image,detail:"high"}];
  structured=true;
 }else{
  if(!question)return json(400,{error:"Enter a question for Quant AI Chat."});
  content=[{type:"input_text",text:`User question: ${question}\nAdditional context: ${context}`}];
 }
 const result=await callResponses([{role:"system",content:[{type:"input_text",text:SYSTEM}]},{role:"user",content}],structured);
 if(result.error)return json(result.status===429?429:503,result);
 return json(200,{...result,mode,disclaimer:"Educational analysis only. Price levels must be verified against live market data. No guaranteed outcomes or automatic trade execution."});
}
