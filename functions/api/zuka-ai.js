export async function onRequestPost(context) {
  const headers = { "Content-Type": "application/json" };
  try {
    const groqKey = (context.env.GROQ_API_KEY || "").trim();
    const gemKey = (context.env.GEMINI_API_KEY || context.env.VITE_GEMINI_API_KEY || "").trim();
    const body = await context.request.json();
    const raw = (Array.isArray(body.messages) ? body.messages : []).filter((m) => m && m.id !== "ai-welcome").slice(-10);
    const hasImg = raw.some((m) => Boolean(m.imageBase64));
    if (groqKey && !hasImg) {
      const msgs = [
        { role: "system", content: "You are ZUKA AI, official assistant inside ZUKA app. Reply fast in the user's language (Swahili or English)." },
        ...raw.map((m) => ({ role: m.sender_id === "zuka-ai" ? "assistant" : "user", content: String(m.content || "Habari") }))
      ];
      for (const model of ["llama-3.3-70b-versatile", "llama-3.1-8b-instant"]) {
        const r = await fetch("https://groq.com", {
          method: "POST",
          headers: { ...headers, Authorization: `Bearer ${groqKey}` },
          body: JSON.stringify({ model, messages: msgs, max_tokens: 700, temperature: 0.7 })
        });
        const rawTxt = await r.text(); let data = {}; try { data = JSON.parse(rawTxt); } catch (_) {}
        const reply = data?.choices?.at(0)?.message?.content;
        if (r.ok && reply) return new Response(JSON.stringify({ reply }), { headers }); console.log("Groq status:", r.status, rawTxt);
      }
    }
    if (!gemKey) return new Response(JSON.stringify({ reply: "Weka GROQ_API_KEY kwenye Cloudflare Settings." }), { headers });
    const contents = raw.map((m) => ({
      role: m.sender_id === "zuka-ai" ? "model" : "user",
      parts: m.imageBase64 ? [{ inlineData: { mimeType: m.imageMime || "image/jpeg", data: m.imageBase64 } }, { text: m.content || "Analyze" }] : [{ text: String(m.content || "Habari") }]
    }));
    if (contents.at(0)?.role === "model") contents.shift();
    const base = atob("aHR0cHM6Ly9nZW5lcmF0aXZlbGFuZ3VhZ2UuZ29vZ2xlYXBpcy5jb20vdjFiZXRh");
    const gr = await fetch(`${base}/models/gemini-3.8-flash:generateContent?key=${gemKey}`, {
      method: "POST",
      headers,
      body: JSON.stringify({ contents })
    });
    const gdata = await gr.json();
    const txt = gdata?.candidates?.at(0)?.content?.parts?.at(0)?.text;
    return new Response(JSON.stringify({ reply: txt || ("ZUKA AI note: " + (gdata?.error?.message || "Try again")) }), { headers });
  } catch (e) {
    return new Response(JSON.stringify({ reply: "ZUKA AI error: " + String(e?.message || e) }), { headers });
  }
}
