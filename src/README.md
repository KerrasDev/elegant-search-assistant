# بنية المصدر — الطبقات وقواعد الاستيراد (P05-T002)

المرجع الحاكم: `docs/architecture/p03-update-dependencies.md` (القواعد G1–G6 وقوائم §5).
آلية الفحص: `npm run check:deps` — سكربت DFS بلا اعتماديات (بديل مؤقت لحين حسم D-13).

| الطبقة | المسؤولية | يُسمح لها باستيراد |
|---|---|---|
| `domain/` | النماذج والعقود النقية وسجل المحركات — TS خالص قابل للاختبار في Node بلا أي WebExtensions/DOM (G1) | domain فقط |
| `application/` | حالات الاستخدام والخدمات + المنافذ Ports التي تملكها (G3) | application, domain, shared |
| `infrastructure/` | تنفيذ المنافذ: تخزين ورسائل ومحوّل متصفح — **الموضع الوحيد** المسموح فيه `browser.` / `chrome.` | infrastructure, application (المنافذ), domain, shared |
| `browser/` | التكامل: Content Script Controller والخلفية — يستدعي خدمات التطبيق (G2) | browser, infrastructure, application, domain, shared |
| `presentation/` | مكونات الواجهة — بلا منطق نتائج (G4)؛ تواصلها عبر أحداث `esa-*` المخصصة | presentation, shared |
| `shared/` | أنواع وثوابت وأخطاء مشتركة — لا تعتمد على أي طبقة فوقها | shared فقط |

## نقطتا الربط Composition Root (قرار §3 من المرجع — منفذان لا أكثر)

- `browser/content-entry.ts` — سياق الصفحة (يربط CSC وخدماتها).
- `browser/background.ts` — سياق الخلفية (يربط BGC والمزودات).

تُنشآن في مهمتهما (T006) — لا تُنشئ ملفات الآن لمجرد ملء الهيكل.

## ممنوع إطلاقًا (يفحص آليًا عبر check-deps)

- أي اعتمادية خارجية (صفر Runtime — D-01).
- Domain ← أي شيء خارجه، أو أي رمز `browser.` / `chrome.` / `document.` / `window.` / `navigator.`.
- واجهات `browser.` / `chrome.` خارج `infrastructure/`.
- application ← infrastructure تنفيذًا مباشرًا (عبر Port المعلن فقط — G3).
- استيراد ملف محرك `domain/engines/*` من غير Registry.
- أي دورة استيراد على مستوى الوحدات (G5).

## تفسيرات موثقة (القوائم في §5 لم تذكر shared صراحة)

- `shared/` مسموح استيراده من الجميع (هو القاع المشترك)، وهو نفسه لا يستورد سوى نفسه.
- `infrastructure` قد تستورد أنواع `domain` عند تنفيذ المنافذ (قراءة تعريفات).
