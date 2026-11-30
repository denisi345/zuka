export async function onRequestPost({ request, env }) {
  try {
    if (!env.MEDIA_BUCKET) {
      return new Response(JSON.stringify({ error: "MEDIA_BUCKET binding missing" }), { status: 500, headers: { "Content-Type": "application/json" } });
    }
    const formData = await request.formData();
    const file = formData.get("file");
    const folder = String(formData.get("folder") || "uploads").replace(/[^a-zA-Z0-9_-]/g, "");
    if (!file || typeof file === "string") {
      return new Response(JSON.stringify({ error: "No file provided" }), { status: 400, headers: { "Content-Type": "application/json" } });
    }
    const ext = (file.name && file.name.includes(".")) ? file.name.split(".").pop().toLowerCase().replace(/[^a-z0-9]/g, "") : "bin";
    const key = `${folder}/${Date.now()}_${Math.random().toString(36).slice(2, 10)}.${ext}`;
    const contentType = file.type || "application/octet-stream";

    await env.MEDIA_BUCKET.put(key, await file.arrayBuffer(), {
      httpMetadata: {
        contentType,
        cacheControl: "public, max-age=31536000, immutable"
      }
    });

    const baseUrl = String(env.R2_PUBLIC_URL || "").replace(/\/+$/, "");
    const url = baseUrl ? `${baseUrl}/${key}` : `/api/media/${key}`;
    return new Response(JSON.stringify({ url, key }), {
      status: 200,
      headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" }
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err?.message || "Upload failed" }), { status: 500, headers: { "Content-Type": "application/json" } });
  }
}
