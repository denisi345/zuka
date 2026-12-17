function triggerBlobDownload(blob, onStatus) {
  const blobUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = `ZUKA_${Date.now()}.jpg`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(blobUrl), 3000);
  if (onStatus) onStatus('Saved to device');
}

export async function downloadImageToDevice(url, onStatus) {
  if (!url) return;
  if (onStatus) onStatus('Saving photo...');
  try {
    const res = await fetch(url);
    if (res.ok) {
      const blob = await res.blob();
      if (blob && blob.size) { triggerBlobDownload(blob, onStatus); return; }
    }
  } catch (_) {}
  try {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    await new Promise((ok, err) => { img.onload = ok; img.onerror = err; img.src = url + (url.includes('?') ? '&' : '?') + 'dl=1'; });
    const c = document.createElement('canvas');
    c.width = img.naturalWidth || img.width;
    c.height = img.naturalHeight || img.height;
    c.getContext('2d').drawImage(img, 0, 0);
    const blob = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.95));
    if (blob) { triggerBlobDownload(blob, onStatus); return; }
  } catch (_) {}
  if (onStatus) onStatus('Long-press photo to save');
}
