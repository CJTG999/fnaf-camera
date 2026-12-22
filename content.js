async function installFnafCamera() {
  const settings = await chrome.storage.local.get(["enabled", "images", "interval"]);
  if (!settings.enabled || !settings.images?.length) return;
  chrome.runtime.sendMessage({
    type: "FNAF_CAMERA_CONFIG",
    images: settings.images,
    interval: settings.interval || 3
  });
}
installFnafCamera();
chrome.storage.onChanged.addListener(() => installFnafCamera());