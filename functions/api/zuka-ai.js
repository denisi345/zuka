export async function onRequestPost(context) {
  const headers = { "Content-Type": "application/json" };
  try {
    const key = (context.env.GEMINI_API_KEY || context.env.VITE_GEMINI_API_KEY || "").trim();
    if (!key) return new Response(JSON.stringify({ reply: "GEMINI_API_KEY missing" }), { headers });
    const body = await context.request.json();
    const raw = (Array.isArray(body.messages) ? body.messages : []).filter((m) => m && m.id !== "ai-welcome").slice(-10);
    const contents = raw.map((m) => ({
      role: m.sender_id === "zuka-ai" ? "model" : "user",
      parts: m.imageBase64 ? [{ inlineData: { mimeType: m.imageMime || "image/jpeg", data: m.imageBase64 } }, { text: m.content || "Analyze" }] : [{ text: String(m.content || "Habari") }]
    }));
    if (contents.at(0)?.role === "model") contents.shift();
