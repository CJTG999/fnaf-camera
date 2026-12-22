// Reads extension settings and installs the camera-feed replacement in the page's MAIN world.
async function installFnafCamera() {
  const settings = await chrome.storage.local.get(["enabled", "images", "interval"]);
  if (!settings.enabled || !settings.images?.length) return;
  try {
    await chrome.scripting.executeScript({
      target: { tabId: await getTabId() },
      world: "MAIN",
      func: (images, intervalMs) => {
        if (window.__fnafCameraInstalled) {
          window.__fnafCameraConfig = { images, intervalMs };
          return;
        }
        window.__fnafCameraInstalled = true;
        window.__fnafCameraConfig = { images, intervalMs };
        const original = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
        let fakeStream;
        let canvas, ctx, current = 0, timer;
        function makeFeed() {
          canvas = document.createElement("canvas");
          canvas.width = 640; canvas.height = 480;
          ctx = canvas.getContext("2d");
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
              // Subtle security-camera scanlines and green tint.
              ctx.fillStyle = "rgba(30,65,35,.16)"; ctx.fillRect(0,0,640,480);
              for(let y=0;y<480;y+=4){ctx.fillStyle="rgba(0,0,0,.18)";ctx.fillRect(0,y,640,1);}
            };
            img.src = cfg.images[next];
          }
          draw();
          timer = setInterval(draw, Math.max(1000, window.__fnafCameraConfig.intervalMs || 3000));
          fakeStream = canvas.captureStream(30);
        }
        navigator.mediaDevices.getUserMedia = async function(constraints) {
          if (!window.__fnafCameraConfig?.images?.length || !constraints?.video) return original(constraints);
          if (!fakeStream) makeFeed();
          if (constraints.audio) {
            try {
              const real = await original({audio: constraints.audio, video: false});
              const combined = new MediaStream([...fakeStream.getVideoTracks(), ...real.getAudioTracks()]);
              return combined;
            } catch {}
          }
          return fakeStream.clone();
        };
      },
      args: [settings.images, settings.interval * 1000]
    });
  } catch (e) { console.debug("FNAF Camera injection skipped", e); }
}
async function getTabId() { const tabs = await chrome.tabs.query({ active: true, currentWindow: true }); return tabs[0]?.id; }
installFnafCamera();
chrome.storage.onChanged.addListener(() => installFnafCamera());