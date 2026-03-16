// Camera capture logic

const Camera = (() => {
  let stream = null;
  let capturedDataUrl = null;

  const videoEl = () => document.getElementById("camera-preview");
  const previewImg = () => document.getElementById("photo-preview-img");
  const placeholder = () => document.getElementById("photo-placeholder");
  const canvas = () => document.getElementById("capture-canvas");

  function getCapturedImage() {
    return capturedDataUrl;
  }

  function setCapturedImage(dataUrl) {
    capturedDataUrl = dataUrl;
    const img = previewImg();
    const ph = placeholder();
    const vid = videoEl();
    if (dataUrl) {
      img.src = dataUrl;
      img.style.display = "block";
      if (ph) ph.style.display = "none";
      if (vid) vid.style.display = "none";
      stopCamera();
    } else {
      img.src = "";
      img.style.display = "none";
      if (ph) ph.style.display = "flex";
    }
  }

  async function startCamera() {
    stopCamera();
    const vid = videoEl();
    const ph = placeholder();
    const img = previewImg();

    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 960 } },
      });
      vid.srcObject = stream;
      vid.style.display = "block";
      if (ph) ph.style.display = "none";
      if (img) img.style.display = "none";
      capturedDataUrl = null;
    } catch (err) {
      showToast("Camera access denied — use file upload instead", "error");
    }
  }

  function stopCamera() {
    if (stream) {
      stream.getTracks().forEach((t) => t.stop());
      stream = null;
    }
    const vid = videoEl();
    if (vid) { vid.srcObject = null; vid.style.display = "none"; }
  }

  function capturePhoto() {
    const vid = videoEl();
    const cnv = canvas();
    if (!vid || !vid.videoWidth) { showToast("Camera not ready", "error"); return; }

    const MAX = 800;
    let w = vid.videoWidth;
    let h = vid.videoHeight;
    if (w > MAX) { h = Math.round(h * MAX / w); w = MAX; }

    cnv.width = w;
    cnv.height = h;
    cnv.getContext("2d").drawImage(vid, 0, 0, w, h);
    const dataUrl = cnv.toDataURL("image/jpeg", 0.82);
    setCapturedImage(dataUrl);
    showToast("Photo captured!");
  }

  function handleFileUpload(file) {
    if (!file || !file.type.startsWith("image/")) { showToast("Please select an image file", "error"); return; }
    const reader = new FileReader();
    reader.onload = (e) => {
      setCapturedImage(e.target.result);
      showToast("Photo loaded!");
    };
    reader.readAsDataURL(file);
  }

  function reset() {
    stopCamera();
    capturedDataUrl = null;
    const img = previewImg();
    const ph = placeholder();
    if (img) { img.src = ""; img.style.display = "none"; }
    if (ph) ph.style.display = "flex";
  }

  return { startCamera, stopCamera, capturePhoto, handleFileUpload, getCapturedImage, setCapturedImage, reset };
})();
