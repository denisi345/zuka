async function optimizeHdImage(file) {
  if (!file || !file.type?.startsWith("image/") || file.type === "image/gif") return file;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d").drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((res) => canvas.toBlob(res, "image/jpeg", 0.82));
    return blob ? new File([blob], file.name.replace(/\.[^.]+$/, ".jpg"), { type: "image/jpeg" }) : file;
  } catch (_) { return file; }
}

export async function uploadToR2(rawFile, folder = "uploads", onProgress) {
  if (!rawFile) return "";
  const file = await optimizeHdImage(rawFile);
  if (file.size <= 20 * 1024 * 1024) {
    if (onProgress) onProgress(35);
    const fd = new FormData();
    fd.append("file", file);
    fd.append("folder", folder);
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    if (!res.ok) throw new Error("R2 upload failed");
    const data = await res.json();
    if (onProgress) onProgress(100);
    return data.url;
  }
  const init = await (await fetch("/api/upload?action=mpu-create", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ filename: file.name, contentType: file.type, folder }) })).json();
  const cs = 10 * 1024 * 1024, tot = Math.ceil(file.size / cs), parts = [];
  let idx = 0, cnt = 0; const w = async () => { while (idx < tot) { const i = idx++; const b = await file.slice(i * cs, (i + 1) * cs).arrayBuffer(); parts[i] = await (await fetch(`/api/upload?action=mpu-part&uploadId=${encodeURIComponent(init.uploadId)}&key=${encodeURIComponent(init.key)}&partNumber=${i + 1}`, { method: "POST", body: b })).json(); if (onProgress) onProgress(Math.round((++cnt / tot) * 95)); } }; await Promise.all([w(), w(), w()]);
  const done = await (await fetch("/api/upload?action=mpu-complete", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ uploadId: init.uploadId, key: init.key, parts }) })).json();
  if (onProgress) onProgress(100); return done.url;
}
