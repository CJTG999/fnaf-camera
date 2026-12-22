async function installFnafCamera(){
 const settings=await chrome.storage.local.get(["enabled","media","images","interval"]);
 const media=settings.media||((settings.images||[]).map((data,i)=>({data,type:"image/legacy",name:"Image "+(i+1)})));
 if(!settings.enabled||!media.length)return;
 chrome.runtime.sendMessage({type:"FNAF_CAMERA_CONFIG",media,interval:settings.interval||3});
}
installFnafCamera();
chrome.storage.onChanged.addListener(()=>installFnafCamera());