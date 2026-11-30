export async function uploadToR2(file, folder = "uploads") {
  if (!file) return "";
  const fd = new FormData();
  fd.append("file", file);
  fd.append("folder", folder);
  const res = await fetch("/api/upload", { method: "POST", body: fd });
  if (!res.ok) throw new Error("R2 upload failed");
  const data = await res.json();
  if (!data?.url) throw new Error("No R2 URL returned");
  return data.url;
}
