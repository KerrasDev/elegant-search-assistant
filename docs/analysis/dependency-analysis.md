# تحليل الاعتماديات — Dependency Analysis
## المرحلة P01 — تحليل اعتماديات السكربت الأصلي وبيئة تشغيله

> **المصدر المرجعي:** الالتزام `be0f6bb` (وفق قرار P00) — الإصدار `2026.11.07.1`
>
> **تاريخ الإعداد:** 2026-11-27 | درجات التصنيف: مؤكد / مرجح / غير محسوم / غير مستخدم

---

## 1. قائمة الاعتماديات الإجمالية

| # | الاعتمادية | النوع | الحالة | القرار المقترح للإضافة الجديدة (توصية فقط) |
|---|---|---|---|---|
| 1 | `parallelGMxhr.js` | مكتبة خارجية `@require` | **مستخدمة** (شرطيًا) | إلغاء — غير مطلوبة في إضافة أصلية |
| 2 | `frColorPicker.js` | مكتبة مرفقة بالمستودع | **غير مستخدمة** من السكربت | عدم النقل |
| 3 | `gbCookies.js` | مكتبة مرفقة بالمستودع | **غير مستخدمة** (الوظيفة منفذة داخليًا) | عدم النقل (إعادة تنفيذ نظيفة) |
| 4 | GM APIs (10 واجهات) | بيئة مدير السكربتات | **إلزامية** | استبدال كامل بـ WebExtensions APIs |
| 5 | Trusted Types API | Web API | **إلزامية** (مع بديل رجوعي) | الحفاظ مع سياسة حقيقية |
| 6 | Navigation API / History patch | Web API | اختيارية مع بديل | الحفاظ |
| 7 | Constructable Stylesheets / adoptedStyleSheets | Web API | اختيارية مع بديل inline style | الحفاظ |
| 8 | requestAnimationFrame + performance.now | Web API | إلزامية (صنف RAF) | إعادة تقييم — قد لا تلزم |
| 9 | crypto.getRandomValues | Web API | إلزامية (الأسماء العشوائية) | الحفاظ |
| 10 | FinalizationRegistry | Web API | اختيارية (تنظيف ذاكرة) | إعادة تقييم |
| 11 | Shadow DOM (closed) | Web API | إلزامية لواجهة الأزرار | الحفاظ |
| 12 | favicon.yandex.net | خدمة شبكية خارجية | مستخدمة (الأيقونات) | استبدال بأيقونات محلية |
| 13 | s21.ax1x.com | استضافة صور خارجية | مستخدمة (احتياط) | إلغاء |
| 14 | مصادر فحص التحديث (3 نطاقات) | خدمات شبكية | مستخدمة | إلغاء — آلية تحديث المتجر |

## 2. الاعتماديات الداخلية (بين وحدات السكربت)

السكربت بنية متراصة عمدًا (monolithic) — كل وحدة تصل إلى `def` المشترك. أبرز سلاسل الاعتماد الداخلي:

```mermaid
flowchart LR
    subgraph البنية_التحتية
        GM[gmSelector GM APIs] --> DEF[def الثوابت والعشوائيات]
        TTP[initTrustedTypesPolicy] --> DEF
        RAF[صنف RAF] --> DEF
        UTIL[throttle/deBounce/sleep/qS/qA/cE] --> DEF
    end
    subgraph الميزات
        RED[إزالة التوجيه] --> UTIL & CACHE[cache مشفر]
        ADS[حجب الإعلانات] --> UTIL & SHEET[adoptedStyleSheets]
        FLT[الفلترة] --> UTIL & RED
        UI[الأزرار والنوافذ] --> TTP & RAF & SITE
        SITE[listSite/engineMap] --> DEF
        UPD[التحديثات] --> CACHE & GM
        ICON[الأيقونات] --> CACHE
    end
    DEF --> الميزات
```

**ملاحظة معمارية:** لا توجد طبقات معزولة — مثلاً `handleSuccess` (وحدة التوجيه L972) تقرأ `resultFilters` (وحدة الفلترة) مباشرة، و`processANodeURL` (الفلترة L2410) يقرأ `.filtered` الذي تُنتجه وحدة التوجيه (L974). **تداخل ميزات مقصود** لتقليل الطلبات، لكنه يضعف قابلية الاختبار المنفصل — يُعالج في معمارية P03 بـ EventBus.

## 3. الاعتماديات الخارجية (شبكية) — التفصيل

| النطاق | متى يُطلب | التوقف عند الفشل | بديل مدمج |
|---|---|---|---|
| `favicon.yandex.net/favicon/v2` | أول تشغيل / انتهاء 30 يومًا / تغيّر إصدار / وضع Debug | fallback إلى سلسلة روابط CSS (L1605) | أيقونة احتياطية |
| `update.greasyfork.org` + `raw.githubusercontent.com` + `openuserjs.org` | كل تحميل صفحة نتائج (إن لم يوجد كتم 7 أيام) | `Promise.any` — أول نجاح يكفي، وإلا خطأ console (L1724) | لا شيء (يتوقف بصمت) |
| `s21.ax1x.com` | يحمله المتصفح كصورة CSS عند فشل كل ما سبق | يُظهر URL الحي لـ Yandex كطبقة أخيرة | طبقات متعددة |
| وجهات نتائج البحث (`@connect self`) | عند فك توجيه XHR (Baidu/Bing/Yandex/Mojeek/Kagi/Google-تحويم) | `setErrorLink` — يبقي الرابط الأصلي بتنسيق تحذيري (L1009) | الحفاظ على الرابط |

**إرسال البيانات:** لا شيء في كل الطلبات (payload فارغ، Referer فقط). لا تُرسل عبارة البحث لأي خادم — مؤكد بفحص كل استدعاء `GMxmlhttpRequest` (3 مواضع: L959, L1157, L2532).

## 4. المكتبات المرفقة بالمستودع — التحليل الحاسم

### 4.1 `parallelGMxhr.js` (174 سطرًا) — **مستخدمة عبر `@require`** (مؤكد)

| البند | التفصيل |
|---|---|
| المصدر الأصلي | Tampermonkey issue #2215 (مذكور في الترويسة L2-4): حل مشكلة MV3 في كروم — إعادة توجيه يدوية `redirect:'manual'` لاستعادة التوازي في GM_xmlhttpRequest |
| شرط التفعيل | **يعمل فقط في Tampermonkey ≥ 5.3.2** (L29: `if (GM_info.scriptHandler !== "Tampermonkey" || compareVersions(...) < 0) return;`) |
| ما يعدّله | يلف `GM_xmlhttpRequest` و`GM.xmlHttpRequest` بمتابعة توجيه يدوية (L51-156) |
| لماذا يحتاجه السكربت | `parallelTasks(tasks, 10)` (L945) يطلق حتى 10 طلبات فك توجيه متوازية — بدون المكتبة تُسلسلها Tampermonkey MV3 |
| التحقق من النزاهة | SHA-256 متطابقة مع المعلنة في `@require` (توثيق P00) |
| المخاطر | منخفضة — كود Tampermonkey الرسمي الموقّع بالمحتوى؛ لكنه **ينتمي لبيئة مدير السكربتات حصريًا** |

**القرار المقترح (توصية):** إلغاء — في إضافة MV3 أصلية، `fetch` من service worker يوفر التوازي الكامل بلا حشو. **لا مكافئ مطلوب**.

### 4.2 `frColorPicker.js` (1,416 سطرًا) — **غير مستخدمة من السكربت** (مؤكد)

| الدليل | التفصيل |
|---|---|
| فحص الاستيراد | لا `@require` لها في السكربت؛ لا ذكر لأي رمز منها (`grep frColorPicker/FusedColorPicker = 0 نتائج`) |
| المستهلك الفعلي | سكربت `Font Rendering.user.js` — يحتوي نسخته المدمجة `FusedColorPicker` داخليًا (L756 في ذلك الملف) ولا يستوردها أيضًا |
| وظيفتها | منتقي ألوان رسومي Shadow-DOM (الاسم: "ColorPicker for Font Rendering (Customized)") |
| علاقتها بسكربتنا | **صفر** — إدخال ألوان التمييز عندنا عبر `prompt()` + regex (L2000-2026) |

**القرار المقترح:** عدم النقل. إن رغب المشروع الجديد بمنتقي ألوان رسومي في صفحة الإعدادات فهو Feature Enhancement يُبنى مستقلًا.

### 4.3 `gbCookies.js` (54 سطرًا) — **غير مستخدمة كملف، مستخدمة كوظيفة مكررة** (مؤكد)

| الدليل | التفصيل |
|---|---|
| عدم الاستيراد | لا `@require` لها؛ لا ذكر لـ `GBCookies` (الاسم الذي تصدّره المكتبة L53) |
| التكرار | السكربت يحمل نسخته الخاصة `manageCookies()` (L868-882) — getItem/setItem/removeItem بنفس المنطق تقريبًا (بفارق أن النسخة الداخلية لا تدعم sEnd من نوع String/Date) |
| الاستهلاك | `gbCookies = manageCookies()` (L887) — 6 مواضع استخدام (ENSEARCH قراءة، n/ECFG/preferences/olnt/method كتابة) |

**القرار المقترح:** عدم نقل الملف. الوظيفة (تفضيلات كوكيز لكل محرك) تُنقل إلى وحدة مخصصة في Content Processing Engine مع `cookies` API حيث يلزم.

## 5. تحليل واجهات UserScript Manager (GM APIs)

| الواجهة | مواضع الاستخدام | البديل في WebExtensions | ملاحظات التوافق |
|---|---|---|---|
| `GM_getValue/getValue` | 5 مواضع قراءة | `storage.local.get` (async) | مباشر |
| `GM_setValue/setValue` | 6 مواضع كتابة | `storage.local.set` | مباشر — لكن التشفير Base64 الحالي بلا قيمة أمنية حقيقية، يكفي JSON |
| `GM_deleteValue/deleteValue` | 3 مواضع | `storage.local.remove` | مباشر |
| `GM_listValues/listValues` | موضع واحد (L2502 — التفريغ الأولي) | `storage.local.get(null)` | مباشر |
| `GM_openInTab/openInTab` | 8 مواضع (تحديث/تبديل/مساعدة) | `tabs.create({url, active})` من background | **يتطلب رسائل** — content script لا يملك tabs.create |
| `GM_registerMenuCommand` | 3 قوائم (L2055-2061) | `contextMenus` + `commands` (اختصارات أصلية!) | الاختصارات الحالية Alt+E/V/B تُنقل إلى `commands` في المانيفست — أقوى وأوثق |
| `GM_xmlhttpRequest/xmlHttpRequest` | 3 دوال شبكية | `fetch` من service worker مع host_permissions | **نقطة الأثر الأكبر**: فك التوجيه عبر XHR من content script يحتاج تمريرًا للخلفية أو `declarativeNetRequest` — يُحسم في P03 |
| `GM_addElement` | iframe sandbox (L299) + حقن أنماط احتياطي (L839) | غير مطلوب — content scripts تحقن مباشرة | يبسّط البنية |
| `unsafeWindow` | ربط rAF (L430)، متغيرات صفحة Bing (L2137)، فحص Sandbox (L2550+) | غير مطلوب في MV3 (نفس عالم الصفحة للـ content script مع isolated world) | إلغاء يزيل طبقة كاملة من التعقيد (sctx/uctx/ctx الثلاثية L276-321) |
| `GM_info` | الإصدار/الاسم/الميتاداتا/مدير السكربت | `runtime.getManifest()` | أقوى — بلا وسطاء |

## 6. الاعتماديات على Web APIs — الحالة والبدائل

| API | الاستخدام | التوافق (وفق caniuse العام + التوافق المعلن للسكربت) | ملاحظة النقل |
|---|---|---|---|
| Constructable Stylesheets (`new CSSStyleSheet`) | حقن CSS (L824-846) مع بديل `GM_addElement`/style element | Chrome ≥73, Firefox ≥101 | البديل الرجوعي قائم — يُحافظ عليه |
| `Element.prototype.attachShadow` (closed) | عزل أزرار التبديل | عالمي | حفظ المرجع الأصلي (L369) لمكافحة التلاعب يُعاد تقييمه |
| Navigation API (`navigation.addEventListener`) | كشف SPA | Chrome ≥102؛ **غير متاح في Firefox** | البديل (patch pushState/replaceState L2553) قائم ومطلوب لـ Firefox |
| `navigator.userAgentData.getHighEntropyValues` | كشف المتصفل الحقيقي | Chromium فقط؛ Firefox لا يدعم | البديل (UA parsing) قائم |
| `requestIdleCallback` | جدولة زر Ecosia (L376, L2218) | عريض (Safari 16+) | بديل sleep قائم |
| `FinalizationRegistry` | تنظيف cache الذاكرة (L921) | عريض حديثًا | optional — لا يعتمد عليه منطق أساسي |
| `CSS.escape` / `:has()` في selectors | قواعد الإعلانات والفلترة | `:has()` Firefox ≥121 (Dec 2023) | **قيد توافق فعلي** يوثق في P14 |
| `performance.now` / rAF | كل المؤقتات | عالمي | — |

## 7. مخاطر الأمان والخصوصية (من زاوية الاعتماديات)

| الخطر | المصدر | التقييم |
|---|---|---|
| تنفيذ كود خارجي | `@require` parallelGMxhr | **مقبول حاليًا** (بصمة SHA-256 متحققة + مصدر رسمي)، لكنه **ممنوع بنيويًا في MV3** (سياسة الكود المستضاف عن بُعد) — الإضافة الجديدة تلغيه كليًا |
| سياسة TrustedTypes ذاتية التمرير | `initTrustedTypesPolicy` (L559-566) | توفر شكليًا — createHTML يمرر النص كما هو؛ الحماية الفعلية تأتي من escapeHTML في مواضع نصوص المستخدم (مؤكد وجوده في L2363/L1699) |
| حقن نص استجابة HTTP في DOM | L974 (`<div>${res}</div>`) | موضع XSS نظري إذا عبثت وجهة التوجيه بالاستجابة — يُعالج في P03 بـ textContent |
| كشف قائمة المحركات لخدمة Yandex | طلب الأيقونات (كل المضيفين في مسار واحد) | خصوصية متوسطة — الحل: أيقونات محلية مجمعة |
| التبعية لصورة مستضافة على ax1x.com | L380, L1605 | استضافة شخصية غير رسمية — مخطط توقف عمل يجب إزالته |
| لا HTTPS enforcement في fetchData | L957 (يحول http→https يدويًا) | مقبول — التحويل قائم |

## 8. فرص الاستبدال بواجهات Web APIs (خريطة الترحيل)

| الوظيفة الحالية | الاعتماد الحالي | البديل في MV3 |
|---|---|---|
| التخزين المشفر | GM_*Value + encrypt/decrypt | `storage.local` + `storage.session` (JSON صريح؛ التشفير اختياري ويوثق سببه إن اعتُمد) |
| فك التوجيه XHR | GM_xmlhttpRequest + parallelGMxhr + @connect self | `fetch` من service worker (parallel حقيقي) أو `declarativeNetRequest` لتتبع التوجيه بلا طلبات إضافية — قرار P03 |
| فتح تبويب | GM_openInTab | `tabs.create` عبر message passing |
| القوائم والاختصارات | GM_registerMenuCommand + keydown يدوي | `contextMenus` + `commands` (اختصارات أصلية على مستوى المتصفح) |
| فحص التحديث | 3 مصادر + إشعار مخصص | **آلية تحديث المتجر** (AMO/CWS) + `runtime.requestUpdateCheck` (Firefox) — يُلغي كل الاتصالات الخارجية |
| الأيقونات | sprite Yandex + احتياط خارجي | أيقونات مجمعة محليًا في الحزمة (18 محركًا × 32px ≈ 15KB) |
| iframe sandbox الآمن | GM_addElement (L299) | غير مطلوب — عالم معزول أصلًا في content scripts |
| كشف المتصفح | getNavigatorInfo المعقد (UA+UAD+مدير السكربت) | مبسّط جذريًا: `navigator.userAgentData` أو تجاهله (الإضافة تعرف متصفحها) |

## 9. توصيات التوافق Firefox / Chrome-Chromium (تمهيد لـ P03/P14)

| الاختلاف | الأثر | المعالجة المقترحة |
|---|---|---|
| Navigation API غير متاح في Firefox | كشف SPA | الاحتفاظ بـ patch history (كما يفعل الأصل L2553) |
| `:has()` في selectors (متأخر في Firefox) | قواعد إعلانات/فلترة | قوائم توافق تُختبر في P14؛ بدائل structural selectors |
| Service Worker vs Event Page | الخلفية | Manifest V3 للاثنين؛ `background.scripts` في Firefox MV3 مقابل `service_worker` في Chrome — طبقة Browser Adapter |
| `browser.*` promises (Firefox) مقابل `chrome.*` callbacks (Chrome) | كل استدعاءات API | WebExtension Polyfill الرسمي أو طبقة وعد داخلية — يقرر في P03 |
| `unlimitedStorage` / host_permissions الديناميكية | الأذونات | Firefox يسأل عند التثبيت؛ Chrome optional_host_permissions — يصمم في P03 |
| `declarativeNetRequest` | بديل فك التوجيه | متاح في الطرفين لكن بحدود قواعد — يقيّم في P03 |

## 10. جدول قرارات الاحتفاظ / الاستبدال / الإلغاء (توصيات للمرحلة P03 — ليست قرارات منفذة)

| الاعتمادية | القرار المقترح | المبرر (من الكود) |
|---|---|---|
| parallelGMxhr.js | **إلغاء** | artifact لبيئة Tampermonkey؛ `fetch` الأصلي يغطي التوازي |
| frColorPicker.js | **عدم نقل** | غير مستخدمة أصلًا (مؤكد) |
| gbCookies.js (الملف) | **عدم نقل** | غير مستوردة؛ الوظيفة مكررة داخليًا (L868) |
| واجهات GM العشر | **استبدال كامل** | جدول القسم 5 |
| sprite أيقونات Yandex | **استبدال** بأيقونات محلية | خصوصية + إزالة اتصال خارجي |
| أيقونة ax1x.com الاحتياطية | **إلغاء** | استضافة غير رسمية |
| مصادر فحص التحديث الثلاثة | **إلغاء** | تحديث المتجر هو القناة الموثوقة |
| مكتبة NoticeX المدمجة (L740-809) | **إعادة بناء** كوحدة UI مشتركة | تعمل جيدًا لكنها CSS مضمّن بـ 14KB — تنقل لـ Design System عربي RTL |
| صنف RAF المخصص | **إعادة تقييم** | الغاية (تحاشي مؤقتات صفحة مُعدلة) لا تلزم في عالم معزول |
| Trusted Types policy | **إعادة تصميم** | سياسة حقيقية أو الاستغناء بالحقن الآمن (textContent) |
| آلية manageCookies الداخلية | **نقل** إلى وحدة engine preferences | وظيفة أصلية قيّمة (تفضيلات 5 محركات) |

---

*كل استنتاج في هذه الوثيقة مدعوم بموضع كود من `be0f6bb` أو بأمر فحص منفذ فعليًا (grep/diff/فك Base64 بـ Python). لا يوجد تعديل على أي ملف مرجعي، ولم تُنفذ طلبات شبكة، ولم يُشغل السكربت.*
