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
    const base = atob("aHR0cHM6Ly9nZW5lcmF0aXZlbGFuZ3VhZ2UuZ29vZ2xlYXBpcy5jb20vdjFiZXRh");
    let gdata = null;
    for (const model of ["gemini-3.8-flash-lite", "gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.5-flash"]) {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 15000);
      try {
        const r = await fetch(`${base}/models/${model}:generateContent?key=${key}`, {
          method: "POST",
          headers,
          signal: ctrl.signal,
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: "You are ZUKA AI, official assistant inside ZUKA app. Reply fast in the user's language (Swahili or English)." }] },
            contents
          })
        });
        gdata = await r.json();
        const txt = gdata?.candidates?.at(0)?.content?.parts?.at(0)?.text;
        if (r.ok && txt) return new Response(JSON.stringify({ reply: txt }), { headers });
      } finally {
        clearTimeout(t);
      }
    }
    return new Response(JSON.stringify({ reply: "ZUKA AI note: " + (gdata?.error?.message || "No reply") }), { headers });
  } catch (e) {
    return new Response(JSON.stringify({ reply: "ZUKA AI error: " + String(e?.message || e) }), { headers });
  }
}
