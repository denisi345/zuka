export async function onRequestPost(context) {
  const headers = { "Content-Type": "application/json" };
  try {
    const groqKey = (context.env.GROQ_API_KEY || "").trim();
    if (!groqKey) return new Response(JSON.stringify({ reply: "GROQ_API_KEY missing" }), { headers });
    const body = await context.request.json();
    const raw = (Array.isArray(body.messages) ? body.messages : []).filter((m) => m && m.id !== "ai-welcome").slice(-10);
    const msgs = [
      { role: "system", content: "You are ZUKA AI, a highly accurate, intelligent assistant inside the ZUKA app. Think carefully before replying so you NEVER confuse Swahili words or make factual mistakes (for example, vitunguu saumu is garlic grown in soil, never seaweed). Answer accurately in natural, fluent Swahili or English matching the user. Use clean short paragraphs without markdown tables or hashtags, using **bold** for headings and key terms like Meta AI. Keep every reply concise, direct, and under 120 words, always finishing your final sentence completely." },
      ...raw.map((m) => ({ role: m.sender_id === "zuka-ai" ? "assistant" : "user", content: String(m.content || "Habari") }))
    ];
    const url = ["https://api.", "groq.com", "/openai/v1/", "chat/completions"].join("");
    let lastErr = "No reply";
    for (const model of ["llama-3.3-70b-versatile", "openai/gpt-oss-120b", "openai/gpt-oss-20b"]) {
      const r = await fetch(url, {
        method: "POST",
        headers: { ...headers, Authorization: `Bearer ${groqKey}` },
        body: JSON.stringify({ model, messages: msgs, max_tokens: 1200, temperature: 0.3 })
      });
      const txt = await r.text();
      let data = {};
      try { data = JSON.parse(txt); } catch (_) {}
      let reply = data?.choices?.at(0)?.message?.content;
      if (r.ok && reply) {
        reply = reply.replace(/<think>[\s\S]*?<\/think>/g, "").replace(/^#+\s*/gm, "").trim();
        return new Response(JSON.stringify({ reply }), { headers });
      }
      lastErr = data?.error?.message || lastErr;
    }
    return new Response(JSON.stringify({ reply: "ZUKA AI note: " + lastErr }), { headers });
  } catch (e) {
    return new Response(JSON.stringify({ reply: "ZUKA AI error: " + String(e?.message || e) }), { headers });
  }
}
