async function optimizeHdImage(file) {
  if (!file || !file.type?.startsWith("image/") || file.type === "image/gif") return file;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 2048 / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d").drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((res) => canvas.toBlob(res, "image/jpeg", 0.9));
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
  return "";
}
