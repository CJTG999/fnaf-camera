chrome.runtime.onMessage.addListener((message, sender) => {
  if (message.type !== "FNAF_CAMERA_CONFIG" || !sender.tab?.id) return;
  chrome.scripting.executeScript({
    target: { tabId: sender.tab.id },
    world: "MAIN",
    func: (images, intervalMs) => {
      if (window.__fnafCameraInstalled) {
        window.__fnafCameraConfig = { images, intervalMs };
        return;
      }
      window.__fnafCameraInstalled = true;
      window.__fnafCameraConfig = { images, intervalMs };
      const original = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
      let fakeStream, current = 0;
      function makeFeed() {
        const canvas = document.createElement("canvas");
        canvas.width = 640; canvas.height = 480;
        const ctx = canvas.getContext("2d");
        function draw() {
          const cfg = window.__fnafCameraConfig;
          if (!cfg?.images?.length) return;
          let next = Math.floor(Math.random() * cfg.images.length);
          if (cfg.images.length > 1 && next === current) next = (next + 1) % cfg.images.length;
          current = next;
          const img = new Image();
          img.onload = () => {
            ctx.fillStyle = "#000"; ctx.fillRect(0,0,640,480);
            const scale = Math.max(640/img.width, 480/img.height);
            const w = img.width*scale, h = img.height*scale;
            ctx.drawImage(img,(640-w)/2,(480-h)/2,w,h);
            ctx.fillStyle = "rgba(30,65,35,.16)"; ctx.fillRect(0,0,640,480);
            for(let y=0;y<480;y+=4){ctx.fillStyle="rgba(0,0,0,.18)";ctx.fillRect(0,y,640,1);}
          };
          img.src = cfg.images[next];
        }
        draw();
        setInterval(draw, Math.max(1000, window.__fnafCameraConfig.intervalMs || 3000));
        fakeStream = canvas.captureStream(30);
      }
      navigator.mediaDevices.getUserMedia = async function(constraints) {
        if (!window.__fnafCameraConfig?.images?.length || !constraints?.video) return original(constraints);
        if (!fakeStream) makeFeed();
        if (constraints.audio) {
          try {
            const real = await original({audio: constraints.audio, video: false});
            return new MediaStream([...fakeStream.getVideoTracks(), ...real.getAudioTracks()]);
          } catch {}
        }
        return fakeStream.clone();
      };
    },
    args: [message.images, message.interval * 1000]
  }).catch(console.error);
});
