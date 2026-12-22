const filesInput=document.getElementById("files");
const preview=document.getElementById("preview"),ctx=preview.getContext("2d");
const count=document.getElementById("count"),toggle=document.getElementById("toggle");
const status=document.getElementById("status"),interval=document.getElementById("interval");
const seconds=document.getElementById("seconds");
let media=[],enabled=false,previewTimer=null,previewVideo=null,previewUrl=null,previewImages=[],previewIndex=0,burstTimer=null;
function clearPreview(){if(previewTimer)clearInterval(previewTimer);if(burstTimer)clearTimeout(burstTimer);previewTimer=burstTimer=null;if(previewVideo){previewVideo.pause();previewVideo=null;}if(previewUrl){URL.revokeObjectURL(previewUrl);previewUrl=null;}}
function drawOverlay(){ctx.fillStyle="rgba(20,50,25,.16)";ctx.fillRect(0,0,640,360);for(let y=0;y<360;y+=4){ctx.fillStyle="rgba(0,0,0,.16)";ctx.fillRect(0,y,640,1);}}
function paintPreviewImage(index){const img=previewImages[index];if(!img?.complete)return;ctx.fillStyle="#050706";ctx.fillRect(0,0,640,360);const scale=Math.max(640/img.naturalWidth,360/img.naturalHeight),w=img.naturalWidth*scale,h=img.naturalHeight*scale;ctx.drawImage(img,(640-w)/2,(360-h)/2,w,h);drawOverlay();}
function startImagePreview(){
 previewImages=media.map(item=>{const img=new Image();img.src=item.data;return img;});previewIndex=0;
 const paint=()=>paintPreviewImage(previewIndex);
 previewImages[0].onload=paint;
 previewImages.slice(1).forEach(img=>img.onload=()=>{});
 const switchToRandom=()=>{if(previewImages.length<2)return;let steps=0;previewTimer=setInterval(()=>{let next;do{next=Math.floor(Math.random()*previewImages.length);}while(next===previewIndex);previewIndex=next;paint();if(++steps>=8){clearInterval(previewTimer);previewTimer=null;}},85);};
 const schedule=()=>{burstTimer=setTimeout(()=>{switchToRandom();burstTimer=setTimeout(schedule,Math.max(1000,Number(interval.value)*1000));},Math.max(1000,Number(interval.value)*1000));};
 if(previewImages[0].complete)paint();schedule();
}
function drawPreview(){
 clearPreview();ctx.fillStyle="#050706";ctx.fillRect(0,0,640,360);
 if(!media.length){ctx.fillStyle="#718075";ctx.font="20px monospace";ctx.fillText("NO MEDIA SIGNAL",190,185);return;}
 const item=media[0];
 if(item.type.startsWith("video/")){
  previewUrl=URL.createObjectURL(dataUrlToBlob(item.data,item.type));previewVideo=document.createElement("video");
  previewVideo.src=previewUrl;previewVideo.muted=true;previewVideo.loop=true;previewVideo.playsInline=true;
  previewVideo.onloadeddata=()=>{const paint=()=>{ctx.drawImage(previewVideo,0,0,640,360);drawOverlay();};paint();previewTimer=setInterval(paint,33);};
  previewVideo.play().catch(()=>{});
 }else startImagePreview();
}
function dataUrlToBlob(data,type){const bytes=atob(data.split(",")[1]),arr=new Uint8Array(bytes.length);for(let i=0;i<bytes.length;i++)arr[i]=bytes.charCodeAt(i);return new Blob([arr],{type});}
function update(){count.textContent=media.length?media.length+" "+(media[0].type.startsWith("video/")?"video":"image"+(media.length===1?"":"s"))+" loaded":"No media loaded";toggle.disabled=!media.length;toggle.textContent=enabled?"DISABLE CAMERA EFFECT":"ENABLE CAMERA EFFECT";toggle.classList.toggle("active",enabled);status.textContent=enabled?"CAMERA EFFECT ARMED":"CAMERA OFFLINE";drawPreview();}
async function save(){await chrome.storage.local.set({media,enabled,interval:Number(interval.value)});update();}
filesInput.addEventListener("change",async()=>{
 const selected=Array.from(filesInput.files);if(!selected.length)return;
 const hasVideo=selected.some(f=>f.type.startsWith("video/"));
 if(hasVideo&&(selected.length!==1||!selected[0].type.startsWith("video/"))){alert("Choose one video by itself, or choose one or more images.");filesInput.value="";return;}
 const max=hasVideo?20*1024*1024:8*1024*1024;
 if(selected.some(f=>f.size>max)){alert(hasVideo?"Videos must be 20 MB or smaller.":"Each image must be 8 MB or smaller.");filesInput.value="";return;}
 media=await Promise.all(selected.map(file=>new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve({data:r.result,type:file.type,name:file.name});r.onerror=reject;r.readAsDataURL(file);})));
 await save();filesInput.value="";
});
toggle.addEventListener("click",async()=>{enabled=!enabled;await save();});
document.getElementById("clear").addEventListener("click",async()=>{media=[];enabled=false;await save();});
interval.addEventListener("input",()=>{seconds.textContent=interval.value+"s";});
interval.addEventListener("change",save);
chrome.storage.local.get(["media","images","enabled","interval"]).then(s=>{media=s.media||((s.images||[]).map((data,i)=>({data,type:"image/legacy",name:"Image "+(i+1)})));enabled=!!s.enabled;interval.value=s.interval||3;seconds.textContent=interval.value+"s";update();});
