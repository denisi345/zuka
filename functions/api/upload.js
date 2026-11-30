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
    return new Response(JSON.stringify({ error: "Pending part 1B" }), { status: 400 });
  } catch (err) {
    return new Response(JSON.stringify({ error: err?.message || "Failed" }), { status: 500 });
  }
}
