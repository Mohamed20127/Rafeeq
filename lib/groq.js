// lib/groq.js
// Groq API client — compatible with OpenAI API

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const MODEL    = "llama-3.3-70b-versatile";

async function callGroq(system, messages) {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new Error("GROQ_API_KEY is not set");

  const res = await fetch(GROQ_URL, {
    method: "POST",
    headers: {
      "Content-Type":  "application/json",
      "Authorization": `Bearer ${key}`,
    },
    body: JSON.stringify({
      model:       MODEL,
      max_tokens:  2000,
      temperature: 0.3,   // منخفض للدقة الدينية
      top_p:       0.9,
      messages: [
        { role: "system", content: system },
        ...messages,
      ],
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Groq ${res.status}: ${err}`);
  }

  const data = await res.json();
  const text = data.choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error("Empty response from Groq");

  return {
    text,
    model:  data.model,
    usage:  data.usage,          // prompt_tokens, completion_tokens, total_tokens
    ms:     data.usage?.queue_time ? Math.round(data.usage.queue_time * 1000) : null,
  };
}

// Rate limit بسيط في الذاكرة (للـ dev — على Vercel استخدم KV)
const rateLimitStore = new Map();

function checkRateLimit(ip, max = 20, windowMs = 60000) {
  const now   = Date.now();
  const entry = rateLimitStore.get(ip) || { count: 0, reset: now + windowMs };

  if (now > entry.reset) {
    rateLimitStore.set(ip, { count: 1, reset: now + windowMs });
    return { allowed: true };
  }
  if (entry.count >= max) {
    return { allowed: false, retryAfter: Math.ceil((entry.reset - now) / 1000) };
  }
  entry.count++;
  rateLimitStore.set(ip, entry);
  return { allowed: true };
}

module.exports = { callGroq, checkRateLimit };
