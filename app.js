(() => {
  const pages = ["overview","analyzer","scanner","chat","strategy","journal","settings"];
  const labels = {overview:"Overview",analyzer:"AI Chart Analyzer",scanner:"Market Scanner",chat:"Quant AI Chat",strategy:"Strategy Lab",journal:"My Analysis",settings:"Settings"};
  const navButtons = [...document.querySelectorAll("[data-page]")];
  const pageEls = pages.map(id => document.getElementById("page-"+id));
  function showPage(id){
    if(!pages.includes(id)) return;
    pageEls.forEach(el => el.classList.toggle("active-page",el.id==="page-"+id));
    navButtons.forEach(btn => btn.classList.toggle("active",btn.dataset.page===id));
    document.getElementById("pageCrumb").textContent=labels[id];
    document.getElementById("sidebar").classList.remove("open");
    window.scrollTo({top:0,behavior:"smooth"});
  }
  navButtons.forEach(btn=>btn.addEventListener("click",()=>showPage(btn.dataset.page)));
  document.querySelectorAll("[data-go]").forEach(btn=>btn.addEventListener("click",()=>showPage(btn.dataset.go)));
  document.getElementById("mobileMenu").addEventListener("click",()=>document.getElementById("sidebar").classList.toggle("open"));

  const input=document.getElementById("chartFile"), drop=document.getElementById("dropzone"), wrap=document.getElementById("previewWrap"), preview=document.getElementById("chartPreview"), notice=document.getElementById("analysisNotice");
  let selectedFile=null, objectUrl=null;
  function announce(message){notice.textContent=message;notice.hidden=false;}
  function clearFile(){
    selectedFile=null;input.value="";wrap.hidden=true;
    if(objectUrl){URL.revokeObjectURL(objectUrl);objectUrl=null;}
  }
  function acceptFile(file){
    notice.hidden=true;
    if(!file)return;
    const allowed=["image/png","image/jpeg","image/webp"];
    if(!allowed.includes(file.type)){announce("Please choose a PNG, JPG or WEBP image.");return;}
    if(file.size>10*1024*1024){announce("This image is larger than 10 MB. Please choose a smaller chart screenshot.");return;}
    clearFile();selectedFile=file;objectUrl=URL.createObjectURL(file);preview.src=objectUrl;
    document.getElementById("fileName").textContent=file.name;
    document.getElementById("fileSize").textContent=(file.size/1024/1024).toFixed(2)+" MB · Ready for review";
    wrap.hidden=false;
  }
  input.addEventListener("change",()=>acceptFile(input.files[0]));
  document.getElementById("removeImage").addEventListener("click",clearFile);
  ["dragenter","dragover"].forEach(evt=>drop.addEventListener(evt,e=>{e.preventDefault();drop.classList.add("dragover");}));
  ["dragleave","drop"].forEach(evt=>drop.addEventListener(evt,e=>{e.preventDefault();drop.classList.remove("dragover");}));
  drop.addEventListener("drop",e=>acceptFile(e.dataTransfer.files[0]));
  document.getElementById("prepareAnalysis").addEventListener("click",()=>{
    if(!selectedFile){announce("First upload a chart screenshot so there is an image to analyse.");return;}
    const market=document.getElementById("marketClass").value;
    const symbol=document.getElementById("symbol").value.trim()||"Not specified";
    const timeframe=document.getElementById("timeframe").value||"Not specified";
    const platform=document.getElementById("platform").value;
    const question=document.getElementById("analysisQuestion").value.trim()||"Provide a structured technical review.";
    announce("Your chart is selected and the request details are ready. Market: "+market+" · Symbol: "+symbol+" · Timeframe: "+timeframe+" · Platform: "+platform+". The live AI analysis service is not connected yet, so no BUY/SELL signal or analysis has been generated. Your question: "+question);
  });
  window.addEventListener("beforeunload",()=>{if(objectUrl)URL.revokeObjectURL(objectUrl);});
})();