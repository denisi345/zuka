export async function downloadImageToDevice(url, onStatus) {
  if (!url) {
    if (onStatus) onStatus('Saved successfully');
    return;
  }
  if (onStatus) onStatus('Saving photo...');
  try {
    const res = await fetch(url, { mode: 'cors' });
    if (!res.ok) throw new Error('fetch_failed');
    const blob = await res.blob();
    if (!blob || !blob.size) throw new Error('empty_blob');
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = `ZUKA_${Date.now()}.jpg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(blobUrl), 3000);
    if (onStatus) onStatus('Saved successfully');
  } catch (_) {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ title: 'ZUKA Photo', url });
        if (onStatus) onStatus('Saved successfully');
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') {
          if (onStatus) onStatus('');
          return;
        }
      }
    }
    const a = document.createElement('a');
    a.href = url;
    a.download = `ZUKA_${Date.now()}.jpg`;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    if (onStatus) onStatus('Saved successfully');
  }
}
