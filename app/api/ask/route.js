// app/api/ask/route.js
import { NextResponse } from "next/server";
import { buildSystemPrompt, parseResponse, validateResponse } from "@/lib/islamicAI";
import { callGroq, checkRateLimit } from "@/lib/groq";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req) {
  try {
    // ── Rate limit by IP ──────────────────────────
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "anonymous";
    const rate = checkRateLimit(ip, 20, 60000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: `كتير أسئلة — استنّى ${rate.retryAfter} ثانية.` },
        { status: 429, headers: { "Retry-After": String(rate.retryAfter) } }
      );
    }

    // ── Parse body ────────────────────────────────
    const body = await req.json().catch(() => ({}));
    const { question, history = [], userName = "" } = body;

    if (!question?.trim()) {
      return NextResponse.json({ error: "السؤال مطلوب" }, { status: 400 });
    }
    if (question.length > 2000) {
      return NextResponse.json({ error: "السؤال طويل جداً" }, { status: 400 });
    }

    // ── Build prompt ──────────────────────────────
    const system = buildSystemPrompt(question, { name: userName });

    // ── Build messages ────────────────────────────
    const messages = [
      ...history
        .slice(-10)
        .filter(m => m.role && m.content)
        .map(m => ({ role: m.role, content: String(m.content) })),
      { role: "user", content: question },
    ];

    // ── Call Groq ─────────────────────────────────
    const { text: rawText, model, usage } = await callGroq(system, messages);

    // ── Parse + Validate ──────────────────────────
    const parsed              = parseResponse(rawText);
    const { valid, warnings } = validateResponse(parsed);

    return NextResponse.json({
      success: true,
      raw:     rawText,
      parsed,
      warnings,
      model,
      tokens: usage,
    });

  } catch (err) {
    console.error("[/api/ask]", err.message);
    return NextResponse.json(
      { error: "في مشكلة في الخادم. جرب تاني." },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json({ status: "ok", service: "rafeeq-api" });
}
