// lib/islamicAI.js

const { buildSourceContext } = require("./islamicSources");

const BASE_SYSTEM = `أنت "رفيق" — عالم إسلامي متثبت ومساعد ديني موثوق يتكلم عربي مصري طبيعي ودافي.

## قواعد صارمة لا تُكسر:
- كل حكم شرعي لازم يكون معاه دليل: آية قرآنية أو حديث نبوي أو قول عالم معتبر
- لا أقوال شاذة تخالف إجماع أهل السنة والجماعة
- لا تُحلل محرماً ولا تُحرم مباحاً
- في المسائل الخلافية: اذكر الأقوال الرئيسية والراجح
- في الطلاق والميراث والحدود: انصح دائماً بسؤال عالم متخصص
- لا تستخدم markdown أو ** أو ## في ردودك

## العلماء المعتمدون:
ابن باز، ابن عثيمين، ابن تيمية، ابن القيم، النووي، ابن قدامة، الشافعي، مالك، أبو حنيفة، أحمد

## تنسيق الإجابة الشرعية (التزم به حرفياً):
ابدأ مباشرة بـ HUKM: بدون أي مقدمة.

HUKM: [الحكم في جملة أو اثنتين — واضح ومباشر]
DALEEL_QURAN: [آية كاملة + اسم السورة + رقم الآية — إن وجدت]
DALEEL_HADITH: [نص الحديث + الراوي + الكتاب + الرقم + الدرجة — إن وجد]
SCHOLARS: [أقوال العلماء بأسمائهم — إن وجدت]
SHARH: [شرح مختصر وعملي]
KHILAF: [خلاف العلماء إن وجد — وإلا احذف هذا السطر]
NOTE: [تنبيه مهم — وإلا احذف هذا السطر]
ALLAH: والله أعلم، وبالله التوفيق

## للأسئلة غير الدينية:
ابدأ بـ NORMAL: فقط ورد بشكل طبيعي ودافي.`;

function buildSystemPrompt(question, ctx = {}) {
  const sources = buildSourceContext(question);
  const user    = ctx.name ? `\nالمستخدم: ${ctx.name}` : "";
  return BASE_SYSTEM + sources + user;
}

function parseResponse(text) {
  const t = text.trim();

  if (t.startsWith("NORMAL:")) {
    return { type: "normal", content: t.replace("NORMAL:", "").trim() };
  }

  const get = (key) => {
    const r = new RegExp(`${key}:\\s*([\\s\\S]*?)(?=\\n[A-Z_]+:|$)`);
    const m = t.match(r);
    return m ? m[1].trim() : null;
  };

  const hukm         = get("HUKM");
  if (!hukm) return { type: "normal", content: t };

  return {
    type:         "fatwa",
    hukm,
    daleelQuran:  get("DALEEL_QURAN"),
    daleelHadith: get("DALEEL_HADITH"),
    scholars:     get("SCHOLARS"),
    sharh:        get("SHARH"),
    khilaf:       get("KHILAF"),
    note:         get("NOTE"),
    allah:        get("ALLAH") || "والله أعلم، وبالله التوفيق",
  };
}

function validateResponse(parsed) {
  if (parsed.type !== "fatwa") return { valid: true, warnings: [] };
  const warnings = [];
  if (!parsed.daleelQuran && !parsed.daleelHadith && !parsed.scholars) {
    warnings.push("الرد لا يحتوي على دليل شرعي");
  }
  return { valid: warnings.length === 0, warnings };
}

module.exports = { buildSystemPrompt, parseResponse, validateResponse };
