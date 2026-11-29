export async function onRequestPost(context) {
  const headers = { "Content-Type": "application/json" };
  try {
    const groqKey = (context.env.GROQ_API_KEY || "").trim();
    if (!groqKey) return new Response(JSON.stringify({ reply: "GROQ_API_KEY haijaonekana kwenye Cloudflare." }), { headers });
    const body = await context.request.json();
    const raw = (Array.isArray(body.messages) ? body.messages : []).filter((m) => m && m.id !== "ai-welcome").slice(-10);
    const msgs = [
      { role: "system", content: "You are ZUKA AI, official assistant inside ZUKA app. Reply fast and smartly in the user's language (Swahili or English)." },
      ...raw.map((m) => ({ role: m.sender_id === "zuka-ai" ? "assistant" : "user", content: String(m.content || "Habari") }))
    ];
    let lastErr = "No reply";
    for (const model of ["llama-3.3-70b-versatile", "meta-llama/llama-4-scout-17b-16e-instruct", "qwen/qwen3-32b", "openai/gpt-oss-20b"]) {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 10000);
      try {
        const r = await fetch(["https://api.", "groq.com", "/openai/v1/", "chat/completions"].join(""), {
          method: "POST",
          headers: { ...headers, Authorization: `Bearer ${groqKey}` },
          signal: ctrl.signal,
          body: JSON.stringify({ model, messages: msgs, max_tokens: 700, temperature: 0.7 })
        });
        const txt = await r.text();
        let data = {};
        try { data = JSON.parse(txt); } catch (_) {}
        const reply = data?.choices?.at(0)?.message?.content;
        if (r.ok && reply) return new Response(JSON.stringify({ reply }), { headers });
        lastErr = data?.error?.message || `Status ${r.status}: ${txt.slice(0, 120)}`;
      } catch (e) {
        lastErr = String(e?.message || e);
      } finally {
        clearTimeout(t);
      }
    }
    return new Response(JSON.stringify({ reply: "Groq note: " + lastErr }), { headers });
  } catch (e) {
    return new Response(JSON.stringify({ reply: "ZUKA AI error: " + String(e?.message || e) }), { headers });
  }
}
