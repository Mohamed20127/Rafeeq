"use client";
import { useState, useEffect, useRef, useCallback } from "react";

// ── CONSTANTS ──────────────────────────────────────────
const C = {
  black: "#050505", crimson: "#75161b", red: "#f7262b",
  gold: "#fab006", orange: "#ef6635", ivory: "#fbeec8",
};

const SUGGESTIONS = [
  { icon: "🕌", text: "ما حكم قضاء الصلاة الفائتة؟",      cat: "ibadah" },
  { icon: "📿", text: "ما أفضل الأذكار بعد الصلاة؟",       cat: "ibadah" },
  { icon: "📖", text: "ما حكم قراءة القرآن بدون وضوء؟",    cat: "quran"  },
  { icon: "🌙", text: "ما فضل صيام الاثنين والخميس؟",      cat: "ibadah" },
  { icon: "💰", text: "ما نصاب الزكاة وكيف تُحسب؟",        cat: "ibadah" },
  { icon: "🤲", text: "كيف أتوب توبة نصوحة؟",              cat: "akhlaq" },
  { icon: "👨‍👩‍👧", text: "ما حكم طاعة الوالدين في المعصية؟", cat: "akhlaq" },
  { icon: "💍", text: "ما شروط صحة عقد الزواج؟",           cat: "muamalat"},
  { icon: "💸", text: "ما حكم الاقتراض من البنك بفائدة؟",  cat: "muamalat"},
  { icon: "🕋", text: "ما فضل الحج وهل هو فرض؟",          cat: "ibadah" },
];

const CATS = [
  { key: "all",      label: "الكل" },
  { key: "ibadah",   label: "عبادات" },
  { key: "quran",    label: "قرآن" },
  { key: "akhlaq",   label: "أخلاق" },
  { key: "muamalat", label: "معاملات" },
];

const LOAD_STEPS = ["أبحث في المصادر…", "أراجع الأدلة…", "أصيغ الجواب…"];

// ── INJECT KEYFRAMES ───────────────────────────────────
const KF = `
  @keyframes breathe  { 0%,100%{transform:scale(1);box-shadow:0 0 40px 12px rgba(250,176,6,0.22);}50%{transform:scale(1.04);box-shadow:0 0 70px 22px rgba(250,176,6,0.42);} }
  @keyframes spin     { to{transform:rotate(360deg);} }
  @keyframes fadeUp   { from{opacity:0;transform:translateY(14px);}to{opacity:1;transform:translateY(0);} }
  @keyframes slideIn  { from{opacity:0;transform:translateX(14px);}to{opacity:1;transform:translateX(0);} }
  @keyframes slideInL { from{opacity:0;transform:translateX(-14px);}to{opacity:1;transform:translateX(0);} }
  @keyframes pulse    { 0%,100%{opacity:1;}50%{opacity:0.3;} }
  @keyframes bounce3  { 0%,80%,100%{transform:scale(0.6);opacity:0.4;}40%{transform:scale(1);opacity:1;} }
  @keyframes scanGlow { 0%,100%{opacity:0.04;}50%{opacity:0.08;} }
`;
if (typeof document !== "undefined" && !document.getElementById("rq-kf")) {
  const s = document.createElement("style");
  s.id = "rq-kf"; s.textContent = KF;
  document.head.appendChild(s);
}

// ── HELPER: escape HTML ────────────────────────────────
function esc(str = "") {
  return str
    .replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/\n/g, "<br/>");
}

// ══════════════════════════════════════════════════════
// MAIN PAGE
// ══════════════════════════════════════════════════════
export default function RafeeqPage() {
  const [phase, setPhase]           = useState("home");   // home | chat
  const [messages, setMessages]     = useState([]);
  const [input, setInput]           = useState("");
  const [loading, setLoading]       = useState(false);
  const [loadStep, setLoadStep]     = useState(0);
  const [cat, setCat]               = useState("all");
  const [history, setHistory]       = useState([]);
  const [orbPulse, setOrbPulse]     = useState(false);
  const endRef                      = useRef(null);
  const inputRef                    = useRef(null);
  const stepRef                     = useRef(null);

  // ── Scroll to bottom ──────────────────────────────
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, loading]);

  // ── Loading steps animation ───────────────────────
  useEffect(() => {
    if (!loading) { clearInterval(stepRef.current); return; }
    setLoadStep(0);
    stepRef.current = setInterval(() => setLoadStep(s => (s + 1) % LOAD_STEPS.length), 1800);
    return () => clearInterval(stepRef.current);
  }, [loading]);

  // ── SEND ──────────────────────────────────────────
  const send = useCallback(async (text) => {
    const q = (text || input).trim();
    if (!q || loading) return;

    setInput("");
    setLoading(true);
    setPhase("chat");
    setOrbPulse(true);
    setTimeout(() => setOrbPulse(false), 700);

    const userMsg = { role: "user", content: q, ts: Date.now() };
    const newMsgs = [...messages, userMsg];
    setMessages(newMsgs);

    const newHistory = [...history, { role: "user", content: q }];

    try {
      const res = await fetch("/api/ask", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q, history: history.slice(-10) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "خطأ في الخادم");

      const aMsg = { role: "assistant", ts: Date.now(), ...data.parsed, raw: data.raw };
      const finalMsgs = [...newMsgs, aMsg];
      setMessages(finalMsgs);
      setHistory([...newHistory, { role: "assistant", content: data.raw }]);
    } catch (err) {
      setMessages(m => [...m, { role: "assistant", type: "normal", content: err.message || "في مشكلة. جرب تاني.", ts: Date.now() }]);
    } finally {
      setLoading(false);
      setTimeout(() => inputRef.current?.focus(), 80);
    }
  }, [input, loading, messages, history]);

  // ── Keyboard ──────────────────────────────────────
  const onKey = useCallback((e) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }
  }, [send]);

  const filtered = cat === "all" ? SUGGESTIONS : SUGGESTIONS.filter(s => s.cat === cat);

  // ══════════════════════════════════════════════════
  // RENDER
  // ══════════════════════════════════════════════════
  return (
    <div style={s.root}>
      {/* BG */}
      <div style={s.bg} />
      <div style={{ ...s.bgGlow, animation: "breathe 7s ease-in-out infinite" }} />
      <div style={s.scanlines} />

      {/* ── HOME ── */}
      {phase === "home" && (
        <div style={s.homeWrap}>
          {/* Orb */}
          <div style={s.orbWrap} onClick={() => inputRef.current?.focus()}>
            <div style={s.orbRing} />
            <div style={{ ...s.orb, animation: "breathe 4s ease-in-out infinite" }}>
              <span style={s.orbIcon}>☪</span>
            </div>
          </div>

          {/* Title */}
          <div style={{ textAlign: "center" }}>
            <h1 style={s.title}>رفيق الديني</h1>
            <p style={s.subtitle}>اسأل عن أي مسألة شرعية<br/>وهجيبلك الجواب بدليله من القرآن والسنة</p>
          </div>

          {/* Badges */}
          <div style={s.badgesRow}>
            {["قرآن كريم", "سنة نبوية", "أهل السنة"].map(b => (
              <span key={b} style={s.badge}>◆ {b}</span>
            ))}
          </div>

          {/* Categories */}
          <div style={s.catsRow}>
            {CATS.map(c => (
              <button key={c.key} style={s.catBtn(cat === c.key)}
                onClick={() => setCat(c.key)}>{c.label}</button>
            ))}
          </div>

          {/* Suggestions */}
          <div style={s.grid}>
            {filtered.map((q, i) => (
              <button key={i} style={s.card} onClick={() => send(q.text)}
                onMouseEnter={e => { e.currentTarget.style.borderColor = `${C.gold}40`; e.currentTarget.style.background = `${C.gold}08`; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = `${C.ivory}08`; e.currentTarget.style.background = `${C.ivory}04`; }}>
                <span style={{ fontSize: "1.1rem", flexShrink: 0, marginTop: 1 }}>{q.icon}</span>
                <span style={s.cardText}>{q.text}</span>
              </button>
            ))}
          </div>

          {/* Input */}
          <div style={s.homeInputWrap}>
            <textarea ref={inputRef} value={input} onChange={e => setInput(e.target.value)}
              onKeyDown={onKey} placeholder="أو اكتب سؤالك هنا…"
              style={s.homeTA} rows={2} dir="rtl" />
            <button onClick={() => send()} disabled={!input.trim()} style={s.homeBtn(!input.trim())}>
              اسأل رفيق ←
            </button>
          </div>

          <p style={s.disclaimer}>الإجابات للاسترشاد · في المسائل المهمة استشر عالماً متخصصاً</p>
        </div>
      )}

      {/* ── CHAT ── */}
      {phase === "chat" && (
        <div style={s.chatWrap}>
          {/* Header */}
          <div style={s.chatHeader}>
            <button style={s.backBtn} onClick={() => setPhase("home")}>← رجوع</button>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ ...s.chatOrb, animation: orbPulse ? "none" : "breathe 4s ease-in-out infinite" }}>☪</div>
              <div>
                <div style={s.chatTitle}>رفيق الديني</div>
                <div style={s.chatOnline}>
                  <span style={{ ...s.onlineDot, animation: "pulse 2s ease-in-out infinite" }} />
                  إجابات بمصادر موثقة
                </div>
              </div>
            </div>
            <button style={s.newBtn} onClick={() => { setMessages([]); setHistory([]); setPhase("home"); }}>
              + سؤال جديد
            </button>
          </div>

          {/* Messages */}
          <div style={s.msgs}>
            {messages.map((m, i) => <MsgBubble key={i} msg={m} />)}
            {loading && <LoadBubble step={LOAD_STEPS[loadStep]} />}
            <div ref={endRef} />
          </div>

          {/* Quick chips */}
          {!loading && messages.length < 6 && (
            <div style={s.chips}>
              {SUGGESTIONS.slice(0, 4).map((q, i) => (
                <button key={i} style={s.chip} onClick={() => send(q.text)}
                  onMouseEnter={e => { e.currentTarget.style.color = C.gold; e.currentTarget.style.borderColor = `${C.gold}30`; }}
                  onMouseLeave={e => { e.currentTarget.style.color = `${C.ivory}55`; e.currentTarget.style.borderColor = `${C.ivory}10`; }}>
                  {q.icon} {q.text}
                </button>
              ))}
            </div>
          )}

          {/* Disclaimer */}
          <div style={s.chatDisc}>الإجابات للاسترشاد · في الطلاق والميراث والحدود استشر عالماً متخصصاً</div>

          {/* Input */}
          <div style={s.inputArea}>
            <div style={s.inputRow}>
              <textarea ref={inputRef} value={input} onChange={e => setInput(e.target.value)}
                onKeyDown={onKey} placeholder="اسأل سؤالاً آخر…"
                style={s.chatTA} rows={1} disabled={loading} dir="rtl" />
              <button onClick={() => send()} disabled={loading || !input.trim()} style={s.sendBtn(loading || !input.trim())}>
                {loading ? <span style={{ animation: "spin 1s linear infinite", display: "inline-block" }}>⟳</span> : "↑"}
              </button>
            </div>
            <p style={s.inputHint}>Enter للإرسال · كل إجابة مستنِدة للقرآن والسنة</p>
          </div>
        </div>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════
// MESSAGE BUBBLE
// ══════════════════════════════════════════════════════
function MsgBubble({ msg }) {
  const [fbSent, setFbSent] = useState(null);

  const sendFb = async (rating) => {
    setFbSent(rating);
    await fetch("/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messageId: `msg_${msg.ts}`, rating }),
    }).catch(() => {});
  };

  if (msg.role === "user") {
    return (
      <div style={{ ...s.row, flexDirection: "row-reverse", animation: "slideIn 0.3s ease" }}>
        <div style={s.userBubble}>{msg.content}</div>
      </div>
    );
  }

  if (msg.type === "normal") {
    return (
      <div style={{ ...s.row, animation: "slideInL 0.3s ease" }}>
        <div style={s.avatar}>ر</div>
        <div style={s.normalBubble}>{msg.content}</div>
      </div>
    );
  }

  // Fatwa card
  return (
    <div style={{ ...s.row, alignItems: "flex-start", animation: "slideInL 0.3s ease" }}>
      <div style={{ ...s.avatar, marginTop: 4 }}>ر</div>
      <div style={s.fatwaCard}>

        {msg.hukm && (
          <>
            <Section bg={`linear-gradient(135deg,${C.crimson}30,${C.gold}12)`}>
              <Label color={C.gold}>⚖ الحكم الشرعي</Label>
              <div style={{ fontSize: "clamp(0.9rem,2vw,1rem)", fontWeight: 700, lineHeight: 1.5, color: C.ivory, direction: "rtl" }}>
                {msg.hukm}
              </div>
            </Section>
            <Divider />
          </>
        )}

        {msg.daleelQuran && (
          <>
            <Section bg={`${C.gold}07`}>
              <Label color={C.gold}>📖 الدليل من القرآن</Label>
              <Daleel>{msg.daleelQuran}</Daleel>
            </Section>
            <Divider />
          </>
        )}

        {msg.daleelHadith && (
          <>
            <Section bg={`${C.gold}05`}>
              <Label color={`${C.gold}cc`}>📜 الدليل من السنة</Label>
              <Daleel>{msg.daleelHadith}</Daleel>
            </Section>
            <Divider />
          </>
        )}

        {msg.scholars && (
          <>
            <Section bg={`${C.ivory}04`}>
              <Label color={`${C.ivory}50`}>🎓 أقوال العلماء</Label>
              <Daleel>{msg.scholars}</Daleel>
            </Section>
            <Divider />
          </>
        )}

        {msg.sharh && (
          <Section bg={`${C.ivory}04`}>
            <Label color={`${C.ivory}35`}>💬 التفصيل</Label>
            <div style={{ fontSize: "0.88rem", lineHeight: 1.7, color: `${C.ivory}bb`, direction: "rtl", whiteSpace: "pre-wrap" }}>
              {msg.sharh}
            </div>
          </Section>
        )}

        {msg.khilaf && (
          <>
            <Divider />
            <Section bg={`${C.orange}07`}>
              <Label color={C.orange}>⚖ خلاف العلماء</Label>
              <div style={{ fontSize: "0.86rem", lineHeight: 1.65, color: `${C.ivory}88`, direction: "rtl", whiteSpace: "pre-wrap" }}>
                {msg.khilaf}
              </div>
            </Section>
          </>
        )}

        {msg.note && (
          <div style={{ background: `${C.orange}08`, borderTop: `1px solid ${C.orange}15`, padding: "10px 15px", display: "flex", gap: 8, alignItems: "flex-start" }}>
            <span style={{ color: C.orange, fontSize: "0.8rem", flexShrink: 0 }}>⚠</span>
            <span style={{ fontSize: "0.8rem", lineHeight: 1.5, color: `${C.ivory}70`, direction: "rtl" }}>{msg.note}</span>
          </div>
        )}

        <div style={{ background: `${C.gold}09`, borderTop: `1px solid ${C.gold}12`, padding: "8px 15px", textAlign: "center" }}>
          <span style={{ fontFamily: "'Amiri','Cairo',serif", fontSize: "0.9rem", color: `${C.gold}80` }}>
            {msg.allah || "والله أعلم، وبالله التوفيق"}
          </span>
        </div>

        {/* Footer: time + feedback */}
        <div style={{ background: "rgba(5,5,5,0.5)", padding: "5px 14px 8px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: "0.5rem", color: `${C.ivory}20`, fontFamily: "'Sora',sans-serif" }}>
            {new Date(msg.ts).toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" })}
          </span>
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <span style={{ fontSize: "0.58rem", color: `${C.ivory}22`, fontFamily: "'Sora',sans-serif" }}>مفيدة؟</span>
            {fbSent ? (
              <span style={{ fontSize: "0.65rem", color: C.gold }}>{fbSent === "accurate" ? "✓ شكراً" : "تم الإبلاغ"}</span>
            ) : (
              <>
                <FbBtn onClick={() => sendFb("accurate")}>✓</FbBtn>
                <FbBtn onClick={() => sendFb("inaccurate")}>✗</FbBtn>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function LoadBubble({ step }) {
  return (
    <div style={{ ...s.row, animation: "fadeUp 0.3s ease" }}>
      <div style={s.avatar}>ر</div>
      <div style={{ background: `${C.ivory}05`, border: `1px solid ${C.ivory}09`, borderRadius: "4px 18px 18px 18px", padding: "11px 16px", display: "flex", alignItems: "center", gap: 10 }}>
        <div style={{ display: "flex", gap: 4 }}>
          {[0,1,2].map(j => (
            <div key={j} style={{ width: 6, height: 6, borderRadius: "50%", background: C.gold, opacity: 0.6, animation: `bounce3 1.4s ease-in-out ${j*0.2}s infinite` }} />
          ))}
        </div>
        <span style={{ fontSize: "0.82rem", color: `${C.ivory}50`, fontFamily: "'Cairo',sans-serif" }}>{step}</span>
      </div>
    </div>
  );
}

// ── Small shared components ────────────────────────────
function Section({ bg, children }) {
  return <div style={{ background: bg, padding: "13px 15px" }}>{children}</div>;
}
function Label({ color, children }) {
  return <div style={{ fontFamily: "'Sora',sans-serif", fontSize: "0.58rem", letterSpacing: "0.22em", color, marginBottom: 6 }}>{children}</div>;
}
function Daleel({ children }) {
  return <div style={{ fontFamily: "'Amiri','Cairo',serif", fontSize: "0.9rem", lineHeight: 1.85, color: `${C.ivory}cc`, direction: "rtl", whiteSpace: "pre-wrap" }}>{children}</div>;
}
function Divider() {
  return <div style={{ height: 1, background: `${C.ivory}08` }} />;
}
function FbBtn({ onClick, children }) {
  return (
    <button onClick={onClick} style={{ padding: "2px 8px", borderRadius: 8, border: `1px solid ${C.ivory}12`, background: "none", color: `${C.ivory}40`, fontSize: "0.65rem", fontFamily: "'Sora',sans-serif", transition: "all 0.2s" }}
      onMouseEnter={e => { e.currentTarget.style.color = C.gold; e.currentTarget.style.borderColor = `${C.gold}30`; }}
      onMouseLeave={e => { e.currentTarget.style.color = `${C.ivory}40`; e.currentTarget.style.borderColor = `${C.ivory}12`; }}>
      {children}
    </button>
  );
}

// ══════════════════════════════════════════════════════
// STYLES
// ══════════════════════════════════════════════════════
const s = {
  root: { width: "100vw", height: "100vh", background: C.black, fontFamily: "'Cairo',sans-serif", color: C.ivory, overflow: "hidden", display: "flex", flexDirection: "column", direction: "rtl", position: "relative" },
  bg: { position: "fixed", inset: 0, zIndex: 0, pointerEvents: "none", background: `radial-gradient(ellipse 80% 50% at 50% 110%,${C.crimson}35 0%,transparent 60%),radial-gradient(ellipse 50% 40% at 10% 10%,${C.crimson}15 0%,transparent 50%)` },
  bgGlow: { position: "fixed", inset: 0, zIndex: 0, pointerEvents: "none", background: `radial-gradient(ellipse 40% 28% at 50% 50%,${C.gold}06 0%,transparent 65%)` },
  scanlines: { position: "fixed", inset: 0, zIndex: 1, pointerEvents: "none", backgroundImage: "repeating-linear-gradient(0deg,transparent,transparent 2px,rgba(5,5,5,0.04) 2px,rgba(5,5,5,0.04) 4px)", opacity: 0.45 },

  homeWrap: { flex: 1, overflowY: "auto", padding: "26px 18px 22px", display: "flex", flexDirection: "column", alignItems: "center", gap: 18, position: "relative", zIndex: 10 },
  orbWrap:  { position: "relative", width: 110, height: 110, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", flexShrink: 0 },
  orbRing:  { position: "absolute", inset: -10, borderRadius: "50%", border: `1px solid ${C.gold}20`, borderTopColor: `${C.gold}50`, animation: "spin 8s linear infinite" },
  orb:      { width: 90, height: 90, borderRadius: "50%", background: `radial-gradient(ellipse 60% 55% at 35% 30%,${C.gold}cc 0%,${C.crimson} 60%,${C.black} 100%)`, display: "flex", alignItems: "center", justifyContent: "center" },
  orbIcon:  { fontSize: "2.2rem", color: C.ivory, filter: "drop-shadow(0 0 8px rgba(251,238,200,0.6))" },

  title:    { fontFamily: "'Cairo',sans-serif", fontSize: "clamp(1.9rem,5vw,2.7rem)", fontWeight: 900, background: `linear-gradient(135deg,${C.ivory} 30%,${C.gold} 100%)`, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", textAlign: "center", lineHeight: 1.2 },
  subtitle: { fontFamily: "'Cairo',sans-serif", fontSize: "clamp(0.85rem,2vw,1rem)", color: `${C.ivory}50`, textAlign: "center", lineHeight: 1.7, fontWeight: 300, marginTop: 8 },

  badgesRow: { display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center" },
  badge:     { display: "flex", alignItems: "center", gap: 5, fontSize: "0.68rem", color: `${C.ivory}50`, background: `${C.gold}08`, border: `1px solid ${C.gold}18`, borderRadius: 20, padding: "4px 12px" },

  catsRow: { display: "flex", gap: 7, overflowX: "auto", width: "100%", paddingBottom: 2 },
  catBtn:  (a) => ({ padding: "7px 14px", borderRadius: 20, flexShrink: 0, border: `1px solid ${a ? C.gold+"50" : C.ivory+"10"}`, background: a ? `${C.gold}14` : `${C.ivory}04`, color: a ? C.gold : `${C.ivory}45`, fontFamily: "'Cairo',sans-serif", fontSize: "0.78rem", fontWeight: a ? 700 : 400, transition: "all 0.2s ease" }),

  grid:     { display: "grid", gridTemplateColumns: "repeat(2,1fr)", gap: 9, width: "100%", maxWidth: 420 },
  card:     { background: `${C.ivory}04`, border: `1px solid ${C.ivory}08`, borderRadius: 14, padding: "12px 14px", textAlign: "right", display: "flex", alignItems: "flex-start", gap: 8, transition: "all 0.2s ease" },
  cardText: { fontFamily: "'Cairo',sans-serif", fontSize: "0.8rem", color: `${C.ivory}78`, lineHeight: 1.4, textAlign: "right" },

  homeInputWrap: { width: "100%", maxWidth: 420, display: "flex", flexDirection: "column", gap: 8 },
  homeTA:        { width: "100%", background: `${C.ivory}06`, border: `1px solid ${C.ivory}14`, borderRadius: 14, padding: "12px 16px", fontSize: "0.92rem", lineHeight: 1.5, outline: "none", resize: "none", direction: "rtl", color: C.ivory },
  homeBtn:       (d) => ({ width: "100%", padding: 13, borderRadius: 14, background: d ? `${C.ivory}08` : `linear-gradient(135deg,${C.crimson},${C.gold}85)`, border: `1px solid ${d ? C.ivory+"10" : C.gold+"35"}`, color: d ? `${C.ivory}30` : C.ivory, fontFamily: "'Cairo',sans-serif", fontSize: "1rem", fontWeight: 700, transition: "all 0.3s ease", boxShadow: d ? "none" : `0 4px 20px ${C.gold}20` }),
  disclaimer:    { fontFamily: "'Sora',sans-serif", fontSize: "0.62rem", color: `${C.ivory}20`, textAlign: "center" },

  chatWrap:   { flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", position: "relative", zIndex: 10 },
  chatHeader: { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 16px", background: "rgba(5,5,5,0.9)", backdropFilter: "blur(20px)", borderBottom: `1px solid ${C.ivory}07`, flexShrink: 0 },
  backBtn:    { background: "none", border: `1px solid ${C.ivory}12`, borderRadius: 10, padding: "5px 12px", fontSize: "0.78rem", color: `${C.ivory}50`, fontFamily: "'Cairo',sans-serif" },
  chatOrb:    { width: 36, height: 36, borderRadius: "50%", background: `radial-gradient(circle at 35% 30%,${C.gold}cc,${C.crimson})`, boxShadow: `0 0 14px ${C.gold}40`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.1rem" },
  chatTitle:  { fontFamily: "'Cairo',sans-serif", fontSize: "0.95rem", fontWeight: 700, color: C.ivory },
  chatOnline: { fontFamily: "'Sora',sans-serif", fontSize: "0.6rem", color: C.gold, display: "flex", alignItems: "center", gap: 4 },
  onlineDot:  { width: 5, height: 5, borderRadius: "50%", background: C.gold, display: "inline-block", boxShadow: `0 0 5px ${C.gold}` },
  newBtn:     { background: `${C.gold}10`, border: `1px solid ${C.gold}25`, borderRadius: 10, padding: "5px 12px", fontSize: "0.78rem", color: C.gold, fontFamily: "'Cairo',sans-serif" },

  msgs: { flex: 1, overflowY: "auto", padding: "16px 14px", display: "flex", flexDirection: "column", gap: 14 },
  row:  { display: "flex", gap: 8, alignItems: "flex-end" },

  avatar:      { width: 30, height: 30, borderRadius: "50%", background: `radial-gradient(circle at 35% 30%,${C.gold}cc,${C.crimson})`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Cairo',sans-serif", fontSize: "0.75rem", fontWeight: 700, color: C.ivory, flexShrink: 0, boxShadow: `0 0 10px ${C.gold}30`, marginBottom: 4 },
  userBubble:  { maxWidth: "76%", background: `linear-gradient(135deg,${C.crimson}cc,${C.gold}25)`, border: `1px solid ${C.gold}25`, borderRadius: "18px 4px 18px 18px", padding: "11px 15px", fontFamily: "'Cairo',sans-serif", fontSize: "0.9rem", lineHeight: 1.6, direction: "rtl" },
  normalBubble:{ maxWidth: "82%", background: `${C.ivory}06`, border: `1px solid ${C.ivory}10`, borderRadius: "4px 18px 18px 18px", padding: "11px 15px", fontFamily: "'Cairo',sans-serif", fontSize: "0.9rem", lineHeight: 1.65, direction: "rtl", whiteSpace: "pre-wrap" },
  fatwaCard:   { maxWidth: "90%", border: `1px solid ${C.gold}18`, borderRadius: 18, overflow: "hidden", backdropFilter: "blur(12px)" },

  chips:    { padding: "8px 14px 4px", display: "flex", gap: 7, overflowX: "auto", flexShrink: 0 },
  chip:     { background: `${C.ivory}04`, border: `1px solid ${C.ivory}10`, borderRadius: 20, padding: "5px 12px", fontFamily: "'Cairo',sans-serif", fontSize: "0.72rem", color: `${C.ivory}55`, whiteSpace: "nowrap", flexShrink: 0, transition: "all 0.2s ease" },
  chatDisc: { padding: "4px 14px", fontFamily: "'Cairo',sans-serif", fontSize: "0.6rem", color: `${C.ivory}18`, textAlign: "center", lineHeight: 1.5, background: "rgba(5,5,5,0.6)", flexShrink: 0 },

  inputArea: { padding: "8px 13px 13px", borderTop: `1px solid ${C.ivory}07`, background: "rgba(5,5,5,0.92)", backdropFilter: "blur(20px)", flexShrink: 0 },
  inputRow:  { display: "flex", gap: 8, alignItems: "flex-end", background: `${C.ivory}05`, border: `1px solid ${C.gold}20`, borderRadius: 14, padding: "7px 7px 7px 14px" },
  chatTA:    { flex: 1, background: "none", border: "none", outline: "none", resize: "none", color: C.ivory, fontFamily: "'Cairo',sans-serif", fontSize: "0.9rem", lineHeight: 1.5, minHeight: 22, maxHeight: 100, overflowY: "auto", direction: "rtl" },
  sendBtn:   (d) => ({ width: 36, height: 36, borderRadius: "50%", background: d ? `${C.ivory}08` : `linear-gradient(135deg,${C.crimson},${C.gold}85)`, border: "none", color: C.ivory, fontSize: "1rem", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, opacity: d ? 0.3 : 1, transition: "all 0.3s ease", boxShadow: d ? "none" : `0 2px 12px ${C.gold}30` }),
  inputHint: { fontFamily: "'Sora',sans-serif", fontSize: "0.52rem", color: `${C.ivory}15`, textAlign: "center", marginTop: 5, letterSpacing: "0.1em" },
};
