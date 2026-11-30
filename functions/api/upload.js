export async function onRequestPost({ request, env }) {
  try {
    if (!env.MEDIA_BUCKET) return new Response(JSON.stringify({ error: "MEDIA_BUCKET missing" }), { status: 500 });
    const urlObj = new URL(request.url);
    const action = urlObj.searchParams.get("action") || "single";
    const baseUrl = String(env.R2_PUBLIC_URL || "").replace(/\/+$/, "");

    if (action === "mpu-create") {
      const { filename, contentType, folder } = await request.json();
      const safeFolder = String(folder || "uploads").replace(/[^a-zA-Z0-9_-]/g, "");
      const ext = (filename && filename.includes(".")) ? filename.split(".").pop().toLowerCase().replace(/[^a-z0-9]/g, "") : "mp4";
      const key = `${safeFolder}/${Date.now()}_${Math.random().toString(36).slice(2, 10)}.${ext}`;
      const mpu = await env.MEDIA_BUCKET.createMultipartUpload(key, {
        httpMetadata: { contentType: contentType || "video/mp4", cacheControl: "public, max-age=31536000, immutable" }
      });
      return new Response(JSON.stringify({ uploadId: mpu.uploadId, key }), { status: 200, headers: { "Content-Type": "application/json" } });
    }
        if (action === "mpu-part") {
      const mpu = env.MEDIA_BUCKET.resumeMultipartUpload(urlObj.searchParams.get("key"), urlObj.searchParams.get("uploadId"));
      const p = await mpu.uploadPart(Number(urlObj.searchParams.get("partNumber")), await request.arrayBuffer());
      return new Response(JSON.stringify({ partNumber: p.partNumber, etag: p.etag }), { status: 200, headers: { "Content-Type": "application/json" } });
    }
    if (action === "mpu-complete") {
      const { uploadId, key, parts } = await request.json();
      await env.MEDIA_BUCKET.resumeMultipartUpload(key, uploadId).complete(parts);
      return new Response(JSON.stringify({ url: baseUrl ? `${baseUrl}/${key}` : `/api/media/${key}`, key }), { status: 200, headers: { "Content-Type": "application/json" } });
    }
    const fd = await request.formData();
    const file = fd.get("file");
    const folder = String(fd.get("folder") || "uploads").replace(/[^a-zA-Z0-9_-]/g, "");
    if (!file || typeof file === "string") return new Response(JSON.stringify({ error: "No file" }), { status: 400 });
    const ext = (file.name && file.name.includes(".")) ? file.name.split(".").pop().toLowerCase().replace(/[^a-z0-9]/g, "") : "bin";
    const key = `${folder}/${Date.now()}_${Math.random().toString(36).slice(2, 10)}.${ext}`;
    await env.MEDIA_BUCKET.put(key, await file.arrayBuffer(), { httpMetadata: { contentType: file.type || "application/octet-stream", cacheControl: "public, max-age=31536000, immutable" } });
    return new Response(JSON.stringify({ url: baseUrl ? `${baseUrl}/${key}` : `/api/media/${key}`, key }), { status: 200, headers: { "Content-Type": "application/json" } });
  } catch (err) {
    return new Response(JSON.stringify({ error: err?.message || "Failed" }), { status: 500 });
  }
}
