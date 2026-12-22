const filesInput = document.getElementById("files");
const preview = document.getElementById("preview");
const ctx = preview.getContext("2d");
const count = document.getElementById("count");
const toggle = document.getElementById("toggle");
const status = document.getElementById("status");
const interval = document.getElementById("interval");
const seconds = document.getElementById("seconds");
let images = [], enabled = false, current = 0, previewTimer;
function drawPreview() {
  ctx.fillStyle="#050706";ctx.fillRect(0,0,640,360);
  if(!images.length){ctx.fillStyle="#718075";ctx.font="20px monospace";ctx.fillText("NO IMAGE SIGNAL",190,185);return;}
  const img=new Image();
  img.onload=()=>{ctx.drawImage(img,0,0,640,360);ctx.fillStyle="rgba(20,50,25,.18)";ctx.fillRect(0,0,640,360);for(let y=0;y<360;y+=4){ctx.fillStyle="rgba(0,0,0,.16)";ctx.fillRect(0,y,640,1);}};
  img.src=images[current];
}
function update(){count.textContent=images.length+" image"+(images.length===1?"":"s")+" loaded";toggle.disabled=!images.length;toggle.textContent=enabled?"DISABLE CAMERA EFFECT":"ENABLE CAMERA EFFECT";toggle.classList.toggle("active",enabled);status.textContent=enabled?"CAMERA EFFECT ARMED":"CAMERA OFFLINE";drawPreview();}
async function save(){await chrome.storage.local.set({images,enabled,interval:Number(interval.value)});update();}
filesInput.addEventListener("change",async()=>{
  const selected=Array.from(filesInput.files);
  for(const file of selected){if(!file.type.startsWith("image/"))continue;images.push(await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file);}));}
  current=0;await save();filesInput.value="";
});
toggle.addEventListener("click",async()=>{enabled=!enabled;await save();});
document.getElementById("clear").addEventListener("click",async()=>{images=[];enabled=false;await save();});
interval.addEventListener("input",()=>{seconds.textContent=interval.value+"s";});
interval.addEventListener("change",save);
chrome.storage.local.get(["images","enabled","interval"]).then(s=>{images=s.images||[];enabled=!!s.enabled;interval.value=s.interval||3;seconds.textContent=interval.value+"s";update();});