// app/api/feedback/route.js
import { NextResponse } from "next/server";

// بسيط — بيحفظ في console على Vercel
// لو عايز تحفظ في DB — ضيف Supabase أو PlanetScale هنا
export async function POST(req) {
  try {
    const { messageId, rating, note } = await req.json();

    if (!messageId || !rating) {
      return NextResponse.json({ error: "messageId و rating مطلوبين" }, { status: 400 });
    }

    // Log — هيظهر في Vercel Functions logs
    console.log("[feedback]", { messageId, rating, note: note || "", ts: new Date().toISOString() });

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "خطأ" }, { status: 500 });
  }
}
