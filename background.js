chrome.runtime.onMessage.addListener((message,sender)=>{
 if(message.type!=="FNAF_CAMERA_CONFIG"||!sender.tab?.id)return;
 chrome.scripting.executeScript({
  target:{tabId:sender.tab.id},world:"MAIN",
  func:(media,intervalMs)=>{
   if(window.__fnafCameraInstalled){window.__fnafCameraConfig={media,intervalMs};return;}
   window.__fnafCameraInstalled=true;window.__fnafCameraConfig={media,intervalMs};
   const original=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
   let fakeStream=null,videoElement=null,frameHandle=null;
   function paintOverlay(ctx){ctx.fillStyle="rgba(30,65,35,.16)";ctx.fillRect(0,0,640,480);for(let y=0;y<480;y+=4){ctx.fillStyle="rgba(0,0,0,.18)";ctx.fillRect(0,y,640,1);}}
   function drawImage(ctx,src){ctx.fillStyle="#000";ctx.fillRect(0,0,640,480);const w=src.videoWidth||src.naturalWidth||src.width,h=src.videoHeight||src.naturalHeight||src.height;if(!w||!h)return;const scale=Math.max(640/w,480/h),dw=w*scale,dh=h*scale;ctx.drawImage(src,(640-dw)/2,(480-dh)/2,dw,dh);paintOverlay(ctx);}
   function makeFeed(){
    const canvas=document.createElement("canvas");canvas.width=640;canvas.height=480;const ctx=canvas.getContext("2d");
    const first=window.__fnafCameraConfig.media[0];
    if(first.type.startsWith("video/")){
     videoElement=document.createElement("video");videoElement.muted=true;videoElement.loop=true;videoElement.playsInline=true;videoElement.autoplay=true;videoElement.src=first.data;
     videoElement.addEventListener("loadeddata",()=>{const render=()=>{if(videoElement&&!videoElement.paused){drawImage(ctx,videoElement);frameHandle=requestAnimationFrame(render);}};videoElement.play().then(render).catch(console.error);});
    }else{
     const list=window.__fnafCameraConfig.media;
     const images=list.map(item=>{const img=new Image();img.src=item.data;return img;});
     let current=0,burstTimer=null,cycleTimer=null;
     const paint=()=>{if(images[current]?.complete)drawImage(ctx,images[current]);};
     const pickDifferent=()=>{if(images.length<2)return current;let next;do{next=Math.floor(Math.random()*images.length);}while(next===current);return next;};
     const rapidShuffle=()=>{
      if(images.length<2)return;
      let frames=0;
      const fast=setInterval(()=>{current=pickDifferent();paint();if(++frames>=9)clearInterval(fast);},75);
     };
     images[0].addEventListener("load",paint);paint();
     const schedule=()=>{cycleTimer=setTimeout(()=>{rapidShuffle();burstTimer=setTimeout(schedule,Math.max(1000,intervalMs||3000));},Math.max(1000,intervalMs||3000));};
     schedule();
    }
    fakeStream=canvas.captureStream(30);
   }
   navigator.mediaDevices.getUserMedia=async function(constraints){
    if(!window.__fnafCameraConfig?.media?.length||!constraints?.video)return original(constraints);
    if(!fakeStream)makeFeed();
    if(constraints.audio){try{const real=await original({audio:constraints.audio,video:false});return new MediaStream([...fakeStream.getVideoTracks(),...real.getAudioTracks()]);}catch{}}
    return fakeStream.clone();
   };
  },args:[message.media,message.interval*1000]
 }).catch(console.error);
});