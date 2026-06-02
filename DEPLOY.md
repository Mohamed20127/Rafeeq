# Deploy رفيق الديني على Vercel
## من الكود للإنتاج في 10 دقايق

---

## الخطوة ١ — احصل على Groq API Key (مجاناً)

١. اذهب لـ https://console.groq.com
٢. سجّل حساب جديد أو ادخل بـ Google
٣. اضغط **API Keys** من القائمة الجانبية
٤. اضغط **Create API Key**
٥. انسخ الـ key — هيبدأ بـ `gsk_`

---

## الخطوة ٢ — ارفع الكود على GitHub

```bash
# ١. إنشاء repo جديد على github.com
# ٢. ارفع الكود

cd rafeeq-vercel
git init
git add .
git commit -m "initial commit"
git remote add origin https://github.com/USERNAME/rafeeq-islamic.git
git push -u origin main
```

---

## الخطوة ٣ — Deploy على Vercel

١. اذهب لـ https://vercel.com
٢. سجّل دخول بـ GitHub
٣. اضغط **Add New Project**
٤. اختار الـ repo اللي رفعته
٥. في **Environment Variables** أضف:

```
GROQ_API_KEY = gsk_xxxxxxxxxxxxxxxx
```

٦. اضغط **Deploy**

خلاص — هيبنيه في دقيقة تقريباً.

---

## الخطوة ٤ — تجربة محلية (اختياري)

```bash
# ١. نسخ الـ env
cp .env.local.example .env.local
# ٢. حط الـ key في .env.local
# GROQ_API_KEY=gsk_xxxxxxxxxxxxxxxx

# ٣. تثبيت packages
npm install

# ٤. تشغيل
npm run dev
# افتح http://localhost:3000
```

---

## هيكل المشروع

```
rafeeq-vercel/
├── app/
│   ├── page.js              ← الـ Frontend كامل (React)
│   ├── layout.js            ← HTML wrapper + fonts
│   ├── globals.css          ← Global styles
│   └── api/
│       ├── ask/route.js     ← POST /api/ask — السؤال الرئيسي
│       └── feedback/route.js← POST /api/feedback — التقييم
├── lib/
│   ├── groq.js              ← Groq API client
│   ├── islamicAI.js         ← System prompt + parser
│   └── islamicSources.js    ← قاعدة المصادر الدينية
├── .env.local               ← API keys (لا ترفعه)
├── vercel.json              ← Vercel config
└── package.json
```

---

## بعد الـ Deploy

الـ URL بتاعك:
```
https://rafeeq-islamic.vercel.app
```

لو حبيت domain مخصص:
- Vercel Dashboard → Settings → Domains → أضف domain بتاعك

---

## مراقبة الاستخدام

**Vercel Dashboard:**
- Functions → شوف الـ logs وأي errors
- Analytics → عدد الزيارات

**Groq Console:**
- https://console.groq.com → Usage → شوف استهلاك الـ tokens

---

## التكاليف

| الخدمة | المجاني |
|--------|---------|
| Vercel Hobby | مجاني تماماً |
| Groq Free | 14,400 requests/يوم — كافي جداً |

**للإنتاج الكبير:**
- Vercel Pro: $20/شهر
- Groq Paid: $0.59/مليون token (رخيص جداً)

---

## لو واجهت مشكلة

**Build error:**
```bash
npm run build
# شوف الـ error محلياً أسهل
```

**API error:**
- Vercel Dashboard → Functions → Logs
- تأكد إن GROQ_API_KEY اتحط صح في Environment Variables

**GROQ_API_KEY مش شغال:**
- تأكد إنه يبدأ بـ `gsk_`
- تأكد ما فيش مسافة قبله أو بعده
