# تحليل الوظائف الأصلية — Original Functionality Analysis
## المرحلة P01 — تحليل السكربت الأصلي `Google & Baidu Switcher.user.js`

> **المشروع:** إعادة هندسة "Elegant Search Engine Assistant" وتحويله إلى إضافة متصفح عربية مستقلة (Elegant Search Assistant)
>
> **المصدر المرجعي:** الالتزام `be0f6bb` (وفق قرار P00) — الإصدار `2026.11.07.1` — 2,565 سطرًا / 231,607 بايت
>
> **تاريخ الإعداد:** 2026-11-27 | **منهجية الإثبات:** كل استنتاج مدعوم برقم سطر من المصدر ودرجة ثقة (مؤكد/مرجح/غير محسوم/غير مستخدم)

---

## 1. معلومات المصدر والإصدار

| البند | القيمة | الدليل |
|---|---|---|
| اسم السكربت الداخلي | `Google & baidu Switcher (ALL in One)` | L4 |
| الاسم المستعار | `Search Engine Assistant` (مفكوك من Base64: `U2VhcmNo...`) | L375 → فك ناجح |
| الإصدار | `2026.11.07.1` | L8 |
| المطور | F9y4ng | L9 |
| الترخيص | GPL-3.0-only | L270 |
| نقطة التشغيل | `@run-at document-start` | L272 |
| التوافق المعلن | Chrome/Edge ≥88, Firefox ≥78, Opera ≥75, Safari ≥14 | L266-269 |

## 2. نطاق التحليل ومنهجيته

- قراءة كاملة للسلكربت (2,565 سطرًا) عبر تتبع تسلسلي من نقطة الدخول حتى نهاية التنفيذ.
- فك جميع السلاسل المشفرة Base64 (بصريًا عبر Python، بدون تنفيذ أي كود من المصدر).
- تتبع استدعاءات الدوال يدويًا وبناء خريطة العلاقات (القسم 4).
- جرد آلي لأحداث DOM والمراقبين والمؤقتات عبر `grep` مع تحقق يدوي من السياق.
- لم تُنفذ أي طلبات شبكة ولم يُشغل السكربت في متصفح — تحليل ساكن فقط.

## 3. نظرة عامة على بنية السكربت

السكربت **IIFE متداخل من 5 طبقات** يعمل كوحدة واحدة:

```text
الطبقة 0 (L276-321): إعداد بيئة التنفيذ - سياقات متعددة (ctx/uctx/sctx)، مصفوفة رموز عشوائية mS، 
                      استنساخ آمن للكائنات sP، اعتراض history API، فحص توفر localStorage.
الطبقة 1 (L322):    الدالة الرئيسية searchEngineAssistant - تعريف GM APIs والثوابت def.
الطبقة 2 (L719):    التهيئة غير المتزامنة - تعريف مفاتيح التخزين، نظام cache، صنف NoticeX للإشعارات.
الطبقة 3 (L884):    منطق الميزات - إزالة التوجيه، حجب الإعلانات، تعريفات المحركات listSite.
الطبقة 4 (L1172):   الخصائص الحية - engineMap، searchProperties، الإعدادات، الواجهات، الفلترة، التحديثات.
الطبقة 5 (L2467):   العملية الرئيسية - تشغيل المراقب، فحص التحديث، القوائم.
```

**نقطة الدخول الفعلية وتسلسل التشغيل (مؤكد):**

1. `@run-at document-start` → يُنفذ قبل بناء DOM.
2. L423: `checkRedundantScript()` — منع التشغيل المزدوج (علامة `gb-init-once` على `<html>`).
3. L566/L2540: `initTrustedTypesPolicy()` — إنشاء سياسة Trusted Types قبل أي حقن HTML.
4. L719-721: قراءة `sessionStorage["__Navigation#INFO__"]` أو حساب معلومات المتصفح `getNavigatorInfo()`.
5. L884-887: تحميل الإعدادات `getConfigureData()` + الفلاتر `getResultFilterData()`.
6. L2467-2471 (العملية الرئيسية):
   - `searchButtonAndStylesObserve()` — تشغيل MutationObserver الرئيسي.
   - الخروج إذا لم تكن النافذة العلوية (`!CUR_WINDOW_TOP`).
   - `parseUpdateInformatio(getUpdateInformation(...))` — فحص التحديث.
   - `showSystemInfo()` — معلومات النظام في Console.
   - `insertMenus()` — تسجيل قوائم مدير السكربتات.
   - `requestIconsForScriptUpdate()` — تحديث الأيقونات عند تغير الإصدار.
7. كل تغيير DOM → `processMainThreadTasks()` (L2442) — قلب السكربت النابض.

## 4. خريطة الوحدات والدوال (Function Map)

### 4.1 البنية التحتية (الطبقات 0-2)

| الدالة | السطر | الوظيفة | يستدعيها |
|---|---|---|---|
| `gmSelector(rec)` | L469 | موحّد وصول GM APIs مع بدائل localStorage | كل مستخدمي GM_* (L331-333) |
| `__console(action, msg)` | L483 | logging مُنسف بأيقونات | DEBUG/ERROR/COUNT، showSystemInfo |
| `checkLocalChineseLanguage()` | L494 | `IS_CHN` — تبديل لغة الواجهة صيني/إنجليزي | كل نصوص الواجهة الثنائية |
| `qS / qA` | L499/503 | querySelector آمن | معظم الكود |
| `cE(nodeName, attrs)` | L515 | createElement مع سمات | إنشاء كل العناصر |
| `encrypt / decrypt` | L535/539 | btoa/atob + encodeURIComponent | كل قراءة/كتابة تخزين |
| `generateRandomString(l,t,p)` | L544 | أسماء عشوائية للأصناف والمعرفات (الحماية من التضارب) | تهيئة `def` (L347-420) |
| `initTrustedTypesPolicy()` | L559 | سياسة Trusted Types لتمرير createHTML | كل حقن innerHTML |
| `checkRedundantScript()` | L568 | كشف التثبيت المزدوج + تحذير وضع content | نقطة الدخول L423 |
| `getNavigatorInfo()` | L582 | كشف المتصفح/المحرك الحقيقي (يكتشف انتحال UA) | التهيئة L721 |
| `getLocationInfo()` | L671 | بروتوكول/مضيف/مسار/هل النافذة علوية | `CUR_HOST_NAME` المستخدم في engineMap |
| `getMetaValue(str)` | L675 | قراءة قيم من كتلة الميتاداتا | curVersion، scriptName، URLs |
| `setDebuggerMode()` | L684 | تفعيل Debug إذا `?whoami=Rjl5NG5n` (مفكوك: "F9y4ng" مشفر) | التهيئة + تحديث الأيقونات |
| `sleep / throttle / deBounce` | L688-711 | أدوات توقيت (كلها فوق rAF المخصص) | كل العمليات المتكررة |
| `safeRemoveNode(expr)` | L713 | حذف عناصر آمن | حجب الإعلانات، تنظيف الواجهة |
| صنف `RAF` | L427-464 | setTimeout/setInterval مبني على requestAnimationFrame | rAF (L468) — **مؤكد** |
| صنف `NoticeX` | L740-809 | نظام إشعارات كامل (toast) بـ 9 أنواع ردود | GMnotification (L2535) |
| `cache` | L727-738 | تخزين GM بقيمة انتهاء صلاحية + تشفير | الأيقونات والتحديثات |

### 4.2 محرك اكتشاف وتعريف المحركات (الطبقة 4)

| الكائن/الدالة | السطر | الوظيفة |
|---|---|---|
| `listSite` | L1173-1546 | **تعريفات 18 محركًا** — المصدر الوحيد للحقيقة |
| `engineMap` | L1556-1575 | خرائط regex للمضيف → siteType (اكتشاف المحرك) |
| `searchProperties` | L1577-1585 | 12 محدد إدخال + 7 مفاتيح استعلام |
| `findCurrentSite()` | L1639 | مطابقة `CUR_HOST_NAME` مع engineMap |
| `updateSiteInformation()` | L1647 | اسم المحرك الحالي + بناء `selectedSite` (زرّا التبديل) |
| `getQueryString()` | L1616 | استخراج عبارة البحث (من input أولًا ثم URL) |
| `checkIndexPage()` | L1625 | هل الصفحة الرئيسية (بدون نتائج)؟ |
| `getSecurityPolicy()` | L1629 | صفحات محظورة لأسباب أمنية (خرائط Google/Bing، ترجمة Sogou...) |

### 4.3 وحدات الميزات

| الميزة | الدوال الأساسية | الأسطر |
|---|---|---|
| إزالة التوجيه | `parsingAntiRedirect`, `parsingAntiRedirectForGoogle`, `advancedAntiRedirection`, `getXHRDecodeURI`, `getNoneXHRDecodeURI`, `getNodeDecodeURI`, `getRealUrl`, `fetchData`, `setRealLink`, `handleSuccess/Error/DuplicateLinksError`, `parallelTasks` | 889-1099 |
| حجب الإعلانات | `parseAntiAdvertising`, `AdvancedAntiAdvertising`, `siteAdblockHandlers` (Bing/Yandex/So360/Ecosia/DDG/Qwant) | 1101-1146 |
| الفلترة | `filterSearchResults(Process)`, `matchFilters`, `processMatchedItem`, `processANodeURL`, `buildSelectors`, `handleRemainingResults`, `showEmptyNotice`, `getDecodeURI` | 2351-2433 |
| التمييز | **CSS فقط عبر** `def.var.hlstyle` (L1613) + `insertStyle()` (L2296) — لا معالجة DOM | 1613, 2296-2298 |
| الواجهة | `insertButtons`, `applyButtons`, `addSearchButtonEvent`, `scrollDetect`, `setupScrollButton`, `siteConfigMap` | 2122-2349 |
| الإعدادات | `setConfigure` (addAction), `saveConfigureData`, `submitKeywordColor`, `showCustomColor` | 1768-2053 |
| الفلاتر UI | `filterResult` (addAction), `saveFilterResultData`, `addInputEventOnTextarea` | 1869-1973 |
| التحديثات | `fetchUpdateResponse`, `extractVersion/Notes`, `generateUpdateList/HTML`, `showNewUpdateNotify`, `preInstall`, `requestIconsForScriptUpdate` | 1150-1170, 1662-1726, 2460-2463 |
| الأيقونات | `fetchAndCacheRemoteIcons`, `updateToRequestIcon`, `requestRemoteIcon` (L2517) | 1161-1170, 1655-1660, 2517-2534 |

### 4.4 مخطط علاقات الدوال (Mermaid)

```mermaid
flowchart TD
    EP["نقطة الدخول document-start"] --> CRS["checkRedundantScript"]
    CRS --> TTP["initTrustedTypesPolicy"]
    TTP --> INIT["التهيئة: getNavigatorInfo + getConfigureData + getResultFilterData"]
    INIT --> MAIN["العملية الرئيسية L2467"]
    MAIN --> OBS["searchButtonAndStylesObserve<br/>MutationObserver + navigation/pushState"]
    MAIN --> UPD["parseUpdateInformatio"]
    MAIN --> MENU["insertMenus + insertHotkey"]
    MAIN --> ICONS["requestIconsForScriptUpdate"]
    OBS --> PMT["processMainThreadTasks (throttle 50ms)"]
    PMT --> STYLE["insertStyle / insertCSS"]
    PMT --> ADS["antiAdsFn → parseAntiAdvertising"]
    PMT --> BTN["insertButtons → applyButtons<br/>→ addSearchButtonEvent"]
    PMT --> FLT["filterSearchResults → matchFilters"]
    PMT --> RED["antiRedirectFn → parsingAntiRedirect"]
    RED --> XHR["getXHRDecodeURI → fetchData<br/>→ GMxmlhttpRequest"]
    RED --> NOXHR["getNoneXHRDecodeURI<br/>(فك محلي بدون شبكة)"]
    UPD --> FUR["fetchUpdateResponse<br/>3 مصادر Promise.any"]
    FUR --> NOTIFY["showNewUpdateNotify → preInstall<br/>→ GMopenInTab"]
    ICONS --> RIC["requestRemoteIcon<br/>→ favicon.yandex.net"]
    BTN --> SWITCH["تبديل المحرك:<br/>webURL/imageURL + getQueryString<br/>→ top.location أو GMopenInTab"]
```

## 5. تحليل التمويه وفك الترميز

### 5.1 جرد تقنيات التمويه

| التقنية | الموضع | الغرض | درجة الخطورة على التحليل |
|---|---|---|---|
| Base64 + URI encoding (`encrypt/decrypt`) | L535-542 | حماية القيم المخزنة وإخفاء الروابط | منخفضة — فُككت جميعها |
| أسماء أصناف/معرفات عشوائية | L347-420 (`generateRandomString`) | منع تضارب CSS مع صفحات المحركات | منخفضة |
| رموز Unicode mathematical (𝚁𝚂...) | L2550 (mS) | مصدر حروف للأسماء العشوائية | منخفضة |
| `\u` escapes لسلاسل قصيرة | متفرقة (L685, L917, L1126...) | إخفاء كلمات مفتاحية | منخفضة |
| بادئة `a0` + Base64 لروابط حقيقية | L917, L1005 (`gd-real-href`) | حفظ الرابط الأصلي لـ Bing/Google | موثقة أدناه |

### 5.2 السلاسل المفكوكة (مؤكد — فُككت بـ Python دون تنفيذ)

| السلسلة المشفرة | الموضع | النص المفكوك | النوع |
|---|---|---|---|
| `U2VhcmNoJTIwRW5naW5l...` | L375 | `Search Engine Assistant` | اسم |
| `aHR0cHMlM0ElMkYlMkZmYXZpY29u...` | L379 | `https://favicon.yandex.net/favicon/v2` | **رابط أيقونات خارجي** |
| `aHR0cHMlM0ElMkYlMkZzMjEuYXgxeC5jb20...` | L380 | `https://s21.ax1x.com/2025/07/20/pV8eLi6.png` | **رابط أيقونة احتياطي خارجي** |
| `aHR0cHMlM0ElMkYlMkZnaXRodWI...` | L381 | `https://github.com/F9y4ng/GreasyFork-Scripts/issues` | رابط الدعم |
| `aHR0cHMlM0ElMkYlMkZmOXk0bmc...` | L382 | `https://f9y4ng.github.io/GreasyFork-Scripts/` | الصفحة الرئيسية |
| `\u0052\u006a\u006c\u0035...` | L685 | `Rjl5NG5n` (قيمة `?whoami=` لتفعيل Debug) | مفتاح تصحيح |
| `aHR0cHMlM0ElMkYlMkZ` + 3 أجزاء | L2489-2493 | مصادر فحص التحديث (القسم 15) | **روابط شبكة** |

**ملاحظة أمنية:** لا توجد سلاسل تعليمات تنفيذية مشفرة — كلها روابط وأسماء ونصوص واجهة. **مؤكد**.

## 6. قائمة الوظائف الفعلية (Master Table)

| # | الوظيفة | الدوال المسؤولة | المدخلات | المخرجات | الاعتماديات | الحالة |
|---|---|---|---|---|---|---|
| 1 | اكتشاف المحرك الحالي | `findCurrentSite` (L1639) + `engineMap` (L1556) | `location.hostname` | `{currentSite, listCurrentSite}` | regex على 17 نمط مضيف | مؤكد |
| 2 | استخراج عبارة البحث | `getQueryString` (L1616) | قيم input / معاملات URL | عبارة مشفرة URL | 12 محدد إدخال + 7 مفاتيح | مؤكد |
| 3 | تبديل المحرك (زرّا التبديل) | `addSearchButtonEvent` (L2337) | نقرة زر + عبارة البحث | تنقل `top.location` أو `GMopenInTab` | `selectedSite` (أول محركين مفضلين) | مؤكد |
| 4 | تبديل المحرك (قائمة "أين تذهب؟") | `setupClickEventOnCard` (L1975) + `addAction.listEngine` (L1861) | نقرة بطاقة محرك | تنقل بنفس آلية #3 | قائمة 17 محركًا + مراعاة البحث بالصور | مؤكد |
| 5 | اختيار 3 محركات مفضلة | `addAction.setConfigure` (L1768) + `addCardClickEvent` (L1990) | نقرة بطاقة اختيار | `selectedEngine: [id,id,id]` في التخزين | قائمة المحركات الثابتة | مؤكد |
| 6 | تمييز الكلمات المفتاحية | `insertStyle` (L2296) + `def.var.hlstyle` (L1613) | `keywords` selector لكل محرك + لونان | قاعدة CSS على عناصر em/b/mark | CSS فقط — **لا DOM traversal** | مؤكد |
| 7 | تخصيص ألوان التمييز | `submitKeywordColor` (L2000) | إدخال `prompt()` مزدوج (FG/BG) | `customColor` في التخزين | regex تحقق HEX/RGB/RGBA | مؤكد |
| 8 | إزالة إعادة التوجيه (محلية) | `getNoneXHRDecodeURI` (L1060) + `getNodeDecodeURI` (L1040) | رابط النتيجة | رابط مباشر | فك Base64 (Bing u=)، dataset (Sogou/So360)، decodeURIComponent متكرر (Toutiao/Yahoo) | مؤكد |
| 9 | إزالة إعادة التوجيه (شبكية XHR) | `getXHRDecodeURI` (L1067) + `fetchData` (L956) + `getRealUrl` (L962) | رابط إعادة توجيه | رابط نهائي من finalUrl/Location/نص الاستجابة | `GMxmlhttpRequest` + parallelTasks (حد 10 متوازٍ) | مؤكد |
| 10 | سلوك فتح الروابط | `updateNodeAttributes` (L898) | خيارات useNewTab/forceSelf/forceNewTab/cleanAttr | سمات target + مستمعات click | `validateOptions` (L891) | مؤكد |
| 11 | حجب الإعلانات (CSS) | `parseAntiAdvertising` (L1135) | selectors لكل محرك | ورقة أنماط `display:none` | `updateAdoptedStyleSheets` + حذف عقد اختياري | مؤكد |
| 12 | حجب الإعلانات (عميق DOM) | `siteAdblockHandlers` (L1103) | عناصر نتائج | إخفاء/حذف + **نقر أزرار إغلاق** | computedStyle (Bing)، فحص نص "Реклама" (Yandex)، نص "广告" (So360) | مؤكد |
| 13 | فلترة النتائج بالكلمات | `filterSearchResults(Process)` (L2369-2384) + `matchFilters` (L2414) | نص النتيجة + الرابط | إخفاء بصنف `disappear` (أو `translucent` في Debug) | regex من مستخدم + `usedFilterWords` | مؤكد |
| 14 | تنبيه "كل النتائج محجوبة" | `showEmptyNotice` (L2360) | عدد النتائج المتبقية | عنصر إنذار + ASCII art | `createNotice` (L2351) | مؤكد |
| 15 | فحص التحديث | `getUpdateInformation` (L2473) + `fetchUpdateResponse` (L1150) | 3 روابط meta.js | إشعار إصدار جديد | `GMxmlhttpRequest` + `Promise.any` + مقارنة `versionCompare` (L861) | مؤكد |
| 16 | تثبيت التحديث | `preInstall` (L1673) | رابط .meta.js | فتح .user.js في تبويب جديد | `GMopenInTab` + إشعار + إعادة تحميل | مؤكد |
| 17 | كتم التحديث 7 أيام | `showNewUpdateNotify` (L1705) | نقرة checkbox | `AUTOCHECK = curVersion` في cache | cache مع صلاحية 6048e5ms (7 أيام) | مؤكد |
| 18 | جلب أيقونات المحركات | `requestRemoteIcon` (L2517) + `fetchAndCacheRemoteIcons` (L1161) | URL أيقونات Yandex | Data-URL Base64 في cache | `GMxmlhttpRequest` blob + FileReader، صلاحية 2592e6ms (30 يومًا) | مؤكد |
| 19 | أيقونة احتياطية | `def.var.iconbg` (L1605) | فشل الجلب | `background-image` احتياطي | رابط ax1x.com + رابط Yandex المباشر | مؤكد |
| 20 | قوائم مدير السكربتات | `insertMenus` (L2055) | — | 3 أوامر قائمة | `GMregisterMenuCommand` | مؤكد |
| 21 | اختصارات لوحة المفاتيح | `insertHotkey` (L2065) | Alt+E / Alt+V / Alt+B | فتح الإعدادات/القائمة/الفلاتر | keydown + cooldown ثانية (L2073) | مؤكد |
| 22 | واجهة الإعدادات المتقدمة | `addAction.setConfigure` (L1768) | — | نافذة NoticeX بـ 7 مفاتيح تفعيل | GMnotification | مؤكد |
| 23 | واجهة محرر الفلاتر | `addAction.filterResult` (L1869) | — | textarea بتنسيق JSON + أداة إضافة كلمات `|||` | JSON.parse/format مباشر | مؤكد |
| 24 | حفظ الإعدادات | `saveConfigureData` (L2036) | حالة النوافذ | `CONFIGURE` مشفرًا | التحقق: 3 محركات إلزامي | مؤكد |
| 25 | حفظ الفلاتر | `saveFilterResultData` (L1945) | نص JSON | `RESULTFILTER` مشفرًا | تحقق مصفوفة سلاسل | مؤكد |
| 26 | كشف السكربت المزدوج | `checkRedundantScript` (L568) | علامة gb-init-once | خطأ console + قائمة استكشاف | `GMregisterMenuCommand` | مؤكد |
| 27 | إعدادات تفضيلات المواقع (كوكيز) | `setPreferences` (L2287) + `applyCookie` في siteConfigMap | أزواج كوكيز | كتابة كوكيز + إعادة تحميل | DuckDuckGo(n)، Ecosia(ECFG)، Startpage(preferences)، Brave(olnt)، searxng(method/theme...) | مؤكد |
| 28 | تفعيل روابط الصور | `getUrlParam(listCurrentSite.splitTypeName)` (L1977, L2343) | نوع البحث الحالي | اختيار imageURL بدل webURL | `imageType` لكل محرك | مؤكد |
| 29 | زر Google NCR | `getGlobalGoogle` (L2435) | googleJump=true + مضيف ≠ google.com | تنقل إلى google.com/ncr | إشعار قبل التنقل | مؤكد |
| 30 | تنظيف واجهات المحركات | `adjustUI` (L2398) + `clear` في siteConfigMap | حجب فعال | حذف أعمدة جانبية (Baidu/Yahoo/Brave...) | `safeRemoveNode` | مؤكد |
| 31 | كشف انتحال UA | `getNavigatorInfo` (L582) + `checkBlinkCheatingUA` (L811) | UA + userAgentData | وسم CHEAT-UA في معلومات النظام | feature detection للمحرك | مؤكد |
| 32 | تحذير اختطاف IDM | `reportIDMHijacking` (L1027) | استجابة XHR فيها statusText IDM | تحذير console | — | مؤكد |
| 33 | معلومات النظام (Console) | `showSystemInfo` (L2078) | — | لوحة معلومات منسقة | 9 قيم حالة | مؤكد |
| 34 | تفريغ ذاكرة الطلبات | `handlePageCheck` (L1014) | اكتمال المهام | مسح cachedRequestLinks | FinalizationRegistry (L921) | مؤكد |

## 7. تحليل محركات البحث (من `listSite` L1173-1546 — **مؤكد من الكود**)

**18 محركًا معرفًا** (17 + `other`):

| المحرك | ID | المضيف | بحث الويب | بحث الصور | قائمة النتائج | توجيه | إعلانات | كوكيز | تمييز |
|---|---|---|---|---|---|---|---|---|---|
| Baidu | 1 | www.baidu.com | ✅ | ✅ | ✅ | ✅ XHR | ✅ حذف | — | ✅ em/b |
| Google | 2 | *.google.* | ✅ | ✅ (udm=2) | ✅ | ✅ XHR (mouseover!) | ✅ | — | ✅ em/b |
| Bing | 3 | *.bing.com | ✅ | ✅ | ✅ | ✅ XHR+فك u= | ✅ عميق+CSS | — | ✅ strong |
| DuckDuckGo | 4 | duckduckgo.com | ✅ | ✅ | ✅ | ❌ (antiRedirectFn: null) | ✅ (نقر إغلاق + CSS) | ✅ n=1 | ✅ strong/b |
| Sogou | 5 | *.sogou.com | ✅ | ✅ | ✅ | ✅ dataset | ✅ حذف | — | ✅ em |
| Qwant | 6 | www.qwant.com | ✅ | ✅ | ✅ | ❌ | ✅ (نقر إغلاق + CSS) | — | ✅ mark |
| Yandex | 7 | yandex.com/ru, ya.ru | ✅ | ✅ | ✅ | ✅ XHR | ✅ عميق (نص Реклама) + حذف | — | ✅ b |
| 360 Search | 8 | www.so.com | ✅ | ✅ | ✅ | ✅ mdurl | ✅ (نص 广告) + حذف | — | ✅ em |
| Toutiao | 9 | so.toutiao.com | ✅ | ✅ | ✅ | ✅ فك محلي | ❌ (null) | — | ✅ em |
| Baidu Dev | 10 | kaifa.baidu.com | ✅ | (نفسها) | ✅ | ❌ | ✅ (#reward-entry) | — | ✅ mark |
| Ecosia | 11 | www.ecosia.org | ✅ | ✅ | ✅ | ❌ | ✅ (نقر إغلاق + CSS) | ✅ ECFG | ❌ (null) |
| Yahoo | 12 | search.yahoo.com | ✅ | ✅ | ✅ | ✅ فك /RU= | ✅ CSS | — | ✅ strong |
| Info.com | 13 | www.info.com | ✅ | ✅ | ✅ | ❌ | ❌ | — | ❌ (فارغ) |
| Startpage | 14 | www.startpage.com | ✅ | ✅ | ✅ | ❌ | ✅ CSS | ✅ preferences | ✅ .result b |
| Brave | 15 | search.brave.com | ✅ | ✅ | ✅ | ❌ | ❌ (null) | ✅ olnt | ✅ strong |
| Mojeek | 16 | www.mojeek.com | ✅ | ✅ | ✅ | ✅ XHR | ✅ CSS | — | ✅ b/strong |
| **SearXNG** | 17 | **au.priv.au** (مثيل محدد!) | ✅ | ✅ | ✅ `div#urls article.result` | ❌ (null) | ❌ (null) | ✅ method/theme | ✅ .highlight |
| Kagi | 18 | kagi.com | ✅ | ✅ | ✅ | ✅ XHR | ❌ | — | ❌ (فارغ) |

**تصحيح مهم لافتراض P00:** النطاق `au.priv.au` في `@match` **ليس بقايا Yep.com** — إنه **مثيل SearXNG الافتراضي** الذي يستهدفه السكربت (`engineMap: "priv\\.au$" → SEARXNG`، L1573؛ `siteHostName: "searx.space"`، L1517). توثيق Yep ما زال صحيحًا (لا وجود له في listSite)، لكن سبب النطاق كان مُشخَّصًا خطأ.

## 8. تحليل المحركات المخصصة — **اكتشاف جوهري**

> **الدليل الحاسم (مؤكد):** لا توجد في الكود أي واجهة لإضافة محرك بحث جديد بمعاملات حرة. الوصف "custom engines" في `@description` يعني عمليًا **اختيار 3 محركات مفضلة من القائمة الثابتة** (18 محركًا معرفًا مسبقًا في `listSite`).

### ما يوجد فعليًا

| الخاصية | الدليل | التفصيل |
|---|---|---|
| اختيار 3 محركات مفضلة | `addAction.setConfigure` (L1768)، `addCardClickEvent` (L1990-1998) | بطاقات checkbox، إلزامية 3 (رسالة خطأ L2038-2043)، `selectedEngine: [1,2,3]` افتراضيًا (L2498) |
| زرّا التبديل = أول محركين مفضلين غير الحالي | `updateSiteInformation` (L1651) `selectedSite.length < 2 && selectedSite.push(...)` | فقط زرّان ثابتان في واجهة البحث |
| مراعاة نوع البحث (صور/فيديو) | `setupClickEventOnCard` (L1977)، `addSearchButtonEvent` (L2343-2346) | `imageType` + `splitTypeName` لكل محرك |

### ما لا يوجد

- ❌ لا Schema لتعريف محرك جديد (اسم/قالب URL/محددات).
- ❌ لا واجهة إدخال قالب بحث مخصص.
- ❌ لا استيراد/تصدير تعريفات محركات.
- ❌ لا تخزين لمحركات مستخدم.

**الاستنتاج الهندسي:** ميزة "Custom Search Engines" بمعناها الكامل (تعريف محرك جديد بقالب URL ومحددات) **ستكون Feature Enhancement في المشروع الجديد**، وليست نقلًا لوظيفة أصلية. الأصل يوفر فقط تفضيلات ضمن قائمة مغلقة.

## 9. تحليل SearXNG — قرار مستويات الدعم (مؤكد)

| المستوى | مدعوم؟ | الدليل |
|---|---|---|
| 1. رابط بحث جاهز (تبديل إليه) | ✅ | `webURL`/`imageURL` إلى `au.priv.au` مع معاملات (L1518-1519)؛ يظهر في قائمة "أين تذهب؟" |
| 2. اكتشاف صفحات نتائج SearXNG | ✅ **مقيد بمثيل واحد** | `@match *://au.priv.au/search*` (L48) + `engineMap "priv\\.au$"` (L1573) — **أي مثيل SearXNG آخر (مثلاً searx.example.org) لن يُكتشف أبدًا** |
| 3. استخراج ومعالجة النتائج | ✅ | `resultListProp.qs = "div#urls article.result"` (L1524) — فلترة وتنسيق قائمة النتائج |
| 4. تمييز الكلمات | ✅ | `keywords: ".highlight"` (L1525) — يعتمد على أصناف التمييز الأصلية لمحرك searx |
| 5. إزالة توجيه | ❌ | `antiRedirectFn: null` (L1526) — searx لا يستخدم توجيهًا تجاريًا |
| 6. حجب إعلانات | ❌ | `antiAdsFn: null` (L1527) |
| 7. كوكيز تفضيلات | ✅ | `applyCookie`: فرض method=GET و results_on_new_tab=1 و theme=simple (L2269-2274) |
| 8. أزرار التبديل في صفحة النتائج | ✅ | `mainSelector: "#search_view>div.search_box"` (L1522) + `applyButton` (L2276) |

**الخلاصة:** SearXNG مدعوم كمحرك كامل الوظائف المتاحة له (تبديل + معالجة نتائج + تمييز + كوكيز)، لكن **الدعم مشروط بمثيل `au.priv.au` حصرية** — وهو قيد تصميمي جوهري يجب على المشروع الجديد حله عبر Engine Registry ديناميكي (Feature Enhancement موثى).

## 10. تحليل تمييز الكلمات المفتاحية (مؤكد)

**الآلية مفاجئة ببساطتها: تمييز CSS خالص، وليس معالجة نصوص.**

1. كل محرك يعرّف `keywords`: محدد CSS للعناصر التي يميزها المحرك نفسه أصلًا (em/b/strong/mark).
2. `def.var.hlstyle` (L1613): `{keywords}{background-color:${bgcolor}!important;color:${fgcolor}!important;font-weight:600}` — **إعادة تلوين تمييز المحرك الأصلي، لا إنشاء تمييز**.
3. تُحقن عبر `insertStyle()` (L2296-2298) ضمن ورقة أنماط واحدة عند التهيئة.
4. الألوان الافتراضية: FG `#f73131cd` / BG `#ffff80ad` (L2497).
5. التخصيص عبر `prompt()` مزدوج + `confirm()` (L2000-2026) — لا منتقي ألوان رسومي (لا علاقة بـ frColorPicker.js — **مؤكد**).

**التبعات (تحلل في P02):** لا إضافة كلمات مخصصة للتمييز، لا مطابقة نصية مستقلة، لا TreeWalker. أي تمييز كلمات مخصصة في المشروع الجديد سيكون Feature Enhancement.

## 11. تحليل إزالة إعادة التوجيه (مؤكد)

### المساران

**أ) فك محلي بلا شبكة** (`getNoneXHRDecodeURI` L1060 + `getNodeDecodeURI` L1040):

| المحرك | الآلية | السطر |
|---|---|---|
| Bing | معامل `u=a1...` → Base64 مع استبدال `_-` بـ `/+` | L1043-1044 |
| Sogou | نص مخفي `div.r-sech[style=display:none]` → `dataset.url` | L1047-1048 |
| So360 | `node.dataset.mdurl` | L1094 |
| Toutiao | حلقة decodeURIComponent على معامل `url` | L1051-1053 |
| Yahoo | regex على `/RU=` أو `&rurl=` أو `&imgurl=` | L1055 |

**ب) طلب شبكي** (`getXHRDecodeURI` L1067 → `fetchData` L956 → `GMxmlhttpRequest`):
- أولوية الحصول على الرابط: `response.finalUrl` → `response.responseURL` → regex من نص الاستجابة (`URL='...'` أو `var u="..."` أو ترويسة `Location:`) (L1072-1076).
- **Google خاصة:** فك توجيه عند **التمرير فوق الرابط** (mouseover debounce 50ms) وليس فورًا (L920-929) — لطلب الرابط فقط عند الحاجة الفعلية.
- **حد التزامن:** `parallelTasks(tasks, 10)` (L1020-1025، استدعاء L945).
- **منع التكرار:** `cachedRequestLinks` Map + معالجة `DuplicateLinksError` باستطلاع 200ms حتى TIMEOUT=10s (L985-991).
- **الاستثناءات:** روابط javascript:/# مستثناة في المحدد ذاته (L939)؛ `PermissionDenied` عند رفض @connect مع استخراج الوجهة من نص الخطأ (L1081-1084).

### سلوك ما بعد الفك

- `setRealLink` (L1001): كتابة href + للـ Bing/Google تخزين النسخة المشفرة في `gd-real-href="a0{base64}="` وإعادة مستمعي أحداث (7 أحداث L1003) **لأن المحرك يعيد كتابة الرابط عند التفاعل** — `handleBingLink` (L997).
- `setErrorLink` (L1009): عند الفشل — صنف `linkerror` (تسطير أحمر متعرج) + سمة `anti="failed"` + title توضيحي، **مع إبقاء الرابط الأصلي**.

## 12. تحليل حجب الإعلانات (مؤكد)

**المسار الأول — CSS عام** (`parseAntiAdvertising` L1135):
- `:root :is(${selectors}){display:none!important;opacity:0!important}` عبر `updateAdoptedStyleSheets` (ورقة CSS واحدة بمعرف `rndadvName`).
- `isRemoveNodes=true` يحذف العقد فعليًا (Baidu/DuckDuckGo/Sogou/So360/Yandex/Toutiao-null/Kaifa).

**المسار الثاني — معالجات عميقة** (`siteAdblockHandlers` L1103-1133، جدول لكل محرك):

| المحرك | الآلية | ملاحظة دقيقة |
|---|---|---|
| Bing | `getComputedStyle(adv, ":before")` فحص pseudo-element | أذكى كشف: يميز الإعلان من الخاصية CSS دون نص |
| Yandex | نقر زر إغلاق منبثق + regex `/^(?:ad\|[РекламPeknam]{7})$/i` على نص | يغطي "Реклама" الروسية و"ad" |
| So360 | البحث عن نص "广告" (إعلان بالصينية) في `span.txt>s` | مقيد لغويًا |
| Ecosia | نقر أزرار `[data-test-id="banner-close"]` | إغلاق لطيف |
| DuckDuckGo | نقر `button[data-testid="serp-popover-promo-close"]` | إغلاق منبثق ترويجي |
| Qwant | نقر `button[aria-label="close"]` | إغلاق منبثق |

**التقييم:** قواعد selector طويلة ومحددة (Baidu L1193: أكثر من 25 selector) — تعتمد كليًا على بنية DOM غير المستقرة. مخاطرة إخفاء نتائج طبيعية واردة نظريًا (خاصة selectors العامة مثل `#content_left>div:not([class]):not([style])` في Baidu) لكن مُخفَّضة بالاختبار الميداني للمطور.

## 13. تحليل فلترة النتائج (مؤكد)

**نموذج القواعد:** مصفوفة سلاسل، كل سلسلة **regex** (متصلة بـ `|` ضمنيًا عبر `new RegExp(filter, "i")` L2416 — **غير حساسة لحالة الأحرف دومًا**).

| الجانب | التنفيذ | الدليل |
|---|---|---|
| Blocklist فقط | لا توجد Allowlist | L2414-2418 |
| المطابقة | جزئية (regex test) على: نص النتيجة المرئي + الرابط المفكوك | `processANodeURL` L2407-2412 |
| فك الروابط للفلترة | `getDecodeURI` (L2425): decodeURIComponent تكراري حتى الثبات مع إصلاح `%` سليبة + تغليف بـ `\ue620` | منع التطابق العرضي بين النص والرابط |
| الإخفاء | صنف `disappear` (CSS display:none) — **قابل للعكس بإزالة الصنف**؛ في Debug: `translucent` مع ملصق قابل للفتح | `processMatchedItem` L2369، CSS L1594 |
| إعادة المعالجة | نعم — عبر MutationObserver مع debounce حسب `delay` لكل محرك | `filterSearchResults` L2369-2372 |
| منع التكرار | `buildSelectors` يستثني العناصر المعالجة (L2402-2405) | selectors بـ `:not()` |
| كل النتائج محجوبة | إشعار ASCII-art + قائمة الكلمات المستخدمة + حذف الحاويات الجانبية | `showEmptyNotice` L2360-2367 |
| أداة الإضافة | `prompt()` بكلمات مفصولة بـ `|||` تُحول إلى regex مهروب | L1925-1930 |
| إدارة القواعد | textarea JSON مباشر مع تحقق فوري (حدود ملونة) وإصلاح `,]` | `addInputEventOnTextarea` L1962-1973 |

**خصوصية لكل محرك:** لا — الفلاتر عامة لجميع المحركات (لا توجد آلية قواعد لكل محرك).

## 14. تحليل الأيقونات والواجهة (مؤكد)

- **المصدر:** `favicon.yandex.net/favicon/v2/{hosts}?size=32&stub=1` — طلب واحد **بكل مضيفات المحركات مفصولة بـ `;`** (L1588: `allSiteURIs` من L1649) يعيد **sprite PNG عمودي واحد**.
- **التخزين:** cache GM مشفر، صلاحية 30 يومًا (L1167: 2592e6ms)، تحديث عند تغيّر الإصدار أو وضع Debug (L1164, L2460-2463).
- **العرض:** `background-image` مع `background-position: 0 {(1-id)*32}px` — قص من الـ sprite (L1734, L1605).
- **الاحتياط:** رابط صورة خارجي `s21.ax1x.com` + الرابط الحي لـ Yandex (L1605).
- **الواجهة:** زرّا تبديل داخل **closed Shadow DOM** (L2303: `attachShadow({mode:"closed"})`) مع CSS لكل محرك؛ نوافذ NoticeX للإعدادات/القائمة/الفلاتر (لا صفحة options منفصلة — **كل شيء عبر إشعارات DOM داخل صفحة البحث**)؛ دعم dark mode لكل محرك عبر أصناف (L1209 وغيرها).

## 15. تحليل التحديثات (مؤكد)

- **المصادر (3، مفكوكة من L2489-2493):**
  1. `https://update.greasyfork.org/scripts/12909/...meta.js`
  2. `https://raw.githubusercontent.com/F9y4ng/GreasyFork-Scripts/master/...meta.js`
  3. `https://openuserjs.org/install/f9y4ng/...meta.js`
  - مع لاحقة عشوائية 32-hex **لكسر الكاش** (L2493) و`Promise.any` — أول مصدر ناجح يكفي (L2476).
- **المقارنة:** `versionCompare` (L861) — تقارن رقميًا جزءًا بجزء، **تعيد true إذا اختلف عدد الأجزاء** (سلوك متسامح مع الأحدث).
- **الإشعار:** بطاقة تحذير 8 ثوانٍ تُظهر الإصدار + ملاحظات `@note` المفكوكة من JSON صيني/إنجليزي (L1685-1696) + خيار "لا تذكرني 7 أيام" يكتب `AUTOCHECK=curVersion` بصلاحية 7 أيام (L1709).
- **التثبيت:** `preInstall` (L1673): تحويل `.meta.js` إلى `.user.js` وفتحه في تبويب جديد عبر `GMopenInTab` — **إعادة تثبيت يدوية عبر مدير السكربتات، لا تنزيل وتنفيذ تلقائي للكود**. (مؤكد: لا آلية تشغيل كود محمّل شبكيًا).
- **التعطيل:** مفتاح `isAutoUpdate` في الإعدادات (افتراضي: مفعّل L2498).
- **الأداء:** الفحص يحدث مرة واحدة لكل تحميل صفحة نتائج، مشروط بعدم وجود كتم ساري.

## 16. أحداث DOM (جرد كامل — مؤكد بـ grep ومراجعة سياق)

| الحدث | الهدف | المعالج | الوظيفة | السطر |
|---|---|---|---|---|
| mouseover | document (passive) | deBounce 50ms | فك توجيه Google عند التحويم | L922 |
| click+mouseenter/mouseout/mousedown/mouseup/blur/keyup/keypress (7) | document | `handleBingLink` | إعادة فرض الرابط المفكوك (Bing/Google يعيدان الكتابة) | L1002-1004 |
| click | أزرار الإشعارات/الإعدادات/البطاقات (19 موقعًا) | متنوع | إدارة كل الواجهات | L793-1921 وغيرها |
| keydown | document | `insertHotkey` | Alt+E/V/B مع cooldown 1s | L2066 |
| keydown/keyup/keypress/paste | textarea الفلاتر | `stopEventPropagation` | عزل أحداث الصفحة عن المحرر | L1942 |
| scroll + scrollend | document | throttle 50ms | تصغير زري Google/Bing عند التمرير | L2323 |
| dblclick | عنوان نافذة الإعدادات | عرض سجل التغييرات | ميزة مخفية | L1854 |
| input | textarea الفلاتر | تحقق JSON فوري | تلوين الحدود | L1917 |
| change | مفتاح تفعيل الفلترة | قفل/فتح textarea | UX | L1917 |
| navigate (Navigation API) أو pushState/replaceState (مُفعِّلات مخصصة L2553) | window/navigation | `processMainThreadTasks` | **اكتشاف التنقل SPA** | L2455-2457 |
| DOMContentLoaded | document | إنهاء مؤقت التهيئة | تنظيف | L2326 |
| error (once) | window | منع SecurityError من كسر التنفيذ | متانة التخزين | L2559 |
| MutationObserver واحد | document كامل (childList+subtree) | throttle 50ms → `processMainThreadTasks` | **قلب المعالجة الديناميكية** | L2452-2454 |

## 17. المتغيرات العامة الرئيسية

| الاسم | النوع | القيمة الأولية | الاستخدام | السطر |
|---|---|---|---|---|
| `def` | object | ثوابت+عشوائيات | مركز كل التكوين | L345 |
| `def.count` | object | عدادات clickTimer/RAFTimer/duplicate | إدارة المؤقتات والتكرار | L346 |
| `IS_CHN` | boolean | لغة المتصفح تبدأ بـ zh | تبديل كل نصوص الواجهة | L337 |
| `IS_DEBUG` | boolean | false أو ?whoami | تشغيل مسارات التصحيح | L337 |
| `CUR_HOST_NAME` | string | location.hostname | اكتشاف المحرك | L344 |
| `CUR_WINDOW_TOP` | boolean | self===top | منع التنفيذ في iframes | L344 |
| `_config_date_` | object | الإعدادات المحمّلة | حالة الإعدادات الحية | L885 |
| `cachedRequestLinks` | Map | فارغ | منع تكرار طلبات الفك | L887 |
| `usedFilterWords` | Set | فارغ | كلمات الفلترة المستخدمة للعرض | L887 |
| `selectedSite` | array | [] | أول محركين مفضلين غير الحالي (زرّا التبديل) | L887, L1651 |
| `listSite` | object | 18 محركًا | **السجل الثابت للمحركات** | L1173 |
| `engineMap` | object | 17 نمط regex | **سجل الاكتشاف** | L1556 |

## 18. التخزين (مؤكد)

| المفتاح | القيمة | القراءة | الكتابة | الافتراضي |
|---|---|---|---|---|
| `_configures_` | إعدادات مشفرة Base64 | `getConfigureData` L2496 (كل تحميل) | L2003, L2014, L2048 | L2497-2499 (9 قيم) |
| `_resultFilter_` | `{filter:[], trigger:false}` مشفر | L2510 | L1951 | L2511 |
| `_remoteicons_` | Data-URL sprite مشفر + انتهاء | L1163 | L1167, L1658 | — (يجلب عند الحاجة) |
| `_version_` | الإصدار المشفر | L2471 | L1167, L2462 | — |
| `_autoupdate_` | إصدار الكتم + انتهاء 7 أيام | L2471 (cache.get) | L1709, L1720 | — |
| sessionStorage `__Navigation#INFO__` | معلومات المتصفح JSON | L721, L2540 | L722 | — |
| document.cookie | تفضيلات المواقع (n/ECFG/preferences/olnt/method) | `manageCookies` L868 | `setPreferences` L2287 | حسب المحرك |

**آلية الهجرة:** L2500-2503 — إذا لم توجد إعدادات: **حذف كل قيم GM القديمة** ثم كتابة الافتراضيات (تفريغ تعاقدي عند أول تشغيل).

## 19. الطلبات الخارجية (مؤكد — لم يُنفذ أي طلب خلال التحليل)

| # | النطاق | النوع | الدالة | الغرض | البيانات المرسلة | المخاطر |
|---|---|---|---|---|---|---|
| 1 | `favicon.yandex.net` | GET blob (5s timeout) | `requestRemoteIcon` L2517 | sprite أيقونات المحركات | لا شيء (مضيفات المحركات في المسار فقط) | كشف قائمة المحركات المفضلة لـ Yandex |
| 2 | `update.greasyfork.org` | GET (10s) | `fetchUpdateResponse` L1150 | فحص إصدار | لا شيء | طرف ثالث يعرف توقيت الاستخدام |
| 3 | `raw.githubusercontent.com` | GET (10s) | نفسها | فحص إصدار احتياطي | لا شيء | — |
| 4 | `openuserjs.org` | GET (10s) | نفسها | فسح إصدار احتياطي | لا شيء | — |
| 5 | `s21.ax1x.com` | مرجع CSS فقط | `def.var.iconbg` L1605 | أيقونة احتياطية | لا شيء (يحمّلها المتصفح) | استضافة صورة خارجية غير رسمية |
| 6 | **نطاقات وجهات نتائج البحث** (عبر GMxmlhttpRequest @connect self) | GET (10s) | `fetchData` L956 | فك التوجيه | Referer صفحة البحث | الطلب باسم المستخدم إلى الوجهة — سلوك مطابق للنقر الفعلي |

**لا توجد** إرساليات لعبارة البحث أو بيانات المستخدم إلى أي خادم (مؤكد — payload كل الطلبات فارغ). لا Telemetry.

## 20. الصلاحيات

| الصلاحية | الغرض الفعلي | موضع الاستخدام | قابلية التقليل في MV3 |
|---|---|---|---|
| 213 قاعدة `@match` | حقن في صفحات المحركات | الميتاداتا | نعم — تُشتق من Registry |
| `@connect self` | XHR لوجهات نتائج البحث | fetchData | نعم — host permissions ديناميكية أو تمرير عبر background |
| `@connect greasyfork/openuserjs/githubusercontent` | فحص التحديث | fetchUpdateResponse | **يُلغى** — آلية تحديث المتجر |
| `@connect favicon.yandex.net` | الأيقونات | requestRemoteIcon | قابل للتعطيل أو الاستبدال بأيقونات محلية |
| GM_getValue/setValue/deleteValue/listValues | التخزين | gmSelector | `storage.local` |
| GM_openInTab | فتح تبويب (تحديث/تبديل) | 8 مواضع | `tabs.create` |
| GM_addElement | حقن آمن + iframe sandbox | L299 (sctx) | غير مطلوب في الإضافة |
| GM_registerMenuCommand | 3 قوائم | insertMenus | `menus` API أو popup |
| GM_xmlhttpRequest | كل الشبكة | fetchData وغيرها | `fetch` من service worker |
| unsafeWindow | تخطي sandbox (reality: ربط rAF وقراءة متغيرات صفحة) | L430, L2137 | غير مطلوب |
| `@require parallelGMxhr.js` | إصلاح توازي XHR في Tampermonkey MV3 | خارج الكود | **غير مطلوب** في إضافة أصلية |

**مواضع أمنية مرصودة:** 7 استخدامات innerHTML (كلها عبر `tTP.createHTML` من سياسة TrustedTypes موقعة ذاتيًا — L559-566 تجعل createHTML يمرر النص كما هو، أي **الحماية شكلية أمام المحتوى المُدار من المصدر**)؛ نص المستخدم يُهرب عبر `escapeHTML` (L554) في المواضع الحرجة (الفلاتر L2363، الإصدار L1699). حقن `<div class=filtered>${res}</div>` (L974) يُدخل **نص استجابة HTTP الخام إلى DOM** — موضع XSS نظري يوثق في P02.

## 21. مشكلات الأداء المرصودة

| # | المشكلة | الموضع | الخطورة | ملاحظة |
|---|---|---|---|---|
| 1 | MutationObserver على document كامل بلا root محدد | L2454 | متوسطة | يُخفف throttle 50ms، لكنه يستيقظ لكل تغيير في الصفحة (إعلانات، عدادات...) |
| 2 | مؤقت rAF.setInterval كل 50ms لمدة ~2s عند التهيئة | L2324-2326 | منخفضة | فقط Google/Bing (scrollDetect) |
| 3 | استطلاع 200ms حتى 10s للروابط المكررة | L986-990 | منخفضة | نادر (روابط مكررة) |
| 4 | فك decodeURIComponent بحلقة while غير محدودة نظريًا | L2428-2431 | منخفضة | يتوقف عند الثبات |
| 5 | حفظ sprite أيقونات كامل (~كل مضيفات المحركات) مشفرًا في التخزين | L1167 | منخفضة | حجم محدود (PNG 32px) |
| 6 | تنفيذ كامل السكربت (231KB) في كل صفحة محرك حتى مع تعطيل الميزات | البنية العامة | متوسطة | لا تقسيم وحدات ولا tree-shaking — **من دوافع إعادة الهندسة** |

## 22. الوظائف غير الموثقة المكتشفة (غير مذكورة في الوصف الرسمي)

1. **سجل التغييرات المخفي بالنقر المزدوج** على عنوان نافذة الإعدادات (L1854-1858).
2. **وضع Debug السري** `?whoami=Rjl5NG5n` (L684-686) — يفعّل رسائل console ويجدد الأيقونات.
3. **كشف انتحال UA** ووسم CHEAT-UA (L582-624, L811).
4. **تحذير اختطاف IDM** لملفات PDF (L1027).
5. **فرض تفضيلات كوكيز** على 5 محركات (DuckDuckGo/Ecosia/Startpage/Brave/SearXNG) — تعديل سلوك المواقع لصالح المستخدم (L2149-2274).
6. **حذف أعمدة جانبية** عند حجب كل النتائج (`clear` في siteConfigMap).
7. **زر Google NCR** — إجبار google.com الدولي (L2435).
8. **معالجة روابط Bing لكل المناطق** بـ 8 قواعد منفصلة حسب نوع الرابط (L1246-1257).
9. **كشف السكربت المزدوج** مع رابط استكشاف أخطاء (L568).
10. **فك ترميز الروابط للفلترة** (`getDecodeURI`) يسبق مطابقة الفلاتر — فلترة تعمل على الرابط الحقيقي لا الموجه.

## 23. الوظائف غير المكتملة أو غير المحسومة

| البند | الحالة | السبب |
|---|---|---|
| دعم SearXNG لأي مثيل ذاتي الاستضافة | غير مدعوم | الاكتشاف مقيد بـ `priv\.au$` — قرار تصميمي، ربما لتجنب مطابقة عشوائية |
| تمييز كلمات مخصصة (خارج em/b/mark الأصلية) | غير موجود | البنية CSS-only |
| فلترة لكل محرك على حدة | غير موجودة | فلاتر عامة فقط |
| `IS_CHN ? ... : ...` كنمط i18n | غير قابل للتوسع | ثنائية لغوية صلبة — العربية غير ممكنة دون إعادة هيكلة |
| منتقي ألوان رسومي | غير موجود | prompt() فقط (رغم وجود frColorPicker.js في المستودع **لكنه مخصص لسكربت Font Rendering — مؤكد L756 في ذلك الملف**) |

## 24. ملخص ما يجب الحفاظ عليه في الإضافة الجديدة

**وظائف أصلية قابلة للنقل (مثبتة):**
1. اكتشاف 18 محركًا + استخراج عبارة البحث (آلية الإدخال أولاً ثم URL).
2. التبديل مع الاحتفاظ بالعبارة (زرّان + قائمة) ومراعاة بحث الصور.
3. إزالة التوجيه بمساريها (فك محلي + XHR) مع كل الخصوصيات لكل محرك.
4. حجب الإعلانات بمساريها (CSS + معالجات عميقة).
5. فلترة regex غير حساسة للحالة بإخفاء قابل للعكس + إشعار الحجب الشامل.
6. تمييز (إعادة تلوين) عناصر تمييز المحركات بألوان مخصصة.
7. نظام إعدادات (7 مفاتيح) + فلاتر + ألوان، مخزنة محليًا مشفرة.
8. كشف التنقل SPA (Navigation API + patch pushState/replaceState).
9. المعالجة الديناميكية عبر مراقب واحد مُخنق.
10. تفضيلات كوكيز للمحركات الخمسة.

**تحسينات مقترحة تُصنف Feature Enhancement (لا تُنسب للأصل):**
- محركات مخصصة بقالب URL حر، دعم SearXNG لأي مثيل، تمييز كلمات مخصصة (TreeWalker)، فلترة لكل محرك + Allowlist، i18n عربي كامل، صفحة إعدادات مستقلة، popup، تحديث عبر المتجر، أيقونات محلية بلا Yandex.

---

*وُثّق كل استنتاج أعلاه من قراءة فعلية للمصدر `be0f6bb`. سلاسل Base64 فُككت بوسائل ساكنة (Python) دون تنفيذ أي كود من المصدر.*
