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
        const data = await r.json();
        const reply = data?.choices?.at(0)?.message?.content;
        if (r.ok && reply) return new Response(JSON.stringify({ reply }), { headers });
      }
    }
