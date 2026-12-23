(() => {
  const pages=["overview","analyzer","scanner","chat","strategy","journal","settings"];
  const labels={overview:"Overview",analyzer:"AI Chart Analyzer",scanner:"Market Scanner",chat:"Quant AI Chat",strategy:"Strategy Lab",journal:"My Analysis",settings:"Settings"};
  const navButtons=[...document.querySelectorAll("[data-page]")];
  const pageEls=pages.map(id=>document.getElementById("page-"+id));
  function showPage(id){if(!pages.includes(id))return;pageEls.forEach(el=>el.classList.toggle("active-page",el.id==="page-"+id));navButtons.forEach(btn=>btn.classList.toggle("active",btn.dataset.page===id));document.getElementById("pageCrumb").textContent=labels[id];document.getElementById("sidebar").classList.remove("open");window.scrollTo({top:0,behavior:"smooth"});}
  navButtons.forEach(btn=>btn.addEventListener("click",()=>showPage(btn.dataset.page)));
  document.querySelectorAll("[data-go]").forEach(btn=>btn.addEventListener("click",()=>showPage(btn.dataset.go)));
  document.getElementById("mobileMenu").addEventListener("click",()=>document.getElementById("sidebar").classList.toggle("open"));
  const input=document.getElementById("chartFile"),drop=document.getElementById("dropzone"),wrap=document.getElementById("previewWrap"),preview=document.getElementById("chartPreview"),notice=document.getElementById("analysisNotice");
  let selectedFile=null,objectUrl=null;
  function announce(message){notice.textContent=message;notice.hidden=false;}
  function clearFile(){selectedFile=null;input.value="";wrap.hidden=true;if(objectUrl){URL.revokeObjectURL(objectUrl);objectUrl=null;}}
  function acceptFile(file){notice.hidden=true;if(!file)return;const allowed=["image/png","image/jpeg","image/webp"];if(!allowed.includes(file.type)){announce("Please choose a PNG, JPG or WEBP image.");return;}if(file.size>10*1024*1024){announce("This image is larger than 10 MB. Please choose a smaller chart screenshot.");return;}clearFile();selectedFile=file;objectUrl=URL.createObjectURL(file);preview.src=objectUrl;document.getElementById("fileName").textContent=file.name;document.getElementById("fileSize").textContent=(file.size/1024/1024).toFixed(2)+" MB · Ready for review";wrap.hidden=false;}
  input.addEventListener("change",()=>acceptFile(input.files[0]));
  document.getElementById("removeImage").addEventListener("click",clearFile);
  ["dragenter","dragover"].forEach(evt=>drop.addEventListener(evt,e=>{e.preventDefault();drop.classList.add("dragover");}));
  ["dragleave","drop"].forEach(evt=>drop.addEventListener(evt,e=>{e.preventDefault();drop.classList.remove("dragover");}));
  drop.addEventListener("drop",e=>acceptFile(e.dataTransfer.files[0]));
  async function optimizedImageDataUrl(file){const source=await createImageBitmap(file);const scale=Math.min(1,1600/Math.max(source.width,source.height));const canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(source.width*scale));canvas.height=Math.max(1,Math.round(source.height*scale));canvas.getContext("2d").drawImage(source,0,0,canvas.width,canvas.height);source.close();return canvas.toDataURL("image/jpeg",0.82);}
  document.getElementById("prepareAnalysis").addEventListener("click",async()=>{
    if(!selectedFile){announce("First upload a chart screenshot so there is an image to analyse.");return;}
    const market=document.getElementById("marketClass").value,symbol=document.getElementById("symbol").value.trim()||"Not specified",timeframe=document.getElementById("timeframe").value||"Not specified",platform=document.getElementById("platform").value,question=document.getElementById("analysisQuestion").value.trim()||"Provide a structured technical review.";
    const button=document.getElementById("prepareAnalysis");button.disabled=true;announce("Sending your chart to the secure AI analysis endpoint…");
    try{const imageDataUrl=await optimizedImageDataUrl(selectedFile);const response=await fetch("/.netlify/functions/ai",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({mode:"analyze",imageDataUrl,context:[market,symbol,timeframe,platform].join(" · "),question})});const data=await response.json();if(!response.ok)throw new Error(data.error||"AI analysis request failed.");if(!data.analysis)throw new Error("The AI response did not contain a structured trade plan.");renderAnalysis(data.analysis,imageDataUrl,symbol,timeframe);document.getElementById("analysisResult").hidden=false;announce("Chart analysis received. The plan shows exact levels only where they can be read reliably from the screenshot.");}
    catch(error){announce(error.message);}finally{button.disabled=false;}
  });
  let activeAlerts=[],alertTimer=null,lastAnalysisSymbol="";
  function safePrice(v){return typeof v==="number"&&Number.isFinite(v)?v.toString(): "Not reliably readable";}
  function renderAnalysis(a,imageDataUrl,symbol,timeframe){
    lastAnalysisSymbol=symbol;document.getElementById("analysisChartImage").src=imageDataUrl;
    const summary=document.getElementById("signalSummary");summary.replaceChildren();
    const items=[["SIGNAL",a.action],["MARKET",a.trend],["EXECUTION",a.execution_status],["CONFIDENCE",Math.round(a.confidence)+"%"]];
    items.forEach(([k,v])=>{const card=document.createElement("div");card.className="signal-card";const label=document.createElement("small");label.textContent=k;const val=document.createElement("strong");val.textContent=v;card.append(label,val);summary.append(card);});
    const svg=document.getElementById("chartAnnotations");svg.replaceChildren();
    const ns="http://www.w3.org/2000/svg";
    (a.annotations||[]).forEach(item=>{const line=document.createElementNS(ns,"line");line.setAttribute("x1",item.x1);line.setAttribute("y1",item.y1);line.setAttribute("x2",item.x2);line.setAttribute("y2",item.y2);line.setAttribute("class","annotation-"+item.kind);svg.append(line);const text=document.createElementNS(ns,"text");text.setAttribute("x",Math.min(970,Math.max(12,item.x2)));text.setAttribute("y",Math.min(985,Math.max(18,item.y2-8)));text.setAttribute("class","annotation-label");text.textContent=item.label;svg.append(text);});
    const plan=document.getElementById("tradePlan");plan.replaceChildren();
    const heading=document.createElement("h3");heading.textContent=(a.instrument||symbol)+" · "+(a.timeframe||timeframe);plan.append(heading);
    const grid=document.createElement("div");grid.className="levels-grid";
    [["ENTRY",a.entry],["STOP LOSS",a.stop_loss],["TAKE PROFIT 1",a.take_profit_1],["TAKE PROFIT 2",a.take_profit_2],["TAKE PROFIT 3",a.take_profit_3]].forEach(([label,value])=>{const el=document.createElement("div");el.className="level-card";const l=document.createElement("small");l.textContent=label;const v=document.createElement("strong");v.textContent=safePrice(value);el.append(l,v);grid.append(el);});plan.append(grid);
    const status=document.createElement("p");status.className="trade-condition";status.textContent="Entry instruction: "+(a.entry_condition||"No reliable entry instruction available.")+" Execution status: "+a.execution_status+". Invalidation: "+(a.invalidation||"Not specified.");plan.append(status);
    const rr=document.createElement("p");rr.className="trade-condition";rr.textContent="Risk/reward: "+(a.risk_reward||"Not available")+" · Confidence: "+a.confidence+"% — "+(a.confidence_note||"");plan.append(rr);
    const list=document.createElement("ul");(a.rationale||[]).forEach(t=>{const li=document.createElement("li");li.textContent=t;list.append(li);});plan.append(list);
    const risk=document.createElement("p");risk.className="risk-note";risk.textContent=(a.risks||[]).join(" · ")+" "+(a.missing_information||[]).join(" · ");plan.append(risk);
    document.getElementById("analysisText").textContent=JSON.stringify(a,null,2);
    activeAlerts=a.alert_levels||[];document.getElementById("alertStatus").textContent=activeAlerts.length?"Ready to monitor "+activeAlerts.length+" price levels for "+(a.instrument||symbol)+".":"No reliable alert levels were identified.";
  }
  document.getElementById("monitorAlerts").addEventListener("click",async()=>{
    const status=document.getElementById("alertStatus");
    if(!activeAlerts.length){status.textContent="No valid levels to monitor. Run chart analysis first.";return;}
    if(!lastAnalysisSymbol||lastAnalysisSymbol==="Not specified"){status.textContent="Enter the exact market symbol before enabling alerts.";return;}
    if(!("Notification" in window)){status.textContent="Browser notifications are not supported in this browser.";return;}
    const permission=await Notification.requestPermission();if(permission!=="granted"){status.textContent="Allow notifications in your browser to receive price alarms.";return;}
    if(alertTimer){clearInterval(alertTimer);alertTimer=null;status.textContent="Price alerts stopped.";return;}
    const fired=new Set();status.textContent="Monitoring levels every 30 seconds while this page stays open.";
    const check=async()=>{try{const r=await fetch("/.netlify/functions/market",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({symbol:lastAnalysisSymbol})});const d=await r.json();if(!r.ok||!d.price)return;const price=Number(d.price);activeAlerts.forEach((level,i)=>{const threshold=Math.max(Math.abs(level.price)*0.0003,0.00001);if(!fired.has(i)&&Math.abs(price-level.price)<=threshold){fired.add(i);new Notification("DMA 26 price alert",{body:lastAnalysisSymbol+" is near "+level.label+" at "+price+". Planned level: "+level.price+"."});status.textContent="Alert triggered: "+level.label+" at "+price+".";}});if(fired.size===activeAlerts.length){clearInterval(alertTimer);alertTimer=null;}}catch(e){status.textContent="Alert check failed: "+e.message;}};
    await check();alertTimer=setInterval(check,30000);
  });
  document.getElementById("getQuote").addEventListener("click",async()=>{const symbol=document.getElementById("quoteSymbol").value.trim(),note=document.getElementById("quoteNotice"),out=document.getElementById("quoteResult");note.hidden=false;note.textContent="Requesting quote…";out.hidden=true;try{const r=await fetch("/.netlify/functions/market",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({symbol})});const d=await r.json();if(!r.ok)throw new Error(d.error||"Quote lookup failed.");out.textContent=JSON.stringify(d,null,2);out.hidden=false;note.textContent="Quote returned by provider. Confirm its timestamp and data-plan delay.";}catch(e){note.textContent=e.message;}});
  document.getElementById("chatForm").addEventListener("submit",async e=>{e.preventDefault();const field=document.getElementById("chatQuestion"),q=field.value.trim();if(!q)return;const messages=document.getElementById("chatMessages"),user=document.createElement("div");user.className="chat-bubble user";user.textContent=q;messages.append(user);field.value="";const waiting=document.createElement("div");waiting.className="chat-bubble assistant";waiting.textContent="Thinking…";messages.append(waiting);try{const r=await fetch("/.netlify/functions/ai",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({mode:"chat",question:q})});const d=await r.json();if(!r.ok)throw new Error(d.error||"Chat request failed.");waiting.textContent=d.text;}catch(err){waiting.textContent=err.message;}});
  document.getElementById("runBacktest").addEventListener("click",async()=>{const note=document.getElementById("backtestNotice"),out=document.getElementById("backtestResult");note.hidden=false;out.hidden=true;try{const bars=JSON.parse(document.getElementById("backtestBars").value),payload={bars,fastPeriod:Number(document.getElementById("fastPeriod").value),slowPeriod:Number(document.getElementById("slowPeriod").value),feeBps:Number(document.getElementById("feeBps").value),slippageBps:Number(document.getElementById("slippageBps").value)};note.textContent="Running historical test…";const r=await fetch("/.netlify/functions/backtest",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(payload)});const d=await r.json();if(!r.ok)throw new Error(d.error||"Backtest failed.");out.textContent=JSON.stringify(d,null,2);out.hidden=false;note.textContent="Test completed. Review the assumptions and limitations before interpreting the metrics.";}catch(err){note.textContent=err.message;}});
  window.addEventListener("beforeunload",()=>{if(objectUrl)URL.revokeObjectURL(objectUrl);});
})();